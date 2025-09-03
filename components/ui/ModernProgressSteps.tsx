import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { Theme } from '../../constants/Theme';
import { ThemedText } from '../ThemedText';

interface ModernProgressStepsProps {
  currentStep: number;
  steps: Array<{
    title: string;
    subtitle?: string;
    icon?: keyof typeof Ionicons.glyphMap;
  }>;
  variant?: 'modern' | 'clean' | 'elegant';
  showLabels?: boolean;
  animated?: boolean;
  style?: ViewStyle;
}

export const ModernProgressSteps: React.FC<ModernProgressStepsProps> = ({
  currentStep,
  steps,
  variant = 'modern',
  showLabels = true,
  animated = true,
  style,
}) => {
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimations = useRef(steps.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    if (animated) {
      // Animação da linha de progresso
      Animated.timing(progressAnimation, {
        toValue: currentStep - 1,
        duration: 600,
        useNativeDriver: false,
      }).start();

      // Animação dos círculos
      scaleAnimations.forEach((anim, index) => {
        const stepNumber = index + 1;
        const targetScale = stepNumber === currentStep ? 1.1 : 1;
        
        Animated.spring(anim, {
          toValue: targetScale,
          useNativeDriver: true,
          tension: 150,
          friction: 8,
        }).start();
      });
    }
  }, [currentStep, animated, progressAnimation, scaleAnimations, steps.length]);

  const renderModernVariant = () => {
    return (
      <View style={[styles.container, style]}>
        {/* Linha de fundo */}
        <View style={styles.backgroundLine} />
        
        {/* Linha de progresso animada */}
        <Animated.View 
          style={[
            styles.progressLine,
            {
              width: progressAnimation.interpolate({
                inputRange: [0, steps.length - 1],
                outputRange: ['0%', '100%'],
                extrapolate: 'clamp',
              }),
            },
          ]} 
        />

        {/* Steps */}
        <View style={styles.stepsContainer}>
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === currentStep;
            const isCompleted = stepNumber < currentStep;
            const isUpcoming = stepNumber > currentStep;

            return (
              <View key={index} style={styles.stepWrapper}>
                {/* Círculo do step */}
                <Animated.View 
                  style={[
                    styles.stepCircle,
                    isCompleted && styles.stepCircleCompleted,
                    isActive && styles.stepCircleActive,
                    isUpcoming && styles.stepCircleUpcoming,
                    animated && { transform: [{ scale: scaleAnimations[index] }] }
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons 
                      name="checkmark" 
                      size={16} 
                      color="#ffffff" 
                    />
                  ) : (
                    <ThemedText style={[
                      styles.stepNumber,
                      isActive && styles.stepNumberActive,
                      isUpcoming && styles.stepNumberUpcoming,
                    ]}>
                      {stepNumber}
                    </ThemedText>
                  )}
                </Animated.View>

                {/* Labels */}
                {showLabels && (
                  <View style={styles.labelContainer}>
                    <ThemedText style={[
                      styles.stepTitle,
                      isActive && styles.stepTitleActive,
                      isCompleted && styles.stepTitleCompleted,
                    ]}>
                      {step.title}
                    </ThemedText>
                    {step.subtitle && (
                      <ThemedText style={[
                        styles.stepSubtitle,
                        isActive && styles.stepSubtitleActive,
                      ]}>
                        {step.subtitle}
                      </ThemedText>
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  const renderCleanVariant = () => {
    return (
      <View style={[styles.cleanContainer, style]}>
        <View style={styles.cleanStepsRow}>
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === currentStep;
            const isCompleted = stepNumber < currentStep;

            return (
              <React.Fragment key={index}>
                <View style={styles.cleanStepWrapper}>
                  {/* Indicador do step */}
                  <View style={[
                    styles.cleanStepIndicator,
                    isCompleted && styles.cleanStepIndicatorCompleted,
                    isActive && styles.cleanStepIndicatorActive,
                  ]}>
                    {isCompleted && (
                      <View style={styles.cleanCheckmark} />
                    )}
                  </View>
                  
                  {/* Label */}
                  {showLabels && (
                    <ThemedText style={[
                      styles.cleanStepLabel,
                      isActive && styles.cleanStepLabelActive,
                      isCompleted && styles.cleanStepLabelCompleted,
                    ]}>
                      {step.title}
                    </ThemedText>
                  )}
                </View>

                {/* Linha conectora */}
                {index < steps.length - 1 && (
                  <View style={[
                    styles.cleanConnector,
                    isCompleted && styles.cleanConnectorCompleted,
                  ]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
      </View>
    );
  };

  const renderElegantVariant = () => {
    return (
      <View style={[styles.elegantContainer, style]}>
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isActive = stepNumber === currentStep;
          const isCompleted = stepNumber < currentStep;

          return (
            <View key={index} style={styles.elegantStepWrapper}>
              {/* Card do step */}
              <View style={[
                styles.elegantStepCard,
                isActive && styles.elegantStepCardActive,
                isCompleted && styles.elegantStepCardCompleted,
              ]}>
                <View style={styles.elegantStepHeader}>
                  <View style={[
                    styles.elegantStepNumber,
                    isActive && styles.elegantStepNumberActive,
                    isCompleted && styles.elegantStepNumberCompleted,
                  ]}>
                    {isCompleted ? (
                      <Ionicons name="checkmark" size={14} color="#ffffff" />
                    ) : (
                      <ThemedText style={[
                        styles.elegantNumberText,
                        isActive && styles.elegantNumberTextActive,
                      ]}>
                        {stepNumber}
                      </ThemedText>
                    )}
                  </View>
                  
                  {showLabels && (
                    <View style={styles.elegantLabelContainer}>
                      <ThemedText style={[
                        styles.elegantStepTitle,
                        isActive && styles.elegantStepTitleActive,
                        isCompleted && styles.elegantStepTitleCompleted,
                      ]}>
                        {step.title}
                      </ThemedText>
                      {step.subtitle && (
                        <ThemedText style={styles.elegantStepSubtitle}>
                          {step.subtitle}
                        </ThemedText>
                      )}
                    </View>
                  )}
                </View>
              </View>

              {/* Linha conectora vertical */}
              {index < steps.length - 1 && (
                <View style={[
                  styles.elegantVerticalConnector,
                  isCompleted && styles.elegantVerticalConnectorCompleted,
                ]} />
              )}
            </View>
          );
        })}
      </View>
    );
  };

  switch (variant) {
    case 'clean':
      return renderCleanVariant();
    case 'elegant':
      return renderElegantVariant();
    default:
      return renderModernVariant();
  }
};

const styles = {
  // Modern variant styles
  container: {
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.md,
    position: 'relative' as const,
  },
  backgroundLine: {
    position: 'absolute' as const,
    top: 50,
    left: 40,
    right: 40,
    height: 3,
    backgroundColor: Theme.colors.neutralMuted,
    borderRadius: 2,
  },
  progressLine: {
    position: 'absolute' as const,
    top: 50,
    left: 40,
    height: 3,
    backgroundColor: Theme.colors.primary,
    borderRadius: 2,
  },
  stepsContainer: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'flex-start' as const,
  },
  stepWrapper: {
    alignItems: 'center' as const,
    flex: 1,
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.neutralMuted,
    borderWidth: 3,
    borderColor: Theme.colors.neutralLight,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  stepCircleCompleted: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  stepCircleActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primaryLight,
    ...Theme.shadows.medium,
  },
  stepCircleUpcoming: {
    backgroundColor: Theme.colors.background,
    borderColor: Theme.colors.border,
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Theme.colors.textSecondary,
  },
  stepNumberActive: {
    color: '#ffffff',
  },
  stepNumberUpcoming: {
    color: Theme.colors.textTertiary,
  },
  labelContainer: {
    marginTop: Theme.spacing.sm,
    alignItems: 'center' as const,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Theme.colors.textSecondary,
    textAlign: 'center' as const,
  },
  stepTitleActive: {
    color: Theme.colors.primary,
    fontWeight: '700' as const,
  },
  stepTitleCompleted: {
    color: Theme.colors.text,
  },
  stepSubtitle: {
    fontSize: 10,
    color: Theme.colors.textTertiary,
    textAlign: 'center' as const,
    marginTop: 2,
  },
  stepSubtitleActive: {
    color: Theme.colors.textSecondary,
  },

  // Clean variant styles
  cleanContainer: {
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
  },
  cleanStepsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
  },
  cleanStepWrapper: {
    alignItems: 'center' as const,
    flex: 1,
  },
  cleanStepIndicator: {
    width: 24,
    height: 4,
    backgroundColor: Theme.colors.neutralMuted,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cleanStepIndicatorCompleted: {
    backgroundColor: Theme.colors.primary,
  },
  cleanStepIndicatorActive: {
    backgroundColor: Theme.colors.primary,
    height: 6,
  },
  cleanCheckmark: {
    width: 8,
    height: 8,
    backgroundColor: '#ffffff',
    borderRadius: 4,
  },
  cleanStepLabel: {
    fontSize: 12,
    fontWeight: '500' as const,
    color: Theme.colors.textTertiary,
    textAlign: 'center' as const,
    marginTop: Theme.spacing.xs,
  },
  cleanStepLabelActive: {
    color: Theme.colors.primary,
    fontWeight: '600' as const,
  },
  cleanStepLabelCompleted: {
    color: Theme.colors.text,
  },
  cleanConnector: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
    marginHorizontal: Theme.spacing.xs,
  },
  cleanConnectorCompleted: {
    backgroundColor: Theme.colors.primary,
  },

  // Elegant variant styles
  elegantContainer: {
    paddingVertical: Theme.spacing.sm,
  },
  elegantStepWrapper: {
    marginBottom: Theme.spacing.sm,
  },
  elegantStepCard: {
    backgroundColor: Theme.colors.background,
    borderRadius: Theme.borderRadius.lg,
    padding: Theme.spacing.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  elegantStepCardActive: {
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primaryMuted,
    ...Theme.shadows.small,
  },
  elegantStepCardCompleted: {
    borderColor: Theme.colors.primaryLight,
    backgroundColor: Theme.colors.background,
  },
  elegantStepHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
  },
  elegantStepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.neutralMuted,
    borderWidth: 2,
    borderColor: Theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Theme.spacing.md,
  },
  elegantStepNumberActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  elegantStepNumberCompleted: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  elegantNumberText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: Theme.colors.textSecondary,
  },
  elegantNumberTextActive: {
    color: '#ffffff',
  },
  elegantLabelContainer: {
    flex: 1,
  },
  elegantStepTitle: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Theme.colors.text,
  },
  elegantStepTitleActive: {
    color: Theme.colors.primary,
    fontWeight: '700' as const,
  },
  elegantStepTitleCompleted: {
    color: Theme.colors.text,
  },
  elegantStepSubtitle: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  elegantVerticalConnector: {
    width: 2,
    height: 16,
    backgroundColor: Theme.colors.border,
    marginLeft: 27,
    marginVertical: 4,
  },
  elegantVerticalConnectorCompleted: {
    backgroundColor: Theme.colors.primary,
  },
};

export default ModernProgressSteps;