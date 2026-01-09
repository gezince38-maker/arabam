import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { colors, typography } from '../constants/theme';

const AnimatedCircle = Circle;

export default function CircularProgress({ 
  value, 
  maxValue = 100, 
  size = 200, 
  strokeWidth = 16,
  label,
  subtitle,
  showValue = true 
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min((value / maxValue) * 100, 100);
  const offset = circumference - (percentage / 100) * circumference;

  // Renk hesaplama: kırmızıdan yeşile geçiş (Yumuşak tonlar)
  const getColor = (percent) => {
    if (percent >= 80) return colors.success; // Yumuşak yeşil
    if (percent >= 60) return colors.warning; // Yumuşak turuncu
    if (percent >= 40) return '#f5a623'; // Yumuşak turuncu
    return colors.error; // Yumuşak kırmızı
  };

  const progressColor = getColor(percentage);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* Background Circle */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.backgroundTertiary}
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        {/* Progress Circle */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={progressColor}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.content}>
        {showValue && (
          <Text style={[styles.value, { color: progressColor }]}>
            {Math.round(value)}
          </Text>
        )}
        {label && (
          <Text style={styles.label}>{label}</Text>
        )}
        {subtitle && (
          <Text style={styles.subtitle}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  svg: {
    position: 'absolute',
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  value: {
    fontSize: 48,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  label: {
    ...typography.h4,
    textAlign: 'center',
    marginTop: 4,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: 2,
  },
});

