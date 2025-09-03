import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useToast } from '@/hooks/useToast';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Modal,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { Calendar, Input } from './ui';

interface RefundModalProps {
  visible: boolean;
  budgetId: string | null;
  budgetAmount: number;
  onClose: () => void;
  onRefundProcessed: () => void;
}

export default function RefundModal({ 
  visible, 
  budgetId, 
  budgetAmount, 
  onClose, 
  onRefundProcessed 
}: RefundModalProps) {
  const { showSuccess, showError } = useToast();
  const [loading, setLoading] = useState(false);
  
  // Form states
  const [refundDate, setRefundDate] = useState(new Date());
  const [reason, setReason] = useState('');
  const [showCalendar, setShowCalendar] = useState(false);

  useEffect(() => {
    if (visible) {
      // Reset form when modal opens
      setRefundDate(new Date());
      setReason('');
    }
  }, [visible]);

  const processRefund = async () => {
    if (!budgetId) return;

    if (!refundDate || !reason.trim()) {
      showError('Preencha todos os campos obrigatórios');
      return;
    }

    const refundDateString = refundDate.toISOString().split('T')[0];

    setLoading(true);
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Usuário não autenticado');

      // Create refund record
      const { error: refundError } = await supabase
        .from('refunds')
        .insert({
          budget_id: budgetId,
          user_id: user.id,
          refund_date: refundDateString,
          amount: budgetAmount,
          reason: reason.trim(),
        });

      if (refundError) throw refundError;

      // Update budget payment status and amount
      const { error: budgetError } = await supabase
        .from('budgets')
        .update({ 
          payment_status: 'pendente',
          paid_amount: 0
        })
        .eq('id', budgetId);

      if (budgetError) throw budgetError;

      showSuccess('Estorno processado com sucesso!');
      onRefundProcessed();
      onClose();
    } catch (error) {
      console.error('Erro ao processar estorno:', error);
      showError('Erro ao processar estorno. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Processar Estorno</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={Theme.colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Valor do Estorno */}
          <View style={styles.section}>
            <Text style={styles.label}>Valor do Estorno</Text>
            <View style={styles.amountContainer}>
              <Text style={styles.amountText}>
                {new Intl.NumberFormat('pt-BR', { 
                  style: 'currency', 
                  currency: 'BRL' 
                }).format(budgetAmount)}
              </Text>
            </View>
          </View>

          {/* Data do Estorno */}
          <View style={styles.section}>
            <Text style={styles.label}>Data do Estorno *</Text>
            <TouchableOpacity 
              style={styles.dateInput}
              onPress={() => setShowCalendar(true)}
            >
              <Text style={styles.dateText}>
                {refundDate.toLocaleDateString('pt-BR')}
              </Text>
              <Ionicons name="calendar-outline" size={20} color={Theme.colors.primary} />
            </TouchableOpacity>
          </View>

          {/* Motivo do Estorno */}
          <View style={styles.section}>
            <Input
              label="Motivo do Estorno *"
              value={reason}
              onChangeText={setReason}
              multiline
              numberOfLines={4}
              placeholder="Descreva o motivo do estorno..."
              textAlignVertical="top"
            />
          </View>

          {/* Aviso */}
          <View style={styles.warningContainer}>
            <Ionicons name="warning-outline" size={24} color="#F59E0B" />
            <Text style={styles.warningText}>
              Esta ação irá reverter o status do orçamento para "Pendente" e zerar o valor pago.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.cancelButton} onPress={onClose}>
            <Text style={styles.cancelButtonText}>Cancelar</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.confirmButton, loading && styles.confirmButtonDisabled]} 
            onPress={processRefund}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.confirmButtonText}>Processar Estorno</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Calendário */}
      <Calendar
        selectedDate={refundDate}
        onDateSelect={(date) => {
          setRefundDate(date);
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 8,
  },
  amountContainer: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  amountText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#F59E0B',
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
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#F59E0B',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 14,
    color: '#F59E0B',
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    backgroundColor: Theme.colors.background,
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
  confirmButton: {
    flex: 2,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
  },
  confirmButtonDisabled: {
    opacity: 0.5,
  },
  confirmButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});
