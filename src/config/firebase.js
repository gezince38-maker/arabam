import { initializeApp } from 'firebase/app';
import { getFirestore, initializeFirestore } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { getStorage } from 'firebase/storage';

// Firebase yapılandırma bilgileri
// Firebase Console > Project Settings > Your apps > Web app
const firebaseConfig = {
  apiKey: "AIzaSyC4_8pG3i537u66AKwhCbEuj4_XR8a8t8A",
  authDomain: "arabam-ebe80.firebaseapp.com",
  projectId: "arabam-ebe80",
  storageBucket: "arabam-ebe80.firebasestorage.app",
  messagingSenderId: "820007960892",
  appId: "1:820007960892:web:422367deb5f2092e271e39",
  measurementId: "G-C8SQJSVQ1Y" // Analytics için (opsiyonel)
};

// Google Sign-In için Client ID'ler
// Firebase Console > Authentication > Sign-in method > Google > Web client ID
export const GOOGLE_WEB_CLIENT_ID = "820007960892-bsgugfff6e3r958qnsj9192ir82pa7fs.apps.googleusercontent.com";

// Android Client ID (Development build için gerekli)
// Google Cloud Console > APIs & Services > Credentials > OAuth client ID > Android
export const GOOGLE_ANDROID_CLIENT_ID = "820007960892-lckrkmnumk870kpmde8330b5ra0stgpg.apps.googleusercontent.com";

// Firebase'i initialize et
let app;
let db;
let auth;
let storage;

try {
  app = initializeApp(firebaseConfig);
  
  // Firestore'u initialize et (React Native için long polling kullan)
  try {
    db = initializeFirestore(app, {
      experimentalForceLongPolling: true,
    });
  } catch (e) {
    // Eğer zaten initialize edilmişse, getFirestore kullan
    db = getFirestore(app);
  }
  
  // Auth'u initialize et
  auth = getAuth(app);
  
  // Storage'ı initialize et
  storage = getStorage(app);
  
  console.log('Firebase initialized successfully');
} catch (error) {
  console.error('Firebase initialization error:', error);
  // Hata durumunda bile export et ki uygulama çökmesin
  if (!app) {
    app = null;
  }
  if (!db) {
    db = null;
  }
  if (!auth) {
    auth = null;
  }
  if (!storage) {
    storage = null;
  }
}

export { db, auth, app, storage };
export default app;

