import { supabase } from '../config/supabase';
import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function AddressSelector({ clientId, onSelectAddress }) {
  const [addresses, setAddresses] = useState([]);

  useEffect(() => {
    const fetchAddresses = async () => {
      const { data } = await supabase
        .from('client_addresses')
        .select('*')
        .eq('client_id', clientId);
      setAddresses(data || []);
    };
    if (clientId) fetchAddresses();
  }, [clientId]);

  return (
    <View>
      {addresses.map(addr => (
        <TouchableOpacity key={addr.id} onPress={() => onSelectAddress(addr)}>
          <Text>{addr.street}, {addr.number}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
