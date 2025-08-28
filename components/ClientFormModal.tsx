import { ClientForm } from '@/components/ModalClientForm';
import React from 'react';
import { Modal, View } from 'react-native';

export default function ClientFormModal({ visible, onClose, onSuccess }) {
  return (
    <Modal visible={visible} animationType="slide">
      <View style={{ flex: 1 }}>
        <ClientForm onSuccess={onSuccess} onCancel={onClose} />
      </View>
    </Modal>
  );
}
