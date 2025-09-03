import Header from '@/components/Header';
import Toast from '@/components/Toast';
import { supabase } from '@/config/supabase';
import { Theme } from '@/constants/Theme';
import { useToast } from '@/hooks/useToast';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'payment' | 'order' | 'general' | 'notify_new_budget' | 'notify_order_confirmed' | 'notify_cake_ready' | 'notify_out_for_delivery';
  notification_type?: 'notify_new_budget' | 'notify_order_confirmed' | 'notify_cake_ready' | 'notify_out_for_delivery';
  is_read: boolean;
  data: any;
  created_at: string;
  delivery_date?: string;
  delivery_time?: string;
  client_name?: string;
  client_whatsapp?: string;
  products_summary?: string[]; // Agora é um array de strings
  order_value?: number;
  budget_id?: string;
  recipients?: string[];
}

export default function NotificationsScreen() {
  const router = useRouter();
  const { toast, hideToast } = useToast();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Buscar notificações do usuário
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setNotifications(data || []);
    } catch (error) {
      console.error('Erro ao carregar notificações:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();

    // Setup real-time subscription for notifications
    const setupSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const subscription = supabase
          .channel('notifications-changes')
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'notifications',
              filter: `user_id=eq.${user.id}`,
            },
            () => {
              loadNotifications();
            }
          )
          .subscribe();

        return () => {
          subscription.unsubscribe();
        };
      }
    };
    
    setupSubscription();
  }, [loadNotifications]);

  const markAsRead = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev =>
        prev.map(notif =>
          notif.id === notificationId ? { ...notif, is_read: true } : notif
        )
      );
    } catch (error) {
      console.error('Erro ao marcar notificação como lida:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) throw error;

      setNotifications(prev =>
        prev.map(notif => ({ ...notif, is_read: true }))
      );
    } catch (error) {
      console.error('Erro ao marcar todas como lidas:', error);
    }
  };

  const deleteNotification = async (notificationId: string) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      setNotifications(prev =>
        prev.filter(notif => notif.id !== notificationId)
      );
    } catch (error) {
      console.error('Erro ao deletar notificação:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  }, [loadNotifications]);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'payment':
      case 'notify_order_confirmed':
        return 'checkmark-circle-outline';
      case 'notify_new_budget':
        return 'document-text-outline';
      case 'notify_cake_ready':
        return 'gift-outline';
      case 'notify_out_for_delivery':
        return 'car-outline';
      case 'order':
        return 'receipt-outline';
      default:
        return 'notifications-outline';
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'notify_new_budget':
        return '#3B82F6'; // Azul
      case 'notify_order_confirmed':
        return '#10B981'; // Verde
      case 'notify_cake_ready':
        return '#F59E0B'; // Amarelo/Laranja
      case 'notify_out_for_delivery':
        return '#8B5CF6'; // Roxo
      case 'payment':
        return '#10B981'; // Verde
      default:
        return Theme.colors.primary;
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    // Se a diferença for negativa (notificação no futuro), mostrar "agora"
    if (diffMs < 0) {
      return 'agora';
    }

    if (diffMins < 1) {
      return 'agora';
    } else if (diffMins < 60) {
      return `${diffMins}m atrás`;
    } else if (diffHours < 24) {
      return `${diffHours}h atrás`;
    } else if (diffDays < 7) {
      return `${diffDays}d atrás`;
    } else {
      return date.toLocaleDateString('pt-BR');
    }
  };

  const formatDeliveryDate = (dateString?: string, timeString?: string) => {
    if (!dateString) return 'Não definida';
    
    const [year, month, day] = dateString.split('-');
    const formattedDate = `${day}/${month}/${year}`;
    
    return timeString ? `${formattedDate} às ${timeString}` : formattedDate;
  };

  const formatProducts = (products?: string[]) => {
    if (!products || products.length === 0) return 'Nenhum produto';
    if (products.length === 1) return products[0];
    if (products.length <= 3) return products.join(', ');
    return `${products.slice(0, 2).join(', ')} e mais ${products.length - 2} produto(s)`;
  };

  const renderNotification = ({ item }: { item: Notification }) => {
    const notificationColor = getNotificationColor(item.type);
    const isOrderNotification = item.type === 'notify_order_confirmed' || item.type === 'payment';
    
    return (
      <TouchableOpacity
        style={[
          styles.notificationCard, 
          !item.is_read && styles.unreadCard,
          { borderLeftColor: notificationColor, borderColor: notificationColor }
        ]}
        onPress={() => markAsRead(item.id)}
      >
        <View style={[styles.notificationIcon, { backgroundColor: `${notificationColor}15` }]}>
          <Ionicons
            name={getNotificationIcon(item.type) as any}
            size={24}
            color={notificationColor}
          />
        </View>
        
        <View style={styles.notificationContent}>
          <View style={styles.notificationHeader}>
            <Text style={[styles.notificationTitle, !item.is_read && styles.unreadTitle]}>
              {item.title}
            </Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => deleteNotification(item.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="trash-outline" size={18} color={Theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>
          
          {/* Detalhes da encomenda - estrutura solicitada */}
          {isOrderNotification && item.client_name && (
            <View style={styles.orderDetails}>
              <Text style={styles.clientName}>{item.client_name}</Text>
              
              {item.client_whatsapp && (
                <Text style={styles.clientWhatsapp}>{item.client_whatsapp}</Text>
              )}
              
              {item.delivery_date && (
                <Text style={styles.deliveryInfo}>
                  Entrega: {formatDeliveryDate(item.delivery_date, item.delivery_time)}
                </Text>
              )}
              
              {item.products_summary && (
                <Text style={styles.productsInfo}>
                  Produtos: {formatProducts(item.products_summary)}
                </Text>
              )}
            </View>
          )}

          {/* Detalhes do novo orçamento */}
          {item.type === 'notify_new_budget' && item.client_name && (
            <View style={styles.orderDetails}>
              <Text style={styles.clientName}>{item.client_name}</Text>
              
              {item.client_whatsapp && (
                <Text style={styles.clientWhatsapp}>{item.client_whatsapp}</Text>
              )}
              
              {item.delivery_date && (
                <Text style={styles.deliveryInfo}>
                  Entrega: {formatDeliveryDate(item.delivery_date, item.delivery_time)}
                </Text>
              )}
              
              {item.products_summary && (
                <Text style={styles.productsInfo}>
                  Produtos: {formatProducts(item.products_summary)}
                </Text>
              )}
            </View>
          )}
          
          {!isOrderNotification && item.type !== 'notify_new_budget' && (
            <Text style={styles.notificationMessage}>{item.message}</Text>
          )}

          {/* Horário da notificação na última linha */}
          <View style={styles.timeContainer}>
            <Text style={styles.notificationTime}>{formatTime(item.created_at)}</Text>
          </View>
        </View>
        
        {!item.is_read && <View style={[styles.unreadDot, { backgroundColor: notificationColor }]} />}
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Header title="Notificações" showBackButton showNotifications={false} onBackPress={() => router.back()} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <Header title="Notificações" showBackButton showNotifications={false} onBackPress={() => router.back()} />
      
      {unreadCount > 0 && (
        <View style={styles.markAllContainer}>
          <TouchableOpacity style={styles.markAllButton} onPress={markAllAsRead}>
            <Text style={styles.markAllText}>Marcar todas como lidas ({unreadCount})</Text>
          </TouchableOpacity>
        </View>
      )}

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        renderItem={renderNotification}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="notifications-outline" size={64} color={Theme.colors.textSecondary} />
            <Text style={styles.emptyTitle}>Nenhuma notificação</Text>
            <Text style={styles.emptyMessage}>Você receberá notificações sobre pagamentos e pedidos aqui</Text>
          </View>
        }
      />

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
  markAllContainer: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
    backgroundColor: '#fff',
  },
  markAllButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.primary,
    borderRadius: 8,
  },
  markAllText: {
    color: '#fff',
    fontWeight: '600',
    textAlign: 'center',
  },
  listContainer: {
    padding: 16,
  },
  notificationCard: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  unreadCard: {
    backgroundColor: '#fefefe',
    borderColor: Theme.colors.primary,
    shadowOpacity: 0.15,
  },
  notificationIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  deleteButton: {
    padding: 4,
    marginLeft: 8,
  },
  timeContainer: {
    alignItems: 'flex-end',
    marginTop: 8,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.text,
    flex: 1,
    marginRight: 8,
  },
  unreadTitle: {
    color: Theme.colors.text,
  },
  notificationMessage: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 20,
  },
  notificationTime: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: '400',
    opacity: 0.7,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  orderDetails: {
    marginTop: 8,
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    gap: 4,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 2,
  },
  clientWhatsapp: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  deliveryInfo: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    marginBottom: 2,
  },
  productsInfo: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
});