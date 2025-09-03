import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  SafeAreaView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';


import Header from '@/components/Header';
import PaymentModal from '@/components/PaymentModal';
import RefundModal from '@/components/RefundModal';
import SideMenu from '@/components/SideMenu';
import Toast from '@/components/Toast';
import { Badge, Calendar, Card, CardContent } from '@/components/ui';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useNotifications } from '@/hooks/useNotifications';
import { formatCurrency, formatPhone } from '@/utils/formatters';

interface Budget {
  id: string;
  order_code: string;
  total_value: number;
  status: 'pending' | 'paid' | 'expired';
  payment_status: string;
  created_at: string;
  delivery_date?: string;
  delivery_time?: string;
  client_name: string;
  client_whatsapp: string;
  creator_name?: string;
  client_address?: string;
  client_id: string;
}

export default function BudgetsScreen() {
  const router = useRouter();
  const { count: notificationsCount } = useNotifications();
  
  // UI state
  const [sideMenuVisible, setSideMenuVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  
  // Data state
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [filteredBudgets, setFilteredBudgets] = useState<Budget[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  
  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchFocused, setSearchFocused] = useState(false);
  
  // Date filter state
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [endDate, setEndDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() + 30);
    date.setHours(0, 0, 0, 0);
    return date;
  });
  const [showStartCalendar, setShowStartCalendar] = useState(false);
  const [showEndCalendar, setShowEndCalendar] = useState(false);
  
  // Sort state
  const [sortField, setSortField] = useState('created_at');
  const [sortDirection, setSortDirection] = useState('desc');
  
  // Payment modal state
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);
  const [selectedBudgetId, setSelectedBudgetId] = useState<string | null>(null);
  const [selectedBudgetValue, setSelectedBudgetValue] = useState(0);
  
  // Action modal state
  const [actionModalVisible, setActionModalVisible] = useState(false);
  const [selectedBudget, setSelectedBudget] = useState<Budget | null>(null);
  
  // Refund modal state
  const [refundModalVisible, setRefundModalVisible] = useState(false);
  
  // Toast state
  const [toast, setToast] = useState<{ visible: boolean; message: string; type: 'success' | 'error' }>({ 
    visible: false, 
    message: '', 
    type: 'success' 
  });
  
  const ITEMS_PER_PAGE = 10;

  // Recarrega ao voltar para a tela
  useFocusEffect(
    useCallback(() => {
      // Resetar datas para valores padrão
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      setStartDate(today);
      
      const endDate = new Date();
      endDate.setDate(endDate.getDate() + 30);
      endDate.setHours(0, 0, 0, 0);
      setEndDate(endDate);
      
      setPage(0);
      setHasMore(true);
      setBudgets([]);
      setFilteredBudgets([]);
      setLoading(true);
      loadBudgets(false);
    }, [])
  );

  // Filtra orçamentos quando a pesquisa ou filtros mudam
  useEffect(() => {
    filterBudgets();
  }, [searchQuery, statusFilter]);

  // Filtra orçamentos quando os dados são carregados
  useEffect(() => {
    filterBudgets();
  }, [budgets]);

  const loadBudgets = async (loadMore = false, customStartDate?: Date, customEndDate?: Date) => {
    try {
      if (loadMore) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const currentPage = loadMore ? page + 1 : 0;
      const from = currentPage * ITEMS_PER_PAGE;
      const to = from + ITEMS_PER_PAGE - 1;

      // Usar datas customizadas se fornecidas, senão usar as do estado
      const queryStartDate = customStartDate || startDate;
      const queryEndDate = customEndDate || endDate;

      let query = supabase
        .from('budgets_view')
        .select('*', { count: 'exact' })
        .gte('delivery_date', queryStartDate.toISOString().split('T')[0])
        .lte('delivery_date', queryEndDate.toISOString().split('T')[0])
        .order('delivery_date', { ascending: false })
        .range(from, to);

      const { data, error, count } = await query;

      if (error) {
        console.error('Error loading budgets:', error);
        showError('Erro ao carregar orçamentos');
        return;
      }

      console.log('Budgets data loaded:', data);
      console.log('Count:', count);

      // Formata os dados da view
      const formattedData = (data || []).map(item => ({
        id: item.budget_id,
        order_code: item.order_code || `#${item.budget_id}`,
        total_value: item.total_value || 0,
        status: item.status || 'pending',
        payment_status: item.payment_status || 'Pendente',
        created_at: item.created_at,
        delivery_date: item.delivery_date,
        delivery_time: item.delivery_time,
        client_name: item.client_name || 'Cliente não encontrado',
        client_whatsapp: item.client_whatsapp || '',
        client_address: item.client_address || 'Endereço não informado',
        client_id: item.client_id || '',
        creator_name: item.creator_name || null,
      }));

      if (loadMore) {
        setBudgets(prev => [...prev, ...formattedData]);
        setPage(currentPage + 1);
      } else {
        setBudgets(formattedData);
        setPage(1);
      }

      setTotalCount(count || 0);
      setHasMore(formattedData.length === ITEMS_PER_PAGE);
    } catch (error) {
      console.error('Error in loadBudgets:', error);
      showError('Erro ao carregar orçamentos');
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  };

  const filterBudgets = () => {
    if (!searchQuery.trim() && statusFilter === 'all') {
      setFilteredBudgets(budgets);
      return;
    }

    let filtered = [...budgets];

    // Aplica filtro de pesquisa
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      filtered = filtered.filter(item => {
        const orderCode = item.order_code.toLowerCase();
        const clientName = item.client_name.toLowerCase();
        const clientWhatsapp = item.client_whatsapp.toLowerCase();
        
        return (
          orderCode.includes(query) ||
          clientName.includes(query) ||
          clientWhatsapp.includes(query)
        );
      });
    }

    // Aplica filtro de status (usando payment_status)
    if (statusFilter !== 'all') {
      filtered = filtered.filter(item => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const deliveryDate = item.delivery_date ? new Date(item.delivery_date) : null;
        const normalizedStatus = item.payment_status?.toLowerCase() || '';
        const isExpired = normalizedStatus === 'pendente' && deliveryDate && deliveryDate < today;
        
        if (statusFilter === 'pending') {
          return normalizedStatus === 'pendente' && !isExpired;
        } else if (statusFilter === 'paid') {
          return normalizedStatus === 'pago';
        } else if (statusFilter === 'expired') {
          return isExpired;
        } else if (statusFilter === 'cancelled') {
          return item.status === 'rejeitado';
        }
        return true;
      });
    }

    setFilteredBudgets(filtered);
  };

  const handleLoadMore = () => {
    if (hasMore && !loadingMore) {
      loadBudgets(true);
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    loadBudgets(false);
  };

  const refreshList = () => {
    setRefreshing(true);
    // Forçar recarregamento com as datas atuais
    setTimeout(() => {
      loadBudgets(false);
    }, 50);
  };

  const handleBudgetPress = (budget: Budget) => {
    router.push(`/(tabs)/budgets/${budget.id}` as any);
  };

  const handleAddBudget = () => {
    router.push('/(main)/(tabs)/budgets/steps/step1' as any);
  };

  const handleEditBudget = () => {
    if (selectedBudget) {
      setActionModalVisible(false);
      // TODO: Implementar navegação para edição
      console.log('Editar orçamento:', selectedBudget.id);
    }
  };

  const handleViewHistory = () => {
    if (selectedBudget) {
      setActionModalVisible(false);
      router.push(`/(main)/(tabs)/budgets/${selectedBudget.id}/history` as any);
    }
  };

  const handlePayBudget = () => {
    if (selectedBudget) {
      setActionModalVisible(false);
      setSelectedBudgetId(selectedBudget.id);
      setSelectedBudgetValue(selectedBudget.total_value);
      setPaymentModalVisible(true);
    }
  };

    const handleRefundBudget = () => {
    if (selectedBudget) {
      setActionModalVisible(false);
      setRefundModalVisible(true);
    }
  };

  const handleCancelBudget = async () => {
    if (selectedBudget) {
      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          showError('Usuário não autenticado');
          return;
        }

        // Check if budget is already cancelled
        if (selectedBudget.status === 'rejeitado') {
          showError('Orçamento já está cancelado');
          return;
        }

        // Start transaction-like operations
        const updates: any[] = [];

        // 1. Update budget status to 'rejeitado'
        updates.push(
          supabase
            .from('budgets')
            .update({ status: 'rejeitado' })
            .eq('id', selectedBudget.id)
        );

        // 2. Create cancellation record
        updates.push(
          supabase
            .from('budget_cancellations')
            .insert({
              budget_id: selectedBudget.id,
              cancelled_by: user.id,
              reason: 'Cancelado pelo usuário'
            })
        );

        // 3. If budget was paid, create client credit
        if (selectedBudget.payment_status?.toLowerCase() === 'pago') {
          updates.push(
            supabase
              .from('client_credits')
              .insert({
                client_id: selectedBudget.client_id,
                budget_id: selectedBudget.id,
                amount: selectedBudget.total_value,
                reason: `Crédito por cancelamento do orçamento ${selectedBudget.order_code}`,
                created_by: user.id
              })
          );
        }

        // Execute all updates
        const results = await Promise.all(updates);
        
        // Check for errors
        for (const result of results) {
          if (result.error) {
            throw result.error;
          }
        }
        
        setActionModalVisible(false);
        showSuccess('Orçamento cancelado com sucesso!');
        loadBudgets(false);
      } catch (error) {
        console.error('Error in handleCancelBudget:', error);
        showError('Erro ao cancelar orçamento');
      }
    }
  };

  const handlePaymentSuccess = () => {
    setPaymentModalVisible(false);
    showSuccess('Pagamento registrado com sucesso!');
    loadBudgets(false);
  };

  const handleRefundSuccess = () => {
    setRefundModalVisible(false);
    showSuccess('Estorno processado com sucesso!');
    loadBudgets(false);
  };

  const showSuccess = (message: string) => {
    setToast({ visible: true, message, type: 'success' });
  };

  const showError = (message: string) => {
    setToast({ visible: true, message, type: 'error' });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  const getStatusInfo = (status: string) => {
    const statusConfig = {
      pending: { label: 'Pendente', color: '#FF9800', bgColor: '#FFF4DE' },
      paid: { label: 'Pago', color: '#4CAF50', bgColor: '#E0F8E9' },
      expired: { label: 'Expirado', color: '#F44336', bgColor: '#FFE9E9' },
    };
    return statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
  };

  const getPaymentStatusInfo = (paymentStatus: string, deliveryDate?: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Normalizar o status para minúsculas para comparação
    const normalizedStatus = paymentStatus?.toLowerCase() || '';
    
    // Verificar se está expirado (pendente + data passada)
    const isExpired = normalizedStatus === 'pendente' && deliveryDate && new Date(deliveryDate) < today;
    
    const paymentConfig = {
      'pendente': { 
        label: isExpired ? 'Expirado' : 'Pendente', 
        color: isExpired ? '#DC2626' : '#FF9800', 
        bgColor: isExpired ? '#FEE2E2' : '#FFF4DE' 
      },
      'pago': { label: 'Pago', color: '#10B981', bgColor: '#D1FAE5' },
      'parcial': { label: 'Parcial', color: '#2563EB', bgColor: '#DBEAFE' },
      'cancelado': { label: 'Cancelado', color: '#F44336', bgColor: '#FFE9E9' },
    };
    return paymentConfig[normalizedStatus as keyof typeof paymentConfig] || paymentConfig['pendente'];
  };

  const formatDeliveryDate = (dateString: string | undefined, timeString?: string) => {
    if (!dateString) return 'Não definida';
    
    // Parse da data no formato YYYY-MM-DD
    const [year, month, day] = dateString.split('-');
    const formattedDate = `${day}/${month}/${year}`;
    
    return timeString ? `${formattedDate} às ${timeString}` : formattedDate;
  };

  const renderBudgetCard = ({ item }: { item: Budget }) => {
    const statusInfo = getStatusInfo(item.status);
    const paymentStatusInfo = getPaymentStatusInfo(item.payment_status, item.delivery_date);
    
    return (
      <Card style={styles.budgetCard}>
        <CardContent>
          {/* Header com Order Code, Payment Status e Menu */}
          <View style={styles.budgetHeader}>
            <Text style={styles.orderCode}>{item.order_code}</Text>
            <View style={styles.headerRight}>
              {/* Mostrar payment status apenas se não estiver cancelado */}
              {item.status !== 'rejeitado' && (
                <Badge 
                  variant="secondary" 
                  style={[styles.paymentStatusBadge, { backgroundColor: paymentStatusInfo.bgColor }]}
                >
                  <Text style={[styles.paymentStatusText, { color: paymentStatusInfo.color }]}>
                    {paymentStatusInfo.label}
                  </Text>
                </Badge>
              )}
              
              {/* Tag Cancelado */}
              {item.status === 'rejeitado' && (
                <Badge 
                  variant="secondary" 
                  style={[styles.paymentStatusBadge, { backgroundColor: '#FFE9E9' }]}
                >
                  <Text style={[styles.paymentStatusText, { color: '#DC2626' }]}>
                    Cancelado
                  </Text>
                </Badge>
              )}
              
      <TouchableOpacity 
                style={styles.menuButton}
                onPress={() => {
                  setSelectedBudget(item);
                  setActionModalVisible(true);
                }}
              >
                <Ionicons name="ellipsis-vertical" size={20} color={Theme.colors.textSecondary} />
              </TouchableOpacity>
          </View>
        </View>
        
          {/* Nome do Cliente */}
          <Text style={styles.clientName}>{item.client_name}</Text>
          
          {/* Telefone */}
          {item.client_whatsapp && (
            <Text style={styles.clientWhatsapp}>{formatPhone(item.client_whatsapp)}</Text>
          )}
          
          {/* Endereço */}
          <Text style={styles.clientAddress}>{item.client_address}</Text>
          
          {/* Data/Hora da Entrega e Valor Total */}
          <View style={styles.budgetFooter}>
            <View style={styles.deliveryInfo}>
              <Text style={styles.deliveryLabel}>Entrega:</Text>
              <Text style={styles.deliveryDate}>
                {formatDeliveryDate(item.delivery_date, item.delivery_time)}
              </Text>
            </View>
            <Text style={styles.budgetValue}>
              {formatCurrency(item.total_value)}
          </Text>
          </View>
          
          {/* Nome do Criador */}
          {item.creator_name && (
            <Text style={styles.creatorName}>Criado por: {item.creator_name}</Text>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingFooter}>
        <ActivityIndicator size="small" color={Theme.colors.primary} />
        <Text style={styles.loadingText}>Carregando mais orçamentos...</Text>
        </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="receipt-outline" size={64} color={Theme.colors.textSecondary} />
      <Text style={styles.emptyTitle}>Nenhum orçamento encontrado</Text>
      <Text style={styles.emptySubtitle}>
        {searchQuery || statusFilter !== 'all' 
          ? 'Tente ajustar seus filtros de pesquisa' 
          : 'Comece criando seu primeiro orçamento'
        }
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header
          title="Orçamentos"
          onMenuPress={() => setSideMenuVisible(true)}
          notificationsCount={notificationsCount}
        />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
          <Text style={styles.loadingText}>Carregando orçamentos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header
        title="Orçamentos"
        onMenuPress={() => setSideMenuVisible(true)}
        notificationsCount={notificationsCount}
      />
      
      <View style={styles.content}>
        {/* Campo de pesquisa melhorado */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={Theme.colors.textSecondary} />
          <TextInput
            style={[
              styles.searchInput,
              searchFocused && styles.searchInputFocused
            ]}
            placeholder="Buscar por código, cliente ou WhatsApp"
            placeholderTextColor={Theme.colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
          />
      </View>

        {/* Filtros de status com nova UI */}
        <View style={styles.statusFilters}>
          <TouchableOpacity 
            style={[styles.statusChip, statusFilter === 'all' && styles.activeStatusChip]}
            onPress={() => setStatusFilter('all')}
          >
            <Text style={[styles.statusChipText, statusFilter === 'all' && styles.activeStatusChipText]}>
              Todos
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.statusChip, statusFilter === 'pending' && styles.activeStatusChip]}
            onPress={() => setStatusFilter('pending')}
          >
            <Text style={[styles.statusChipText, statusFilter === 'pending' && styles.activeStatusChipText]}>
              Pendentes
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.statusChip, statusFilter === 'paid' && styles.activeStatusChip]}
            onPress={() => setStatusFilter('paid')}
          >
            <Text style={[styles.statusChipText, statusFilter === 'paid' && styles.activeStatusChipText]}>
              Pagos
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.statusChip, statusFilter === 'expired' && styles.activeStatusChip]}
            onPress={() => setStatusFilter('expired')}
          >
            <Text style={[styles.statusChipText, statusFilter === 'expired' && styles.activeStatusChipText]}>
              Expirados
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.statusChip, statusFilter === 'cancelled' && styles.activeStatusChip]}
            onPress={() => setStatusFilter('cancelled')}
          >
            <Text style={[styles.statusChipText, statusFilter === 'cancelled' && styles.activeStatusChipText]}>
              Cancelados
            </Text>
          </TouchableOpacity>
      </View>

        {/* Filtros de data */}
        <View style={styles.dateFilters}>
          <TouchableOpacity 
            style={styles.dateSelector}
            onPress={() => setShowStartCalendar(true)}
          >
            <Ionicons name="calendar-outline" size={16} color={Theme.colors.primary} />
            <Text style={styles.dateSelectorText}>
              De: {startDate.toLocaleDateString('pt-BR')}
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.dateSelector}
            onPress={() => setShowEndCalendar(true)}
          >
            <Ionicons name="calendar-outline" size={16} color={Theme.colors.primary} />
            <Text style={styles.dateSelectorText}>
              Até: {endDate.toLocaleDateString('pt-BR')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Contador de resultados */}
        <Text style={styles.resultsCounter}>
          Exibindo {filteredBudgets.length} de {totalCount} orçamentos
        </Text>



        {/* Lista de orçamentos */}
        <FlatList
          data={filteredBudgets}
          renderItem={renderBudgetCard}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.budgetsList}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.1}
          ListFooterComponent={renderFooter}
          ListEmptyComponent={renderEmptyState}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              colors={[Theme.colors.primary]}
              tintColor={Theme.colors.primary}
            />
          }
        />

      </View>

      {/* FAB para adicionar orçamento */}
      <TouchableOpacity style={styles.fab} onPress={handleAddBudget}>
        <Ionicons name="add" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Calendários */}
      <Calendar
        selectedDate={startDate}
        onDateSelect={(date) => {
          setStartDate(date);
          setShowStartCalendar(false);
          // Mostrar loading e refresh da lista após 1 segundo com a nova data
          setRefreshing(true);
          setTimeout(() => {
            loadBudgets(false, date, endDate);
          }, 1000);
        }}
        visible={showStartCalendar}
        onClose={() => setShowStartCalendar(false)}
      />
      
      <Calendar
        selectedDate={endDate}
        onDateSelect={(date) => {
          setEndDate(date);
          setShowEndCalendar(false);
          // Mostrar loading e refresh da lista após 1 segundo com a nova data
          setRefreshing(true);
          setTimeout(() => {
            loadBudgets(false, startDate, date);
          }, 1000);
        }}
        visible={showEndCalendar}
        onClose={() => setShowEndCalendar(false)}
      />

      {/* Modal de pagamento */}
      <PaymentModal
        visible={paymentModalVisible}
        budgetId={selectedBudgetId}
        budgetAmount={selectedBudgetValue}
        onClose={() => setPaymentModalVisible(false)}
        onPaymentRegistered={handlePaymentSuccess}
      />

      {/* Modal de estorno */}
      <RefundModal
        visible={refundModalVisible}
        budgetId={selectedBudget?.id || null}
        budgetAmount={selectedBudget?.total_value || 0}
        onClose={() => setRefundModalVisible(false)}
        onRefundProcessed={handleRefundSuccess}
      />

      {/* Action Modal */}
      <Modal
        visible={actionModalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setActionModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.actionModal}>
            <Text style={styles.actionModalTitle}>Ações do Orçamento</Text>
            
            {/* Editar - desabilitado se cancelado */}
            <TouchableOpacity 
              style={[styles.actionButton, selectedBudget?.status === 'rejeitado' && styles.disabledButton]}
              onPress={selectedBudget?.status === 'rejeitado' ? undefined : handleEditBudget}
              disabled={selectedBudget?.status === 'rejeitado'}
            >
              <Ionicons 
                name="create-outline" 
                size={20} 
                color={selectedBudget?.status === 'rejeitado' ? Theme.colors.textSecondary : Theme.colors.primary} 
              />
              <Text style={[styles.actionButtonText, selectedBudget?.status === 'rejeitado' && styles.disabledButtonText]}>
                Editar
              </Text>
            </TouchableOpacity>

            {/* Histórico - sempre ativo */}
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={handleViewHistory}
            >
              <Ionicons name="time-outline" size={20} color={Theme.colors.primary} />
              <Text style={styles.actionButtonText}>Histórico</Text>
            </TouchableOpacity>
            
            {/* Pagar - desabilitado se cancelado */}
            {selectedBudget && selectedBudget.payment_status?.toLowerCase() === 'pendente' && selectedBudget.status !== 'rejeitado' && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handlePayBudget}
              >
                <Ionicons name="card-outline" size={20} color={Theme.colors.primary} />
                <Text style={styles.actionButtonText}>Pagar</Text>
              </TouchableOpacity>
            )}
            
            {/* Estornar - desabilitado se cancelado */}
            {selectedBudget && selectedBudget.payment_status?.toLowerCase() === 'pago' && selectedBudget.status !== 'rejeitado' && (
              <TouchableOpacity 
                style={styles.actionButton}
                onPress={handleRefundBudget}
              >
                <Ionicons name="arrow-back-outline" size={20} color="#DC2626" />
                <Text style={[styles.actionButtonText, { color: '#DC2626' }]}>Estornar</Text>
              </TouchableOpacity>
            )}
            
            {/* Cancelar - desabilitado se cancelado */}
            {selectedBudget && selectedBudget.status !== 'rejeitado' && (
              <TouchableOpacity 
                style={[styles.actionButton, styles.deleteButton]}
                onPress={handleCancelBudget}
              >
                <Ionicons name="close-circle-outline" size={20} color="#dc2626" />
                <Text style={[styles.actionButtonText, styles.deleteButtonText]}>Cancelar</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setActionModalVisible(false)}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Side Menu */}
      <SideMenu 
        visible={sideMenuVisible}
        onClose={() => setSideMenuVisible(false)}
      />

      {/* Toast */}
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
  content: {
    flex: 1,
    padding: 16,
  },
  
  // Campo de pesquisa melhorado
  searchContainer: {
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  searchInput: { 
    flex: 1, 
    marginLeft: 12,
    fontSize: 16,
    color: Theme.colors.text,
    paddingVertical: 8,
    height: 40,
  },
  searchInputFocused: {
    borderColor: Theme.colors.primary,
  },
  
  // Filtros de status
  statusFilters: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 8,
  },
  statusChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Theme.colors.primaryMuted,
  },
  activeStatusChip: {
    backgroundColor: Theme.colors.primary,
  },
  statusChipText: {
    fontSize: 14,
    color: Theme.colors.primary,
    fontWeight: '500',
  },
  activeStatusChipText: {
    color: Theme.colors.textLight,
  },
  
  // Filtros de data
  dateFilters: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  dateSelector: { 
    flex: 1,
    flexDirection: 'row', 
    alignItems: 'center', 
    backgroundColor: Theme.colors.backgroundSecondary,
    borderRadius: 8,
    paddingHorizontal: 12, 
    paddingVertical: 10,
    borderWidth: 1, 
    borderColor: Theme.colors.border,
    gap: 8,
  },
  dateSelectorText: {
    fontSize: 14,
    color: Theme.colors.text,
    fontWeight: '500',
  },
  
  // Contador de resultados
  resultsCounter: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 16,
    textAlign: 'left',
  },
  
  // Lista
  budgetsList: {
    paddingBottom: 100,
  },
  
  // Card do orçamento
  budgetCard: {
    marginBottom: 12,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderCode: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  paymentStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  menuButton: {
    padding: 4,
  },
  menuItemContent: {
    flexDirection: 'row', 
    alignItems: 'center', 
  },
  menuItemText: {
    fontSize: 14,
    color: Theme.colors.text,
    marginLeft: 8,
  },
  
  // Informações do cliente
  clientName: { 
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  creatorName: {
    fontSize: 12,
    fontWeight: '500',
    color: Theme.colors.textSecondary,
    marginBottom: 4,
    fontStyle: 'italic',
  },
  clientWhatsapp: { 
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 4,
  },
  clientAddress: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 12,
  },
  
  // Footer do card
  budgetFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  deliveryInfo: {
    flex: 1,
  },
  deliveryLabel: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  deliveryDate: {
    fontSize: 14,
    color: Theme.colors.text,
    fontWeight: '500',
  },
  budgetValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: Theme.colors.primary,
  },
  
  // Loading e estados vazios
  loadingFooter: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 8,
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
  
  // FAB
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Theme.shadows.large,
  },
  
  // Loading container
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Action Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionModal: {
    backgroundColor: Theme.colors.background,
    borderRadius: 12,
    padding: 20,
    width: '80%',
    maxWidth: 300,
  },
  actionModalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
    textAlign: 'center',
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  actionButtonText: {
    fontSize: 16,
    color: Theme.colors.primary,
    marginLeft: 12,
    fontWeight: '500',
  },
  deleteButton: {
    backgroundColor: 'rgba(220, 38, 38, 0.1)',
  },
  deleteButtonText: {
    color: '#dc2626',
  },
  cancelButton: {
    marginTop: 8,
    paddingVertical: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  cancelButtonText: {
    fontSize: 16,
    color: Theme.colors.textSecondary,
    fontWeight: '500',
  },
});