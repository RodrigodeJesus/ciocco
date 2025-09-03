import React, { useState } from 'react';
import { Image, ImageStyle, TextStyle, View, ViewStyle } from 'react-native';
import { Theme } from '../../constants/Theme';
import { ThemedText } from '../ThemedText';

interface AvatarProps {
  source?: { uri: string } | number;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  variant?: 'circle' | 'rounded' | 'square';
  style?: ViewStyle;
  fallbackStyle?: ViewStyle;
  textStyle?: TextStyle;
  showBorder?: boolean;
  borderColor?: string;
}

const AVATAR_SIZES = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 56,
  xxl: 64,
};

const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 20,
};

const getBorderRadius = (variant: AvatarProps['variant'], size: number): number => {
  switch (variant) {
    case 'circle':
      return size / 2;
    case 'rounded':
      return Theme.borderRadius.md;
    case 'square':
    default:
      return Theme.borderRadius.xs;
  }
};

const getInitials = (name: string): string => {
  if (!name) return '?';
  
  const words = name.trim().split(' ');
  if (words.length === 1) {
    return words[0].charAt(0).toUpperCase();
  }
  
  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
};

const getBackgroundColor = (name: string): string => {
  const colors = [
    Theme.colors.primary,
    Theme.colors.secondary,
    Theme.colors.accent,
    Theme.colors.info,
    Theme.colors.success,
    Theme.colors.warning,
  ];
  
  if (!name) return colors[0];
  
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  return colors[Math.abs(hash) % colors.length];
};

export const Avatar: React.FC<AvatarProps> = ({
  source,
  name = '',
  size = 'md',
  variant = 'circle',
  style,
  fallbackStyle,
  textStyle,
  showBorder = false,
  borderColor = Theme.colors.border,
}) => {
  const [imageError, setImageError] = useState(false);
  const avatarSize = AVATAR_SIZES[size];
  const fontSize = FONT_SIZES[size];
  const borderRadius = getBorderRadius(variant, avatarSize);
  const backgroundColor = getBackgroundColor(name);
  
  const containerStyle: ViewStyle = {
    width: avatarSize,
    height: avatarSize,
    borderRadius,
    backgroundColor: Theme.colors.neutralMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    ...(showBorder && {
      borderWidth: 2,
      borderColor,
    }),
  };

  const imageStyle: ImageStyle = {
    width: '100%',
    height: '100%',
    borderRadius,
  };

  const fallbackContainerStyle: ViewStyle = {
    width: '100%',
    height: '100%',
    backgroundColor,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius,
  };

  const fallbackTextStyle: TextStyle = {
    fontSize,
    fontWeight: '600',
    color: Theme.colors.textLight,
  };

  const renderFallback = () => (
    <View style={[fallbackContainerStyle, fallbackStyle]}>
      <ThemedText style={[fallbackTextStyle, textStyle]}>
        {getInitials(name)}
      </ThemedText>
    </View>
  );

  const renderImage = () => {
    if (!source || imageError) {
      return renderFallback();
    }

    return (
      <Image
        source={source}
        style={imageStyle}
        onError={() => setImageError(true)}
        resizeMode="cover"
      />
    );
  };

  return (
    <View style={[containerStyle, style]}>
      {renderImage()}
    </View>
  );
};

// Componente auxiliar para grupo de avatars
interface AvatarGroupProps {
  children: React.ReactNode;
  spacing?: number;
  max?: number;
  showCount?: boolean;
  style?: ViewStyle;
}

export const AvatarGroup: React.FC<AvatarGroupProps> = ({
  children,
  spacing = -8,
  max = 3,
  showCount = true,
  style,
}) => {
  const childrenArray = React.Children.toArray(children);
  const visibleChildren = childrenArray.slice(0, max);
  const remainingCount = childrenArray.length - max;

  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>
      {visibleChildren.map((child, index) => (
        <View
          key={index}
          style={{
            marginLeft: index > 0 ? spacing : 0,
            zIndex: visibleChildren.length - index,
          }}
        >
          {child}
        </View>
      ))}
      {showCount && remainingCount > 0 && (
        <View
          style={{
            marginLeft: spacing,
            zIndex: 0,
          }}
        >
          <Avatar
            name={`+${remainingCount}`}
            size="md"
            fallbackStyle={{
              backgroundColor: Theme.colors.neutralLight,
            }}
            textStyle={{
              color: Theme.colors.text,
              fontSize: 12,
            }}
          />
        </View>
      )}
    </View>
  );
};