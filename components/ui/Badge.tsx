import { Theme } from "@/constants/Theme";
import * as React from "react";
import { StyleSheet, View, ViewProps } from "react-native";

interface BadgeProps extends ViewProps {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline';
  className?: string;
}

function Badge({ variant = 'default', className, style, children, ...props }: BadgeProps) {
  const badgeStyle = [
    styles.badge,
    styles[variant],
    style
  ];

  return (
    <View style={badgeStyle} {...props}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  default: {
    backgroundColor: Theme.colors.primary,
  },
  secondary: {
    backgroundColor: Theme.colors.primaryMuted,
  },
  destructive: {
    backgroundColor: Theme.colors.error,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
})

export { Badge };
