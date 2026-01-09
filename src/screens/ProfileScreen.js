import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  Image,
  RefreshControl,
  Animated,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { 
  getVehicles, 
  saveVehicle, 
  getExpenses, 
  getFuelRecords,
  getMaintenanceRecords,
  getUserProfile,
  saveUserProfile,
  getNotifications,
  uploadProfileImage,
} from '../services/database';
import { logoutUser, getCurrentUser } from '../services/authService';
import { 
  calculateVehicleHealthScore,
  generateMaintenanceAlerts,
  predictPotentialFailures,
  getOptimalMaintenanceTime,
} from '../services/aiService';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import ModernButton from '../components/ModernButton';
import ModernInput from '../components/ModernInput';
import CircularProgress from '../components/CircularProgress';
import EmptyState from '../components/EmptyState';
import { format } from 'date-fns';

// Araç Markaları Listesi
const CAR_BRANDS = [
  'Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Bugatti', 'Buick',
  'Cadillac', 'Chevrolet', 'Chrysler', 'Citroën', 'Dacia', 'Dodge', 'Ferrari', 'Fiat',
  'Ford', 'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia',
  'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Maserati', 'Mazda', 'McLaren',
  'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche',
  'Ram', 'Renault', 'Rolls-Royce', 'Saab', 'SEAT', 'Skoda', 'Subaru', 'Suzuki',
  'Tesla', 'Toyota', 'Volkswagen', 'Volvo'
].sort();

