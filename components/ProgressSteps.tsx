import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';

interface ProgressStepsProps {
  current: number;
  steps: Array<{
    title: string;
    subtitle?: string;
    icon?: keyof typeof Ionicons.glyphMap;
  }>;
  showLabels?: boolean;
  variant?: 'default' | 'compact' | 'minimal';
  animated?: boolean;
}

export default function ProgressSteps({ 
  current, 
  steps, 
  showLabels = true,
  variant = 'default',
  animated = true
}: ProgressStepsProps) {
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const scaleAnimations = useRef(steps.map(() => new Animated.Value(1))).current;

  useEffect(() => {
    if (animated) {
      // Animação da barra de progresso
      Animated.timing(progressAnimation, {
        toValue: ((current - 1) / (steps.length - 1)) * 100,
        duration: 600,
        useNativeDriver: false,
      }).start();

      // Animação de escala dos círculos
      scaleAnimations.forEach((anim, index) => {
        const stepNumber = index + 1;
        const targetScale = stepNumber === current ? 1.1 : 1;
        
        Animated.spring(anim, {
          toValue: targetScale,
          useNativeDriver: true,
          tension: 150,
          friction: 8,
        }).start();
      });
    }
  }, [current, animated, progressAnimation, scaleAnimations, steps.length]);

  const renderMinimalVariant = () => {
    const progressWidth = progressAnimation.interpolate({
      inputRange: [0, 100],
      outputRange: ['0%', '100%'],
      extrapolate: 'clamp',
    });

    return (
      <View style={styles.minimalContainer}>
        <View style={styles.minimalProgressTrack}>
          <Animated.View 
            style={[
              styles.minimalProgressFill,
              { width: progressWidth }
            ]} 
          />
        </View>
        <View style={styles.minimalStepIndicators}>
          {steps.map((_, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === current;
            const isCompleted = stepNumber < current;
            
            return (
              <View 
                key={index}
                style={[
                  styles.minimalStepDot,
                  isCompleted && styles.minimalStepDotCompleted,
                  isActive && styles.minimalStepDotActive,
                ]}
              />
            );
          })}
        </View>
        <Text style={styles.minimalStepText}>
          Etapa {current} de {steps.length}: {steps[current - 1]?.title}
        </Text>
      </View>
    );
  };

  const renderCompactVariant = () => {
    return (
      <View style={styles.compactContainer}>
        <View style={styles.compactStepsRow}>
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === current;
            const isCompleted = stepNumber < current;
            const isUpcoming = stepNumber > current;

            return (
              <React.Fragment key={index}>
                <Animated.View 
                  style={[
                    styles.compactStepCircle,
                    isCompleted && styles.stepCircleCompleted,
                    isActive && styles.stepCircleActive,
                    isUpcoming && styles.stepCircleUpcoming,
                    animated && { transform: [{ scale: scaleAnimations[index] }] }
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={14} color="#fff" />
                  ) : (
                    <Text style={[
                      styles.compactStepNumber,
                      isCompleted && styles.stepNumberCompleted,
                      isActive && styles.stepNumberActive,
                      isUpcoming && styles.stepNumberUpcoming,
                    ]}>
                      {stepNumber}
                    </Text>
                  )}
                </Animated.View>

                {index < steps.length - 1 && (
                  <View style={[
                    styles.compactConnector,
                    (isCompleted || (stepNumber < current)) && styles.connectorCompleted,
                  ]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
        
        {showLabels && (
          <Text style={styles.compactCurrentStepLabel}>
            {steps[current - 1]?.title}
          </Text>
        )}
      </View>
    );
  };

  const renderDefaultVariant = () => {
    return (
      <View style={styles.container}>
        <View style={styles.stepsContainer}>
          {steps.map((step, index) => {
            const stepNumber = index + 1;
            const isActive = stepNumber === current;
            const isCompleted = stepNumber < current;
            const isUpcoming = stepNumber > current;

            return (
              <React.Fragment key={index}>
                <View style={styles.stepWrapper}>
                  <Animated.View style={[
                    styles.stepCircle,
                    isCompleted && styles.stepCircleCompleted,
                    isActive && styles.stepCircleActive,
                    isUpcoming && styles.stepCircleUpcoming,
                    animated && { transform: [{ scale: scaleAnimations[index] }] }
                  ]}>
                    {isCompleted ? (
                      <Ionicons name="checkmark" size={18} color="#fff" />
                    ) : step.icon && isActive ? (
                      <Ionicons 
                        name={step.icon} 
                        size={18} 
                        color={isActive ? '#fff' : Theme.colors.textSecondary} 
                      />
                    ) : (
                      <Text style={[
                        styles.stepNumber,
                        isCompleted && styles.stepNumberCompleted,
                        isActive && styles.stepNumberActive,
                        isUpcoming && styles.stepNumberUpcoming,
                      ]}>
                        {stepNumber}
                      </Text>
                    )}
                  </Animated.View>

                  {showLabels && (
                    <View style={styles.labelContainer}>
                      <Text style={[
                        styles.stepTitle,
                        isActive && styles.stepTitleActive,
                        isCompleted && styles.stepTitleCompleted,
                      ]}>
                        {step.title}
                      </Text>
                      {step.subtitle && (
                        <Text style={[
                          styles.stepSubtitle,
                          isActive && styles.stepSubtitleActive,
                        ]}>
                          {step.subtitle}
                        </Text>
                      )}
                    </View>
                  )}
                </View>

                {index < steps.length - 1 && (
                  <View style={[
                    styles.connector,
                    (isCompleted || (stepNumber < current)) && styles.connectorCompleted,
                  ]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
      </View>
    );
  };

  switch (variant) {
    case 'minimal':
      return renderMinimalVariant();
    case 'compact':
      return renderCompactVariant();
    default:
      return renderDefaultVariant();
  }
}

const styles = StyleSheet.create({
  // Default variant styles
  container: {
    paddingVertical: Theme.spacing.lg,
    paddingHorizontal: Theme.spacing.xl,
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
  },
  stepsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  stepWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  stepCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginBottom: Theme.spacing.sm,
    ...Theme.shadows.small,
  },
  stepCircleCompleted: {
    backgroundColor: Theme.colors.success,
    borderColor: Theme.colors.success,
  },
  stepCircleActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  stepCircleUpcoming: {
    backgroundColor: Theme.colors.background,
    borderColor: Theme.colors.border,
  },
  stepNumber: {
    fontSize: 16,
    fontWeight: '700',
  },
  stepNumberCompleted: {
    color: Theme.colors.textLight,
  },
  stepNumberActive: {
    color: Theme.colors.textLight,
  },
  stepNumberUpcoming: {
    color: Theme.colors.textSecondary,
  },
  labelContainer: {
    alignItems: 'center',
    maxWidth: 100,
  },
  stepTitle: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    color: Theme.colors.textSecondary,
  },
  stepTitleActive: {
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  stepTitleCompleted: {
    color: Theme.colors.text,
    fontWeight: '600',
  },
  stepSubtitle: {
    fontSize: 10,
    color: Theme.colors.textTertiary,
    textAlign: 'center',
    marginTop: 2,
  },
  stepSubtitleActive: {
    color: Theme.colors.primary,
  },
  connector: {
    position: 'absolute',
    top: 22,
    left: '50%',
    right: '-50%',
    height: 2,
    backgroundColor: Theme.colors.border,
    zIndex: -1,
  },
  connectorCompleted: {
    backgroundColor: Theme.colors.success,
  },

  // Compact variant styles
  compactContainer: {
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: Theme.colors.background,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.borderLight,
  },
  compactStepsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactStepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginHorizontal: Theme.spacing.xs,
  },
  compactStepNumber: {
    fontSize: 14,
    fontWeight: '600',
  },
  compactConnector: {
    flex: 1,
    height: 2,
    backgroundColor: Theme.colors.border,
    marginHorizontal: Theme.spacing.xs,
  },
  compactCurrentStepLabel: {
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.primary,
    marginTop: Theme.spacing.sm,
  },

  // Minimal variant styles
  minimalContainer: {
    paddingVertical: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: Theme.colors.background,
  },
  minimalProgressTrack: {
    height: 4,
    backgroundColor: Theme.colors.borderLight,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: Theme.spacing.sm,
  },
  minimalProgressFill: {
    height: '100%',
    backgroundColor: Theme.colors.primary,
    borderRadius: 2,
  },
  minimalStepIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: Theme.spacing.sm,
  },
  minimalStepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.border,
  },
  minimalStepDotCompleted: {
    backgroundColor: Theme.colors.success,
  },
  minimalStepDotActive: {
    backgroundColor: Theme.colors.primary,
  },
  minimalStepText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    textAlign: 'center',
  },
});