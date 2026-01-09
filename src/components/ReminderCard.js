import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

export default function ReminderCard({ reminder, onPress }) {
  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return colors.error;
      case 'medium':
        return colors.warning;
      default:
        return colors.info;
    }
  };

  const getPriorityIcon = (priority) => {
    switch (priority) {
      case 'high':
        return 'alert-circle';
      case 'medium':
        return 'information-circle';
      default:
        return 'checkmark-circle';
    }
  };

  return (
    <TouchableOpacity
      style={[styles.card, shadows.card]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: getPriorityColor(reminder.priority) + '15' }]}>
        <Ionicons
          name={getPriorityIcon(reminder.priority)}
          size={24}
          color={getPriorityColor(reminder.priority)}
        />
      </View>
      <View style={styles.content}>
        <Text style={styles.message}>{reminder.message}</Text>
        {reminder.daysUntil !== null && (
          <View style={styles.details}>
            <Ionicons name="calendar" size={14} color={colors.textTertiary} />
            <Text style={styles.detailText}>
              {reminder.daysUntil === 0 
                ? 'Bugün' 
                : `${reminder.daysUntil} gün sonra`}
            </Text>
            {reminder.kmRemaining > 0 && (
              <>
                <Ionicons name="speedometer" size={14} color={colors.textTertiary} style={styles.detailIcon} />
                <Text style={styles.detailText}>
                  {reminder.kmRemaining.toLocaleString('tr-TR')} km
                </Text>
              </>
            )}
          </View>
        )}
      </View>
      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  content: {
    flex: 1,
  },
  message: {
    ...typography.body,
    fontWeight: '500',
    marginBottom: spacing.xs,
  },
  details: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginLeft: spacing.xs,
  },
  detailIcon: {
    marginLeft: spacing.sm,
  },
});

