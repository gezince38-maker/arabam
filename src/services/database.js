import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  updateDoc,
  arrayUnion,
  serverTimestamp 
} from 'firebase/firestore';
import { db, auth, storage } from '../config/firebase';
import { ref, uploadBytes, uploadString, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import * as FileSystem from 'expo-file-system/legacy';

// Firebase Storage bucket URL
const STORAGE_BUCKET = 'arabam-ebe80.firebasestorage.app';

// Collection names
const COLLECTIONS = {
  VEHICLES: 'vehicles',
  EXPENSES: 'expenses',
  FUEL_RECORDS: 'fuelRecords',
  MAINTENANCE_RECORDS: 'maintenanceRecords',
  AI_ALERTS: 'aiAlerts',
  REPAIR_SHARES: 'repairShares',
  USER_PROFILES: 'userProfiles',
  NOTIFICATIONS: 'notifications',
};

// Helper function to get current user ID
const getCurrentUserId = () => {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User not authenticated');
  }
  return user.uid;
};

// Helper function to convert Firestore timestamp to ISO string
const convertTimestamp = (timestamp) => {
  if (timestamp && timestamp.toDate) {
    return timestamp.toDate().toISOString();
  }
  return timestamp || new Date().toISOString();
};

// Helper function to convert Firestore document to plain object
const convertDoc = (doc) => {
  const data = doc.data();
  return {
    ...data,
    id: doc.id,
    shareId: data.shareId || doc.id, // shareId field'ı yoksa id'yi kullan
    createdAt: convertTimestamp(data.createdAt),
    updatedAt: convertTimestamp(data.updatedAt),
  };
};

// Vehicle Operations
export const getVehicles = async () => {
  try {
    const userId = getCurrentUserId();
    const vehiclesRef = collection(db, COLLECTIONS.VEHICLES);
    const q = query(vehiclesRef, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => convertDoc(doc));
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting vehicles:', error);
    throw error;
  }
};

