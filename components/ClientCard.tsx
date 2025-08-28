import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

export default function ClientCard({ client, onPress }) {
  return (
    <TouchableOpacity onPress={onPress}>
      <View style={{ padding: 10, borderBottomWidth: 1 }}>
        <Text>{client.name}</Text>
        <Text>{client.whatsapp}</Text>
      </View>
    </TouchableOpacity>
  );
}
