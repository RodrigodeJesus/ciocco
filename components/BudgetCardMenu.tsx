import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface BudgetCardMenuProps {
  budgetId: string;
  budgetStatus: string;
  paymentStatus?: string;
  onEdit: (budgetId: string) => void;
  onPay: (budgetId: string) => void;
  onDelete: (budgetId: string) => void;
}

export default function BudgetCardMenu({ 
  budgetId, 
  budgetStatus, 
  paymentStatus,
  onEdit, 
  onPay, 
  onDelete 
}: BudgetCardMenuProps) {
  const [menuVisible, setMenuVisible] = useState(false);

  const handleEdit = () => {
    setMenuVisible(false);
    onEdit(budgetId);
  };

  const handlePay = () => {
    setMenuVisible(false);
    onPay(budgetId);
  };

  const handleDelete = () => {
    setMenuVisible(false);
    Alert.alert(
      'Confirmar exclusão',
      'Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Excluir', style: 'destructive', onPress: () => onDelete(budgetId) }
      ]
    );
  };

  const isPaid = paymentStatus === 'pago';
  const canPay = !isPaid; // Permite pagar qualquer orçamento que não esteja pago

  return (
    <>
      <TouchableOpacity
        style={styles.menuButton}
        onPress={() => setMenuVisible(true)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="ellipsis-vertical" size={18} color={Theme.colors.textSecondary} />
      </TouchableOpacity>

      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity 
          style={styles.overlay}
          activeOpacity={1}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity style={styles.menuItem} onPress={handleEdit}>
              <Ionicons name="create-outline" size={20} color={Theme.colors.text} />
              <Text style={styles.menuText}>Editar</Text>
            </TouchableOpacity>

            {canPay && (
              <TouchableOpacity style={styles.menuItem} onPress={handlePay}>
                <Ionicons name="card-outline" size={20} color={Theme.colors.success} />
                <Text style={[styles.menuText, { color: Theme.colors.success }]}>Pagar</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.menuItem} onPress={handleDelete}>
              <Ionicons name="trash-outline" size={20} color={Theme.colors.error} />
              <Text style={[styles.menuText, { color: Theme.colors.error }]}>Deletar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  menuButton: {
    padding: 4,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 150,
    ...Theme.shadows.large,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  menuText: {
    fontSize: 16,
    fontWeight: '500',
    color: Theme.colors.text,
  },
});