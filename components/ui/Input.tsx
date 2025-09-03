import { Theme } from "@/constants/Theme";
import * as React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from "react-native";

interface InputProps extends TextInputProps {
  className?: string;
  style?: ViewStyle;
  label?: string;
  error?: string;
}

function Input({ className, style, label, error, ...props }: InputProps) {
  return (
    <View style={[styles.container, style]}>
      {label && <Text style={styles.label}>{label}</Text>}
      <TextInput
        style={[
          styles.input, 
          className as TextStyle,
          error && styles.inputError
        ]}
        placeholderTextColor={Theme.colors.textSecondary}
        {...props}
      />
      {error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Theme.spacing.lg,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: Theme.spacing.sm,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    color: Theme.colors.text,
    backgroundColor: Theme.colors.background,
  },
  inputError: {
    borderColor: Theme.colors.error,
  },
  errorText: {
    fontSize: 14,
    color: Theme.colors.error,
    marginTop: Theme.spacing.xs,
  },
})

export { Input };