export const saveVehicle = async (vehicle) => {
  try {
    const userId = getCurrentUserId();
    const vehicleId = vehicle.vehicleId || doc(collection(db, COLLECTIONS.VEHICLES)).id;
    const vehicleRef = doc(db, COLLECTIONS.VEHICLES, vehicleId);
    
    const vehicleData = {
      ...vehicle,
      vehicleId,
      userId,
      createdAt: vehicle.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(vehicleRef, vehicleData, { merge: true });
    return { ...vehicleData, id: vehicleId };
  } catch (error) {
    console.error('Error saving vehicle:', error);
    throw error;
  }
};

// Expense Operations
export const getExpenses = async (vehicleId = null) => {
  try {
    const userId = getCurrentUserId();
    const expensesRef = collection(db, COLLECTIONS.EXPENSES);
    let expenses = [];
    
    try {
      let q = query(expensesRef, where('userId', '==', userId));
      
      if (vehicleId) {
        q = query(expensesRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
      }
      
      q = query(q, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      expenses = querySnapshot.docs.map(doc => convertDoc(doc));
    } catch (error) {
      // Index hatası durumunda orderBy olmadan çek ve client-side'da sırala
      if (error.code === 'failed-precondition' && error.message.includes('index')) {
        console.warn('Firestore index missing for expenses. Fetching without orderBy and sorting client-side.');
        let fallbackQ = query(expensesRef, where('userId', '==', userId));
        if (vehicleId) {
          fallbackQ = query(expensesRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
        }
        const fallbackSnapshot = await getDocs(fallbackQ);
        expenses = fallbackSnapshot.docs.map(doc => convertDoc(doc));
        
        // Client-side'da sırala
        if (expenses.length > 0) {
          expenses.sort((a, b) => {
            const dateA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
            const dateB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
            return dateB - dateA; // Descending order
          });
        }
      } else {
        throw error;
      }
    }
    
    return expenses;
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting expenses:', error);
    return [];
  }
};

export const saveExpense = async (expense) => {
  try {
    const userId = getCurrentUserId();
    const expenseId = expense.expenseId || doc(collection(db, COLLECTIONS.EXPENSES)).id;
    const expenseRef = doc(db, COLLECTIONS.EXPENSES, expenseId);
    
    const expenseData = {
      ...expense,
      expenseId,
      userId,
      createdAt: expense.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(expenseRef, expenseData, { merge: true });
    return { ...expenseData, id: expenseId };
  } catch (error) {
    console.error('Error saving expense:', error);
    throw error;
  }
};

export const deleteExpense = async (expenseId) => {
  try {
    const expenseRef = doc(db, COLLECTIONS.EXPENSES, expenseId);
    await deleteDoc(expenseRef);
    return true;
  } catch (error) {
    console.error('Error deleting expense:', error);
    throw error;
  }
};

// Fuel Operations
export const getFuelRecords = async (vehicleId = null) => {
  try {
    const userId = getCurrentUserId();
    const fuelRef = collection(db, COLLECTIONS.FUEL_RECORDS);
    let records = [];
    
    try {
      let q = query(fuelRef, where('userId', '==', userId));
      
      if (vehicleId) {
        q = query(fuelRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
      }
      
      q = query(q, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      records = querySnapshot.docs.map(doc => convertDoc(doc));
    } catch (error) {
      // Index hatası durumunda orderBy olmadan çek ve client-side'da sırala
      if (error.code === 'failed-precondition' && error.message.includes('index')) {
        console.warn('Firestore index missing for fuel records. Fetching without orderBy and sorting client-side.');
        let fallbackQ = query(fuelRef, where('userId', '==', userId));
        if (vehicleId) {
          fallbackQ = query(fuelRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
        }
        const fallbackSnapshot = await getDocs(fallbackQ);
        records = fallbackSnapshot.docs.map(doc => convertDoc(doc));
        
        // Client-side'da sırala
        if (records.length > 0) {
          records.sort((a, b) => {
            const dateA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
            const dateB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
            return dateB - dateA; // Descending order
          });
        }
      } else {
        throw error;
      }
    }
    
    return records;
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting fuel records:', error);
    return [];
  }
};

export const saveFuelRecord = async (record) => {
  try {
    const userId = getCurrentUserId();
    const recordId = record.recordId || doc(collection(db, COLLECTIONS.FUEL_RECORDS)).id;
    const recordRef = doc(db, COLLECTIONS.FUEL_RECORDS, recordId);
    
    const recordData = {
      ...record,
      recordId,
      userId,
      createdAt: record.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(recordRef, recordData, { merge: true });
    return { ...recordData, id: recordId };
  } catch (error) {
    console.error('Error saving fuel record:', error);
    throw error;
  }
};

export const deleteFuelRecord = async (recordId) => {
  try {
    const recordRef = doc(db, COLLECTIONS.FUEL_RECORDS, recordId);
    await deleteDoc(recordRef);
    return true;
  } catch (error) {
    console.error('Error deleting fuel record:', error);
    throw error;
  }
};

// Maintenance Operations
export const getMaintenanceRecords = async (vehicleId = null) => {
  try {
    const userId = getCurrentUserId();
    const maintenanceRef = collection(db, COLLECTIONS.MAINTENANCE_RECORDS);
    let records = [];
    
    try {
      let q = query(maintenanceRef, where('userId', '==', userId));
      
      if (vehicleId) {
        q = query(maintenanceRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
      }
      
      q = query(q, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      records = querySnapshot.docs.map(doc => convertDoc(doc));
    } catch (error) {
      // Index hatası durumunda orderBy olmadan çek ve client-side'da sırala
      if (error.code === 'failed-precondition' && error.message.includes('index')) {
        console.warn('Firestore index missing for maintenance records. Fetching without orderBy and sorting client-side.');
        let fallbackQ = query(maintenanceRef, where('userId', '==', userId));
        if (vehicleId) {
          fallbackQ = query(maintenanceRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
        }
        const fallbackSnapshot = await getDocs(fallbackQ);
        records = fallbackSnapshot.docs.map(doc => convertDoc(doc));
        
        // Client-side'da sırala
        if (records.length > 0) {
          records.sort((a, b) => {
            const dateA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
            const dateB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
            return dateB - dateA; // Descending order
          });
        }
      } else {
        throw error;
      }
    }
    
    return records;
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting maintenance records:', error);
    return [];
  }
};

export const saveMaintenanceRecord = async (record) => {
  try {
    const userId = getCurrentUserId();
    const maintenanceId = record.maintenanceId || doc(collection(db, COLLECTIONS.MAINTENANCE_RECORDS)).id;
    const recordRef = doc(db, COLLECTIONS.MAINTENANCE_RECORDS, maintenanceId);
    
    const recordData = {
      ...record,
      maintenanceId,
      userId,
      createdAt: record.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(recordRef, recordData, { merge: true });
    return { ...recordData, id: maintenanceId };
  } catch (error) {
    console.error('Error saving maintenance record:', error);
    throw error;
  }
};

export const deleteMaintenanceRecord = async (maintenanceId) => {
  try {
    const recordRef = doc(db, COLLECTIONS.MAINTENANCE_RECORDS, maintenanceId);
    await deleteDoc(recordRef);
    return true;
  } catch (error) {
    console.error('Error deleting maintenance record:', error);
    throw error;
  }
};

// AI Alerts Operations
export const getAIAlerts = async (vehicleId = null) => {
  try {
    const userId = getCurrentUserId();
    const alertsRef = collection(db, COLLECTIONS.AI_ALERTS);
    let q = query(alertsRef, where('userId', '==', userId));
    
    if (vehicleId) {
      q = query(alertsRef, where('userId', '==', userId), where('vehicleId', '==', vehicleId));
    }
    
    q = query(q, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => convertDoc(doc));
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting AI alerts:', error);
    throw error;
  }
};

export const saveAIAlert = async (alert) => {
  try {
    const userId = getCurrentUserId();
    const alertId = alert.alertId || doc(collection(db, COLLECTIONS.AI_ALERTS)).id;
    const alertRef = doc(db, COLLECTIONS.AI_ALERTS, alertId);
    
    const alertData = {
      ...alert,
      alertId,
      userId,
      createdAt: alert.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(alertRef, alertData, { merge: true });
    return { ...alertData, id: alertId };
  } catch (error) {
    console.error('Error saving AI alert:', error);
    throw error;
  }
};

// Repair Share Operations (Public - no userId filter)
export const getRepairShares = async (filters = {}) => {
  try {
    const sharesRef = collection(db, COLLECTIONS.REPAIR_SHARES);
    let q = query(sharesRef);
    
    // Apply filters
    if (filters.city) {
      q = query(q, where('city', '==', filters.city));
    }
    if (filters.vehicleBrand) {
      q = query(q, where('vehicleBrand', '==', filters.vehicleBrand));
    }
    if (filters.vehicleModel) {
      q = query(q, where('vehicleModel', '==', filters.vehicleModel));
    }
    if (filters.partName) {
      q = query(q, where('partName', '==', filters.partName));
    }
    if (filters.minPrice !== undefined) {
      q = query(q, where('price', '>=', filters.minPrice));
    }
    if (filters.maxPrice !== undefined) {
      q = query(q, where('price', '<=', filters.maxPrice));
    }
    if (filters.minRating !== undefined) {
      q = query(q, where('rating', '>=', filters.minRating));
    }
    
    q = query(q, orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => convertDoc(doc));
  } catch (error) {
    console.error('Error getting repair shares:', error);
    return [];
  }
};

export const saveRepairShare = async (share) => {
  try {
    const userId = getCurrentUserId();
    const shareId = share.shareId || doc(collection(db, COLLECTIONS.REPAIR_SHARES)).id;
    const shareRef = doc(db, COLLECTIONS.REPAIR_SHARES, shareId);
    
    const shareData = {
      ...share,
      shareId,
      userId,
      comments: share.comments || [],
      createdAt: share.createdAt || serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    await setDoc(shareRef, shareData, { merge: true });
    return { ...shareData, id: shareId };
  } catch (error) {
    console.error('Error saving repair share:', error);
    throw error;
  }
};

export const deleteRepairShare = async (shareId) => {
  try {
    console.log('🔥🔥🔥 deleteRepairShare CALLED 🔥🔥🔥');
    console.log('shareId:', shareId);
    console.log('shareId type:', typeof shareId);
    
    const userId = getCurrentUserId();
    if (!userId) {
      console.error('❌ User not authenticated');
      throw new Error('User not authenticated');
    }
    if (!shareId) {
      console.error('❌ Share ID is required');
      throw new Error('Share ID is required');
    }
    
    console.log('userId:', userId);
    console.log('db:', db ? 'exists' : 'null');
    
    // Önce shareId ile document ID olarak dene (en yaygın durum)
    let shareRef = doc(db, COLLECTIONS.REPAIR_SHARES, shareId);
    let shareDoc = await getDoc(shareRef);
    
    console.log('First attempt - Document exists:', shareDoc.exists());
    console.log('Document ID:', shareDoc.id);
    
    // Eğer bulunamazsa, shareId field'ına göre arama yap
    if (!shareDoc.exists()) {
      console.log('⚠️ Document not found with shareId as document ID, searching by shareId field...');
      const sharesRef = collection(db, COLLECTIONS.REPAIR_SHARES);
      const q = query(sharesRef, where('shareId', '==', shareId), limit(1));
      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        shareDoc = querySnapshot.docs[0];
        shareRef = doc(db, COLLECTIONS.REPAIR_SHARES, shareDoc.id);
        console.log('✅ Found document by shareId field, document ID:', shareDoc.id);
      } else {
        // Son olarak id field'ına göre arama yap
        console.log('⚠️ Not found by shareId field, searching by id field...');
        const q2 = query(sharesRef, where('id', '==', shareId), limit(1));
        const querySnapshot2 = await getDocs(q2);
        
        if (!querySnapshot2.empty) {
          shareDoc = querySnapshot2.docs[0];
          shareRef = doc(db, COLLECTIONS.REPAIR_SHARES, shareDoc.id);
          console.log('✅ Found document by id field, document ID:', shareDoc.id);
        } else {
          console.error('❌ Document not found with any method');
          throw new Error('Repair share not found');
        }
      }
    }
    
    // Check if document exists
    if (!shareDoc.exists()) {
      console.error('❌ Document does not exist');
      throw new Error('Repair share not found');
    }
    
    const shareData = shareDoc.data();
    console.log('Share data userId:', shareData.userId);
    console.log('Current user userId:', userId);
    console.log('User match:', shareData.userId === userId);
    
    // Check if user owns this share
    if (shareData.userId !== userId) {
      console.error('❌ Unauthorized delete attempt');
      console.error('Share userId:', shareData.userId);
      console.error('Current userId:', userId);
      throw new Error('Unauthorized: You can only delete your own repair shares');
    }
    
    console.log('🗑️ Deleting document with ID:', shareDoc.id);
    await deleteDoc(shareRef);
    console.log('✅✅✅ Repair share deleted successfully! Document ID:', shareDoc.id);
    return true;
  } catch (error) {
    console.error('❌❌❌ Error deleting repair share ❌❌❌');
    console.error('Error code:', error.code);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    throw error;
  }
};

export const addCommentToRepairShare = async (shareId, comment) => {
  try {
    const userId = getCurrentUserId();
    const shareRef = doc(db, COLLECTIONS.REPAIR_SHARES, shareId);
    const shareDoc = await getDoc(shareRef);
    
    if (!shareDoc.exists()) {
      throw new Error('Repair share not found');
    }
    
    const newComment = {
      commentId: doc(collection(db, 'temp')).id, // Generate ID
      ...comment,
      userId,
      createdAt: serverTimestamp(),
    };
    
    // Update the share document with the new comment
    await updateDoc(shareRef, {
      comments: arrayUnion(newComment),
      updatedAt: serverTimestamp(),
    });
    
    return { ...newComment, id: newComment.commentId };
  } catch (error) {
    console.error('Error adding comment:', error);
    throw error;
  }
};

// User Profile Operations
export const getUserProfile = async () => {
  try {
    const userId = getCurrentUserId();
    const profileRef = doc(db, COLLECTIONS.USER_PROFILES, userId);
    const profileDoc = await getDoc(profileRef);
    
    if (profileDoc.exists()) {
      return convertDoc(profileDoc);
    }
    
    // Default profile - Firebase auth'dan bilgileri al
    const currentUser = auth.currentUser;
    let userName = 'Kullanıcı';
    let userEmail = '';
    
    if (currentUser) {
      // Display name varsa onu kullan, yoksa email'den veya "Misafir Kullanıcı" kullan
      if (currentUser.displayName) {
        userName = currentUser.displayName;
      } else if (currentUser.email) {
        // Email'den kullanıcı adı oluştur (örn: "user@example.com" -> "user")
        userName = currentUser.email.split('@')[0];
      } else if (currentUser.isAnonymous) {
        userName = 'Misafir Kullanıcı';
      }
      
      userEmail = currentUser.email || '';
    }
    
    const defaultProfile = {
      name: userName,
      email: userEmail,
      phone: '',
      profileImage: null,
      language: 'tr',
      region: 'TR',
      notificationsEnabled: true,
      twoFactorEnabled: false,
      createdAt: serverTimestamp(),
    };
    
    // Create default profile
    await setDoc(profileRef, defaultProfile);
    return { ...defaultProfile, id: userId };
  } catch (error) {
    // Silently return default profile if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return {
        name: 'Kullanıcı',
        email: '',
        phone: '',
        profileImage: null,
        language: 'tr',
        region: 'TR',
        notificationsEnabled: true,
        twoFactorEnabled: false,
      };
    }
    throw error;
  }
};

/**
 * Profil fotoğrafını Firebase Storage'a yükle
 */
export const uploadProfileImage = async (imageUri) => {
  try {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');
    if (!storage) throw new Error('Firebase Storage is not initialized');
    
    console.log('📸 Profil fotoğrafı yükleniyor:', imageUri);
    
    // Firebase Auth'dan ID token al
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('User not authenticated');
    
    const idToken = await currentUser.getIdToken();
    
    // expo-file-system ile dosyayı base64'e çevir
    let base64;
    try {
      base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: 'base64',
      });
      console.log('✅ Dosya base64\'e çevrildi, boyut:', base64.length);
    } catch (fileError) {
      console.error('❌ Dosya okuma hatası:', fileError);
      throw new Error(`Dosya okunamadı: ${fileError.message}`);
    }
    
    // Storage path
    const timestamp = Date.now();
    const storagePath = `profileImages/${userId}/${timestamp}.jpg`;
    
    // Firebase Storage REST API kullanarak yükle
    console.log('📤 Firebase Storage REST API ile yükleniyor...');
    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?name=${encodeURIComponent(storagePath)}`;
    
    // Base64'ü binary'ye çevir
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Fetch ile upload et
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'image/jpeg',
      },
      body: bytes,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Upload hatası:', errorText);
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('✅ Upload başarılı:', result);
    
    // Download URL oluştur
    const downloadURL = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(storagePath)}?alt=media&token=${result.downloadTokens}`;
    
    console.log('✅ Profil fotoğrafı başarıyla yüklendi:', downloadURL);
    return downloadURL;
  } catch (error) {
    console.error('❌ Profil fotoğrafı yükleme hatası:', error);
    console.error('Hata detayları:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    throw error;
  }
};

/**
 * Yakıt fiş/fatura fotoğrafını Firebase Storage'a yükle
 */
export const uploadFuelReceiptImage = async (imageUri) => {
  try {
    const userId = getCurrentUserId();
    if (!userId) throw new Error('User not authenticated');
    if (!storage) throw new Error('Firebase Storage is not initialized');
    
    console.log('📸 Yakıt fiş fotoğrafı yükleniyor:', imageUri);
    
    // Firebase Auth'dan ID token al
    const currentUser = auth.currentUser;
    if (!currentUser) throw new Error('User not authenticated');
    
    const idToken = await currentUser.getIdToken();
    
    // expo-file-system ile dosyayı base64'e çevir
    let base64;
    try {
      base64 = await FileSystem.readAsStringAsync(imageUri, {
        encoding: 'base64',
      });
      console.log('✅ Dosya base64\'e çevrildi, boyut:', base64.length);
    } catch (fileError) {
      console.error('❌ Dosya okuma hatası:', fileError);
      throw new Error(`Dosya okunamadı: ${fileError.message}`);
    }
    
    // Storage path
    const timestamp = Date.now();
    const storagePath = `fuelReceipts/${userId}/${timestamp}.jpg`;
    
    // Firebase Storage REST API kullanarak yükle
    console.log('📤 Firebase Storage REST API ile yükleniyor...');
    const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o?name=${encodeURIComponent(storagePath)}`;
    
    // Base64'ü binary'ye çevir
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    // Fetch ile upload et
    const response = await fetch(uploadUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'image/jpeg',
      },
      body: bytes,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Upload hatası:', errorText);
      throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
    }
    
    const result = await response.json();
    console.log('✅ Upload başarılı:', result);
    
    // Download URL oluştur
    const downloadURL = `https://firebasestorage.googleapis.com/v0/b/${STORAGE_BUCKET}/o/${encodeURIComponent(storagePath)}?alt=media&token=${result.downloadTokens}`;
    
    console.log('✅ Yakıt fiş fotoğrafı başarıyla yüklendi:', downloadURL);
    return downloadURL;
  } catch (error) {
    console.error('❌ Yakıt fiş fotoğrafı yükleme hatası:', error);
    console.error('Hata detayları:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    throw error;
  }
};

export const saveUserProfile = async (profile) => {
  try {
    const userId = getCurrentUserId();
    const profileRef = doc(db, COLLECTIONS.USER_PROFILES, userId);
    
    const profileData = {
      ...profile,
      updatedAt: serverTimestamp(),
    };
    
    // Firestore'a kaydet
    await setDoc(profileRef, profileData, { merge: true });
    console.log('✅ Profil Firestore\'a kaydedildi');
    
    // Firebase Authentication'da da profil fotoğrafını güncelle
    const currentUser = auth.currentUser;
    if (currentUser && profile.profileImage) {
      try {
        await updateProfile(currentUser, {
          photoURL: profile.profileImage,
        });
        console.log('✅ Profil fotoğrafı Firebase Authentication\'da güncellendi');
      } catch (authError) {
        console.warn('⚠️ Firebase Auth profil fotoğrafı güncellenemedi:', authError);
        // Bu hata kritik değil, devam et
      }
    }
    
    // Eğer displayName güncelleniyorsa, Firebase Auth'da da güncelle
    if (currentUser && profile.name) {
      try {
        await updateProfile(currentUser, {
          displayName: profile.name,
        });
        console.log('✅ Kullanıcı adı Firebase Authentication\'da güncellendi');
      } catch (authError) {
        console.warn('⚠️ Firebase Auth kullanıcı adı güncellenemedi:', authError);
        // Bu hata kritik değil, devam et
      }
    }
    
    return { ...profileData, id: userId };
  } catch (error) {
    console.error('Error saving user profile:', error);
    throw error;
  }
};

// Notifications Operations
export const getNotifications = async () => {
  try {
    const userId = getCurrentUserId();
    const notificationsRef = collection(db, COLLECTIONS.NOTIFICATIONS);
    
    let notifications = [];
    
    // Önce orderBy ile deneyelim
    try {
      const q = query(
        notificationsRef, 
        where('userId', '==', userId),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const querySnapshot = await getDocs(q);
      notifications = querySnapshot.docs.map(doc => convertDoc(doc));
    } catch (error) {
      // Index hatası durumunda sadece userId ile filtrele, orderBy olmadan
      if (error.code === 'failed-precondition' && error.message.includes('index')) {
        console.warn('Firestore index missing for notifications. Fetching without orderBy and sorting client-side.');
        const fallbackQ = query(
          notificationsRef, 
          where('userId', '==', userId),
          limit(100)
        );
        const fallbackSnapshot = await getDocs(fallbackQ);
        notifications = fallbackSnapshot.docs.map(doc => convertDoc(doc));
        
        // Client-side'da sırala
        if (notifications.length > 0) {
          notifications.sort((a, b) => {
            const dateA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt).getTime()) : 0;
            const dateB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt).getTime()) : 0;
            return dateB - dateA; // Descending order
          });
        }
      } else {
        throw error;
      }
    }
    
    return notifications;
  } catch (error) {
    // Silently return empty array if user not authenticated (user can use app without login)
    if (error.message === 'User not authenticated') {
      return [];
    }
    console.error('Error getting notifications:', error);
    // Index hatası veya diğer hatalar durumunda boş array döndür
    return [];
  }
};

export const saveNotification = async (notification) => {
  try {
    const userId = getCurrentUserId();
    const notificationId = notification.notificationId || doc(collection(db, COLLECTIONS.NOTIFICATIONS)).id;
    const notificationRef = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
    
    const notificationData = {
      ...notification,
      notificationId,
      userId,
      read: false,
      createdAt: notification.createdAt || serverTimestamp(),
    };
    
    await setDoc(notificationRef, notificationData, { merge: true });
    return { ...notificationData, id: notificationId };
  } catch (error) {
    console.error('Error saving notification:', error);
    throw error;
  }
};

export const markNotificationAsRead = async (notificationId) => {
  try {
    const notificationRef = doc(db, COLLECTIONS.NOTIFICATIONS, notificationId);
    await updateDoc(notificationRef, {
      read: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
    throw error;
  }
};
