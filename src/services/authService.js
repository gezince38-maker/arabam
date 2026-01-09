import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
  updateEmail,
  updatePassword,
  GoogleAuthProvider,
  OAuthProvider,
  signInWithCredential,
  getAdditionalUserInfo
} from 'firebase/auth';
import { auth, GOOGLE_WEB_CLIENT_ID, GOOGLE_ANDROID_CLIENT_ID } from '../config/firebase';
import { Platform } from 'react-native';

// Expo paketleri (opsiyonel - sadece Expo projeleri için)
let AuthSession, WebBrowser, AppleAuthentication;
if (Platform.OS !== 'web') {
  try {
    AuthSession = require('expo-auth-session');
    WebBrowser = require('expo-web-browser');
    if (WebBrowser.maybeCompleteAuthSession) {
      WebBrowser.maybeCompleteAuthSession();
    }
    console.log('Expo auth packages loaded successfully');
  } catch (e) {
    console.error('Expo auth packages not installed:', e);
    AuthSession = null;
    WebBrowser = null;
  }
  
  // Apple Authentication (sadece iOS için)
  if (Platform.OS === 'ios') {
    try {
      AppleAuthentication = require('expo-apple-authentication');
    } catch (e) {
      console.log('expo-apple-authentication not installed:', e.message);
      AppleAuthentication = null;
    }
  }
}

/**
 * Yeni kullanıcı kaydı
 */
export const registerUser = async (email, password, displayName = null) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    if (!userCredential || !userCredential.user) {
      throw new Error('User registration failed: No user returned');
    }
    if (displayName) {
      await updateProfile(userCredential.user, { displayName });
    }
    return userCredential.user;
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};

/**
 * Kullanıcı girişi
 */
export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    if (!userCredential || !userCredential.user) {
      throw new Error('Login failed: No user returned');
    }
    return userCredential.user;
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

/**
 * Misafir olarak giriş yap (Anonymous Authentication)
 */
export const signInAsGuest = async () => {
  try {
    const userCredential = await signInAnonymously(auth);
    if (!userCredential || !userCredential.user) {
      throw new Error('Anonymous sign-in failed: No user returned');
    }
    return userCredential.user;
  } catch (error) {
    console.error('Anonymous sign-in error:', error);
    throw error;
  }
};

/**
 * Kullanıcı çıkışı
 */
export const logoutUser = async () => {
  try {
    await signOut(auth);
  } catch (error) {
    console.error('Logout error:', error);
    throw error;
  }
};

/**
 * Mevcut kullanıcıyı al
 */
export const getCurrentUser = () => {
  return auth.currentUser;
};

/**
 * Auth state değişikliklerini dinle
 */
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

/**
 * Şifre sıfırlama e-postası gönder
 */
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
  } catch (error) {
    console.error('Password reset error:', error);
    throw error;
  }
};

/**
 * Kullanıcı profilini güncelle
 */
export const updateUserProfile = async (updates) => {
  try {
    const user = auth.currentUser;
    if (!user) {
      throw new Error('No user logged in');
    }
    
    if (updates.displayName) {
      await updateProfile(user, { displayName: updates.displayName });
    }
    if (updates.email) {
      await updateEmail(user, updates.email);
    }
    if (updates.password) {
      await updatePassword(user, updates.password);
    }
    
    return user;
  } catch (error) {
    console.error('Profile update error:', error);
    throw error;
  }
};

/**
 * Google ile giriş yap (Native Google Sign-In - Direkt Firebase)
 * 
 * @react-native-google-signin/google-signin kullanarak direkt Firebase Authentication
 * 
 * Gereksinimler:
 * 1. Firebase Console > Authentication > Sign-in method > Google > Enable
 * 2. Android Client ID Firebase Console'da yapılandırılmış olmalı
 */
