import * as Notifications from 'expo-notifications';
import { getMaintenanceReminders, predictNextMaintenanceDate } from './aiService';
import { getVehicles } from './database';

// Expo Go kontrolü - Development build kullanılıyorsa bildirimleri etkinleştir
let isExpoGo = false;
try {
  const Constants = require('expo-constants').default;
  isExpoGo = Constants?.executionEnvironment === 'storeClient';
} catch (error) {
  // expo-constants yoksa veya hata varsa, development build olduğunu varsay
  isExpoGo = false;
}

// Bildirim ayarlarını yapılandır (sadece development build'de)
if (!isExpoGo) {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch (error) {
    console.warn('Notification handler setup failed:', error);
  }
}

// Bildirim izni iste
export const requestNotificationPermission = async () => {
  // Expo Go'da push notification desteklenmiyor
  if (isExpoGo) {
    console.warn('Push notifications are not available in Expo Go. Use a development build.');
    return false;
  }
  
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
};

// Bakım hatırlatıcı bildirimleri oluştur
export const scheduleMaintenanceReminders = async (vehicleId) => {
  // Expo Go'da push notification desteklenmiyor
  if (isExpoGo) {
    return;
  }
  
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) {
      console.log('Notification permission not granted');
      return;
    }

    const reminders = await getMaintenanceReminders(vehicleId);
    
    // Mevcut bildirimleri iptal et
    await Notifications.cancelAllScheduledNotificationsAsync();

    // Yeni bildirimleri zamanla
    for (const reminder of reminders) {
      if (reminder.daysUntil !== null && reminder.daysUntil > 0) {
        const triggerDate = new Date();
        triggerDate.setDate(triggerDate.getDate() + reminder.daysUntil);
        
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Bakım Hatırlatıcısı',
            body: reminder.message,
            data: { type: reminder.type, vehicleId },
            sound: true,
          },
          trigger: triggerDate,
        });
      } else if (reminder.daysUntil === 0) {
        // Hemen bildirim gönder
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Acil Bakım Gerekli',
            body: reminder.message,
            data: { type: reminder.type, vehicleId },
            sound: true,
          },
          trigger: null, // Hemen gönder
        });
      }
    }
  } catch (error) {
    console.error('Error scheduling maintenance reminders:', error);
  }
};

// Tüm araçlar için hatırlatıcıları güncelle
export const updateAllReminders = async () => {
  try {
    const vehicles = await getVehicles();
    for (const vehicle of vehicles) {
      await scheduleMaintenanceReminders(vehicle.vehicleId);
    }
  } catch (error) {
    console.error('Error updating all reminders:', error);
  }
};

// Günlük özet bildirimi
export const scheduleDailySummary = async (vehicleId) => {
  // Expo Go'da push notification desteklenmiyor
  if (isExpoGo) {
    return;
  }
  
  try {
    const hasPermission = await requestNotificationPermission();
    if (!hasPermission) return;

    // Her gün saat 09:00'da özet gönder
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Araç Durumu Özeti',
        body: 'Bugünkü araç durumunuzu kontrol edin.',
        data: { vehicleId, type: 'daily_summary' },
      },
      trigger: {
        hour: 9,
        minute: 0,
        repeats: true,
      },
    });
  } catch (error) {
    console.error('Error scheduling daily summary:', error);
  }
};

