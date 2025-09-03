import Header from '@/components/Header';
import Toast from '@/components/Toast';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useToast } from '@/hooks/useToast';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface BudgetHistory {
  id: string;
  order_code: string;
  client_name: string;
  client_whatsapp: string;
  delivery_date: string;
  delivery_time: string;
  total_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
  updated_at: string;
  client_snapshot: any;
  address_snapshot: any;
  creator?: {
    id: string;
    name: string;
    email: string;
  };
}

interface BudgetItem {
  id: string;
  product_snapshot: {
    name: string;
    type: string;
    attributes: any;
  };
  quantity: number;
  unit_price: number;
  total_price: number;
  attributes: any;
}

interface Payment {
  id: string;
  amount: number;
  payment_type: string;
  payment_date: string;
  user_id: string;
  created_at: string;
  users?: {
    id: string;
    name: string;
    email: string;
  };
}

interface Refund {
  id: string;
  amount: number;
  reason: string;
  refund_date: string;
  user_id: string;
  created_at: string;
  users?: {
    id: string;
    name: string;
    email: string;
  };
}

interface Cancellation {
  id: string;
  reason: string;
  cancelled_by: string;
  created_at: string;
  users?: {
    id: string;
    name: string;
    email: string;
  };
}

interface TimelineEvent {
  id: string;
  type: 'created' | 'paid' | 'refunded' | 'cancelled' | 'prepared' | 'delivered';
  title: string;
  description: string;
  date: string;
  user_name?: string;
  amount?: number;
  payment_type?: string;
  reason?: string;
}