export const signInWithGoogle = async () => {
  try {
    // Native Google Sign-In paketini yükle
    let GoogleSignin;
    try {
      GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
    } catch (e) {
      throw new Error(
        '@react-native-google-signin/google-signin paketi yüklü değil.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. npm install @react-native-google-signin/google-signin\n' +
        '2. npx expo run:android (yeniden build)'
      );
    }

    // Platform kontrolü
    if (Platform.OS !== 'android') {
      throw new Error('Native Google Sign-In şu anda sadece Android için destekleniyor.');
    }

    // Google Sign-In'i yapılandır
    const clientId = Platform.OS === 'android' && GOOGLE_ANDROID_CLIENT_ID 
      ? GOOGLE_ANDROID_CLIENT_ID 
      : GOOGLE_WEB_CLIENT_ID;

    if (!clientId) {
      throw new Error(
        'Google Client ID bulunamadı.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Google\n' +
        '2. Android Client ID\'yi src/config/firebase.js dosyasına ekleyin'
      );
    }

    // Google Sign-In yapılandırması
    GoogleSignin.configure({
      webClientId: GOOGLE_WEB_CLIENT_ID, // Firebase için Web Client ID gerekli
      offlineAccess: true, // Token refresh için
      forceCodeForRefreshToken: true,
    });

    console.log('🔐 Google Sign-In başlatılıyor (Native)...');
    
    // Google Sign-In yap
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const userInfo = await GoogleSignin.signIn();
    
    if (!userInfo || !userInfo.data) {
      throw new Error('Google sign-in başarısız: Kullanıcı bilgisi alınamadı');
    }

    console.log('✅ Google Sign-In başarılı, Firebase Authentication ile giriş yapılıyor...');

    // ID token al
    const { idToken } = await GoogleSignin.getTokens();
    
    if (!idToken) {
      throw new Error('Google sign-in başarısız: ID token alınamadı');
    }

    // Firebase credential oluştur
    const googleCredential = GoogleAuthProvider.credential(idToken);
    
    // Firebase'e giriş yap
    const userCredential = await signInWithCredential(auth, googleCredential);
    
    if (!userCredential || !userCredential.user) {
      throw new Error('Google sign-in başarısız: Firebase\'den kullanıcı döndürülmedi');
    }

    console.log('✅ Firebase Google Sign-In başarılı! Kullanıcı:', userCredential.user.email);

    // Kullanıcı bilgilerini kontrol et
    try {
      const additionalInfo = getAdditionalUserInfo(userCredential);
      if (additionalInfo?.isNewUser) {
        console.log('🆕 Yeni kullanıcı kaydı oluşturuldu');
      }
    } catch (infoError) {
      // Bu hata kritik değil
      console.log('Kullanıcı bilgisi alınamadı (kritik değil):', infoError);
    }

    return userCredential.user;
  } catch (error) {
    console.error('❌ Google sign-in error:', error);
    
    // Kullanıcı iptal ettiyse
    if (error.code === 'SIGN_IN_CANCELLED' || error.message?.includes('cancel')) {
      throw new Error('Google girişi kullanıcı tarafından iptal edildi');
    }
    
    // Firebase Authentication hataları
    if (error.code === 'auth/invalid-credential') {
      throw new Error(
        'Firebase Authentication hatası: Geçersiz credential.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Google\n' +
        '2. Google provider\'ının etkin olduğundan emin olun\n' +
        '3. Android Client ID\'nin doğru olduğundan emin olun'
      );
    } else if (error.code === 'auth/operation-not-allowed') {
      throw new Error(
        'Google Sign-In Firebase\'de etkin değil.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Google\n' +
        '2. "Enable" butonuna tıklayın\n' +
        '3. Android Client ID\'yi girin ve kaydedin'
      );
    }
    
    throw error;
  }
};

/**
 * Google ile giriş yap (Web için - alternatif yöntem)
 * Not: React Native'de signInWithPopup çalışmaz, bu yüzden signInWithGoogle kullanılmalı
 */
export const signInWithGoogleWeb = async () => {
  try {
    // React Native'de signInWithPopup çalışmaz
    // Bu yüzden signInWithGoogle fonksiyonunu kullan
    if (Platform.OS !== 'web') {
      // React Native için expo-auth-session kullan
      // Client ID Firebase Console'dan alınmalı
      throw new Error('React Native için signInWithGoogle kullanın. Web Client ID gerekli.');
    }
    
    // Web için (şimdilik desteklenmiyor, signInWithRedirect kullanılabilir)
    throw new Error('Web platformu için Google Sign-In henüz yapılandırılmamış. Lütfen signInWithGoogle kullanın.');
  } catch (error) {
    console.error('Google sign-in error:', error);
    throw error;
  }
};

