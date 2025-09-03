import { Alert, Linking, TouchableOpacity, View } from 'react-native';
import { Theme } from '../constants/Theme';
import { ThemedText } from './ThemedText';
import { Avatar } from './ui/Avatar';
import { Badge, StatusBadge } from './ui/Badge';
import { Card, CardAction, CardContent, CardHeader } from './ui/Card';

interface ClientCardProps {
  client: {
    id: string;
    name: string;
    whatsapp?: string;
    email?: string;
    addresses?: any[];
    status?: 'active' | 'inactive';
    lastOrder?: string;
    avatar?: string;
  };
  onPress?: () => void;
  onCall?: () => void;
  onWhatsApp?: () => void;
  showActions?: boolean;
  compact?: boolean;
}

export default function ClientCard({ 
  client, 
  onPress, 
  onCall,
  onWhatsApp,
  showActions = true,
  compact = false
}: ClientCardProps) {
  const handleWhatsApp = () => {
    if (!client.whatsapp) {
      Alert.alert('Erro', 'Cliente não possui WhatsApp cadastrado');
      return;
    }
    
    const cleanPhone = client.whatsapp.replace(/\D/g, '');
    const url = `whatsapp://send?phone=55${cleanPhone}&text=Olá ${client.name}!`;
    
    Linking.openURL(url).catch(() => {
      Alert.alert('Erro', 'Não foi possível abrir o WhatsApp');
    });
    
    onWhatsApp?.();
  };

  const handleCall = () => {
    if (!client.whatsapp) {
      Alert.alert('Erro', 'Cliente não possui telefone cadastrado');
      return;
    }
    
    const cleanPhone = client.whatsapp.replace(/\D/g, '');
    const url = `tel:${cleanPhone}`;
    
    Linking.openURL(url).catch(() => {
      Alert.alert('Erro', 'Não foi possível fazer a ligação');
    });
    
    onCall?.();
  };

  const getClientInitials = () => {
    const names = client.name.split(' ');
    if (names.length >= 2) {
      return `${names[0][0]}${names[names.length - 1][0]}`.toUpperCase();
    }
    return client.name.charAt(0).toUpperCase();
  };

  const formatPhone = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    const match = cleaned.match(/^(\d{2})(\d{5})(\d{4})$/);
    if (match) {
      return `(${match[1]}) ${match[2]}-${match[3]}`;
    }
    return phone;
  };

  if (compact) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: Theme.spacing.md,
            backgroundColor: Theme.colors.background,
            borderBottomWidth: 1,
            borderBottomColor: Theme.colors.borderLight,
          }}
        >
          <Avatar
            source={client.avatar ? { uri: client.avatar } : undefined}
            name={client.name}
            size="md"
            style={{ marginRight: Theme.spacing.sm }}
          />
          
          <View style={{ flex: 1 }}>
            <ThemedText
              style={{
                ...Theme.typography.body,
                fontWeight: '600',
                color: Theme.colors.text,
                marginBottom: 2,
              }}
            >
              {client.name}
            </ThemedText>
            
            {client.whatsapp && (
              <ThemedText
                style={{
                  ...Theme.typography.bodySmall,
                  color: Theme.colors.textSecondary,
                }}
              >
                {formatPhone(client.whatsapp)}
              </ThemedText>
            )}
          </View>
          
          {client.status && (
            <StatusBadge status={client.status} size="sm" />
          )}
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
      <Card
        variant="elevated"
        style={{
          marginBottom: Theme.spacing.md,
        }}
      >
        <CardHeader>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Avatar
                source={client.avatar ? { uri: client.avatar } : undefined}
                name={client.name}
                size="lg"
                style={{ marginRight: Theme.spacing.md }}
              />
              
              <View style={{ flex: 1 }}>
                <ThemedText
                  style={{
                    ...Theme.typography.h5,
                    color: Theme.colors.text,
                    marginBottom: Theme.spacing.xs,
                  }}
                >
                  {client.name}
                </ThemedText>
                
                {client.email && (
                  <ThemedText
                    style={{
                      ...Theme.typography.bodySmall,
                      color: Theme.colors.textSecondary,
                      marginBottom: 2,
                    }}
                  >
                    {client.email}
                  </ThemedText>
                )}
                
                {client.whatsapp && (
                  <ThemedText
                    style={{
                      ...Theme.typography.bodySmall,
                      color: Theme.colors.textSecondary,
                    }}
                  >
                    {formatPhone(client.whatsapp)}
                  </ThemedText>
                )}
              </View>
            </View>
            
            <CardAction>
              {client.status && (
                <StatusBadge status={client.status} size="sm" />
              )}
            </CardAction>
          </View>
        </CardHeader>

        <CardContent padding="none">
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flex: 1 }}>
              {client.addresses && client.addresses.length > 0 && (
                <View style={{ marginBottom: Theme.spacing.xs }}>
                  <Badge variant="secondary" size="sm">
                    {client.addresses.length} endereço{client.addresses.length !== 1 ? 's' : ''}
                  </Badge>
                </View>
              )}
              
              {client.lastOrder && (
                <ThemedText
                  style={{
                    ...Theme.typography.caption,
                    color: Theme.colors.textTertiary,
                  }}
                >
                  Último pedido: {client.lastOrder}
                </ThemedText>
              )}
            </View>
            
            {showActions && client.whatsapp && (
              <View style={{ flexDirection: 'row', gap: Theme.spacing.xs }}>
                <TouchableOpacity
                  onPress={handleCall}
                  style={{
                    padding: Theme.spacing.sm,
                    borderRadius: Theme.borderRadius.md,
                    backgroundColor: Theme.colors.accentMuted,
                  }}
                  activeOpacity={0.7}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color: Theme.colors.accent,
                      fontWeight: '600',
                    }}
                  >
                    📞
                  </ThemedText>
                </TouchableOpacity>
                
                <TouchableOpacity
                  onPress={handleWhatsApp}
                  style={{
                    padding: Theme.spacing.sm,
                    borderRadius: Theme.borderRadius.md,
                    backgroundColor: Theme.colors.successLight,
                  }}
                  activeOpacity={0.7}
                >
                  <ThemedText
                    style={{
                      fontSize: 12,
                      color: Theme.colors.success,
                      fontWeight: '600',
                    }}
                  >
                    💬
                  </ThemedText>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </CardContent>
      </Card>
    </TouchableOpacity>
  );
}
