import { supabase } from '../config/supabase';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';
import ClientCard from './ClientCard';

export default function ClientSearchInput({ onSelectClient }) {
  const [query, setQuery] = useState('');
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(false);

  const searchClients = useCallback(async (q) => {
    setLoading(true);
    const { data, error } = await supabase
      .from('clients')
      .select('id, name, whatsapp')
      .order('name', { ascending: true });

    if (!error && data) {
      const filtered = data.filter(c =>
        c.name.toLowerCase().includes(q.toLowerCase()) ||
        (c.whatsapp && c.whatsapp.toLowerCase().includes(q.toLowerCase()))
      );
      setClients(filtered);
    }
    setLoading(false);
  }, []);

  return (
    <View>
      <TextInput
        placeholder="Buscar cliente"
        value={query}
        onChangeText={(text) => {
          setQuery(text);
          searchClients(text);
        }}
      />
      {loading && <ActivityIndicator />}
      {clients.map(client => (
        <ClientCard key={client.id} client={client} onPress={() => onSelectClient(client)} />
      ))}
    </View>
  );
}
