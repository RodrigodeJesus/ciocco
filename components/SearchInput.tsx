import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useCallback, useRef, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

interface SearchInputProps {
  placeholder?: string;
  value: string;
  onChangeText: (text: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  focused?: boolean;
}

export default function SearchInput({ 
  placeholder = "Buscar...", 
  value, 
  onChangeText,
  onFocus,
  onBlur,
  focused = false
}: SearchInputProps) {
  const inputRef = useRef<TextInput>(null);
  const [isFocused, setIsFocused] = useState(false);

  const handleFocus = useCallback(() => {
    setIsFocused(true);
    onFocus?.();
  }, [onFocus]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    onBlur?.();
  }, [onBlur]);

  const handleChangeText = useCallback((text: string) => {
    onChangeText(text);
  }, [onChangeText]);

  return (
    <View style={[styles.container, (isFocused || focused) && styles.containerFocused]}>
      <Ionicons 
        name="search" 
        size={18} 
        color={Theme.colors.textSecondary} 
        style={styles.icon} 
      />
      <TextInput
        ref={inputRef}
        style={styles.input}
        placeholder={placeholder}
        placeholderTextColor={Theme.colors.textSecondary}
        value={value}
        onChangeText={handleChangeText}
        onFocus={handleFocus}
        onBlur={handleBlur}
        returnKeyType="search"
        blurOnSubmit={false}
        autoCorrect={false}
        autoCapitalize="none"
        keyboardType="default"
        textContentType="none"
        autoComplete="off"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: Theme.colors.backgroundSecondary,
    marginBottom: 10,
  },
  containerFocused: {
    borderColor: '#333333',
  },
  icon: {
    marginRight: 6,
  },
  input: {
    flex: 1,
    color: Theme.colors.text,
    fontSize: 16,
  },
});