/**
 * Hata mesajlarını Türkçe'ye çevir
 */
export const getAuthErrorMessage = (error) => {
  const errorCode = error.code;
  const errorMessages = {
    'auth/email-already-in-use': 'Bu e-posta adresi zaten kullanılıyor.',
    'auth/invalid-email': 'Geçersiz e-posta adresi.',
    'auth/operation-not-allowed': 'E-posta/Şifre ile kayıt şu anda devre dışı. Lütfen Firebase Console > Authentication > Sign-in method > Email/Password bölümünden etkinleştirin.',
    'auth/weak-password': 'Şifre çok zayıf. En az 6 karakter olmalıdır.',
    'auth/user-disabled': 'Bu kullanıcı hesabı devre dışı bırakılmış.',
    'auth/user-not-found': 'Bu e-posta adresine kayıtlı kullanıcı bulunamadı.',
    'auth/wrong-password': 'Girdiğiniz şifre hatalı. Lütfen tekrar deneyin.',
    'auth/invalid-credential': 'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.',
    'auth/invalid-login-credentials': 'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.',
    'auth/network-request-failed': 'Ağ hatası. İnternet bağlantınızı kontrol edin.',
    'auth/too-many-requests': 'Çok fazla başarısız giriş denemesi. Lütfen daha sonra tekrar deneyin.',
    'auth/requires-recent-login': 'Bu işlem için tekrar giriş yapmanız gerekiyor.',
    'auth/popup-closed-by-user': 'Giriş penceresi kullanıcı tarafından kapatıldı.',
    'auth/cancelled-popup-request': 'Giriş işlemi iptal edildi.',
    'auth/account-exists-with-different-credential': 'Bu e-posta adresi farklı bir giriş yöntemi ile kayıtlı.',
  };
  
  // Eğer hata kodu listede yoksa, mesajı kontrol et
  if (!errorMessages[errorCode]) {
    // Firebase'in yeni versiyonlarında invalid-credential hatası için özel kontrol
    if (errorCode === 'auth/invalid-credential' || errorCode === 'auth/invalid-login-credentials') {
      return 'E-posta adresi veya şifre hatalı. Lütfen bilgilerinizi kontrol edip tekrar deneyin.';
    }
    // Hata mesajında "password" veya "şifre" geçiyorsa
    if (error.message && (error.message.toLowerCase().includes('password') || error.message.toLowerCase().includes('şifre'))) {
      return 'Girdiğiniz şifre hatalı. Lütfen tekrar deneyin.';
    }
  }
  
  return errorMessages[errorCode] || error.message || 'Bir hata oluştu. Lütfen tekrar deneyin.';
};

/**
 * Apple ile giriş yap (Native Apple Sign-In - Direkt Firebase)
 * 
 * expo-apple-authentication kullanarak direkt Firebase Authentication
 * 
 * Gereksinimler:
 * 1. Firebase Console > Authentication > Sign-in method > Apple > Enable
 * 2. Apple Developer Portal'da Sign in with Apple etkinleştirilmeli
 * 3. Firebase Console'da Apple Sign-In yapılandırılmalı (Service ID, Team ID, Key ID, Private Key)
 * 
 * Not: Sadece iOS 13+ cihazlarda çalışır, Android'de çalışmaz
 */
