import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

export default function InteractiveAlert({ 
  alert, 
  onPress, 
  onDismiss,
  index = 0 
}) {
  const slideAnim = useRef(new Animated.Value(-100)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Giriş animasyonu
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        delay: index * 100,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animasyonu (yüksek öncelik için)
    if (alert.priority === 'high') {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      ).start();
    }
  }, []);

  const handleDismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onDismiss) onDismiss();
    });
  };

  const iconColor = alert.priority === 'high' ? colors.error : colors.warning;
  const bgColor = alert.priority === 'high' ? colors.error + '12' : colors.warning + '12';

  return (
    <Animated.View
      style={[
        styles.alertContainer,
        {
          opacity: fadeAnim,
          transform: [
            { translateX: slideAnim },
            { scale: pulseAnim },
          ],
        },
      ]}
    >
      <TouchableOpacity
        style={[styles.alertCard, shadows.card]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={[styles.alertIconContainer, { backgroundColor: bgColor }]}>
          <Ionicons
            name={alert.priority === 'high' ? 'warning' : 'information-circle'}
            size={24}
            color={iconColor}
          />
        </View>
        <View style={styles.alertContent}>
          <Text style={styles.alertMessage}>{alert.message}</Text>
          {alert.estimatedCost && (
            <View style={styles.alertCostContainer}>
              <Ionicons name="cash" size={14} color={colors.primary} />
              <Text style={styles.alertCost}>
                {alert.estimatedCost.toLocaleString('tr-TR')} ₺
              </Text>
            </View>
          )}
          {alert.predictedDate && (
            <View style={styles.alertDateContainer}>
              <Ionicons name="calendar" size={14} color={colors.textTertiary} />
              <Text style={styles.alertDate}>
                {new Date(alert.predictedDate).toLocaleDateString('tr-TR', {
                  day: '2-digit',
                  month: 'short',
                })}
              </Text>
            </View>
          )}
        </View>
        {onDismiss && (
          <TouchableOpacity
            style={styles.dismissButton}
            onPress={handleDismiss}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  alertContainer: {
    marginBottom: spacing.md,
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  alertIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  alertContent: {
    flex: 1,
  },
  alertMessage: {
    ...typography.body,
    marginBottom: spacing.xs,
    fontWeight: '500',
  },
  alertCostContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  alertCost: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
    marginLeft: spacing.xs,
  },
  alertDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  alertDate: {
    ...typography.caption,
    color: colors.textTertiary,
    marginLeft: spacing.xs,
  },
  dismissButton: {
    padding: spacing.xs,
    marginLeft: spacing.sm,
  },
});

