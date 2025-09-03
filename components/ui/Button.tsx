import { Theme } from "@/constants/Theme";
import * as React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, TouchableOpacityProps } from "react-native";

interface ButtonProps extends TouchableOpacityProps {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link' | 'primary';
  size?: 'default' | 'sm' | 'lg' | 'icon' | 'small';
  className?: string;
  title?: string;
  loading?: boolean;
}

function Button({ 
  variant = 'default', 
  size = 'default', 
  className, 
  style, 
  children, 
  title,
  loading = false,
  ...props 
}: ButtonProps) {
  const buttonStyle = [
    styles.button,
    styles[variant],
    styles[size],
    style
  ];

  const textStyle = [
    styles.text,
    styles[`${variant}Text`],
    styles[`${size}Text`]
  ];

  return (
    <TouchableOpacity style={buttonStyle} disabled={loading} {...props}>
      {loading ? (
        <ActivityIndicator color={variant === 'outline' ? Theme.colors.primary : '#fff'} size="small" />
      ) : (
        <>
          {title && <Text style={textStyle}>{title}</Text>}
          {children}
        </>
      )}
    </TouchableOpacity>
  )
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 48,
  },
  default: {
    backgroundColor: Theme.colors.primary,
  },
  primary: {
    backgroundColor: Theme.colors.primary,
  },
  destructive: {
    backgroundColor: Theme.colors.error,
  },
  outline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  secondary: {
    backgroundColor: Theme.colors.primaryMuted,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  link: {
    backgroundColor: 'transparent',
  },
  sm: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
  small: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
  },
  lg: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    minHeight: 56,
  },
  icon: {
    width: 40,
    height: 40,
    paddingHorizontal: 0,
    paddingVertical: 0,
    minHeight: 40,
  },
  text: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  defaultText: {
    color: '#fff',
  },
  primaryText: {
    color: '#fff',
  },
  destructiveText: {
    color: '#fff',
  },
  outlineText: {
    color: Theme.colors.primary,
  },
  secondaryText: {
    color: Theme.colors.primary,
  },
  ghostText: {
    color: Theme.colors.text,
  },
  linkText: {
    color: Theme.colors.primary,
  },
  smText: {
    fontSize: 14,
  },
  smallText: {
    fontSize: 14,
  },
  lgText: {
    fontSize: 18,
  },
  iconText: {
    fontSize: 16,
  },
})

export { Button };

