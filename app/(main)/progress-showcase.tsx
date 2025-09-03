import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { SafeAreaLayout } from '../../components/SafeAreaLayout';
import { ThemedText } from '../../components/ThemedText';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, ModernProgressSteps } from '../../components/ui';
import { Theme } from '../../constants/Theme';

export default function ProgressStepsShowcase() {
  const [modernStep, setModernStep] = useState(2);
  const [cleanStep, setCleanStep] = useState(1);
  const [elegantStep, setElegantStep] = useState(3);

  const steps = [
    { title: 'Informações', subtitle: 'Dados básicos', icon: 'information-circle' as const },
    { title: 'Produtos', subtitle: 'Selecionar itens', icon: 'list' as const },
    { title: 'Finalização', subtitle: 'Confirmar pedido', icon: 'checkmark-circle' as const },
    { title: 'Pagamento', subtitle: 'Processar pagamento', icon: 'card' as const },
  ];

  const kycSteps = [
    { title: 'Personal Details', subtitle: 'Basic information' },
    { title: 'ID Proof', subtitle: 'Upload documents' },
    { title: 'Bank Details', subtitle: 'Financial info' },
  ];

  return (
    <SafeAreaLayout>
      <ScrollView style={{ flex: 1, padding: Theme.spacing.lg }}>
        <ThemedText style={{ 
          fontSize: 28, 
          fontWeight: '700' as const, 
          marginBottom: Theme.spacing.sm,
          color: Theme.colors.text,
          textAlign: 'center' as const,
        }}>
          🎨 Progress Steps Showcase
        </ThemedText>
        
        <ThemedText style={{ 
          fontSize: 16, 
          color: Theme.colors.textSecondary,
          textAlign: 'center' as const,
          marginBottom: Theme.spacing.xxl,
        }}>
          Componentes modernos inspirados no shadcn-ui
        </ThemedText>

        {/* Modern Variant */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>🚀 Modern Variant</CardTitle>
            <CardDescription>Design com linha de progresso animada e círculos destacados</CardDescription>
          </CardHeader>
          <CardContent>
            <ModernProgressSteps
              currentStep={modernStep}
              steps={steps}
              variant="modern"
              showLabels={true}
              animated={true}
            />
            
            <View style={{ 
              flexDirection: 'row', 
              gap: Theme.spacing.sm, 
              marginTop: Theme.spacing.lg,
              justifyContent: 'center'
            }}>
              <TouchableOpacity onPress={() => setModernStep(Math.max(1, modernStep - 1))}>
                <Badge variant="outline">Anterior</Badge>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setModernStep(Math.min(steps.length, modernStep + 1))}>
                <Badge variant="default">Próximo</Badge>
              </TouchableOpacity>
            </View>
          </CardContent>
        </Card>

        {/* Clean Variant - KYC Style */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>✨ Clean Variant</CardTitle>
            <CardDescription>Estilo minimalista inspirado no upload KYC</CardDescription>
          </CardHeader>
          <CardContent>
            <ModernProgressSteps
              currentStep={cleanStep}
              steps={kycSteps}
              variant="clean"
              showLabels={true}
              animated={true}
            />
            
            <View style={{ 
              flexDirection: 'row', 
              gap: Theme.spacing.sm, 
              marginTop: Theme.spacing.lg,
              justifyContent: 'center'
            }}>
              <TouchableOpacity onPress={() => setCleanStep(Math.max(1, cleanStep - 1))}>
                <Badge variant="outline">Previous</Badge>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setCleanStep(Math.min(kycSteps.length, cleanStep + 1))}>
                <Badge variant="success">Next</Badge>
              </TouchableOpacity>
            </View>
          </CardContent>
        </Card>

        {/* Elegant Variant */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>💎 Elegant Variant</CardTitle>
            <CardDescription>Cards verticais com conexões elegantes</CardDescription>
          </CardHeader>
          <CardContent>
            <ModernProgressSteps
              currentStep={elegantStep}
              steps={steps}
              variant="elegant"
              showLabels={true}
              animated={true}
            />
            
            <View style={{ 
              flexDirection: 'row', 
              gap: Theme.spacing.sm, 
              marginTop: Theme.spacing.lg,
              justifyContent: 'center'
            }}>
              <TouchableOpacity onPress={() => setElegantStep(Math.max(1, elegantStep - 1))}>
                <Badge variant="outline">Anterior</Badge>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setElegantStep(Math.min(steps.length, elegantStep + 1))}>
                <Badge variant="default">Próximo</Badge>
              </TouchableOpacity>
            </View>
          </CardContent>
        </Card>

        {/* Comparação de Variantes */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>📊 Comparação de Variantes</CardTitle>
            <CardDescription>Todas as variantes lado a lado</CardDescription>
          </CardHeader>
          <CardContent>
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ 
                fontSize: 14, 
                fontWeight: '600' as const, 
                marginBottom: Theme.spacing.sm,
                color: Theme.colors.text 
              }}>
                Modern (Passo 2/4)
              </ThemedText>
              <ModernProgressSteps
                currentStep={2}
                steps={steps}
                variant="modern"
                showLabels={false}
                animated={false}
              />
            </View>

            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ 
                fontSize: 14, 
                fontWeight: '600' as const, 
                marginBottom: Theme.spacing.sm,
                color: Theme.colors.text 
              }}>
                Clean (Passo 2/3)
              </ThemedText>
              <ModernProgressSteps
                currentStep={2}
                steps={kycSteps}
                variant="clean"
                showLabels={false}
                animated={false}
              />
            </View>

            <View>
              <ThemedText style={{ 
                fontSize: 14, 
                fontWeight: '600' as const, 
                marginBottom: Theme.spacing.sm,
                color: Theme.colors.text 
              }}>
                Elegant (Passo 3/4)
              </ThemedText>
              <ModernProgressSteps
                currentStep={3}
                steps={steps}
                variant="elegant"
                showLabels={true}
                animated={false}
              />
            </View>
          </CardContent>
        </Card>

        <ThemedText style={{ 
          textAlign: 'center', 
          marginTop: Theme.spacing.lg, 
          color: Theme.colors.textSecondary,
          fontStyle: 'italic' as const,
        }}>
          ✨ Escolha a variante que melhor se adequa ao seu design! ✨
        </ThemedText>
      </ScrollView>
    </SafeAreaLayout>
  );
}