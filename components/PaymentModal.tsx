import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useToast } from '@/hooks/useToast';
import { notificationService } from '@/services/notifications';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { Calendar, Input } from './ui';

interface PaymentModalProps {
  visible: boolean;
  budgetId: string | null;
  budgetAmount: number;
  onClose: () => void;
  onPaymentRegistered: () => void;
}

const PAYMENT_TYPES = [
  { key: 'pix', label: 'PIX', icon: 'card-outline' },
  { key: 'transferencia', label: 'Transferência', icon: 'swap-horizontal-outline' },
  { key: 'cartao_credito', label: 'Cartão de Crédito', icon: 'card-outline' },
  { key: 'influencer', label: 'Influencer', icon: 'person-outline' },
  { key: 'cortesia', label: 'Cortesia', icon: 'gift-outline' },
];

export default function PaymentModal({ 
  visible, 
  budgetId, 
  budgetAmount, 
  onClose, 
  onPaymentRegistered 
}: PaymentModalProps) {
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [paymentDate, setPaymentDate] = useState(new Date());
  const [amount, setAmount] = useState(budgetAmount.toString());
  const [paymentType, setPaymentType] = useState('pix');
  const [notes, setNotes] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      // Reset form when modal opens
      setPaymentDate(new Date());
      setAmount(budgetAmount.toString());
      setPaymentType('pix');
      setNotes('');
      setReceiptImage(null);
    }
  }, [visible, budgetAmount]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'É necessário permitir o acesso à galeria para anexar comprovantes.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setReceiptImage(result.assets[0].uri);
    }
  };

  const uploadReceiptImage = async (imageUri: string): Promise<string | null> => {
    try {
      setUploading(true);

      // Generate unique filename
      const fileName = `receipt_${budgetId}_${Date.now()}.jpg`;
      const filePath = `receipts/${fileName}`;

      // Read file as base64
      const base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      // Upload to Supabase Storage
      const { data, error } = await supabase.storage
        .from('payment-receipts')
        .upload(filePath, decode(base64), {
          contentType: 'image/jpeg',
        });

      if (error) throw error;

      // Get public URL
      const { data: publicUrl } = supabase.storage
        .from('payment-receipts')
        .getPublicUrl(filePath);

      return publicUrl.publicUrl;
    } catch (error) {
      console.error('Erro ao fazer upload da imagem:', error);
      showError('Erro ao fazer upload do comprovante');
      return null;
    } finally {
      setUploading(false);
    }
  };

  // Helper function to decode base64
  const decode = (str: string): Uint8Array => {
    const binary = atob(str);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  };

  const registerPayment = async () => {
    if (!budgetId) return;

    if (!paymentDate || !amount || !paymentType) {
      showError('Preencha todos os campos obrigatórios');
      return;
    }

    const numericAmount = parseFloat(amount.replace(',', '.'));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      showError('Valor do pagamento inválido');
      return;
    }

    const paymentDateString = paymentDate.toISOString().split('T')[0];

    setLoading(true);
    try {
      let receiptImageUrl = null;

      // Upload receipt image if provided
      if (receiptImage) {
        receiptImageUrl = await uploadReceiptImage(receiptImage);
        if (!receiptImageUrl) {
          return; // Error already shown in uploadReceiptImage
        }
      }

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Register payment
      const { error: paymentError } = await supabase
        .from('payments')
        .insert({
          budget_id: budgetId,
          user_id: user.id,
          payment_date: paymentDateString,
          amount: numericAmount,
          payment_type: paymentType,
          receipt_image_url: receiptImageUrl,
          notes: notes || null,
        });

      if (paymentError) throw paymentError;

      // Update budget payment status
      const { error: budgetError } = await supabase
        .from('budgets')
        .update({ payment_status: 'pago' })
        .eq('id', budgetId);

      if (budgetError) throw budgetError;

      // Create notifications for other users
      console.log('🔔 Iniciando criação de notificações...');
      try {
        await createPaymentNotifications(budgetId, user.id, numericAmount);
        console.log('✅ Notificações criadas com sucesso!');
      } catch (notificationError) {
        console.error('❌ Erro ao criar notificações:', notificationError);
        // Não interromper o fluxo de pagamento por causa das notificações
      }

      showSuccess('Pagamento registrado com sucesso!');
      onPaymentRegistered();
      onClose();
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      showError('Erro ao registrar pagamento. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  const createPaymentNotifications = async (budgetId: string, payingUserId: string, amount: number) => {
    try {
      console.log('🔔 Criando notificações para budget:', budgetId);
      console.log('👤 Usuário que está pagando:', payingUserId);
      console.log('💰 Valor do pagamento:', amount);
      
      // Get budget details for notification
      const { data: budgetData, error: budgetError } = await supabase
        .from('budgets_view')
        .select('*')
        .eq('budget_id', budgetId)
        .single();

      if (budgetError) {
        console.error('❌ Erro ao buscar dados do orçamento:', budgetError);
        throw budgetError;
      }
      
      console.log('📋 Dados do orçamento:', budgetData);

      // Get products from budget items
      const { data: budgetItems, error: itemsError } = await supabase
        .from('budget_items')
        .select(`
          quantity,
          product_snapshot
        `)
        .eq('budget_id', budgetId);

      if (itemsError) {
        console.error('❌ Erro ao buscar itens do orçamento:', itemsError);
        throw itemsError;
      }

      console.log('🛍️ Itens do orçamento:', budgetItems);

      // Extract product names from budget items
      const productNames = budgetItems?.map(item => {
        const snapshot = item.product_snapshot;
        return snapshot?.name || 'Produto';
      }) || [];
      
      console.log('📦 Nomes dos produtos:', productNames);

      // Get all users who have notify_order_confirmed enabled and are approved
      const { data: users, error } = await supabase
        .from('users')
        .select('id')
        .eq('approved', true)
        .eq('notify_order_confirmed', true)
        .neq('id', payingUserId);

      if (error) {
        console.error('❌ Erro ao buscar usuários:', error);
        throw error;
      }

      console.log('👥 Usuários para notificar:', users);

      if (users && users.length > 0) {
        const recipientIds = users.map(user => user.id);
        
        // Get current user name for notification
        const { data: { user: currentUser } } = await supabase.auth.getUser();
        const payerName = currentUser?.user_metadata?.name || 'Usuário';

        // Criar uma notificação individual para cada usuário
        const notifications = users.map(user => ({
          user_id: user.id,
          title: 'Encomenda Recebida',
          message: `Nova encomenda recebida - ${budgetData.client_name} (pago por ${payerName})`,
          type: 'notify_order_confirmed',
          notification_type: 'notify_order_confirmed',
          data: { budget_id: budgetId, amount, payer_name: payerName },
          delivery_date: budgetData.delivery_date,
          delivery_time: budgetData.delivery_time,
          client_name: budgetData.client_name,
          client_whatsapp: budgetData.client_whatsapp,
          products_summary: productNames,
          order_value: amount,
          budget_id: budgetId,
          recipients: recipientIds,
          created_at: new Date().toISOString(), // Garantir timestamp correto
        }));

        console.log('📝 Notificações a serem criadas:', notifications);

        // Insert notifications for each user
        const { error: insertError } = await supabase.from('notifications').insert(notifications);
        
        if (insertError) {
          console.error('❌ Erro ao inserir notificações:', insertError);
          throw insertError; // Re-throw para que seja capturado pelo try-catch principal
        } else {
          console.log('✅ Notificações criadas com sucesso!');
        }

        // Enviar push notifications
        try {
          await notificationService.sendPushNotification(recipientIds, {
            title: 'Encomenda Recebida',
            body: `Nova encomenda de ${budgetData.client_name} - ${new Intl.NumberFormat('pt-BR', { 
              style: 'currency', 
              currency: 'BRL' 
            }).format(amount)}`,
            data: { budget_id: budgetId, type: 'notify_order_confirmed' },
            sound: 'order_received.wav', // Som personalizado para encomenda recebida
          });
          console.log('📱 Push notifications enviadas!');
        } catch (pushError) {
          console.error('❌ Erro ao enviar push notifications:', pushError);
        }
      } else {
        console.log('⚠️ Nenhum usuário encontrado para notificar');
      }
    } catch (error) {
      console.error('❌ Erro ao criar notificações:', error);
      console.error('❌ Stack trace:', error.stack);
      // Don't throw - payment was successful, notifications are secondary
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Registrar Pagamento</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={Theme.colors.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Upload do Comprovante */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Comprovante (Opcional)</Text>
            <TouchableOpacity style={styles.imageUpload} onPress={pickImage}>
              {receiptImage ? (
                <Image source={{ uri: receiptImage }} style={styles.receiptImage} />
              ) : (
                <View style={styles.imageUploadPlaceholder}>
                  <Ionicons name="camera-outline" size={32} color={Theme.colors.textSecondary} />
                  <Text style={styles.imageUploadText}>Toque para adicionar comprovante</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Data do Pagamento */}
          <View style={styles.section}>
            <Text style={styles.label}>Data do Pagamento *</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowCalendar(true)}
            >
              <Text style={styles.dateText}>
                {paymentDate.toLocaleDateString('pt-BR')}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={Theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Valor Pago */}
          <View style={styles.section}>
            <Input
              label="Valor Pago *"
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0,00"
              leftIcon="R$"
            />
          </View>

          {/* Tipo de Pagamento */}
          <View style={styles.section}>
            <Text style={styles.label}>Tipo de Pagamento *</Text>
            <View style={styles.paymentTypes}>
              {PAYMENT_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.key}
                  style={[
                    styles.paymentTypeCard,
                    paymentType === type.key && styles.paymentTypeCardActive,
                  ]}
                  onPress={() => setPaymentType(type.key)}
                >
                  <Ionicons 
                    name={type.icon as any} 
                    size={24} 
                    color={paymentType === type.key ? Theme.colors.primary : Theme.colors.textSecondary} 
                  />
                  <Text style={[
                    styles.paymentTypeText,
                    paymentType === type.key && styles.paymentTypeTextActive,
                  ]}>
                    {type.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Observações */}
          <View style={styles.section}>
            <Input
              label="Observações"
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
              placeholder="Observações sobre o pagamento (opcional)"
              textAlignVertical="top"
            />
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.saveButton, loading && styles.saveButtonDisabled]} 
            onPress={registerPayment}
            disabled={loading || uploading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.saveButtonText}>Registrar Pagamento</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Calendário */}
      <Calendar
        selectedDate={paymentDate}
        onDateSelect={(date) => {
          setPaymentDate(date);
          setShowCalendar(false);
        }}
        visible={showCalendar}
        onClose={() => setShowCalendar(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 12,
    fontSize: 16,
    color: Theme.colors.text,
    backgroundColor: '#fff',
  },
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#fff',
  },
  dateText: {
    fontSize: 16,
    color: Theme.colors.text,
  },
  currencyInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  currencySymbol: {
    paddingLeft: 12,
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  imageUpload: {
    borderWidth: 2,
    borderColor: Theme.colors.border,
    borderStyle: 'dashed',
    borderRadius: 12,
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9f9f9',
  },
  imageUploadPlaceholder: {
    alignItems: 'center',
    gap: 8,
  },
  imageUploadText: {
    color: Theme.colors.textSecondary,
    fontSize: 14,
  },
  receiptImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  paymentTypes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  paymentTypeCard: {
    flex: 1,
    minWidth: 100,
    alignItems: 'center',
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    backgroundColor: '#fff',
    gap: 8,
  },
  paymentTypeCardActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: '#fff7e6',
  },
  paymentTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
  paymentTypeTextActive: {
    color: Theme.colors.primary,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  saveButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});