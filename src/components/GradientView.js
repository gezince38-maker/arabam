import React from 'react';
import { View, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

// Helper function to convert hex to rgba
const hexToRgba = (hex, alpha) => {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.slice(0, 2), 16);
  const g = parseInt(cleanHex.slice(2, 4), 16);
  const b = parseInt(cleanHex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Helper function to convert hex color with opacity string to rgba
const convertColor = (color) => {
  if (typeof color === 'string' && color.includes('rgba')) {
    return color;
  }
  
  // Check if it's hex + opacity string format (e.g., '#4a90e2' + '12')
  if (typeof color === 'string' && color.length === 9 && color.startsWith('#')) {
    const hex = color.slice(0, 7);
    const opacityHex = color.slice(7, 9);
    const opacity = parseInt(opacityHex, 16) / 255;
    return hexToRgba(hex, opacity);
  }
  
  // Check if it's hex color
  if (typeof color === 'string' && color.startsWith('#')) {
    return color;
  }
  
  return color;
};

/**
 * Platform-aware Gradient View
 * Her iki platformda da LinearGradient kullanır
 */
export default function GradientView({ colors, start, end, style, children, ...props }) {
  // Renkleri rgba formatına dönüştür (hem iOS hem Android için)
  const convertedColors = colors ? colors.map(color => {
    const converted = convertColor(color);
    // Eğer hala hex formatındaysa ve opacity string'i varsa, rgba'ya çevir
    if (typeof color === 'string' && color.length === 9 && color.startsWith('#')) {
      const hex = color.slice(0, 7);
      const opacityHex = color.slice(7, 9);
      const opacity = parseInt(opacityHex, 16) / 255;
      return hexToRgba(hex, opacity);
    }
    return converted;
  }) : colors;
  
  // Her iki platformda da LinearGradient kullan
  return (
    <LinearGradient
      colors={convertedColors}
      start={start || { x: 0, y: 0 }}
      end={end || { x: 1, y: 1 }}
      style={style}
      {...props}
    >
      {children}
    </LinearGradient>
  );
}

