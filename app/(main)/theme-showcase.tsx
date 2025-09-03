import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaLayout } from '../../components/SafeAreaLayout';
import { ThemedText } from '../../components/ThemedText';
import { Avatar, Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, ModernProgressSteps, StatusBadge } from '../../components/ui';
import { Theme } from '../../constants/Theme';

export default function ThemeShowcase() {
  const steps = [
    { title: 'Configurar', subtitle: 'Setup inicial' },
    { title: 'Personalizar', subtitle: 'Ajustar tema' },
    { title: 'Aplicar', subtitle: 'Finalizar' },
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
          🎨 Novo Tema Cioccoletti
        </ThemedText>
        
        <ThemedText style={{ 
          fontSize: 16, 
          color: Theme.colors.textSecondary,
          textAlign: 'center' as const,
          marginBottom: Theme.spacing.xxl,
        }}>
          Baseado na paleta #803117
        </ThemedText>

        {/* Paleta de Cores */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>🎯 Paleta de Cores Principal</CardTitle>
            <CardDescription>Cores extraídas da sua referência</CardDescription>
          </CardHeader>
          <CardContent>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.md }}>
              {/* Cor Principal */}
              <View style={{ alignItems: 'center', minWidth: 80 }}>
                <View style={{ 
                  width: 60, 
                  height: 60, 
                  backgroundColor: Theme.colors.primary,
                  borderRadius: 30,
                  marginBottom: Theme.spacing.xs,
                  ...Theme.shadows.medium,
                }} />
                <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, color: Theme.colors.text }}>
                  Principal
                </ThemedText>
                <ThemedText style={{ fontSize: 10, color: Theme.colors.textSecondary }}>
                  #803117
                </ThemedText>
              </View>

              {/* Cor Secundária */}
              <View style={{ alignItems: 'center', minWidth: 80 }}>
                <View style={{ 
                  width: 60, 
                  height: 60, 
                  backgroundColor: Theme.colors.secondary,
                  borderRadius: 30,
                  marginBottom: Theme.spacing.xs,
                  ...Theme.shadows.medium,
                }} />
                <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, color: Theme.colors.text }}>
                  Dourado
                </ThemedText>
                <ThemedText style={{ fontSize: 10, color: Theme.colors.textSecondary }}>
                  #DEB05B
                </ThemedText>
              </View>

              {/* Cor Accent */}
              <View style={{ alignItems: 'center', minWidth: 80 }}>
                <View style={{ 
                  width: 60, 
                  height: 60, 
                  backgroundColor: Theme.colors.accent,
                  borderRadius: 30,
                  marginBottom: Theme.spacing.xs,
                  ...Theme.shadows.medium,
                }} />
                <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, color: Theme.colors.text }}>
                  Accent
                </ThemedText>
                <ThemedText style={{ fontSize: 10, color: Theme.colors.textSecondary }}>
                  #B482A9
                </ThemedText>
              </View>

              {/* Cor Terciária */}
              <View style={{ alignItems: 'center', minWidth: 80 }}>
                <View style={{ 
                  width: 60, 
                  height: 60, 
                  backgroundColor: Theme.colors.tertiary,
                  borderRadius: 30,
                  marginBottom: Theme.spacing.xs,
                  ...Theme.shadows.medium,
                }} />
                <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, color: Theme.colors.text }}>
                  Roxo
                </ThemedText>
                <ThemedText style={{ fontSize: 10, color: Theme.colors.textSecondary }}>
                  #A03D9F
                </ThemedText>
              </View>

              {/* Cor Neutra */}
              <View style={{ alignItems: 'center', minWidth: 80 }}>
                <View style={{ 
                  width: 60, 
                  height: 60, 
                  backgroundColor: Theme.colors.neutral,
                  borderRadius: 30,
                  marginBottom: Theme.spacing.xs,
                  ...Theme.shadows.medium,
                  borderWidth: 1,
                  borderColor: Theme.colors.border,
                }} />
                <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, color: Theme.colors.text }}>
                  Neutro
                </ThemedText>
                <ThemedText style={{ fontSize: 10, color: Theme.colors.textSecondary }}>
                  #EEEDE3
                </ThemedText>
              </View>
            </View>
          </CardContent>
        </Card>

        {/* Componentes com Novo Tema */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>🧩 Componentes com Novo Tema</CardTitle>
            <CardDescription>Veja como os componentes ficaram com as novas cores</CardDescription>
          </CardHeader>
          <CardContent>
            {/* Avatars */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Avatars
              </ThemedText>
              <View style={{ flexDirection: 'row', gap: Theme.spacing.md, flexWrap: 'wrap' }}>
                <Avatar name="Ciocco" size="sm" />
                <Avatar name="Design" size="md" />
                <Avatar name="Novo Tema" size="lg" />
              </View>
            </View>

            {/* Badges */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Badges
              </ThemedText>
              <View style={{ flexDirection: 'row', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
                <Badge variant="default">Principal</Badge>
                <Badge variant="secondary">Secundário</Badge>
                <Badge variant="success">Sucesso</Badge>
                <Badge variant="warning">Aviso</Badge>
                <Badge variant="outline">Contorno</Badge>
              </View>
            </View>

            {/* Status Badges */}
            <View style={{ marginBottom: Theme.spacing.lg }}>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Status
              </ThemedText>
              <View style={{ flexDirection: 'row', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
                <StatusBadge status="active" />
                <StatusBadge status="pending" />
                <StatusBadge status="completed" />
              </View>
            </View>

            {/* Progress Steps */}
            <View>
              <ThemedText style={{ fontSize: 14, fontWeight: '600' as const, marginBottom: Theme.spacing.sm, color: Theme.colors.text }}>
                Progress Steps
              </ThemedText>
              <ModernProgressSteps
                currentStep={2}
                steps={steps}
                variant="modern"
                showLabels={true}
                animated={false}
              />
            </View>
          </CardContent>
        </Card>

        {/* Tipografia */}
        <Card style={{ marginBottom: Theme.spacing.xl }}>
          <CardHeader>
            <CardTitle>📝 Tipografia</CardTitle>
            <CardDescription>Hierarquia de texto com as novas cores</CardDescription>
          </CardHeader>
          <CardContent>
            <ThemedText style={[Theme.typography.h1, { color: Theme.colors.text, marginBottom: Theme.spacing.xs }]}>
              Título Principal H1
            </ThemedText>
            <ThemedText style={[Theme.typography.h2, { color: Theme.colors.primary, marginBottom: Theme.spacing.xs }]}>
              Título Secundário H2
            </ThemedText>
            <ThemedText style={[Theme.typography.h3, { color: Theme.colors.secondary, marginBottom: Theme.spacing.xs }]}>
              Título H3 com Dourado
            </ThemedText>
            <ThemedText style={[Theme.typography.body, { color: Theme.colors.text, marginBottom: Theme.spacing.xs }]}>
              Texto do corpo principal com a nova cor de texto baseada no marrom #803117.
            </ThemedText>
            <ThemedText style={[Theme.typography.bodySmall, { color: Theme.colors.textSecondary, marginBottom: Theme.spacing.xs }]}>
              Texto secundário em tom mais claro para melhor hierarquia visual.
            </ThemedText>
            <ThemedText style={[Theme.typography.caption, { color: Theme.colors.textTertiary }]}>
              Texto de legenda em tom mais sutil.
            </ThemedText>
          </CardContent>
        </Card>

        {/* Cards com Variantes */}
        <View style={{ 
          flexDirection: 'row', 
          gap: Theme.spacing.sm, 
          marginBottom: Theme.spacing.xl,
          flexWrap: 'wrap' 
        }}>
          <Card variant="default" style={{ flex: 1, minWidth: 150 }}>
            <CardContent>
              <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, textAlign: 'center' as const }}>
                Card Padrão
              </ThemedText>
            </CardContent>
          </Card>
          
          <Card variant="elevated" style={{ flex: 1, minWidth: 150 }}>
            <CardContent>
              <ThemedText style={{ fontSize: 12, fontWeight: '600' as const, textAlign: 'center' as const }}>
                Card Elevado
              </ThemedText>
            </CardContent>
          </Card>
        </View>

        <ThemedText style={{ 
          textAlign: 'center', 
          marginTop: Theme.spacing.lg, 
          color: Theme.colors.textSecondary,
          fontStyle: 'italic' as const,
        }}>
          ✨ Tema atualizado com sucesso! ✨
        </ThemedText>
      </ScrollView>
    </SafeAreaLayout>
  );
}