// Marka-Model İlişkisi
const CAR_MODELS = {
  'Acura': ['ILX', 'TLX', 'RLX', 'RDX', 'MDX', 'NSX', 'Integra', 'ZDX'],
  'Alfa Romeo': ['Giulia', 'Stelvio', 'Tonale', '4C', 'Giulietta', 'MiTo', '159', 'Brera'],
  'Aston Martin': ['Vantage', 'DB11', 'DBS', 'DBX', 'DB12', 'Valhalla', 'Valkyrie', 'DBS Superleggera'],
  'Audi': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q4 e-tron', 'Q5', 'Q7', 'Q8', 'e-tron', 'e-tron GT', 'TT', 'R8', 'RS3', 'RS4', 'RS5', 'RS6', 'RS7', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
  'Bentley': ['Continental GT', 'Continental GTC', 'Flying Spur', 'Bentayga', 'Bentayga EWB', 'Mulliner'],
  'BMW': ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'XM', 'Z4', 'iX', 'iX1', 'iX3', 'i4', 'i5', 'i7', 'iX5', 'M2', 'M3', 'M4', 'M5', 'M8', 'X3 M', 'X4 M', 'X5 M', 'X6 M'],
  'Bugatti': ['Chiron', 'Divo', 'Centodieci', 'Bolide', 'Mistral', 'La Voiture Noire'],
  'Buick': ['Encore', 'Encore GX', 'Envision', 'Enclave', 'Regal', 'LaCrosse', 'Cascada'],
  'Cadillac': ['CT4', 'CT5', 'CT6', 'XT4', 'XT5', 'XT6', 'Escalade', 'Lyriq', 'Celestiq', 'CT4-V', 'CT5-V'],
  'Chevrolet': ['Spark', 'Sonic', 'Cruze', 'Malibu', 'Impala', 'Trax', 'Trailblazer', 'Equinox', 'Blazer', 'Traverse', 'Tahoe', 'Suburban', 'Silverado', 'Colorado', 'Corvette', 'Camaro', 'Bolt EV', 'Bolt EUV'],
  'Chrysler': ['300', 'Pacifica', 'Voyager', 'Aspen'],
  'Citroën': ['C1', 'C3', 'C3 Aircross', 'C4', 'C4 Cactus', 'C4 Picasso', 'C5 Aircross', 'C5 X', 'Berlingo', 'Jumper', 'SpaceTourer', 'e-C3', 'e-C4', 'Ami'],
  'Dacia': ['Sandero', 'Logan', 'Duster', 'Dokker', 'Lodgy', 'Spring', 'Jogger'],
  'Dodge': ['Challenger', 'Charger', 'Durango', 'Journey', 'Hornet', 'Grand Caravan'],
  'Ferrari': ['488', 'F8 Tributo', 'Roma', 'Portofino', 'SF90 Stradale', '296 GTB', '296 GTS', 'F12berlinetta', '812 Superfast', 'GTC4Lusso', 'LaFerrari'],
  'Fiat': ['500', '500X', '500L', '500e', 'Panda', 'Tipo', 'Egea', 'Doblo', 'Ducato', 'Fiorino', 'Linea', 'Bravo', 'Punto', 'Freemont'],
  'Ford': ['Fiesta', 'Focus', 'Mondeo', 'Mustang', 'Mustang Mach-E', 'EcoSport', 'Kuga', 'Edge', 'Explorer', 'Expedition', 'Bronco', 'Bronco Sport', 'Ranger', 'F-150', 'F-250', 'F-350', 'Transit', 'Puma', 'S-Max', 'Galaxy', 'Maverick'],
  'Genesis': ['G70', 'G80', 'G90', 'GV70', 'GV80', 'GV60', 'GV90'],
  'GMC': ['Terrain', 'Acadia', 'Yukon', 'Yukon XL', 'Sierra', 'Sierra HD', 'Canyon', 'Hummer EV'],
  'Honda': ['Civic', 'Accord', 'CR-V', 'HR-V', 'Pilot', 'Passport', 'Ridgeline', 'Insight', 'e:NS1', 'Jazz', 'City', 'Legend', 'NSX', 'Odyssey', 'Pilot', 'HR-V e:HEV'],
  'Hyundai': ['i10', 'i20', 'i30', 'Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Kona', 'IONIQ', 'IONIQ 5', 'IONIQ 6', 'Palisade', 'Accent', 'Venue', 'Nexo', 'Genesis'],
  'Infiniti': ['Q50', 'Q60', 'Q70', 'QX50', 'QX55', 'QX60', 'QX80', 'QX30'],
  'Jaguar': ['XE', 'XF', 'XJ', 'E-Pace', 'F-Pace', 'I-Pace', 'F-Type', 'E-Pace P300'],
  'Jeep': ['Renegade', 'Compass', 'Cherokee', 'Grand Cherokee', 'Wrangler', 'Gladiator', 'Wagoneer', 'Grand Wagoneer', 'Avenger'],
  'Kia': ['Picanto', 'Rio', 'Ceed', 'Optima', 'K5', 'Stinger', 'Sportage', 'Sorento', 'Seltos', 'EV6', 'EV9', 'Niro', 'Soul', 'Carnival', 'Telluride'],
  'Lamborghini': ['Huracán', 'Huracán EVO', 'Huracán STO', 'Aventador', 'Urus', 'Revuelto', 'Gallardo', 'Countach'],
  'Land Rover': ['Discovery', 'Discovery Sport', 'Defender', 'Range Rover', 'Range Rover Sport', 'Range Rover Evoque', 'Range Rover Velar'],
  'Lexus': ['IS', 'ES', 'GS', 'LS', 'UX', 'NX', 'RX', 'GX', 'LX', 'LC', 'RC', 'LFA'],
  'Lincoln': ['MKZ', 'MKX', 'Navigator', 'Aviator', 'Corsair', 'Continental', 'Nautilus'],
  'Maserati': ['Ghibli', 'Quattroporte', 'Levante', 'MC20', 'Grecale', 'GranTurismo', 'GranCabrio'],
  'Mazda': ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-9', 'CX-30', 'CX-50', 'CX-60', 'CX-90', 'MX-5', 'MX-30'],
  'McLaren': ['720S', '765LT', 'Artura', 'GT', '570S', '600LT', '650S', 'P1', 'Senna', 'Elva'],
  'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'CLA', 'CLS', 'SL', 'AMG GT', 'EQC', 'EQS', 'EQE', 'EQA', 'EQB', 'EQV', 'Maybach S-Class', 'Maybach GLS'],
  'Mini': ['Cooper', 'Cooper S', 'Countryman', 'Clubman', 'Paceman', 'Roadster', 'Coupe', 'Convertible'],
  'Mitsubishi': ['Mirage', 'Lancer', 'Outlander', 'Eclipse Cross', 'ASX', 'Pajero', 'Montero', 'i-MiEV'],
  'Nissan': ['Micra', 'Sentra', 'Altima', 'Maxima', 'Qashqai', 'X-Trail', 'Pathfinder', 'Armada', 'Leaf', 'Ariya', 'Rogue', 'Murano', '370Z', 'GT-R', 'Juke', 'Kicks'],
  'Opel': ['Corsa', 'Astra', 'Insignia', 'Crossland', 'Grandland X', 'Mokka', 'Combo', 'Vivaro', 'Zafira', 'Meriva', 'Adam', 'Ampera'],
  'Peugeot': ['208', '308', '508', '2008', '3008', '5008', 'Partner', 'Expert', 'Traveller', 'e-208', 'e-2008', 'e-2008', 'RCZ', '5008'],
  'Porsche': ['911', '718 Boxster', '718 Cayman', 'Panamera', 'Macan', 'Cayenne', 'Taycan', 'Carrera', 'Turbo', 'GT3', 'GT4'],
  'Ram': ['1500', '2500', '3500', 'ProMaster', 'ProMaster City', 'Rebel', 'TRX'],
  'Renault': ['Clio', 'Megane', 'Talisman', 'Captur', 'Kadjar', 'Koleos', 'Duster', 'Zoe', 'Twingo', 'Symbol', 'Fluence', 'Latitude', 'Scenic', 'Kangoo', 'Master'],
  'Rolls-Royce': ['Ghost', 'Wraith', 'Dawn', 'Cullinan', 'Phantom', 'Spectre'],
  'Saab': ['9-3', '9-5', '9-7X', '900', '9000'],
  'SEAT': ['Ibiza', 'Leon', 'Ateca', 'Tarraco', 'Arona', 'Formentor', 'Born', 'Alhambra', 'Toledo'],
  'Skoda': ['Fabia', 'Octavia', 'Superb', 'Kamiq', 'Karoq', 'Kodiaq', 'Enyaq', 'Scala', 'Kushaq'],
  'Subaru': ['Impreza', 'Legacy', 'Outback', 'Forester', 'Ascent', 'BRZ', 'Solterra', 'WRX', 'Crosstrek'],
  'Suzuki': ['Swift', 'Baleno', 'SX4', 'Vitara', 'S-Cross', 'Jimny', 'Ignis', 'Splash', 'Grand Vitara'],
  'Tesla': ['Model S', 'Model 3', 'Model X', 'Model Y', 'Cybertruck', 'Roadster', 'Model S Plaid'],
  'Toyota': ['Yaris', 'Corolla', 'Camry', 'Prius', 'RAV4', 'Highlander', 'Land Cruiser', 'Hilux', 'C-HR', 'bZ4X', 'Auris', 'Avensis', 'Aygo', 'Yaris Cross', 'Crown'],
  'Volkswagen': ['Polo', 'Golf', 'Jetta', 'Passat', 'Arteon', 'Tiguan', 'Touareg', 'T-Cross', 'T-Roc', 'ID.3', 'ID.4', 'ID.Buzz', 'ID.5', 'ID.7', 'Scirocco', 'Beetle', 'Touran', 'Sharan'],
  'Volvo': ['S60', 'S90', 'V60', 'V90', 'XC40', 'XC60', 'XC90', 'C40', 'EX30', 'EX90', 'V40', 'V70']
};

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(null);
  const [vehicles, setVehicles] = useState([]);
  const [vehicleStats, setVehicleStats] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Vehicle form
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [showBrandPicker, setShowBrandPicker] = useState(false);
  const [showModelPicker, setShowModelPicker] = useState(false);
  
  // Profile form
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    // Kullanıcı durumunu kontrol et ve verileri yükle
    loadData();
    
    // Sayfa focus olduğunda verileri yenile (örneğin LoginScreen'den geri dönüldüğünde)
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    
    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      setLoading(true);
      // Önce temel verileri yükle (hızlı)
      const [userProfile, allVehicles, allNotifications] = await Promise.all([
        getUserProfile().catch(() => ({
          name: 'Kullanıcı',
          email: '',
          phone: '',
          profileImage: null,
          language: 'tr',
          region: 'TR',
          notificationsEnabled: true,
          twoFactorEnabled: false,
        })),
        getVehicles().catch(() => []),
        getNotifications().catch(() => []),
      ]);
      
      setProfile(userProfile);
      setName(userProfile?.name || '');
      setEmail(userProfile?.email || '');
      setPhone(userProfile?.phone || '');
      setVehicles(allVehicles);
      setNotifications(allNotifications.slice(0, 10)); // Son 10 bildirim

      // Loading'i false yap ki sayfa görünsün, istatistikler arka planda yüklensin
      setLoading(false);

      // Her araç için istatistikleri arka planda yükle (yavaş işlemler)
      if (allVehicles.length > 0) {
        const statsPromises = allVehicles.map(async (vehicle) => {
          try {
            const vehicleId = vehicle.vehicleId || vehicle.id;
            if (!vehicleId) return null;

            const [expenses, fuelRecords, maintenanceRecords, healthScore, vehicleAlerts] = await Promise.all([
              getExpenses(vehicleId).catch(() => []),
              getFuelRecords(vehicleId).catch(() => []),
              getMaintenanceRecords(vehicleId).catch(() => []),
              calculateVehicleHealthScore(vehicleId).catch(() => 0),
              generateMaintenanceAlerts(vehicleId).catch(() => []),
            ]);

            const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
            const totalFuel = fuelRecords.reduce((sum, f) => sum + (f.totalPrice || 0), 0);
            const lastMaintenance = maintenanceRecords.length > 0 
              ? maintenanceRecords.sort((a, b) => new Date(b.date) - new Date(a.date))[0]
              : null;

            return {
              vehicle,
              healthScore: healthScore || 0,
              totalExpenses,
              totalFuel,
              lastMaintenance,
              alerts: vehicleAlerts || [],
            };
          } catch (error) {
            console.error(`Error loading stats for vehicle ${vehicle.vehicleId}:`, error);
            return {
              vehicle,
              healthScore: 0,
              totalExpenses: 0,
              totalFuel: 0,
              lastMaintenance: null,
              alerts: [],
            };
          }
        });

        const stats = await Promise.all(statsPromises);
        // null değerleri filtrele
        const validStats = stats.filter(s => s !== null);
        setVehicleStats(validStats);
        
        // Tüm uyarıları birleştir
        const allAlerts = validStats.flatMap(s => s.alerts || []);
        setAlerts(allAlerts.slice(0, 5)); // En önemli 5 uyarı
      } else {
        setVehicleStats([]);
        setAlerts([]);
      }
    } catch (error) {
      console.error('Error loading profile data:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('İzin Gerekli', 'Profil fotoğrafı eklemek için galeri erişimi gerekiyor.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadingImage(true);
        
        try {
          // Firebase Storage'a yükle
          const downloadURL = await uploadProfileImage(result.assets[0].uri);
          
          // Firestore'a kaydet
          await saveUserProfile({ profileImage: downloadURL });
          
          // Local state'i güncelle
          setProfile({ ...profile, profileImage: downloadURL });
        } catch (uploadError) {
          console.error('Error uploading image:', uploadError);
          Alert.alert('Hata', 'Profil fotoğrafı yüklenirken bir hata oluştu.');
        } finally {
          setUploadingImage(false);
        }
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Hata', 'Fotoğraf seçilirken bir hata oluştu.');
      setUploadingImage(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Çıkış Yap',
      'Çıkış yapmak istediğinize emin misiniz?',
      [
        {
          text: 'İptal',
          style: 'cancel',
        },
        {
          text: 'Çıkış Yap',
          style: 'destructive',
          onPress: async () => {
            try {
              await logoutUser();
              // App.js'deki auth state listener otomatik olarak LoginScreen'e yönlendirecek
            } catch (error) {
              Alert.alert('Hata', 'Çıkış yapılırken bir hata oluştu.');
            }
          },
        },
      ]
    );
  };

  const handleSaveProfile = async () => {
    try {
      setSaving(true);
      await saveUserProfile({ name, email, phone });
      await loadData();
      setEditProfileModal(false);
    } catch (error) {
      Alert.alert('Hata', 'Profil güncellenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async () => {
    if (!brand || !model || !year) {
      Alert.alert('Hata', 'Lütfen tüm alanları doldurun.');
      return;
    }

    if (isNaN(parseInt(year)) || parseInt(year) < 1900 || parseInt(year) > new Date().getFullYear() + 1) {
      Alert.alert('Hata', 'Lütfen geçerli bir yıl girin.');
      return;
    }

    try {
      setSaving(true);
      await saveVehicle({ brand, model, year: parseInt(year) });
      setModalVisible(false);
      setBrand('');
      setModel('');
      setYear('');
      loadData();
    } catch (error) {
      Alert.alert('Hata', 'Araç eklenirken bir hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const getHealthStatus = (score) => {
    if (score >= 80) return { text: 'Mükemmel', color: colors.success };
    if (score >= 60) return { text: 'İyi', color: colors.warning };
    return { text: 'Dikkat', color: colors.error };
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Yükleniyor...</Text>
      </View>
    );
  }

  return (
    <ScrollView 
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 80 }} // TAB_BAR_HEIGHT (64) + SAFE_OFFSET (16)
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Giriş Yap Butonu - Eğer kullanıcı giriş yapmamışsa */}
      {!profile && (
        <View style={styles.loginPromptContainer}>
          <View style={styles.loginPromptCard}>
            <View style={styles.loginPromptIconContainer}>
              <Ionicons name="log-in-outline" size={48} color={colors.primary} />
            </View>
            <Text style={styles.loginPromptTitle}>Giriş Yapın</Text>
            <Text style={styles.loginPromptSubtitle}>
              Verilerinizi kaydetmek ve senkronize etmek için giriş yapın
            </Text>
            <ModernButton
              title="Giriş Yap"
              icon="log-in"
              onPress={() => navigation.getParent()?.navigate('Login')}
              fullWidth
              size="large"
              style={styles.loginButton}
            />
          </View>
        </View>
      )}

      {/* Profil Başlığı ve Fotoğraf - Modern Glassmorphism Design */}
      {profile && (
        <View style={styles.profileHeaderContainer}>
        {/* Arka plan gradient */}
        <LinearGradient
          colors={['#00D4FF', '#5B86E5', '#36D1DC', '#5B8DEF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileHeaderGradient}
        >
          {/* Dekoratif geometrik şekiller */}
          <View style={styles.geometricShape1} />
          <View style={styles.geometricShape2} />
          <View style={styles.geometricShape3} />
        </LinearGradient>
        
        {/* Glassmorphism overlay */}
        <View style={styles.glassOverlay} />
        
        {/* İçerik */}
        <View style={styles.profileHeaderContent}>
          <TouchableOpacity 
            style={styles.profileImageContainer}
            onPress={handlePickImage}
            activeOpacity={0.9}
            disabled={uploadingImage}
          >
            <View style={styles.profileImageGlow}>
              <View style={styles.profileImageWrapper}>
                {uploadingImage ? (
                  <View style={styles.profileImagePlaceholder}>
                    <ActivityIndicator size="large" color={colors.backgroundSecondary} />
                  </View>
                ) : profile?.profileImage ? (
                  <Image source={{ uri: profile.profileImage }} style={styles.profileImage} />
                ) : (
                  <LinearGradient
                    colors={['#00D4FF', '#5B86E5']}
                    style={styles.profileImagePlaceholder}
                  >
                    <Ionicons name="person" size={50} color={colors.backgroundSecondary} />
                  </LinearGradient>
                )}
              </View>
            </View>
            <View style={styles.editImageBadge}>
              <LinearGradient
                colors={[colors.backgroundSecondary, '#E6F7FF']}
                style={styles.editImageBadgeGradient}
              >
                <Ionicons name="camera" size={16} color="#00D4FF" />
              </LinearGradient>
            </View>
          </TouchableOpacity>
          
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {profile && profile.name ? profile.name : 'Kullanıcı'}
            </Text>
            <View style={styles.profileEmailContainer}>
              <View style={styles.emailIconWrapper}>
                <Ionicons name="mail" size={14} color={colors.backgroundSecondary} />
              </View>
              <Text style={styles.profileEmail} numberOfLines={1}>
                {profile && profile.email ? profile.email : 'E-posta eklenmemiş'}
              </Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.editProfileButton}
            onPress={() => setEditProfileModal(true)}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={[colors.backgroundSecondary + 'F5', colors.backgroundSecondary + 'E8']}
              style={styles.editProfileButtonGradient}
            >
              <Ionicons name="create-outline" size={18} color="#00D4FF" />
              <Text style={styles.editProfileText}>Düzenle</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
      )}

      {/* Anlık Uyarılar */}
      {profile && alerts.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="notifications" size={20} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Anlık Uyarılar</Text>
          </View>
          {alerts.map((alert, index) => {
            const alertColor = alert.priority === 'high' ? colors.error : colors.warning;
            return (
              <TouchableOpacity 
                key={index} 
                style={styles.alertCard}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[alertColor + '15', alertColor + '08']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.alertCardGradient, { borderLeftColor: alertColor }]}
                >
                  <View style={[styles.alertIconContainer, { backgroundColor: alertColor + '20' }]}>
                    <Ionicons 
                      name={alert.priority === 'high' ? 'warning' : 'information-circle'} 
                      size={28} 
                      color={alertColor} 
                    />
                  </View>
                  <View style={styles.alertContent}>
                    <Text style={styles.alertTitle}>{alert.title}</Text>
                    <Text style={styles.alertMessage}>{alert.message}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                </LinearGradient>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Araçlar Özeti */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleContainer}>
            <View style={styles.sectionTitleIcon}>
              <Ionicons name="car-sport" size={20} color={colors.primary} />
            </View>
            <Text style={styles.sectionTitle}>Araçlarım</Text>
          </View>
          <ModernButton
            title="Araç Ekle"
            icon="add-circle"
            onPress={() => setModalVisible(true)}
            size="small"
            variant="outline"
          />
        </View>

        {vehicles.length === 0 ? (
          <EmptyState
            icon="car-outline"
            title="Henüz araç eklenmemiş"
            subtitle="İlk aracınızı ekleyerek başlayın"
            actionLabel="Araç Ekle"
            onAction={() => setModalVisible(true)}
            iconColor={colors.primary}
          />
        ) : (
          vehicleStats.map((stat, index) => {
            const healthStatus = getHealthStatus(stat.healthScore);
            const vehicleId = stat.vehicle?.vehicleId || stat.vehicle?.id || `vehicle-${index}`;
            return (
              <TouchableOpacity
                key={vehicleId}
                style={styles.vehicleSummaryCard}
                activeOpacity={0.9}
                onPress={() => navigation.navigate('VehicleHealth', { vehicleId: stat.vehicle.vehicleId })}
              >
                <LinearGradient
                  colors={[colors.cardBackground, colors.backgroundTertiary + '40']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.vehicleCardGradient}
                >
                  <View style={styles.vehicleSummaryHeader}>
                    <View style={styles.vehicleSummaryLeft}>
                      <LinearGradient
                        colors={[colors.primary + '20', colors.primaryLight + '15']}
                        style={styles.vehicleIconContainer}
                      >
                        <Ionicons name="car-sport" size={32} color={colors.primary} />
                      </LinearGradient>
                      <View style={styles.vehicleInfoContainer}>
                        <Text style={styles.vehicleSummaryName}>
                          {stat.vehicle && stat.vehicle.brand ? `${stat.vehicle.brand} ${stat.vehicle.model || ''}`.trim() : 'Araç'}
                        </Text>
                        <View style={styles.vehicleYearRow}>
                          <Ionicons name="calendar-outline" size={14} color={colors.textTertiary} />
                          <Text style={styles.vehicleSummaryYear}>
                            {stat.vehicle && stat.vehicle.year ? String(stat.vehicle.year) : ''}
                          </Text>
                        </View>
                      </View>
                    </View>
                    <View style={styles.vehicleHealthBadge}>
                      <View style={[styles.healthStatusDot, { backgroundColor: healthStatus.color }]} />
                      <Text style={[styles.healthStatusText, { color: healthStatus.color }]}>
                        {healthStatus.text}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.vehicleStatsRow}>
                    <View style={styles.vehicleStatItem}>
                      <View style={styles.healthScoreContainer}>
                        <CircularProgress
                          value={stat.healthScore}
                          maxValue={100}
                          size={90}
                          strokeWidth={10}
                          showValue={true}
                        />
                      </View>
                      <Text style={styles.vehicleStatLabel}>Sağlık</Text>
                    </View>

                    <View style={styles.vehicleStatDivider} />

                    <View style={styles.vehicleStatItem}>
                      <View style={[styles.statIconContainer, { backgroundColor: colors.primary + '12' }]}>
                        <Ionicons name="receipt" size={24} color={colors.primary} />
                      </View>
                      <Text style={styles.vehicleStatValue}>{(stat.totalExpenses || 0).toLocaleString('tr-TR')} ₺</Text>
                      <Text style={styles.vehicleStatLabel}>Toplam Masraf</Text>
                    </View>

                    <View style={styles.vehicleStatDivider} />

                    <View style={styles.vehicleStatItem}>
                      <View style={[styles.statIconContainer, { backgroundColor: colors.categoryFuel + '12' }]}>
                        <Ionicons name="water" size={24} color={colors.categoryFuel} />
                      </View>
                      <Text style={styles.vehicleStatValue}>{(stat.totalFuel || 0).toLocaleString('tr-TR')} ₺</Text>
                      <Text style={styles.vehicleStatLabel}>Yakıt</Text>
                    </View>
                  </View>

                  {stat.lastMaintenance && (
                    <View style={styles.lastMaintenance}>
                      <LinearGradient
                        colors={[colors.success + '10', colors.success + '05']}
                        style={styles.lastMaintenanceGradient}
                      >
                        <View style={[styles.maintenanceIconContainer, { backgroundColor: colors.success + '20' }]}>
                          <Ionicons name="construct" size={18} color={colors.success} />
                        </View>
                        <View style={styles.lastMaintenanceInfo}>
                          <Text style={styles.lastMaintenanceLabel}>Son Bakım</Text>
                          <Text style={styles.lastMaintenanceText}>
                            {format(new Date(stat.lastMaintenance.date), 'dd MMM yyyy')}
                          </Text>
                        </View>
                      </LinearGradient>
                    </View>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            );
          })
        )}
      </View>

      <View style={styles.bottomPadding} />

      {/* Profil Düzenleme Modal */}
      <Modal
        visible={editProfileModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setEditProfileModal(false)}
      >
        <TouchableOpacity
          style={styles.editModalContainer}
          activeOpacity={1}
          onPress={() => setEditProfileModal(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            style={{ flex: 1, justifyContent: 'flex-end' }}
          >
            <TouchableOpacity
              style={styles.editModalContent}
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
            >
              {/* Header with Gradient */}
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.editModalHeaderGradient}
              >
                <View style={styles.editModalHeader}>
                  <View style={styles.editModalHeaderLeft}>
                    <View style={styles.editModalIconContainer}>
                      <Ionicons name="person-circle" size={28} color="#FFFFFF" />
                    </View>
                    <Text style={styles.editModalTitle}>Profili Düzenle</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.editModalCloseButton}
                    onPress={() => setEditProfileModal(false)}
                  >
                    <Ionicons name="close" size={24} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </LinearGradient>

              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={styles.editModalScrollContent}
              >
                {/* Profile Image Section */}
                <View style={styles.editProfileImageSection}>
                  <View style={styles.editProfileImageContainer}>
                    {profile?.profileImage ? (
                      <Image 
                        source={{ uri: profile.profileImage }} 
                        style={styles.editProfileImage}
                      />
                    ) : (
                      <View style={styles.editProfileImagePlaceholder}>
                        <Ionicons name="person" size={50} color={colors.textTertiary} />
                      </View>
                    )}
                    <TouchableOpacity
                      style={styles.editProfileImageButton}
                      onPress={handlePickImage}
                    >
                      <LinearGradient
                        colors={['#667eea', '#764ba2']}
                        style={styles.editProfileImageButtonGradient}
                      >
                        <Ionicons name="camera" size={20} color="#FFFFFF" />
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.editProfileImageHint}>
                    Profil resminizi değiştirmek için tıklayın
                  </Text>
                </View>

                {/* Input Fields */}
                <View style={styles.editModalInputsContainer}>
                  <View style={styles.editInputWrapper}>
                    <View style={styles.editInputLabelContainer}>
                      <Ionicons name="person-outline" size={18} color="#667eea" />
                      <Text style={styles.editInputLabel}>Ad Soyad</Text>
                    </View>
                    <View style={styles.editInputContainer}>
                      <TextInput
                        style={styles.editInput}
                        value={name}
                        onChangeText={setName}
                        placeholder="Adınızı girin"
                        placeholderTextColor={colors.textTertiary}
                      />
                    </View>
                  </View>

                  <View style={styles.editInputWrapper}>
                    <View style={styles.editInputLabelContainer}>
                      <Ionicons name="mail-outline" size={18} color="#667eea" />
                      <Text style={styles.editInputLabel}>E-posta</Text>
                    </View>
                    <View style={styles.editInputContainer}>
                      <TextInput
                        style={styles.editInput}
                        value={email}
                        onChangeText={setEmail}
                        placeholder="E-posta adresinizi girin"
                        placeholderTextColor={colors.textTertiary}
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />
                    </View>
                  </View>

                </View>

                {/* Save Button */}
                <TouchableOpacity
                  style={styles.editModalSaveButton}
                  onPress={handleSaveProfile}
                  disabled={saving}
                  activeOpacity={0.8}
                >
                  <LinearGradient
                    colors={['#667eea', '#764ba2']}
                    style={styles.editModalSaveButtonGradient}
                  >
                    {saving ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                        <Text style={styles.editModalSaveButtonText}>Kaydet</Text>
                      </>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            </TouchableOpacity>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>

      {/* Araç Ekleme Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalContainer}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Yeni Araç Ekle</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Marka *</Text>
              <TouchableOpacity
                onPress={() => setShowBrandPicker(true)}
                activeOpacity={0.7}
                style={styles.yearInputContainer}
              >
                <Ionicons
                  name="car-sport"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputIcon}
                />
                <Text style={[styles.yearInputText, !brand && styles.yearInputPlaceholder]}>
                  {brand || 'Örn: Ford, Toyota'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputChevron}
                />
              </TouchableOpacity>
            </View>

            {/* Marka Seçici Modal */}
            <Modal
              visible={showBrandPicker}
              transparent={true}
              animationType="slide"
              onRequestClose={() => setShowBrandPicker(false)}
            >
              <View style={styles.yearPickerModal}>
                <TouchableOpacity
                  style={styles.yearPickerOverlay}
                  activeOpacity={1}
                  onPress={() => setShowBrandPicker(false)}
                />
                <View style={styles.yearPickerContainer}>
                  <View style={styles.yearPickerHeader}>
                    <Text style={styles.yearPickerTitle}>Marka Seçin</Text>
                    <TouchableOpacity
                      onPress={() => setShowBrandPicker(false)}
                      style={styles.yearPickerCloseButton}
                    >
                      <Ionicons name="close" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    style={styles.yearPickerScrollView}
                    showsVerticalScrollIndicator={true}
                  >
                    {CAR_BRANDS.map((brandName) => (
                      <TouchableOpacity
                        key={brandName}
                        style={[
                          styles.yearPickerItem,
                          brand === brandName && styles.yearPickerItemSelected
                        ]}
                        onPress={() => {
                          setBrand(brandName);
                          setModel(''); // Marka değiştiğinde modeli sıfırla
                          setShowBrandPicker(false);
                        }}
                        activeOpacity={0.7}
                      >
                        <Text style={[
                          styles.yearPickerItemText,
                          brand === brandName && styles.yearPickerItemTextSelected
                        ]}>
                          {brandName}
                        </Text>
                        {brand === brandName && (
                          <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                        )}
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              </View>
            </Modal>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Model *</Text>
              <TouchableOpacity
                onPress={() => {
                  if (!brand) {
                    Alert.alert('Uyarı', 'Önce bir marka seçmelisiniz.');
                    return;
                  }
                  setShowModelPicker(true);
                }}
                activeOpacity={0.7}
                style={styles.yearInputContainer}
              >
                <Ionicons
                  name="construct"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputIcon}
                />
                <Text style={[styles.yearInputText, !model && styles.yearInputPlaceholder]}>
                  {model || 'Örn: Focus, Corolla'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputChevron}
                />
              </TouchableOpacity>
            </View>

            {/* Model Seçici Modal */}
            <Modal
              visible={showModelPicker}
              transparent={true}
              animationType="slide"
              onRequestClose={() => setShowModelPicker(false)}
            >
              <View style={styles.yearPickerModal}>
                <TouchableOpacity
                  style={styles.yearPickerOverlay}
                  activeOpacity={1}
                  onPress={() => setShowModelPicker(false)}
                />
                <View style={styles.yearPickerContainer}>
                  <View style={styles.yearPickerHeader}>
                    <Text style={styles.yearPickerTitle}>
                      {brand ? `${brand} Modelleri` : 'Model Seçin'}
                    </Text>
                    <TouchableOpacity
                      onPress={() => setShowModelPicker(false)}
                      style={styles.yearPickerCloseButton}
                    >
                      <Ionicons name="close" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    style={styles.yearPickerScrollView}
                    showsVerticalScrollIndicator={true}
                  >
                    {brand && CAR_MODELS[brand] ? (
                      CAR_MODELS[brand].map((modelName) => (
                        <TouchableOpacity
                          key={modelName}
                          style={[
                            styles.yearPickerItem,
                            model === modelName && styles.yearPickerItemSelected
                          ]}
                          onPress={() => {
                            setModel(modelName);
                            setShowModelPicker(false);
                          }}
                          activeOpacity={0.7}
                        >
                          <Text style={[
                            styles.yearPickerItemText,
                            model === modelName && styles.yearPickerItemTextSelected
                          ]}>
                            {modelName}
                          </Text>
                          {model === modelName && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                          )}
                        </TouchableOpacity>
                      ))
                    ) : (
                      <View style={styles.yearPickerItem}>
                        <Text style={styles.yearPickerItemText}>
                          {brand ? 'Bu marka için model bulunamadı' : 'Önce bir marka seçin'}
                        </Text>
                      </View>
                    )}
                  </ScrollView>
                </View>
              </View>
            </Modal>

            <View style={styles.inputWrapper}>
              <Text style={styles.inputLabel}>Yıl *</Text>
              <TouchableOpacity
                onPress={() => setShowYearPicker(true)}
                activeOpacity={0.7}
                style={styles.yearInputContainer}
              >
                <Ionicons
                  name="calendar"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputIcon}
                />
                <Text style={[styles.yearInputText, !year && styles.yearInputPlaceholder]}>
                  {year || '2020'}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.textMuted}
                  style={styles.yearInputChevron}
                />
              </TouchableOpacity>
            </View>

            {/* Yıl Seçici Modal */}
            <Modal
              visible={showYearPicker}
              transparent={true}
              animationType="slide"
              onRequestClose={() => setShowYearPicker(false)}
            >
              <View style={styles.yearPickerModal}>
                <TouchableOpacity
                  style={styles.yearPickerOverlay}
                  activeOpacity={1}
                  onPress={() => setShowYearPicker(false)}
                />
                <View style={styles.yearPickerContainer}>
                  <View style={styles.yearPickerHeader}>
                    <Text style={styles.yearPickerTitle}>Yıl Seçin</Text>
                    <TouchableOpacity
                      onPress={() => setShowYearPicker(false)}
                      style={styles.yearPickerCloseButton}
                    >
                      <Ionicons name="close" size={24} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    style={styles.yearPickerScrollView}
                    showsVerticalScrollIndicator={true}
                  >
                    {Array.from({ length: new Date().getFullYear() - 1899 }, (_, i) => {
                      const yearValue = new Date().getFullYear() - i;
                      return (
                        <TouchableOpacity
                          key={yearValue}
                          style={[
                            styles.yearPickerItem,
                            year === yearValue.toString() && styles.yearPickerItemSelected
                          ]}
                          onPress={() => {
                            setYear(yearValue.toString());
                            setShowYearPicker(false);
                          }}
                          activeOpacity={0.7}
                        >
                          <Text style={[
                            styles.yearPickerItemText,
                            year === yearValue.toString() && styles.yearPickerItemTextSelected
                          ]}>
                            {yearValue}
                          </Text>
                          {year === yearValue.toString() && (
                            <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>
              </View>
            </Modal>

            <ModernButton
              title="Kaydet"
              onPress={handleAddVehicle}
              loading={saving}
              fullWidth
              size="large"
              icon="checkmark-circle"
              style={{ marginTop: spacing.md }}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Giriş Yap / Çıkış Yap Butonları - Sayfanın En Altında */}
      <View style={styles.authButtonsContainer}>
        {!getCurrentUser() ? (
          <TouchableOpacity
            style={styles.loginButtonBottom}
            onPress={() => navigation.navigate('Login')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#00D4AA', '#00B894']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.loginButtonBottomGradient}
            >
              <Ionicons name="log-in-outline" size={24} color={colors.backgroundSecondary} />
              <Text style={styles.loginButtonBottomText}>Giriş Yap</Text>
            </LinearGradient>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={24} color={colors.error} />
            <Text style={styles.logoutButtonText}>Çıkış Yap</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginTop: spacing.md,
  },
  // Profile Header - Modern Glassmorphism Design
  profileHeaderContainer: {
    position: 'relative',
    overflow: 'hidden',
    paddingTop: spacing.xxl + 30,
    paddingBottom: spacing.xl + 20,
    borderBottomLeftRadius: borderRadius.xxl + 10,
    borderBottomRightRadius: borderRadius.xxl + 10,
  },
  profileHeaderGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  geometricShape1: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.backgroundSecondary + '15',
  },
  geometricShape2: {
    position: 'absolute',
    bottom: -40,
    left: -40,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.backgroundSecondary + '10',
  },
  geometricShape3: {
    position: 'absolute',
    top: '25%',
    right: '15%',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.backgroundSecondary + '08',
  },
  glassOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.backgroundSecondary + '10',
    borderBottomWidth: 1,
    borderBottomColor: colors.backgroundSecondary + '20',
  },
  profileHeaderContent: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 1,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: spacing.lg + 5,
  },
  profileImageGlow: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: colors.backgroundSecondary + '30',
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'android' 
      ? { elevation: 8 }
      : shadows.large
    ),
  },
  profileImageWrapper: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: colors.backgroundSecondary,
    overflow: 'hidden',
  },
  profileImage: {
    width: 122,
    height: 122,
    borderRadius: 61,
  },
  profileImagePlaceholder: {
    width: 122,
    height: 122,
    borderRadius: 61,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editImageBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    ...(Platform.OS === 'android' 
      ? { elevation: 4 }
      : shadows.medium
    ),
  },
  editImageBadgeGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.backgroundSecondary,
  },
  profileInfo: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  profileName: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.backgroundSecondary,
    marginBottom: spacing.sm,
    textAlign: 'center',
    letterSpacing: -0.5,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  profileEmailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundSecondary + '25',
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.xs + 4,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.backgroundSecondary + '30',
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  emailIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.backgroundSecondary + '40',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileEmail: {
    ...typography.body,
    color: colors.backgroundSecondary,
    fontWeight: '600',
    maxWidth: 250,
  },
  editProfileButton: {
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.medium
        }
    ),
  },
  editProfileButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md + 2,
    gap: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.backgroundSecondary + '40',
  },
  editProfileText: {
    ...typography.body,
    color: '#00D4FF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  // Sections
  section: {
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitleIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    fontWeight: '700',
  },
  // Alerts
  alertCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.lg,
    backgroundColor: colors.cardBackground,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 3,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.card
        }
    ),
  },
  alertCardGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderLeftWidth: 5,
    backgroundColor: colors.cardBackground,
  },
  alertIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  alertContent: {
    flex: 1,
    marginRight: spacing.sm,
  },
  alertTitle: {
    ...typography.h4,
    marginBottom: spacing.xs,
    fontWeight: '700',
  },
  alertMessage: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    lineHeight: 20,
  },
  // Vehicle Summary
  vehicleSummaryCard: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.xl,
    backgroundColor: colors.cardBackground,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 8,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.large
        }
    ),
  },
  vehicleCardGradient: {
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { overflow: 'hidden', borderRadius: borderRadius.xl }
      : {}
    ),
  },
  vehicleSummaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  vehicleSummaryLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  vehicleIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 2,
    borderColor: colors.primary + '30',
  },
  vehicleInfoContainer: {
    flex: 1,
  },
  vehicleSummaryName: {
    ...typography.h3,
    marginBottom: spacing.xs,
    fontWeight: '700',
  },
  vehicleYearRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  vehicleSummaryYear: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginLeft: spacing.xs,
  },
  vehicleHealthBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundTertiary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
  },
  healthStatusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: spacing.xs,
  },
  healthStatusText: {
    ...typography.bodySmall,
    fontWeight: '700',
    fontSize: 12,
  },
  vehicleStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 2,
    borderTopColor: colors.cardBorder,
  },
  vehicleStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  vehicleStatDivider: {
    width: 1,
    height: 60,
    backgroundColor: colors.cardBorder,
    marginHorizontal: spacing.sm,
  },
  healthScoreContainer: {
    marginBottom: spacing.sm,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  vehicleStatValue: {
    ...typography.h4,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
    fontWeight: '700',
  },
  vehicleStatLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    fontWeight: '500',
  },
  lastMaintenance: {
    marginTop: spacing.lg,
    paddingTop: spacing.lg,
    borderTopWidth: 2,
    borderTopColor: colors.cardBorder,
  },
  lastMaintenanceGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
  },
  maintenanceIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  lastMaintenanceInfo: {
    flex: 1,
  },
  lastMaintenanceLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  lastMaintenanceText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  // Settings
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  settingLabel: {
    ...typography.body,
    fontWeight: '500',
  },
  settingRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingValue: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginRight: spacing.xs,
  },
  // Modal
  modalContainer: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.backgroundSecondary,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    maxHeight: '90%',
    ...(Platform.OS === 'android' 
      ? { elevation: 8 }
      : shadows.large
    ),
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.h3,
    fontWeight: '700',
  },
  // Edit Profile Modal Styles
  editModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  editModalContent: {
    backgroundColor: colors.backgroundSecondary,
    borderTopLeftRadius: borderRadius.xxl + 10,
    borderTopRightRadius: borderRadius.xxl + 10,
    maxHeight: '90%',
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 8,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.large
        }
    ),
  },
  editModalHeaderGradient: {
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editModalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  editModalIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editModalTitle: {
    ...typography.h3,
    fontWeight: '800',
    color: '#FFFFFF',
    fontSize: 24,
  },
  editModalCloseButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editModalScrollContent: {
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
  },
  editProfileImageSection: {
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingBottom: spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider + '30',
  },
  editProfileImageContainer: {
    position: 'relative',
    marginBottom: spacing.md,
  },
  editProfileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: colors.backgroundTertiary,
  },
  editProfileImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: colors.backgroundTertiary,
  },
  editProfileImageButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    ...(Platform.OS === 'android' 
      ? { elevation: 4 }
      : shadows.medium
    ),
  },
  editProfileImageButtonGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: colors.backgroundSecondary,
  },
  editProfileImageHint: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  editModalInputsContainer: {
    gap: spacing.lg,
    marginBottom: spacing.xl,
  },
  editInputWrapper: {
    marginBottom: spacing.md,
  },
  editInputLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  editInputLabel: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  editInputContainer: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  editInput: {
    ...typography.body,
    padding: spacing.md,
    color: colors.textPrimary,
    minHeight: 50,
  },
  editModalSaveButton: {
    marginTop: spacing.lg,
    borderRadius: borderRadius.lg,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.medium
        }
    ),
  },
  editModalSaveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md + 4,
    paddingHorizontal: spacing.xl,
  },
  editModalSaveButtonText: {
    ...typography.button,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  bottomPadding: {
    height: spacing.xxl,
  },
  // Yıl Seçici Modal
  yearPickerModal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  yearPickerOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
  },
  yearPickerContainer: {
    backgroundColor: colors.backgroundSecondary,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    maxHeight: '70%',
    ...shadows.large,
  },
  yearPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  yearPickerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  yearPickerCloseButton: {
    padding: spacing.xs,
  },
  yearPickerScrollView: {
    maxHeight: 400,
  },
  yearPickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  yearPickerItemSelected: {
    backgroundColor: colors.primary + '15',
  },
  yearPickerItemText: {
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 18,
  },
  yearPickerItemTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  // Yıl Input Özel Stilleri
  inputWrapper: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  yearInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.md,
    minHeight: 48,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  yearInputIcon: {
    marginRight: spacing.sm,
  },
  yearInputText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  yearInputPlaceholder: {
    color: colors.textMuted,
  },
  yearInputChevron: {
    marginLeft: spacing.sm,
  },
  // Login Prompt
  loginPromptContainer: {
    padding: spacing.lg,
    paddingTop: spacing.xl + 20,
  },
  loginPromptCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...shadows.large,
  },
  loginPromptIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  loginPromptTitle: {
    ...typography.h2,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  loginPromptSubtitle: {
    ...typography.body,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: spacing.xl,
    lineHeight: 22,
  },
  loginButton: {
    marginTop: spacing.md,
  },
  // Auth Buttons Container
  authButtonsContainer: {
    padding: spacing.xl,
    paddingBottom: spacing.xxl,
    marginTop: spacing.xl,
  },
  // Login Button (Bottom)
  loginButtonBottom: {
    borderRadius: borderRadius.lg,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.medium
        }
    ),
  },
  loginButtonBottomGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  loginButtonBottomText: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '700',
    color: colors.backgroundSecondary,
  },
  // Logout Button
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderColor: colors.error + '30',
    gap: spacing.sm,
  },
  logoutButtonText: {
    ...typography.body,
    fontSize: 16,
    fontWeight: '600',
    color: colors.error,
  },
});



