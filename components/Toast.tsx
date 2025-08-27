import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface ToastProps {
  visible: boolean;
  message: string;
  type: 'success' | 'error' | 'info';
  onHide: () => void;
  duration?: number;
}

export default function Toast({ visible, message, type, onHide, duration = 3000 }: ToastProps) {
  const translateY = useRef(new Animated.Value(100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    console.log('Toast visible:', visible, 'message:', message);
    if (visible) {
      // Reset position and opacity before animating
      translateY.setValue(200);
      opacity.setValue(0);
      
      // Slide up and fade in
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]).start();

      // Auto hide after duration, mas com um tempo maior para debug
      const timer = setTimeout(() => {
        hideToast();
      }, 5000); // 5 segundos para ter certeza que vemos

      return () => clearTimeout(timer);
    }
  }, [visible, duration, translateY, opacity]);

  const hideToast = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onHide();
    });
  };

  const getToastStyle = () => {
    switch (type) {
      case 'success':
        return { backgroundColor: '#4CAF50', icon: 'checkmark-circle' };
      case 'error':
        return { backgroundColor: '#F44336', icon: 'close-circle' };
      case 'info':
        return { backgroundColor: '#2196F3', icon: 'information-circle' };
      default:
        return { backgroundColor: '#2196F3', icon: 'information-circle' };
    }
  };

  const toastStyle = getToastStyle();

  console.log('Toast render:', { visible, message, type });
  
  // Sempre renderiza o componente, mas com opacity 0 quando não visível
  if (!visible) {
    return (
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY: 200 }],
            opacity: 0,
          },
        ]}
      >
        <View style={[styles.toast, { backgroundColor: toastStyle.backgroundColor }]}>
          <View style={styles.content}>
            <Ionicons name={toastStyle.icon as any} size={24} color="white" />
            <Text style={styles.message}>{message}</Text>
          </View>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.container,
        {
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <View style={[styles.toast, { backgroundColor: toastStyle.backgroundColor }]}>
        <View style={styles.content}>
          <Ionicons name={toastStyle.icon as any} size={24} color="white" />
          <Text style={styles.message}>{message}</Text>
        </View>
        <TouchableOpacity onPress={hideToast} style={styles.closeButton}>
          <Ionicons name="close" size={20} color="white" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 120, // Maior distância do menu de tabs
    left: 16,
    right: 16,
    zIndex: 9999, // Garantir que fique acima de tudo
    elevation: 9999, // Para Android
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  message: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 12,
    flex: 1,
  },
  closeButton: {
    padding: 4,
    marginLeft: 8,
  },
});
