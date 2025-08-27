// Modal de cadastro de cliente reutilizável
import React from "react";
import { Text, View } from "react-native";
// Importe e use o mesmo formulário da tela clients/new.tsx
export default function ModalClientForm({ onClose, onSuccess }: { onClose: () => void; onSuccess: (client: any) => void }) {
  // ...
  return (
    <View style={{ flex: 1, backgroundColor: "#fff", justifyContent: "center", alignItems: "center" }}>
      <Text>Formulário de cliente aqui (reutilize lógica de clients/new.tsx)</Text>
    </View>
  );
}
