import { Platform } from 'react-native';

// Minimalist ve Temiz Tasarım - Pastel Tonlar ve Yumuşak Geçişler
export const colors = {
  // Background Colors - Minimalist Beyaz ve Açık Gri
  background: '#fafbfc', // Çok açık gri-beyaz (daha yumuşak)
  backgroundSecondary: '#ffffff', // Saf beyaz
  backgroundTertiary: '#f5f7fa', // Çok açık gri (pastel)
  cardBackground: '#ffffff', // Beyaz kartlar
  cardBorder: '#e8ecf0', // Çok açık gri border (daha yumuşak)
  
  // Primary Colors - Sakinleştirici Mavi Tonları
  primary: '#4a90e2', // Yumuşak mavi (lacivert yerine)
  primaryLight: '#6ba3e8', // Açık mavi (pastel)
  primaryDark: '#357abd', // Koyu mavi (vurgu için)
  primaryGradient: ['#4a90e2', '#6ba3e8'], // Yumuşak gradient
  
  // Accent Colors - Pastel ve Sakinleştirici Tonlar
  accent: '#4a90e2',
  success: '#52c9a2', // Yumuşak yeşil (pastel)
  warning: '#f5a623', // Yumuşak turuncu
  error: '#e74c3c', // Yumuşak kırmızı
  info: '#5dade2', // Yumuşak cyan
  
  // Text Colors - Koyu metinler açık arka plan üzerinde
  textPrimary: '#0f172a', // Çok koyu gri (siyaha yakın)
  textSecondary: '#334155', // Orta koyu gri
  textTertiary: '#64748b', // Orta gri
  textMuted: '#94a3b8', // Açık gri
  
  // Status Colors
  healthGood: '#10b981',
  healthMedium: '#f59e0b',
  healthBad: '#ef4444',
  
  // Category Colors - Pastel Tonlar (Daha Yumuşak)
  categoryMaintenance: '#4a90e2', // Yumuşak mavi
  categoryRepair: '#e74c3c', // Yumuşak kırmızı
  categoryFuel: '#52c9a2', // Yumuşak yeşil
  categoryTire: '#f5a623', // Yumuşak turuncu
  categoryTax: '#9b59b6', // Yumuşak mor
  categoryAccessory: '#e91e63', // Yumuşak pembe
  categoryInsurance: '#5dade2', // Yumuşak cyan
  categoryOther: '#95a5a6', // Yumuşak gri
  
  // Overlay ve Shadow
  overlay: 'rgba(15, 23, 42, 0.5)', // Modal overlay
  divider: '#e2e8f0', // Ayırıcı çizgiler
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 10,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  full: 9999,
};

export const typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    fontFamily: 'System', // Modern sans-serif
  },
  h2: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
    fontFamily: 'System',
  },
  h3: {
    fontSize: 20,
    fontWeight: '600',
    color: colors.textPrimary,
    letterSpacing: -0.2,
    fontFamily: 'System',
  },
  h4: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.textPrimary,
    fontFamily: 'System',
  },
  body: {
    fontSize: 16,
    fontWeight: '400',
    color: colors.textSecondary,
    lineHeight: 24,
    fontFamily: 'System',
  },
  bodySmall: {
    fontSize: 14,
    fontWeight: '400',
    color: colors.textTertiary,
    lineHeight: 20,
    fontFamily: 'System',
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    color: colors.textMuted,
    lineHeight: 16,
    fontFamily: 'System',
  },
  button: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.backgroundSecondary,
    fontFamily: 'System',
  },
};

export const shadows = {
  small: Platform.OS === 'android' 
    ? { elevation: 2 }
    : {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 3,
      },
  medium: Platform.OS === 'android' 
    ? { elevation: 4 }
    : {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
  large: Platform.OS === 'android' 
    ? { elevation: 8 }
    : {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.10,
        shadowRadius: 20,
      },
  card: Platform.OS === 'android' 
    ? { elevation: 3 }
    : {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 14,
      },
  soft: Platform.OS === 'android' 
    ? { elevation: 3 }
    : {
        shadowColor: '#4a90e2',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
};

// Animasyon sabitleri
export const animations = {
  duration: {
    fast: 200,
    normal: 300,
    slow: 500,
  },
  easing: {
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeInOut: 'ease-in-out',
  },
};

// Özel stil sabitleri
export const tabBarHeight = 70; // Alt panel yüksekliği
export const headerHeight = 60; // Üst başlık yüksekliği

// Pressable efektleri
export const pressableEffects = {
  scale: 0.97,
  opacity: 0.8,
};
