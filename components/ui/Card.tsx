import { Theme } from "@/constants/Theme";
import * as React from "react";
import { StyleSheet, View, ViewProps } from "react-native";

interface CardProps extends ViewProps {
  className?: string;
}

function Card({ className, style, children, ...props }: CardProps) {
  return (
    <View style={[styles.card, style]} {...props}>
      {children}
    </View>
  )
}

function CardHeader({ className, style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.header, style]} {...props}>
      {children}
    </View>
  )
}

function CardTitle({ className, style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.title, style]} {...props}>
      {children}
    </View>
  )
}

function CardDescription({ className, style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.description, style]} {...props}>
      {children}
    </View>
  )
}

function CardContent({ className, style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.content, style]} {...props}>
      {children}
    </View>
  )
}

function CardFooter({ className, style, children, ...props }: ViewProps) {
  return (
    <View style={[styles.footer, style]} {...props}>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    marginBottom: 12,
    ...Theme.shadows.medium,
  },
  header: {
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: Theme.colors.text,
    marginBottom: 4,
  },
  description: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  content: {
    flex: 1,
  },
  footer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.borderLight,
  },
})

export {
    Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle
};
