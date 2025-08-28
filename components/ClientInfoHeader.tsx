import { Client, ClientAddress } from '@/types';
import { StyleSheet, Text, View } from 'react-native';

interface ClientInfoHeaderProps {
  client: Client;
  address: ClientAddress | null;
}

export default function ClientInfoHeader({ client, address }: ClientInfoHeaderProps) {
  const formatAddress = (address: ClientAddress) => {
    return `${address.street}, ${address.house_number || 'S/N'}${address.complement ? ` - ${address.complement}` : ''}, ${address.neighborhood}, ${address.city}/${address.state}`;
  };

  return (
    <View style={styles.container}>
      <Text style={styles.clientName}>{client.name}</Text>
      {address && (
        <Text style={styles.addressText}>{formatAddress(address)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 2,
  },
  addressText: {
    fontSize: 12,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.9,
    lineHeight: 16,
  },
});