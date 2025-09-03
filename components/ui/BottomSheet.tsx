import React, { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import {
    Animated,
    Dimensions,
    Modal,
    PanResponder,
    TouchableWithoutFeedback,
    View,
    ViewStyle
} from 'react-native';
import { Theme } from '../../constants/Theme';
import { ThemedText } from '../ThemedText';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface BottomSheetProps {
  isVisible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  height?: number | 'auto';
  maxHeight?: number;
  title?: string;
  subtitle?: string;
  showHandle?: boolean;
  closeOnBackdropPress?: boolean;
  closeOnSwipeDown?: boolean;
  style?: ViewStyle;
  headerStyle?: ViewStyle;
  contentStyle?: ViewStyle;
  backdropStyle?: ViewStyle;
  animationType?: 'slide' | 'fade';
}

export interface BottomSheetRef {
  close: () => void;
  open: () => void;
}

const BottomSheet = forwardRef<BottomSheetRef, BottomSheetProps>(({
  isVisible,
  onClose,
  children,
  height = 'auto',
  maxHeight = SCREEN_HEIGHT * 0.9,
  title,
  subtitle,
  showHandle = true,
  closeOnBackdropPress = true,
  closeOnSwipeDown = true,
  style,
  headerStyle,
  contentStyle,
  backdropStyle,
  animationType = 'slide',
}, ref) => {
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetHeight = useRef(0);

  useImperativeHandle(ref, () => ({
    close: handleClose,
    open: handleOpen,
  }));

  useEffect(() => {
    if (isVisible) {
      handleOpen();
    } else {
      handleClose();
    }
  }, [isVisible]);

  const handleOpen = () => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleClose = () => {
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: SCREEN_HEIGHT,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (evt, gestureState) => {
        return closeOnSwipeDown && gestureState.dy > 20;
      },
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 100 || gestureState.vy > 0.5) {
          handleClose();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            tension: 100,
            friction: 8,
          }).start();
        }
      },
    })
  ).current;

  const getSheetHeight = (): ViewStyle => {
    if (height === 'auto') {
      return { maxHeight };
    }
    return { height: Math.min(height, maxHeight) };
  };

  const renderHeader = () => {
    if (!title && !subtitle && !showHandle) return null;

    return (
      <View
        style={[
          {
            paddingTop: showHandle ? Theme.spacing.sm : Theme.spacing.lg,
            paddingHorizontal: Theme.spacing.lg,
            paddingBottom: title || subtitle ? Theme.spacing.md : 0,
            borderBottomWidth: title || subtitle ? 1 : 0,
            borderBottomColor: Theme.colors.borderLight,
          },
          headerStyle,
        ]}
      >
        {showHandle && (
          <View
            style={{
              width: 40,
              height: 4,
              backgroundColor: Theme.colors.neutralLight,
              borderRadius: 2,
              alignSelf: 'center',
              marginBottom: title || subtitle ? Theme.spacing.md : Theme.spacing.sm,
            }}
          />
        )}
        
        {title && (
          <ThemedText
            style={{
              ...Theme.typography.h4,
              color: Theme.colors.text,
              textAlign: 'center',
              marginBottom: subtitle ? Theme.spacing.xs : 0,
            }}
          >
            {title}
          </ThemedText>
        )}
        
        {subtitle && (
          <ThemedText
            style={{
              ...Theme.typography.bodySmall,
              color: Theme.colors.textSecondary,
              textAlign: 'center',
            }}
          >
            {subtitle}
          </ThemedText>
        )}
      </View>
    );
  };

  if (!isVisible) return null;

  return (
    <Modal
      transparent
      visible={isVisible}
      animationType="none"
      onRequestClose={handleClose}
    >
      <View style={{ flex: 1 }}>
        {/* Backdrop */}
        <TouchableWithoutFeedback
          onPress={closeOnBackdropPress ? handleClose : undefined}
        >
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: Theme.colors.overlay,
                opacity: backdropOpacity,
              },
              backdropStyle,
            ]}
          />
        </TouchableWithoutFeedback>

        {/* Bottom Sheet */}
        <Animated.View
          style={[
            {
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: Theme.colors.background,
              borderTopLeftRadius: Theme.borderRadius.xl,
              borderTopRightRadius: Theme.borderRadius.xl,
              ...Theme.shadows.xl,
              transform: [{ translateY }],
            },
            getSheetHeight(),
            style,
          ]}
          onLayout={(event) => {
            sheetHeight.current = event.nativeEvent.layout.height;
          }}
          {...(closeOnSwipeDown ? panResponder.panHandlers : {})}
        >
          {renderHeader()}
          
          <View
            style={[
              {
                flex: 1,
                paddingHorizontal: Theme.spacing.lg,
                paddingBottom: Theme.spacing.lg,
              },
              contentStyle,
            ]}
          >
            {children}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
});

BottomSheet.displayName = 'BottomSheet';

export { BottomSheet };

// Versão simplificada para formulários
export const BottomSheetForm: React.FC<{
  isVisible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  actionButtons?: React.ReactNode;
  style?: ViewStyle;
}> = ({ isVisible, onClose, title, children, actionButtons, style }) => {
  return (
    <BottomSheet
      isVisible={isVisible}
      onClose={onClose}
      title={title}
      height="auto"
      style={style}
    >
      <View style={{ flex: 1 }}>
        {children}
      </View>
      
      {actionButtons && (
        <View
          style={{
            paddingTop: Theme.spacing.lg,
            borderTopWidth: 1,
            borderTopColor: Theme.colors.borderLight,
            marginTop: Theme.spacing.lg,
          }}
        >
          {actionButtons}
        </View>
      )}
    </BottomSheet>
  );
};

// Hook para usar BottomSheet de forma mais simples
export const useBottomSheet = () => {
  const [isVisible, setIsVisible] = React.useState(false);

  const open = React.useCallback(() => setIsVisible(true), []);
  const close = React.useCallback(() => setIsVisible(false), []);
  const toggle = React.useCallback(() => setIsVisible((prev) => !prev), []);

  return {
    isVisible,
    open,
    close,
    toggle,
  };
};