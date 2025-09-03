import { Client, ClientAddress } from '@/types';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '../constants/Theme';

interface ClientInfoHeaderProps {
  client: Client;
  address: ClientAddress | null;
  deliveryDate?: string | null;
  deliveryTime?: string | null;
}

export default function ClientInfoHeader({ client, address, deliveryDate, deliveryTime }: ClientInfoHeaderProps) {
  const formatAddress = (address: ClientAddress) => {
    return `${address.street}, ${address.house_number || 'S/N'}${address.complement ? ` - ${address.complement}` : ''}, ${address.neighborhood}, ${address.city}/${address.state}`;
  };

  const formatDeliveryDate = (date: string) => {
    // Converte YYYY-MM-DD para DD/MM/YYYY
    const parts = date.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return date;
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={styles.clientName}>{client.name}</Text>
        {deliveryDate && deliveryTime && (
          <Text style={styles.deliveryDateTime}>
            {formatDeliveryDate(deliveryDate)} às {deliveryTime}
          </Text>
        )}
      </View>
      {address && (
        <Text style={styles.addressText}>{formatAddress(address)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.textLight,
    flex: 1,
  },
  deliveryDateTime: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.textLight,
    textAlign: 'right',
  },
  addressText: {
    fontSize: 12,
    color: Theme.colors.textLight,
    opacity: 0.9,
    lineHeight: 16,
  },
});