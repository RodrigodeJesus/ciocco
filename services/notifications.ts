import { supabase } from '@/config/supabase';
import { Audio } from 'expo-av';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// Configurar o comportamento das notificações
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface NotificationData {
  title: string;
  body: string;
  data?: any;
  sound?: string;
}

export class NotificationService {
  private static instance: NotificationService;
  private expoPushToken: string | null = null;

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  async initialize(): Promise<void> {
    try {
      // Solicitar permissões
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Permissão para notificações negada');
        return;
      }

      // Obter token de push
      if (Platform.OS !== 'web') {
        const token = await Notifications.getExpoPushTokenAsync({
          projectId: 'ciocco', // Usando o slug do app
        });
        this.expoPushToken = token.data;
        console.log('🔑 Expo Push Token:', this.expoPushToken);
        console.log('📱 Para testar push notifications, use este token no Expo Push Tool: https://expo.dev/notifications');

        // Salvar token no banco de dados
        await this.savePushToken();
      }

      // Configurar listener para notificações recebidas
      Notifications.addNotificationReceivedListener(this.handleNotificationReceived);
      
      // Configurar listener para interações com notificações
      Notifications.addNotificationResponseReceivedListener(this.handleNotificationResponse);
    } catch (error) {
      console.error('Erro ao inicializar notificações:', error);
    }
  }

  private async savePushToken(): Promise<void> {
    if (!this.expoPushToken) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Salvar ou atualizar o token do usuário
      const { error } = await supabase
        .from('users')
        .update({ push_token: this.expoPushToken })
        .eq('id', user.id);

      if (error) {
        console.error('Erro ao salvar push token:', error);
      }
    } catch (error) {
      console.error('Erro ao salvar push token:', error);
    }
  }

  private handleNotificationReceived = (notification: Notifications.Notification) => {
    console.log('Notificação recebida:', notification);
    // Reproduzir som personalizado se especificado
    if (notification.request.content.data?.sound) {
      this.playNotificationSound(notification.request.content.data.sound);
    }
  };

  private handleNotificationResponse = (response: Notifications.NotificationResponse) => {
    console.log('Resposta à notificação:', response);
    // Aqui você pode navegar para uma tela específica baseada nos dados da notificação
    const data = response.notification.request.content.data;
    if (data?.budget_id) {
      // Navegar para o orçamento específico
      // router.push(`/budgets/${data.budget_id}`);
    }
  };

  async sendLocalNotification(data: NotificationData): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: data.title,
          body: data.body,
          data: data.data,
          sound: data.sound || 'default',
        },
        trigger: null, // Enviar imediatamente
      });
    } catch (error) {
      console.error('Erro ao enviar notificação local:', error);
    }
  }

  async sendPushNotification(
    recipientIds: string[],
    data: NotificationData
  ): Promise<void> {
    try {
      // Buscar tokens de push dos usuários
      const { data: users, error } = await supabase
        .from('users')
        .select('push_token')
        .in('id', recipientIds)
        .not('push_token', 'is', null);

      if (error) throw error;

      const pushTokens = users?.map(user => user.push_token).filter(Boolean) || [];

      if (pushTokens.length === 0) {
        console.log('Nenhum token de push encontrado para os usuários');
        return;
      }

      // Enviar notificações via Expo Push API
      const messages = pushTokens.map(token => ({
        to: token,
        title: data.title,
        body: data.body,
        data: data.data,
        sound: data.sound || 'default',
        badge: 1,
      }));

      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(messages),
      });

      if (!response.ok) {
        throw new Error(`Erro ao enviar push notification: ${response.statusText}`);
      }

      console.log('Push notifications enviadas com sucesso');
    } catch (error) {
      console.error('Erro ao enviar push notification:', error);
    }
  }

  private async playNotificationSound(soundName: string): Promise<void> {
    try {
      // Configurar modo de áudio
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: false,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });

      // Por enquanto, usar o som padrão do sistema
      // Quando você adicionar os arquivos de som personalizados, descomente o código abaixo
      
      console.log(`Reproduzindo som: ${soundName}`);
      
      // Código para arquivos de som personalizados (descomente quando os arquivos estiverem disponíveis):
      /*
      const soundMap: { [key: string]: any } = {
        'order_received.wav': require('@/assets/sounds/order_received.wav'),
        'default': require('@/assets/sounds/notification.wav'),
      };

      const soundFile = soundMap[soundName] || soundMap['default'];
      
      if (soundFile) {
        const { sound } = await Audio.Sound.createAsync(soundFile);
        await sound.playAsync();
        
        // Limpar o som após reprodução
        sound.setOnPlaybackStatusUpdate((status) => {
          if (status.isLoaded && status.didJustFinish) {
            sound.unloadAsync();
          }
        });
      }
      */
    } catch (error) {
      console.error('Erro ao reproduzir som:', error);
    }
  }

  async scheduleNotification(
    data: NotificationData,
    trigger: Notifications.NotificationTriggerInput
  ): Promise<void> {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: data.title,
          body: data.body,
          data: data.data,
          sound: data.sound || 'default',
        },
        trigger,
      });
    } catch (error) {
      console.error('Erro ao agendar notificação:', error);
    }
  }

  async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Erro ao cancelar notificações:', error);
    }
  }

  async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      console.error('Erro ao obter contador de badge:', error);
      return 0;
    }
  }

  async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('Erro ao definir contador de badge:', error);
    }
  }
}

export const notificationService = NotificationService.getInstance();
