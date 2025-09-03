import React, { useEffect, useRef } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { Theme } from '../../constants/Theme';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle;
  animated?: boolean;
  variant?: 'text' | 'circular' | 'rectangular' | 'rounded';
}

interface SkeletonTextProps {
  lines?: number;
  width?: (number | string)[];
  spacing?: number;
  style?: ViewStyle;
}

interface SkeletonCardProps {
  hasAvatar?: boolean;
  hasImage?: boolean;
  lines?: number;
  style?: ViewStyle;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  width = '100%',
  height = 20,
  borderRadius,
  style,
  animated = true,
  variant = 'rectangular',
}) => {
  const animatedValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (animated) {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(animatedValue, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: false,
          }),
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 1000,
            useNativeDriver: false,
          }),
        ])
      );
      animation.start();

      return () => animation.stop();
    }
  }, [animated, animatedValue]);

  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'text':
        return {
          borderRadius: Theme.borderRadius.xs,
        };
      case 'circular':
        return {
          borderRadius: typeof width === 'number' ? width / 2 : 50,
        };
      case 'rounded':
        return {
          borderRadius: Theme.borderRadius.md,
        };
      default: // rectangular
        return {
          borderRadius: borderRadius || Theme.borderRadius.xs,
        };
    }
  };

  const backgroundColor = animated
    ? animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [Theme.colors.neutralMuted, Theme.colors.borderLight],
      })
    : Theme.colors.neutralMuted;

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          backgroundColor,
        },
        getVariantStyle(),
        style,
      ]}
    />
  );
};

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  width = ['100%', '100%', '75%'],
  spacing = Theme.spacing.xs,
  style,
}) => {
  const getLineWidth = (index: number): number | string => {
    if (Array.isArray(width)) {
      return width[index] || width[width.length - 1] || '100%';
    }
    return width;
  };

  return (
    <View style={style}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          width={getLineWidth(index)}
          height={16}
          variant="text"
          style={{
            marginBottom: index < lines - 1 ? spacing : 0,
          }}
        />
      ))}
    </View>
  );
};

export const SkeletonCard: React.FC<SkeletonCardProps> = ({
  hasAvatar = false,
  hasImage = false,
  lines = 3,
  style,
}) => {
  return (
    <View
      style={[
        {
          padding: Theme.spacing.lg,
          backgroundColor: Theme.colors.background,
          borderRadius: Theme.borderRadius.lg,
          ...Theme.shadows.small,
        },
        style,
      ]}
    >
      {/* Header com avatar */}
      {hasAvatar && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            marginBottom: Theme.spacing.md,
          }}
        >
          <Skeleton
            width={40}
            height={40}
            variant="circular"
            style={{ marginRight: Theme.spacing.sm }}
          />
          <View style={{ flex: 1 }}>
            <Skeleton width="60%" height={16} style={{ marginBottom: 4 }} />
            <Skeleton width="40%" height={12} />
          </View>
        </View>
      )}

      {/* Imagem */}
      {hasImage && (
        <Skeleton
          width="100%"
          height={200}
          variant="rounded"
          style={{ marginBottom: Theme.spacing.md }}
        />
      )}

      {/* Título */}
      <Skeleton
        width="80%"
        height={20}
        style={{ marginBottom: Theme.spacing.sm }}
      />

      {/* Linhas de texto */}
      <SkeletonText lines={lines} />

      {/* Footer com botões */}
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          marginTop: Theme.spacing.lg,
        }}
      >
        <Skeleton width={80} height={32} variant="rounded" />
        <Skeleton width={100} height={32} variant="rounded" />
      </View>
    </View>
  );
};

// Lista de esqueletos
export const SkeletonList: React.FC<{
  count?: number;
  itemHeight?: number;
  spacing?: number;
  style?: ViewStyle;
}> = ({ count = 5, itemHeight = 60, spacing = Theme.spacing.sm, style }) => {
  return (
    <View style={style}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: itemHeight,
              paddingHorizontal: Theme.spacing.lg,
            }}
          >
            <Skeleton
              width={40}
              height={40}
              variant="circular"
              style={{ marginRight: Theme.spacing.sm }}
            />
            <View style={{ flex: 1 }}>
              <Skeleton width="70%" height={16} style={{ marginBottom: 4 }} />
              <Skeleton width="50%" height={12} />
            </View>
            <Skeleton width={60} height={24} variant="rounded" />
          </View>
          {index < count - 1 && (
            <View style={{ height: spacing, backgroundColor: 'transparent' }} />
          )}
        </View>
      ))}
    </View>
  );
};

// Avatar com skeleton
export const SkeletonAvatar: React.FC<{
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  style?: ViewStyle;
}> = ({ size = 'md', style }) => {
  const sizes = {
    xs: 24,
    sm: 32,
    md: 40,
    lg: 48,
    xl: 56,
    xxl: 64,
  };

  const avatarSize = sizes[size];

  return (
    <Skeleton
      width={avatarSize}
      height={avatarSize}
      variant="circular"
      style={style}
    />
  );
};