export const signInWithApple = async () => {
  try {
    // Platform kontrolü
    if (Platform.OS !== 'ios') {
      throw new Error('Apple Sign-In sadece iOS cihazlarda çalışır');
    }

    // Native Apple Authentication paketini kontrol et
    if (!AppleAuthentication) {
      throw new Error(
        'expo-apple-authentication paketi yüklü değil.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. npx expo install expo-apple-authentication\n' +
        '2. npx expo run:ios (yeniden build)'
      );
    }

    // Apple Sign-In'in mevcut olup olmadığını kontrol et
    const isAvailable = await AppleAuthentication.isAvailableAsync();
    if (!isAvailable) {
      throw new Error('Apple Sign-In bu cihazda mevcut değil (iOS 13+ gerekli)');
    }

    console.log('🍎 Apple Sign-In başlatılıyor (Native)...');

    // Apple ile giriş yap
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });

    // Identity token kontrolü
    const { identityToken } = credential;
    
    if (!identityToken) {
      throw new Error('Apple Sign-In başarısız: identityToken alınamadı');
    }

    console.log('✅ Apple Sign-In başarılı, Firebase Authentication ile giriş yapılıyor...');

    // Firebase Apple Auth Provider oluştur
    const appleProvider = new OAuthProvider('apple.com');
    
    // Firebase credential oluştur
    let firebaseCredential;
    try {
      if (credential.nonce) {
        // Nonce varsa kullan (daha güvenli)
        firebaseCredential = appleProvider.credential({
          idToken: identityToken,
          rawNonce: credential.nonce,
        });
      } else {
        // Nonce yoksa sadece idToken kullan
        firebaseCredential = appleProvider.credential({
          idToken: identityToken,
        });
      }
    } catch (credentialError) {
      console.error('❌ Firebase credential oluşturma hatası:', credentialError);
      throw new Error(
        'Firebase credential oluşturulamadı.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Apple\n' +
        '2. Apple provider\'ı etkinleştirin\n' +
        '3. Service ID, Team ID, Key ID ve Private Key bilgilerini girin'
      );
    }

    // Firebase'e giriş yap
    const userCredential = await signInWithCredential(auth, firebaseCredential);
    
    if (!userCredential || !userCredential.user) {
      throw new Error('Apple sign-in başarısız: Firebase\'den kullanıcı döndürülmedi');
    }

    console.log('✅ Firebase Apple Sign-In başarılı! Kullanıcı:', userCredential.user.email);

    // Kullanıcı bilgilerini güncelle (ilk girişte)
    if (credential.fullName) {
      const displayName = `${credential.fullName.givenName || ''} ${credential.fullName.familyName || ''}`.trim();
      if (displayName && userCredential.user) {
        try {
          await updateProfile(userCredential.user, { displayName });
          console.log('✅ Kullanıcı adı güncellendi:', displayName);
        } catch (profileError) {
          // Bu hata kritik değil
          console.log('Kullanıcı adı güncellenemedi (kritik değil):', profileError);
        }
      }
    }

    // Kullanıcı bilgilerini kontrol et
    try {
      const additionalInfo = getAdditionalUserInfo(userCredential);
      if (additionalInfo?.isNewUser) {
        console.log('🆕 Yeni kullanıcı kaydı oluşturuldu');
      }
    } catch (infoError) {
      // Bu hata kritik değil
      console.log('Kullanıcı bilgisi alınamadı (kritik değil):', infoError);
    }

    return userCredential.user;
  } catch (error) {
    console.error('❌ Apple sign-in error:', error);
    
    // Kullanıcı iptal ettiyse
    if (error.code === 'ERR_REQUEST_CANCELED' || error.message?.includes('canceled') || error.message?.includes('cancelled')) {
      throw new Error('Apple girişi kullanıcı tarafından iptal edildi');
    }
    
    // Firebase Authentication hataları
    if (error.code === 'auth/invalid-credential') {
      throw new Error(
        'Firebase Authentication hatası: Geçersiz credential.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Apple\n' +
        '2. Apple provider\'ının etkin olduğundan emin olun\n' +
        '3. Service ID, Team ID, Key ID ve Private Key bilgilerinin doğru olduğundan emin olun'
      );
    } else if (error.code === 'auth/operation-not-allowed') {
      throw new Error(
        'Apple Sign-In Firebase\'de etkin değil.\n\n' +
        'Yapılması gerekenler:\n' +
        '1. Firebase Console > Authentication > Sign-in method > Apple\n' +
        '2. "Enable" butonuna tıklayın\n' +
        '3. Service ID, Team ID, Key ID ve Private Key bilgilerini girin'
      );
    }
    
    throw error;
  }
};

