import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import ClientCard from '../../components/ClientCard';
import { SafeAreaLayout } from '../../components/SafeAreaLayout';
import { ThemedText } from '../../components/ThemedText';
import { Avatar, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, ModernProgressSteps, StatusBadge } from '../../components/ui';
import { Theme } from '../../constants/Theme';

export default function ComponentsDemo() {
  const [currentStep, setCurrentStep] = useState(1);

  const steps = [
    { title: 'Informações', subtitle: 'Dados básicos', icon: 'information-circle' as const },
    { title: 'Produtos', subtitle: 'Selecionar itens', icon: 'list' as const },
    { title: 'Finalização', subtitle: 'Confirmar pedido', icon: 'checkmark-circle' as const },
  ];

  const mockClient = {
    id: '1',
    name: 'Maria Silva',
    email: 'maria@email.com',
    whatsapp: '11999999999',
    status: 'active' as const,
    addresses: [{ id: '1', street: 'Rua A, 123' }],
    lastOrder: '15/12/2024',
    avatar: undefined,
  };

  return (
    <SafeAreaLayout>
      <ScrollView style={{ flex: 1, padding: Theme.spacing.lg }}>
        <ThemedText style={{ 
          fontSize: 24, 
          fontWeight: '700' as const, 
          marginBottom: Theme.spacing.xl,
          color: Theme.colors.text 
        }}>
          🎨 Componentes Modernos
        </ThemedText>

        {/* Cards Demo */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>Cards Modernos</CardTitle>
            <CardDescription>Novos componentes com design elegante</CardDescription>
          </CardHeader>
          <CardContent>
            <ThemedText>Cards com shadow e bordas arredondadas funcionando!</ThemedText>
          </CardContent>
        </Card>

        {/* Avatar Demo */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>Avatars</CardTitle>
            <CardDescription>Avatars com fallback de iniciais</CardDescription>
          </CardHeader>
          <CardContent>
            <View style={{ flexDirection: 'row', gap: Theme.spacing.md, flexWrap: 'wrap' }}>
              <Avatar name="Maria Silva" size="xs" />
              <Avatar name="João Santos" size="sm" />
              <Avatar name="Ana Costa" size="md" />
              <Avatar name="Pedro Lima" size="lg" />
            </View>
          </CardContent>
        </Card>

        {/* Badges Demo */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>Badges</CardTitle>
            <CardDescription>Indicadores de status</CardDescription>
          </CardHeader>
          <CardContent>
            <View style={{ flexDirection: 'row', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
              <Badge variant="default">Padrão</Badge>
              <Badge variant="success">Sucesso</Badge>
              <Badge variant="warning">Aviso</Badge>
              <Badge variant="error">Erro</Badge>
            </View>
            <View style={{ flexDirection: 'row', gap: Theme.spacing.sm, marginTop: Theme.spacing.md, flexWrap: 'wrap' }}>
              <StatusBadge status="pending" />
              <StatusBadge status="approved" />
              <StatusBadge status="active" />
            </View>
          </CardContent>
        </Card>

        {/* Modern Progress Steps Demo */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>Progress Steps Moderno</CardTitle>
            <CardDescription>Novos designs inspirados no shadcn-ui</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Variante Modern */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Variante Modern
              </ThemedText>
              <ModernProgressSteps
                currentStep={currentStep}
                steps={steps}
                variant="modern"
                showLabels={true}
                animated={true}
              />
            </View>

            {/* Variante Clean */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Variante Clean
              </ThemedText>
              <ModernProgressSteps
                currentStep={currentStep}
                steps={steps}
                variant="clean"
                showLabels={true}
                animated={true}
              />
            </View>

            {/* Variante Elegant */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Variante Elegant
              </ThemedText>
              <ModernProgressSteps
                currentStep={currentStep}
                steps={steps}
                variant="elegant"
                showLabels={true}
                animated={true}
              />
            </View>

            {/* Controles */}
            <View style={{ 
              flexDirection: 'row', 
              gap: Theme.spacing.sm, 
              marginTop: Theme.spacing.lg,
              justifyContent: 'center'
            }}>
              <TouchableOpacity onPress={() => setCurrentStep(Math.max(1, currentStep - 1))}>
                <Badge variant="outline">
                  Anterior
                </Badge>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCurrentStep(Math.min(steps.length, currentStep + 1))}>
                <Badge variant="default">
                  Próximo
                </Badge>
              </TouchableOpacity>
            </View>
          </CardContent>
        </Card>
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>Client Card Modernizado</CardTitle>
            <CardDescription>Novo design do card de cliente</CardDescription>
          </CardHeader>
          <CardContent>
            <ClientCard
              client={mockClient}
              onPress={() => console.log('Cliente clicado')}
              showActions={true}
              compact={false}
            />
          </CardContent>
        </Card>

        <ThemedText style={{ 
          textAlign: 'center', 
          marginTop: Theme.spacing.lg, 
          color: Theme.colors.textSecondary 
        }}>
          ✨ Componentes modernos funcionando! ✨
        </ThemedText>
      </ScrollView>
    </SafeAreaLayout>
  );
}