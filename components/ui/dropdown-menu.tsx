import { Theme } from "@/constants/Theme";
import * as React from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface DropdownMenuProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
}

interface DropdownMenuItemProps {
  onPress: () => void;
  children: React.ReactNode;
  variant?: 'default' | 'destructive';
}

function DropdownMenu({ trigger, children }: DropdownMenuProps) {
  const [visible, setVisible] = React.useState(false);
  
  return (
    <>
      <TouchableOpacity onPress={() => setVisible(true)}>
        {trigger}
      </TouchableOpacity>
      
      <Modal visible={visible} transparent animationType="fade">
        <TouchableOpacity 
          style={styles.overlay} 
          activeOpacity={1} 
          onPress={() => setVisible(false)}
        >
          <View style={styles.content}>
            {React.Children.map(children, (child) => {
              if (React.isValidElement(child)) {
                return React.cloneElement(child, {
                  onPress: () => {
                    child.props.onPress?.();
                    setVisible(false);
                  }
                } as any);
              }
              return child;
            })}
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  )
}

function DropdownMenuItem({ onPress, children, variant = 'default' }: DropdownMenuItemProps) {
  return (
    <TouchableOpacity 
      style={[styles.item, variant === 'destructive' && styles.destructiveItem]} 
      onPress={onPress}
    >
      <Text style={[styles.itemText, variant === 'destructive' && styles.destructiveText]}>
        {children}
      </Text>
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    paddingTop: 100,
    paddingRight: 20,
  },
  content: {
    backgroundColor: Theme.colors.background,
    borderRadius: 8,
    padding: 8,
    minWidth: 150,
    ...Theme.shadows.large,
  },
  item: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 6,
  },
  destructiveItem: {
    backgroundColor: Theme.colors.errorLight,
  },
  itemText: {
    fontSize: 16,
    color: Theme.colors.text,
  },
  destructiveText: {
    color: Theme.colors.error,
  },
})

export { DropdownMenu, DropdownMenuItem };

