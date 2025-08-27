import { Theme } from '@/constants/Theme';
import { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

interface SafeAreaLayoutProps extends PropsWithChildren {
  bgColor?: string;
}

export function SafeAreaLayout({ children, bgColor = Theme.colors.background }: SafeAreaLayoutProps) {
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bgColor }]} edges={[ 'bottom']}>
      <View style={styles.content}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
});
