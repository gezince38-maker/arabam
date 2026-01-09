import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TextInput,
  TouchableOpacity,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import LottieView from 'lottie-react-native';
import {
  loginUser,
  registerUser,
  signInWithGoogle,
  signInWithApple,
  signInAsGuest,
  resetPassword,
  getAuthErrorMessage,
  onAuthStateChange,
} from '../services/authService';
import { GOOGLE_WEB_CLIENT_ID } from '../config/firebase';
import PrivacyPolicyModal from '../components/PrivacyPolicyModal';
import PreInformationModal from '../components/PreInformationModal';

const { width, height } = Dimensions.get('window');

export default function LoginScreen({ navigation }) {
  // State Management
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showPreInfoModal, setShowPreInfoModal] = useState(false);
  
  // Gizlilik Politikası URL'si - GitHub Pages veya başka bir URL
  const PRIVACY_POLICY_URL = 'https://gezince38-maker.github.io/arabam-privacy-policy/'; // Buraya gerçek URL'yi ekleyin

  // Animation Values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const emailGlowAnim = useRef(new Animated.Value(0)).current;
  const passwordGlowAnim = useRef(new Animated.Value(0)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  // Colors - Modern Premium Palette
  const colors = {
    primary: '#6366f1', // Indigo
    primaryDark: '#4f46e5',
    primaryLight: '#818cf8',
    secondary: '#8b5cf6', // Purple
    background: '#0f172a', // Dark slate
    backgroundLight: '#1e293b',
    card: 'rgba(255, 255, 255, 0.95)',
    cardGlass: 'rgba(255, 255, 255, 0.1)',
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    textLight: '#94a3b8',
    border: 'rgba(148, 163, 184, 0.2)',
    borderFocused: '#6366f1',
    error: '#ef4444',
    success: '#10b981',
    google: '#4285f4',
    facebook: '#1877f2',
  };

  // Initialize animations on mount
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Email focus animation
  useEffect(() => {
    Animated.timing(emailGlowAnim, {
      toValue: emailFocused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [emailFocused]);

  // Password focus animation
  useEffect(() => {
    Animated.timing(passwordGlowAnim, {
      toValue: passwordFocused ? 1 : 0,
      duration: 200,
      useNativeDriver: false,
    }).start();
  }, [passwordFocused]);

  // Auth state listener
  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user) {
        // Kullanıcı giriş yaptığında MainTabs'a yönlendir ve Profile tab'ına git
        navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
      }
    });
    return () => unsubscribe();
  }, [navigation]);

  // Button press animation
  const animateButtonPress = () => {
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
  };

  // Handlers
  const handleEmailLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Hata', 'Lütfen e-posta ve şifre giriniz.');
      return;
    }

    animateButtonPress();
    setLoading(true);
    try {
      await loginUser(email.trim(), password);
      // Giriş başarılı, MainTabs'a yönlendir ve Profile tab'ına git
      navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
    } catch (error) {
      Alert.alert('Giriş Hatası', getAuthErrorMessage(error));
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Hata', 'Lütfen e-posta ve şifre giriniz.');
      return;
    }

    if (password.length < 6) {
      Alert.alert('Hata', 'Şifre en az 6 karakter olmalıdır.');
      return;
    }

    animateButtonPress();
    setLoading(true);
    try {
      await registerUser(email.trim(), password, displayName.trim() || null);
      // Kayıt başarılı, otomatik olarak giriş yapıldı - MainTabs'a yönlendir ve Profile tab'ına git
      setIsLogin(true);
      setPassword('');
      navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
    } catch (error) {
      Alert.alert('Kayıt Hatası', getAuthErrorMessage(error));
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    animateButtonPress();
    setLoading(true);
    try {
      // signInWithGoogle artık Firebase config'den GOOGLE_WEB_CLIENT_ID'yi otomatik alıyor
      await signInWithGoogle();
      // Google girişi başarılı, MainTabs'a yönlendir ve Profile tab'ına git
      navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
    } catch (error) {
      console.error('Google Sign-In hatası:', error);
      setLoading(false);
      
      // Hata mesajını güvenli bir şekilde göster
      const errorMessage = getAuthErrorMessage(error) || error.message || 'Bilinmeyen bir hata oluştu';
      
      // Alert'i setTimeout ile geciktirerek render sorunlarını önle
      setTimeout(() => {
        Alert.alert('Google Girişi Hatası', errorMessage);
      }, 100);
    }
  };

  const handleAppleSignIn = async () => {
    if (Platform.OS !== 'ios') {
      Alert.alert('Hata', 'Apple Sign-In sadece iOS cihazlarda çalışır.');
      return;
    }

    animateButtonPress();
    setLoading(true);
    try {
      await signInWithApple();
      // Apple girişi başarılı, MainTabs'a yönlendir ve Profile tab'ına git
      navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
    } catch (error) {
      if (!error.message?.includes('canceled') && !error.message?.includes('cancelled')) {
        Alert.alert('Apple Girişi Hatası', getAuthErrorMessage(error));
      }
      setLoading(false);
    }
  };

  const handleGuestSignIn = async () => {
    animateButtonPress();
    setLoading(true);
    try {
      await signInAsGuest();
      // Misafir girişi başarılı, MainTabs'a yönlendir ve Profile tab'ına git
      navigation.replace('MainTabs', { screen: 'Profile', params: { screen: 'ProfileMain' } });
    } catch (error) {
      Alert.alert('Misafir Girişi Hatası', getAuthErrorMessage(error));
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Hata', 'Lütfen e-posta adresinizi giriniz.');
      return;
    }

    try {
      await resetPassword(email.trim());
      Alert.alert('Başarılı', 'Şifre sıfırlama e-postası gönderildi.');
    } catch (error) {
      Alert.alert('Hata', getAuthErrorMessage(error));
    }
  };

  // Animated styles
  const emailBorderColor = emailGlowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.borderFocused],
  });

  const emailShadowOpacity = emailGlowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.3],
  });

  const passwordBorderColor = passwordGlowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [colors.border, colors.borderFocused],
  });

  const passwordShadowOpacity = passwordGlowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.3],
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      <LinearGradient
        colors={['#0f172a', '#1e293b', '#334155']}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        {/* Geri Butonu */}
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <View style={styles.backButtonContainer}>
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardView}
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Animated Container */}
            <Animated.View
              style={[
                styles.animatedContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }],
                },
              ]}
            >
              {/* Header Section */}
              <View style={styles.header}>
                <View style={styles.logoContainer}>
                  <View style={styles.logoGradient}>
                    <LottieView
                      source={require('../../assets/lottie/car.json')}
                      autoPlay
                      loop
                      style={styles.lottieAnimation}
                    />
                  </View>
                </View>
                <Text style={styles.welcomeText}>
                  {isLogin ? 'Hoş Geldin' : 'Kayıt Ol'}
                </Text>
                <Text style={styles.subtitleText}>
                  {isLogin
                    ? 'Hesabına giriş yap ve devam et'
                    : 'Yeni hesap oluştur ve başla'}
                </Text>
              </View>

              {/* Card Container */}
              <View style={styles.cardContainer}>
                {/* Registration Name Field */}
                {!isLogin && (
                  <View style={styles.inputWrapper}>
                    <Ionicons
                      name="person-outline"
                      size={22}
                      color={colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Ad Soyad"
                      placeholderTextColor={colors.textLight}
                      value={displayName}
                      onChangeText={setDisplayName}
                      autoCapitalize="words"
                    />
                  </View>
                )}

                {/* Email Input */}
                <Animated.View
                  style={[
                    styles.inputWrapper,
                    {
                      borderColor: emailBorderColor,
                      shadowOpacity: emailShadowOpacity,
                    },
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={22}
                    color={emailFocused ? colors.primary : colors.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="E-posta"
                    placeholderTextColor={colors.textLight}
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={() => setEmailFocused(true)}
                    onBlur={() => setEmailFocused(false)}
                  />
                </Animated.View>

                {/* Password Input */}
                <Animated.View
                  style={[
                    styles.inputWrapper,
                    {
                      borderColor: passwordBorderColor,
                      shadowOpacity: passwordShadowOpacity,
                    },
                  ]}
                >
                  <Ionicons
                    name="lock-closed-outline"
                    size={22}
                    color={passwordFocused ? colors.primary : colors.textSecondary}
                    style={styles.inputIcon}
                  />
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    placeholder="Şifre"
                    placeholderTextColor={colors.textLight}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={styles.eyeIcon}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={22}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                </Animated.View>

                {/* Forgot Password */}
                {isLogin && (
                  <TouchableOpacity
                    onPress={handleForgotPassword}
                    style={styles.forgotPassword}
                  >
                    <Text style={styles.forgotPasswordText}>Şifremi Unuttum</Text>
                  </TouchableOpacity>
                )}

                {/* Login/Register Button */}
                <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                  <TouchableOpacity
                    onPress={isLogin ? handleEmailLogin : handleRegister}
                    disabled={loading}
                    activeOpacity={0.9}
                  >
                    <LinearGradient
                      colors={[colors.primary, colors.primaryDark]}
                      style={styles.primaryButton}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    >
                      {loading ? (
                        <Text style={styles.buttonText}>Yükleniyor...</Text>
                      ) : (
                        <Text style={styles.buttonText}>
                          {isLogin ? 'Giriş Yap' : 'Kayıt Ol'}
                        </Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </Animated.View>

                {/* Divider */}
                <View style={styles.dividerContainer}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>veya</Text>
                  <View style={styles.dividerLine} />
                </View>

                {/* Social Login Buttons */}
                <View style={styles.socialButtonsContainer}>
                  {/* Google Button */}
                  {Platform.OS === 'android' && (
                    <TouchableOpacity
                      style={[styles.socialButton, styles.fullWidthButton]}
                      onPress={handleGoogleSignIn}
                      disabled={loading}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="logo-google" size={24} color={colors.google} />
                      <Text style={styles.socialButtonText}>Google ile Giriş Yap</Text>
                    </TouchableOpacity>
                  )}

                  {/* Apple Button */}
                  {Platform.OS === 'ios' && (
                    <TouchableOpacity
                      style={[styles.socialButton, styles.appleButton, styles.fullWidthButton]}
                      onPress={handleAppleSignIn}
                      disabled={loading}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="logo-apple" size={24} color="#ffffff" />
                      <Text style={[styles.socialButtonText, styles.appleButtonText]}>
                        Apple ile Giriş Yap
                      </Text>
                    </TouchableOpacity>
                  )}

                  {/* Guest Button */}
                  <TouchableOpacity
                    style={[styles.socialButton, styles.guestButton, styles.fullWidthButton]}
                    onPress={handleGuestSignIn}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="person-outline" size={24} color={colors.primary} />
                    <Text style={[styles.socialButtonText, styles.guestButtonText]}>
                      Misafir olarak Giriş Yap
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Toggle Login/Register */}
                <View style={styles.toggleContainer}>
                  <Text style={styles.toggleText}>
                    {isLogin ? 'Hesabın yok mu? ' : 'Zaten hesabın var mı? '}
                  </Text>
                  <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
                    <Text style={styles.toggleLink}>
                      {isLogin ? 'Kayıt Ol' : 'Giriş Yap'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Privacy Policy and Pre-Information Text */}
                <View style={styles.agreementContainer}>
                  <Text style={styles.agreementText}>
                    Devam ederek{' '}
                    <Text
                      style={styles.agreementLink}
                      onPress={() => setShowPreInfoModal(true)}
                    >
                      Ön Bilgilendirme
                    </Text>
                    {' ve '}
                    <Text
                      style={styles.agreementLink}
                      onPress={() => setShowPrivacyModal(true)}
                    >
                      Gizlilik Politikasını
                    </Text>
                    {' onaylamış olursunuz.'}
                  </Text>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>

      {/* Modals */}
      <PrivacyPolicyModal
        visible={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
        privacyPolicyUrl={PRIVACY_POLICY_URL}
      />
      <PreInformationModal
        visible={showPreInfoModal}
        onClose={() => setShowPreInfoModal(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 40,
    left: 20,
    zIndex: 1000,
    elevation: 10,
  },
  backButtonContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 100 : 90,
    paddingBottom: 20,
  },
  animatedContainer: {
    flex: 1,
  },
  // Header Styles
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logoContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 24,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
    overflow: 'hidden',
    backgroundColor: 'rgba(99, 102, 241, 0.1)',
  },
  logoGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottieAnimation: {
    width: '100%',
    height: '100%',
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  subtitleText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontWeight: '400',
  },
  // Card Styles
  cardContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 32,
    padding: 28,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  // Input Styles
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 2,
    paddingHorizontal: 18,
    paddingVertical: 16,
    marginBottom: 16,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
    fontWeight: '500',
  },
  passwordInput: {
    paddingRight: 12,
  },
  eyeIcon: {
    padding: 4,
  },
  // Button Styles
  forgotPassword: {
    alignSelf: 'flex-end',
    marginBottom: 24,
    marginTop: -8,
  },
  forgotPasswordText: {
    fontSize: 14,
    color: '#6366f1',
    fontWeight: '600',
  },
  primaryButton: {
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  // Divider Styles
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    marginHorizontal: 16,
    fontSize: 14,
    color: '#94a3b8',
    fontWeight: '500',
  },
  // Social Buttons
  socialButtonsContainer: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 24,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    gap: 8,
  },
  fullWidthButton: {
    width: '100%',
  },
  appleButton: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  appleButtonText: {
    color: '#ffffff',
  },
  guestButton: {
    borderColor: '#6366f1',
  },
  guestButtonText: {
    color: '#6366f1',
  },
  socialButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  // Toggle Styles
  toggleContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 15,
    color: '#64748b',
  },
  toggleLink: {
    fontSize: 15,
    color: '#6366f1',
    fontWeight: '700',
  },
  // Agreement Styles
  agreementContainer: {
    marginTop: 20,
    paddingHorizontal: 4,
  },
  agreementText: {
    fontSize: 13,
    lineHeight: 20,
    color: '#64748b',
    textAlign: 'center',
  },
  agreementLink: {
    fontSize: 13,
    color: '#6366f1',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
