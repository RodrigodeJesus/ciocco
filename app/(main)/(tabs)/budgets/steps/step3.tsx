import ClientInfoHeader from '@/components/ClientInfoHeader';
import Header from '@/components/Header';
import ProgressSteps from '@/components/ProgressSteps';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useQuotation } from '@/contexts/QuotationContext';
import { BudgetItemDraft, ClientAddress } from '@/types';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    ScrollView,
    Share,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function Step3Screen() {
  const router = useRouter();
  const {
    quotation,
    setDiscount,
    setDeliveryFee,
    setNotes,
    previousStep,
    getSubtotal,
    getTotalDiscount,
    getTotalDeliveryFee,
    getTotal,
    clearQuotation,
    removeItem,
    canProceedToStep
  } = useQuotation();

  const [discountInput, setDiscountInput] = useState('0');
  const [deliveryFeeInput, setDeliveryFeeInput] = useState('0');
  const [notesInput, setNotesInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [sharingLoading, setSharingLoading] = useState(false);
  const [printingLoading, setPrintingLoading] = useState(false);
  
  // Verificar se pode acessar este passo
  useEffect(() => {
    if (!canProceedToStep(3)) {
      Alert.alert(
        'Informações incompletas',
        'É necessário selecionar um cliente e adicionar produtos ao orçamento antes de prosseguir.',
        [{ text: 'Voltar', onPress: () => router.replace('/(main)/(tabs)/budgets/steps/step2') }]
      );
    }
  }, []);

  useEffect(() => {
    setDiscountInput(quotation.discount.toString());
    setDeliveryFeeInput(quotation.deliveryFee.toString());
    setNotesInput(quotation.notes || '');
  }, [quotation]);

  const handleDiscountChange = (value: string) => {
    setDiscountInput(value);
    const numValue = parseFloat(value.replace(',', '.')) || 0;
    setDiscount(numValue);
  };

  const handleDeliveryFeeChange = (value: string) => {
    setDeliveryFeeInput(value);
    const numValue = parseFloat(value.replace(',', '.')) || 0;
    setDeliveryFee(numValue);
  };

  const handleNotesChange = (value: string) => {
    setNotesInput(value);
    setNotes(value);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const handleSaveQuotation = async () => {
    if (!quotation.client || !quotation.selectedAddressId || quotation.items.length === 0) {
      Alert.alert(
        'Dados incompletos',
        'É necessário selecionar um cliente, um endereço e adicionar produtos ao orçamento.',
        [{ text: 'OK' }]
      );
      return;
    }

    setSaving(true);
    try {
      // Salvar orçamento
      const { data: budget, error: budgetError } = await supabase
        .from('budgets')
        .insert([{
          client_id: quotation.client.id,
          total_amount: getTotal(),
          discount: getTotalDiscount(),
          delivery_fee: getTotalDeliveryFee(),
          notes: quotation.notes,
          status: 'pendente'
        }])
        .select('*')
        .single();

      if (budgetError) throw budgetError;

      // Salvar itens do orçamento
      const budgetItems = quotation.items.map(item => ({
        budget_id: budget.id,
        product_id: item.product.id,
        quantity: item.quantity,
        unit_price: item.unitPrice,
        total_price: item.totalPrice,
        attributes: item.attributes || {}
      }));

      const { error: itemsError } = await supabase
        .from('budget_items')
        .insert(budgetItems);

      if (itemsError) throw itemsError;

      Alert.alert(
        'Sucesso',
        'Orçamento salvo com sucesso!',
        [{ 
          text: 'OK', 
          onPress: () => {
            clearQuotation();
            router.replace('/(main)/(tabs)/budgets');
          }
        }]
      );

    } catch (error) {
      console.error('Erro ao salvar orçamento:', error);
      Alert.alert('Erro', 'Não foi possível salvar o orçamento. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  const generateHTMLContent = () => {
    const client = quotation.client!;
    const itemsHTML = quotation.items.map(item => `
      <tr>
        <td style="padding: 8px; border-bottom: 1px solid #eee;">${item.product.name}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.unitPrice)}</td>
        <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${formatCurrency(item.totalPrice)}</td>
      </tr>
    `).join('');

    return `
      <html>
        <head>
          <meta charset="utf-8">
          <title>Orçamento - Cioccoletti</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .client-info { margin-bottom: 20px; }
            .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
            .items-table th { background-color: #f5f5f5; padding: 12px; text-align: left; border-bottom: 2px solid #ddd; }
            .totals { margin-top: 20px; }
            .total-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
            .final-total { font-weight: bold; font-size: 18px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Cioccoletti</h1>
            <h2>Orçamento</h2>
            <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
          </div>
          
          <div class="client-info">
            <h3>Cliente:</h3>
            <p><strong>${client.name}</strong></p>
            <p>${client.whatsapp || ''}</p>
          </div>
          
          <table class="items-table">
            <thead>
              <tr>
                <th>Produto</th>
                <th style="text-align: center;">Qtd.</th>
                <th style="text-align: right;">Valor Unit.</th>
                <th style="text-align: right;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHTML}
            </tbody>
          </table>
          
          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>${formatCurrency(getSubtotal())}</span>
            </div>
            ${getTotalDiscount() > 0 ? `
              <div class="total-row">
                <span>Desconto:</span>
                <span>- ${formatCurrency(getTotalDiscount())}</span>
              </div>
            ` : ''}
            ${getTotalDeliveryFee() > 0 ? `
              <div class="total-row">
                <span>Taxa de Entrega:</span>
                <span>+ ${formatCurrency(getTotalDeliveryFee())}</span>
              </div>
            ` : ''}
            <div class="total-row final-total">
              <span>Total:</span>
              <span>${formatCurrency(getTotal())}</span>
            </div>
          </div>
          
          ${quotation.notes ? `
            <div style="margin-top: 30px;">
              <h3>Observações:</h3>
              <p>${quotation.notes}</p>
            </div>
          ` : ''}
        </body>
      </html>
    `;
  };

  const handleShare = async () => {
    if (quotation.items.length === 0) {
      Alert.alert('Aviso', 'Adicione produtos ao orçamento antes de compartilhar.');
      return;
    }
    
    setSharingLoading(true);
    try {
      const client = quotation.client!;
      const message = `
*Orçamento - Cioccoletti*

*Cliente:* ${client.name}
*Data:* ${new Date().toLocaleDateString('pt-BR')}

*Produtos:*
${quotation.items.map(item => 
  `• ${item.product.name} - ${item.quantity} un - ${formatCurrency(item.totalPrice)}`
).join('\n')}

*Subtotal:* ${formatCurrency(getSubtotal())}
${getTotalDiscount() > 0 ? `*Desconto:* -${formatCurrency(getTotalDiscount())}\n` : ''}
${getTotalDeliveryFee() > 0 ? `*Taxa de Entrega:* +${formatCurrency(getTotalDeliveryFee())}\n` : ''}
*TOTAL: ${formatCurrency(getTotal())}*

${quotation.notes ? `\n*Observações:*\n${quotation.notes}` : ''}
      `;

      await Share.share({
        message: message.trim(),
        title: 'Orçamento Cioccoletti'
      });
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      Alert.alert('Erro', 'Não foi possível compartilhar o orçamento. Tente novamente.');
    } finally {
      setSharingLoading(false);
    }
  };

  const handlePrint = async () => {
    if (quotation.items.length === 0) {
      Alert.alert('Aviso', 'Adicione produtos ao orçamento antes de imprimir.');
      return;
    }
    
    setPrintingLoading(true);
    try {
      const html = generateHTMLContent();
      await Print.printAsync({
        html,
        printerUrl: undefined, // Para impressora Bluetooth, implementar descoberta
      });
    } catch (error) {
      console.error('Erro ao imprimir:', error);
      Alert.alert('Erro', 'Não foi possível imprimir o orçamento. Tente novamente.');
    } finally {
      setPrintingLoading(false);
    }
  };

  const progressSteps = [
    { title: 'Cliente', subtitle: 'Concluído', icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap },
    { title: 'Produtos', subtitle: 'Concluído', icon: 'checkmark-circle' as keyof typeof Ionicons.glyphMap },
    { title: 'Resumo', subtitle: 'Finalização', icon: 'document-text' as keyof typeof Ionicons.glyphMap },
  ];

  const progressComponent = (
    <View style={{ flex: 1 }}>
      <ProgressSteps current={3} steps={progressSteps} />
    </View>
  );

  // Buscar o endereço selecionado
  const [selectedAddress, setSelectedAddress] = useState<ClientAddress | null>(null);

  useEffect(() => {
    if (!quotation.client || !quotation.selectedAddressId) {
      setSelectedAddress(null);
      return;
    }

    const loadSelectedAddress = async () => {
      try {
        const { data, error } = await supabase
          .from('client_addresses')
          .select('*')
          .eq('id', quotation.selectedAddressId)
          .single();

        if (error) throw error;
        setSelectedAddress(data as ClientAddress);
      } catch (error) {
        console.error('Erro ao carregar endereço:', error);
        setSelectedAddress(null);
      }
    };

    loadSelectedAddress();
  }, [quotation.client, quotation.selectedAddressId]);

  const renderClientInfo = () => {
    if (!quotation.client) return null;
    
    return (
      <View style={styles.clientInfoSection}>
        <ClientInfoHeader client={quotation.client} address={selectedAddress} />
      </View>
    );
  };

  const renderProductItem = ({ item, index }: { item: BudgetItemDraft; index: number }) => (
    <View style={styles.productItem}>
      <View style={styles.productHeader}>
        <Text style={styles.productName} numberOfLines={2}>{item.product.name}</Text>
        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => removeItem(index)}
        >
          <Ionicons name="trash-outline" size={18} color="#ff4444" />
        </TouchableOpacity>
      </View>
      
      <View style={styles.productDetails}>
        <Text style={styles.productQuantity}>
          Qtd: {item.quantity} {item.product.type === 'kg' ? 'kg' : 'un'}
        </Text>
        <Text style={styles.productPrice}>
          {formatCurrency(item.unitPrice)} × {item.quantity}
        </Text>
      </View>
      
      <View style={styles.productTotal}>
        <Text style={styles.productTotalText}>{formatCurrency(item.totalPrice)}</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        titleComponent={progressComponent}
        showBackButton 
        onBackPress={() => router.back()}
        showNotifications={false}
      />
      
      {renderClientInfo()}
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Lista de Produtos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Produtos Selecionados</Text>
          
          <FlatList
            data={quotation.items}
            keyExtractor={(_, index) => index.toString()}
            renderItem={renderProductItem}
            scrollEnabled={false}
            ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          />
        </View>

        {/* Campos de Entrada */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ajustes</Text>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Desconto</Text>
            <View style={styles.currencyInputContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.currencyInput}
                value={discountInput}
                onChangeText={handleDiscountChange}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={Theme.colors.textSecondary}
              />
            </View>
          </View>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Taxa de Entrega</Text>
            <View style={styles.currencyInputContainer}>
              <Text style={styles.currencySymbol}>R$</Text>
              <TextInput
                style={styles.currencyInput}
                value={deliveryFeeInput}
                onChangeText={handleDeliveryFeeChange}
                keyboardType="decimal-pad"
                placeholder="0,00"
                placeholderTextColor={Theme.colors.textSecondary}
              />
            </View>
          </View>
          
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Observações</Text>
            <TextInput
              style={styles.textAreaInput}
              value={notesInput}
              onChangeText={handleNotesChange}
              multiline
              numberOfLines={3}
              placeholder="Observações sobre o orçamento (opcional)"
              placeholderTextColor={Theme.colors.textSecondary}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Totais */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumo</Text>
          
          <View style={styles.totalsCard}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Subtotal:</Text>
              <Text style={styles.totalValue}>{formatCurrency(getSubtotal())}</Text>
            </View>
            
            {getTotalDiscount() > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Desconto:</Text>
                <Text style={[styles.totalValue, styles.discountValue]}>
                  - {formatCurrency(getTotalDiscount())}
                </Text>
              </View>
            )}
            
            {getTotalDeliveryFee() > 0 && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Taxa de Entrega:</Text>
                <Text style={styles.totalValue}>+ {formatCurrency(getTotalDeliveryFee())}</Text>
              </View>
            )}
            
            <View style={[styles.totalRow, styles.finalTotalRow]}>
              <Text style={styles.finalTotalLabel}>Total:</Text>
              <Text style={styles.finalTotalValue}>{formatCurrency(getTotal())}</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Footer com Ações */}
      <View style={styles.footer}>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={handleShare}
            disabled={sharingLoading}
          >
            {sharingLoading ? (
              <ActivityIndicator color={Theme.colors.primary} size="small" />
            ) : (
              <Ionicons name="share-outline" size={20} color={Theme.colors.primary} />
            )}
            <Text style={styles.secondaryButtonText}>
              {sharingLoading ? 'Compartilhando...' : 'Compartilhar'}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.secondaryButton} 
            onPress={handlePrint}
            disabled={printingLoading}
          >
            {printingLoading ? (
              <ActivityIndicator color={Theme.colors.primary} size="small" />
            ) : (
              <Ionicons name="print-outline" size={20} color={Theme.colors.primary} />
            )}
            <Text style={styles.secondaryButtonText}>
              {printingLoading ? 'Imprimindo...' : 'Imprimir'}
            </Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.navigationButtons}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => {
              previousStep();
              router.back();
            }}
            disabled={saving}
          >
            <Ionicons name="arrow-back" size={20} color={Theme.colors.primary} />
            <Text style={styles.backButtonText}>Voltar</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSaveQuotation}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark" size={20} color="#fff" />
                <Text style={styles.saveButtonText}>Salvar Orçamento</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Removendo o Toast pois estamos usando Alert */}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.background },
  clientInfoSection: {
    backgroundColor: Theme.colors.primary,
    paddingBottom: 8,
  },
  
  clientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  clientAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  clientAvatarText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  clientDetails: { flex: 1 },
  clientName: { fontSize: 16, fontWeight: '600', color: Theme.colors.text },
  clientAddress: { fontSize: 14, color: Theme.colors.textSecondary, marginTop: 2 },
  
  content: { flex: 1 },
  section: { padding: 20, backgroundColor: '#fff', marginBottom: 8 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: Theme.colors.text, marginBottom: 16 },
  
  productItem: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  productName: { flex: 1, fontSize: 16, fontWeight: '600', color: Theme.colors.text },
  removeButton: { marginLeft: 12, padding: 4 },
  productDetails: { marginBottom: 8 },
  productQuantity: { fontSize: 14, color: Theme.colors.textSecondary },
  productPrice: { fontSize: 14, color: Theme.colors.textSecondary, marginTop: 2 },
  productTotal: { alignItems: 'flex-end' },
  productTotalText: { fontSize: 16, fontWeight: '700', color: Theme.colors.primary },
  
  inputRow: { marginBottom: 20 },
  inputLabel: { fontSize: 16, fontWeight: '600', color: Theme.colors.text, marginBottom: 8 },
  currencyInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingHorizontal: 16,
  },
  currencySymbol: { fontSize: 16, color: Theme.colors.textSecondary, marginRight: 8 },
  currencyInput: { flex: 1, fontSize: 16, color: Theme.colors.text, paddingVertical: 12 },
  textAreaInput: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    fontSize: 16,
    color: Theme.colors.text,
    minHeight: 80,
  },
  
  totalsCard: {
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 12,
    padding: 20,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  totalLabel: { fontSize: 16, color: Theme.colors.text },
  totalValue: { fontSize: 16, fontWeight: '600', color: Theme.colors.text },
  discountValue: { color: '#ff4444' },
  finalTotalRow: {
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 16,
    marginTop: 8,
    marginBottom: 0,
  },
  finalTotalLabel: { fontSize: 18, fontWeight: '700', color: Theme.colors.text },
  finalTotalValue: { fontSize: 20, fontWeight: '800', color: Theme.colors.primary },
  
  footer: {
    backgroundColor: '#fff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    gap: 8,
  },
  secondaryButtonText: { fontSize: 14, fontWeight: '600', color: Theme.colors.primary },
  
  navigationButtons: { flexDirection: 'row', gap: 12 },
  backButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
    gap: 8,
  },
  backButtonText: { fontSize: 16, fontWeight: '600', color: Theme.colors.primary },
  saveButton: {
    flex: 2,
    backgroundColor: Theme.colors.primary,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveButtonDisabled: { backgroundColor: Theme.colors.backgroundSecondary },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});