import { AddressForm } from '@/components/ClientFormModal';
import React from 'react';
import { Modal, View } from 'react-native';

export default function AddressFormModal({ visible, onClose, clientId, onSuccess }) {
  return (
    <Modal visible={visible} animationType="slide">
      <View style={{ flex: 1 }}>
        <AddressForm clientId={clientId} onSuccess={onSuccess} onCancel={onClose} />
      </View>
    </Modal>
  );
}
