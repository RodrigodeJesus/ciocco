import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';

export default function MainTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Platform.select({ ios: Theme.colors.primary, default: Theme.colors.primary }),
        tabBarInactiveTintColor: Theme.colors.textTertiary,
        tabBarStyle: {
          backgroundColor: Theme.colors.background,
          borderTopWidth: 0.5, // Adiciona a borda na parte superior
          borderTopColor: Theme.colors.border, // Cor da borda (ajuste conforme o tema)
          //borderTopWidth: 1, // Espessura da borda (1 pixel por padrão)
          paddingTop: 8,
          height: Platform.select({ ios: 88, android: 70 }),
          paddingBottom: Platform.select({ ios: 28, android: 8 }),
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -2 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
            },
            android: {
              elevation: 8,
            },
          }),
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: ({ color }) => <Ionicons name="home" size={24} color={color} /> }}
      />
      <Tabs.Screen
        name="orders/index"
        options={{ title: 'Encomendas', tabBarIcon: ({ color }) => <Ionicons name="receipt" size={24} color={color} /> }}
      />
      <Tabs.Screen
        name="clients"
        options={{ title: 'Clientes', tabBarIcon: ({ color }) => <Ionicons name="people" size={24} color={color} /> }}
      />
      <Tabs.Screen
        name="budgets"
        options={{ title: 'Orçamentos', tabBarIcon: ({ color }) => <Ionicons name="reader" size={24} color={color} /> }} // Alterado para calculator
        
      />
      <Tabs.Screen
        name="kitchen/index"
    options={{ title: 'Cozinha', tabBarIcon: ({ color }) => <Ionicons name="restaurant" size={24} color={color} /> }}
      />
      {/* Produtos removido do menu inferior e acessível apenas pelo menu lateral */}

      {/* Rotas ocultas do budgets */}
      <Tabs.Screen name="budgets/new" options={{ href: null }} />
      <Tabs.Screen name="budgets/[id]" options={{ href: null }} />
      <Tabs.Screen name="budgets/steps" options={{ href: null }} />

      {/* Rotas ocultas do clients */}
      <Tabs.Screen name="clients/[id]" options={{ href: null }} />
      <Tabs.Screen name="clients/new" options={{ href: null }} />
      <Tabs.Screen name="clients/edit" options={{ href: null }} />
      <Tabs.Screen name="clients/address-new" options={{ href: null }} />
      <Tabs.Screen name="clients/address-edit" options={{ href: null }} />

      {/* Rotas ocultas do products */}
      <Tabs.Screen name="products/[id]" options={{ href: null }} />
      <Tabs.Screen name="products/new" options={{ href: null }} />
      <Tabs.Screen name="products/edit" options={{ href: null }} />
      <Tabs.Screen name="products" options={{ href: null }} />

      {/* Rotas ocultas gerais */}
      <Tabs.Screen name="register/index" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="settings/categories" options={{ href: null }} />
    </Tabs>
  );
}