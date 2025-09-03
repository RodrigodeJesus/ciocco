import { Theme } from '@/constants/Theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface ProgressStepsProps {
  current: number;
  steps: Array<{
    title: string;
    subtitle?: string;
    icon?: keyof typeof Ionicons.glyphMap;
  }>;
  showLabels?: boolean;
}

export default function ProgressSteps({ current, steps, showLabels = true }: ProgressStepsProps) {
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
                {/* Circle com ícone ou número */}
                <View style={[
                  styles.stepCircle,
                  isCompleted && styles.stepCircleCompleted,
                  isActive && styles.stepCircleActive,
                  isUpcoming && styles.stepCircleUpcoming,
                ]}>
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={16} color="#fff" />
                  ) : step.icon && isActive ? (
                    <Ionicons name={step.icon} size={16} color={isActive ? '#fff' : Theme.colors.textSecondary} />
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
                </View>

                {/* Labels */}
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

              {/* Linha conectora */}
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
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginBottom: 8,
  },
  stepCircleCompleted: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  stepCircleActive: {
    backgroundColor: Theme.colors.primary,
    borderColor: Theme.colors.primary,
  },
  stepCircleUpcoming: {
    backgroundColor: '#fff',
    borderColor: Theme.colors.border,
  },
  stepNumber: {
    fontSize: 16,
    fontWeight: '700',
  },
  stepNumberCompleted: {
    color: '#fff',
  },
  stepNumberActive: {
    color: '#fff',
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
    color: Theme.colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
  },
  stepSubtitleActive: {
    color: Theme.colors.primary,
  },
  connector: {
    position: 'absolute',
    top: 20,
    left: '50%',
    right: '-50%',
    height: 2,
    backgroundColor: Theme.colors.border,
    zIndex: -1,
  },
  connectorCompleted: {
    backgroundColor: Theme.colors.primary,
  },
});