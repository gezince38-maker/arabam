import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography } from '../constants/theme';
import ModernButton from './ModernButton';

export default function EmptyState({
  icon = 'document-outline',
  title,
  subtitle,
  actionLabel,
  onAction,
  iconColor,
  iconSize = 64,
}) {
  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, iconColor && { backgroundColor: iconColor + '10' }]}>
        <Ionicons 
          name={icon} 
          size={iconSize} 
          color={iconColor || colors.primary} 
        />
      </View>
      {title && (
        <Text style={styles.title}>{title}</Text>
      )}
      {subtitle && (
        <Text style={styles.subtitle}>{subtitle}</Text>
      )}
      {actionLabel && onAction && (
        <View style={styles.actionContainer}>
          <ModernButton
            title={actionLabel}
            onPress={onAction}
            variant="outline"
            size="medium"
            style={styles.actionButton}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl * 2,
    paddingHorizontal: spacing.xl,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: spacing.lg,
    lineHeight: 20,
  },
  actionContainer: {
    marginTop: spacing.md,
    width: '100%',
    maxWidth: 200,
  },
  actionButton: {
    width: '100%',
  },
});

