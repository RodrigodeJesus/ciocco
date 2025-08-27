import { QuotationProvider } from '@/contexts/QuotationContext';
import { Stack } from 'expo-router';

export default function BudgetsLayout() {
  return (
    <QuotationProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="new" />
        <Stack.Screen name="[id]" />
        <Stack.Screen 
          name="steps" 
          options={{
            presentation: 'modal',
            gestureEnabled: false,
          }}
        />
      </Stack>
    </QuotationProvider>
  );
}