export default function BudgetHistoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { toast, hideToast } = useToast();
  
  const [budget, setBudget] = useState<BudgetHistory | null>(null);
  const [budgetItems, setBudgetItems] = useState<BudgetItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (id) {
      loadBudgetHistory();
    }
  }, [id]);

  const loadBudgetHistory = async () => {
    try {
      setLoading(true);

      // Load budget details
      const { data: budgetData, error: budgetError } = await supabase
        .from('budgets_view')
        .select('*')
        .eq('budget_id', id)
        .single();

      if (budgetError) throw budgetError;

      // Load creator information separately
      const { data: creatorData } = await supabase
        .from('budgets')
        .select(`
          created_by,
          users!budgets_created_by_fkey (
            id,
            name,
            email
          )
        `)
        .eq('id', id)
        .single();

      if (budgetError) throw budgetError;
      
      // Ensure total_amount is a number and add creator info
      const processedBudgetData = {
        ...budgetData,
        total_amount: parseFloat(budgetData.total_value) || 0, // Corrigido: usar total_value da view
        creator: creatorData?.users || null
      };
      
      setBudget(processedBudgetData);

      // Load budget items
      const { data: itemsData, error: itemsError } = await supabase
        .from('budget_items')
        .select('*')
        .eq('budget_id', id);

      if (itemsError) throw itemsError;
      setBudgetItems(itemsData || []);

      // Load payments with user information
      const { data: paymentsData, error: paymentsError } = await supabase
        .from('payments')
        .select(`
          *,
          users!payments_user_id_fkey (
            id,
            name,
            email
          )
        `)
        .eq('budget_id', id)
        .order('created_at', { ascending: true });

      if (paymentsError) throw paymentsError;
      setPayments(paymentsData || []);

      // Load refunds with user information
      const { data: refundsData, error: refundsError } = await supabase
        .from('refunds')
        .select('*')
        .eq('budget_id', id)
        .order('created_at', { ascending: true });

      // Get user information for refunds separately
      if (refundsData && refundsData.length > 0) {
        const userIds = [...new Set(refundsData.map(refund => refund.user_id))];
        const { data: refundUsers } = await supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        // Map user data to refunds
        refundsData.forEach(refund => {
          const user = refundUsers?.find(u => u.id === refund.user_id);
          if (user) {
            refund.users = user;
          }
        });
      }

      if (refundsError) throw refundsError;

      // Load cancellations with user information
      const { data: cancellationsData, error: cancellationsError } = await supabase
        .from('budget_cancellations')
        .select('*')
        .eq('budget_id', id)
        .order('created_at', { ascending: true });

      // Get user information for cancellations separately
      if (cancellationsData && cancellationsData.length > 0) {
        const userIds = [...new Set(cancellationsData.map(cancellation => cancellation.cancelled_by))];
        const { data: cancellationUsers } = await supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);

        // Map user data to cancellations
        cancellationsData.forEach(cancellation => {
          const user = cancellationUsers?.find(u => u.id === cancellation.cancelled_by);
          if (user) {
            cancellation.users = user;
          }
        });
      }

      if (cancellationsError) throw cancellationsError;

      // Create timeline
      createTimeline(processedBudgetData, paymentsData || [], refundsData || [], cancellationsData || []);

    } catch (error) {
      console.error('Erro ao carregar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const createTimeline = (budgetData: BudgetHistory, paymentsData: Payment[], refundsData: Refund[], cancellationsData: Cancellation[]) => {
    const timelineEvents: TimelineEvent[] = [];

    // Event: Budget Created
    timelineEvents.push({
      id: 'created',
      type: 'created',
      title: 'Orçamento Criado',
      description: `Orçamento ${budgetData.order_code} criado`,
      date: budgetData.created_at,
      user_name: budgetData.creator?.name || 'Sistema',
    });

    // Event: Payment(s)
    paymentsData.forEach((payment, index) => {
      timelineEvents.push({
        id: `payment-${payment.id}`,
        type: 'paid',
        title: 'Pagamento Registrado',
        description: `Pagamento de ${formatCurrency(payment.amount)} via ${getPaymentTypeLabel(payment.payment_type)}`,
        date: payment.created_at,
        user_name: payment.users?.name || 'Usuário',
        amount: payment.amount,
        payment_type: payment.payment_type,
      });
    });

    // Event: Refund(s)
    refundsData.forEach((refund, index) => {
      timelineEvents.push({
        id: `refund-${refund.id}`,
        type: 'refunded',
        title: 'Estorno Processado',
        description: `Estorno de ${formatCurrency(refund.amount)} - ${refund.reason}`,
        date: refund.created_at,
        user_name: refund.users?.name || 'Usuário',
        amount: refund.amount,
        reason: refund.reason,
      });
    });

    // Event: Cancellation(s)
    cancellationsData.forEach((cancellation, index) => {
      timelineEvents.push({
        id: `cancellation-${cancellation.id}`,
        type: 'cancelled',
        title: 'Orçamento Cancelado',
        description: `Orçamento cancelado - ${cancellation.reason}`,
        date: cancellation.created_at,
        user_name: cancellation.users?.name || 'Usuário',
        reason: cancellation.reason,
      });
    });

    // TODO: Add preparation and delivery events when implemented

    setTimeline(timelineEvents.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getPaymentTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      'pix': 'PIX',
      'transferencia': 'Transferência',
      'cartao_credito': 'Cartão de Crédito',
      'influencer': 'Influencer',
      'cortesia': 'Cortesia',
    };
    return labels[type] || type;
  };

  const getTimelineIcon = (type: string) => {
    switch (type) {
      case 'created':
        return 'add-circle-outline';
      case 'paid':
        return 'card-outline';
      case 'refunded':
        return 'arrow-back-circle-outline';
      case 'cancelled':
        return 'close-circle-outline';
      case 'prepared':
        return 'restaurant-outline';
      case 'delivered':
        return 'checkmark-circle-outline';
      default:
        return 'ellipse-outline';
    }
  };

  const getTimelineColor = (type: string) => {
    switch (type) {
      case 'created':
        return Theme.colors.primary;
      case 'paid':
        return Theme.colors.success;
      case 'refunded':
        return '#DC2626';
      case 'cancelled':
        return '#DC2626';
      case 'prepared':
        return '#FF9500';
      case 'delivered':
        return Theme.colors.success;
      default:
        return Theme.colors.textSecondary;
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header 
          title="Histórico do Orçamento" 
          showBackButton 
          onBackPress={() => router.back()}
          showNotifications={false}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!budget) {
    return (
      <SafeAreaView style={styles.container}>
        <Header 
          title="Histórico do Orçamento" 
          showBackButton 
          onBackPress={() => router.back()}
          showNotifications={false}
        />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Orçamento não encontrado</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header 
        title="Histórico do Orçamento" 
        showBackButton 
        onBackPress={() => router.back()}
        showNotifications={false}
      />
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Budget Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informações do Orçamento</Text>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Código:</Text>
            <Text style={styles.infoValue}>{budget.order_code}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Cliente:</Text>
            <Text style={styles.infoValue}>{budget.client_name}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>WhatsApp:</Text>
            <Text style={styles.infoValue}>{budget.client_whatsapp}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Entrega:</Text>
            <Text style={styles.infoValue}>
              {new Date(budget.delivery_date).toLocaleDateString('pt-BR')} às {budget.delivery_time}
            </Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Valor Total:</Text>
            <Text style={[styles.infoValue, styles.totalValue]}>
              {formatCurrency(budget.total_amount)}
            </Text>
          </View>
        </View>

        {/* Products */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Produtos</Text>
          
          {budgetItems.map((item, index) => (
            <View key={item.id} style={styles.productItem}>
              <View style={styles.productHeader}>
                <Text style={styles.productName}>{item.product_snapshot.name}</Text>
                <Text style={styles.productPrice}>{formatCurrency(item.total_price)}</Text>
              </View>
              
              <View style={styles.productDetails}>
                <Text style={styles.productDetail}>
                  Quantidade: {item.quantity} {item.product_snapshot.type}
                </Text>
                <Text style={styles.productDetail}>
                  Preço unitário: {formatCurrency(item.unit_price)}
                </Text>
              </View>
              
              {item.attributes?.weight && (
                <Text style={styles.productDetail}>
                  Peso: {item.attributes.weight}kg
                </Text>
              )}
            </View>
          ))}
        </View>

        {/* Timeline */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Timeline</Text>
          
          {timeline.map((event, index) => (
            <View key={event.id} style={styles.timelineItem}>
              <View style={styles.timelineIconContainer}>
                <Ionicons 
                  name={getTimelineIcon(event.type) as any} 
                  size={20} 
                  color={getTimelineColor(event.type)} 
                />
              </View>
              
              <View style={styles.timelineContent}>
                <Text style={styles.timelineTitle}>{event.title}</Text>
                <Text style={styles.timelineDescription}>{event.description}</Text>
                {event.user_name && (
                  <Text style={styles.timelineUser}>por {event.user_name}</Text>
                )}
                <Text style={styles.timelineDate}>{formatDate(event.date)}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <Toast
        visible={toast.visible}
        message={toast.message}
        type={toast.type}
        onHide={hideToast}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    color: Theme.colors.textSecondary,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.text,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    color: Theme.colors.text,
    fontWeight: '600',
  },
  totalValue: {
    fontSize: 16,
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  productItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    flex: 1,
  },
  productPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  productDetails: {
    marginBottom: 4,
  },
  productDetail: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  timelineContent: {
    flex: 1,
  },
  timelineTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  timelineDescription: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  timelineUser: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontStyle: 'italic',
    marginBottom: 2,
  },
  timelineDate: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
  },
});
