import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  RefreshControl,
  ScrollView,
  Image,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getRepairShares, deleteRepairShare, addCommentToRepairShare, getUserProfile } from '../services/database';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

const TURKISH_CITIES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin',
  'Aydın', 'Balıkesir', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa',
  'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ',
  'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay',
  'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars',
  'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya',
  'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde',
  'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas',
  'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van',
  'Yalova', 'Yozgat', 'Zonguldak'
];

// Araç Parça/İşlem Listesi (ikonlu ve renkli) - AddRepairShareScreen'den kopyalandı
const VEHICLE_PARTS_AND_SERVICES = [
  // Ekspertiz (En Üstte)
  { label: 'Ekspertiz', icon: 'clipboard', color: '#6366f1' },
  
  // Bakım İşlemleri
  { label: 'Yağ Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Motor Yağı Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Filtre Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Hava Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Yakıt Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Yağ Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Kabin Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Ön Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Arka Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Buji Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Triger Seti Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Antifriz Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Şanzıman Yağı Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Diferansiyel Yağı Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Lastik Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Akü Değişimi', icon: 'battery-charging', color: '#f59e0b' },
  { label: 'Radyatör Temizliği', icon: 'water', color: '#3b82f6' },
  { label: 'Klima Bakımı', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Gazı Doldurma', icon: 'snow', color: '#06b6d4' },
  { label: 'Fren Hidroliği Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Direksiyon Hidroliği Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Radyatör Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Termostat Değişimi', icon: 'thermometer', color: '#ef4444' },
  { label: 'Su Pompası Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Vantilatör Kayışı Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Alternatör Kayışı Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Distribütör Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Radyatör Hortumu Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Kalorifer Hortumu Değişimi', icon: 'water', color: '#3b82f6' },
  
  // Onarım İşlemleri
  { label: 'Motor Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Motor Revizyonu', icon: 'construct', color: '#ef4444' },
  { label: 'Şanzıman Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Diferansiyel Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Fren Tamiri', icon: 'disc', color: '#ef4444' },
  { label: 'Fren Sistemi Tamiri', icon: 'disc', color: '#ef4444' },
  { label: 'ABS Tamiri', icon: 'warning', color: '#f59e0b' },
  { label: 'Direksiyon Tamiri', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Ön Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Arka Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Süspansiyon Tamiri', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Rot Başı Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Rotil Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Krank Mili Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Piston Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Segman Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Subap Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Subap Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Külbütör Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Külbütör Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Egzoz Tamiri', icon: 'flame', color: '#f97316' },
  { label: 'Egzoz Borusu Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Katalitik Konvertör Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Muffler Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Yakıt Pompası Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Enjektör Temizliği', icon: 'water', color: '#3b82f6' },
  { label: 'Enjektör Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Karbüratör Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Karbüratör Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Debriyaj Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Debriyaj Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Debriyaj Balatası Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Volan Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Krank Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Karter Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Külbütör Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Klima Kompresörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Kondansatörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Evaporatörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Elektrik Arızası', icon: 'flash', color: '#f59e0b' },
  { label: 'Alternatör Tamiri', icon: 'flash', color: '#f59e0b' },
  { label: 'Alternatör Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Marş Motoru Tamiri', icon: 'flash', color: '#f59e0b' },
  { label: 'Marş Motoru Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Buji Kablosu Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Bobin Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Sensör Değişimi', icon: 'radio', color: '#8b5cf6' },
  { label: 'Lamba Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Far Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Stop Lambası Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Sinyal Lambası Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Flaşör Değişimi', icon: 'flash', color: '#f59e0b' },
  
  // Lastik ve Jant
  { label: 'Lastik Montajı', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Dengesi', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Rotasyonu', icon: 'disc', color: '#f59e0b' },
  { label: 'Jant Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Jant Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Stepne Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Patlak Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Lastik Yama', icon: 'construct', color: '#ef4444' },
  
  // Boya ve Kaporta
  { label: 'Boya İşlemi', icon: 'brush', color: '#ec4899' },
  { label: 'Kaput Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Tavan Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Kapı Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Çamurluk Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Tampon Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Bagaj Kapağı Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Kaporta Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Göçük Düzeltme', icon: 'hammer', color: '#ef4444' },
  { label: 'Çizik Giderme', icon: 'brush', color: '#ec4899' },
  { label: 'Cila İşlemi', icon: 'brush', color: '#ec4899' },
  { label: 'Detay Temizlik', icon: 'sparkles', color: '#06b6d4' },
  { label: 'İç Döşeme Temizliği', icon: 'sparkles', color: '#06b6d4' },
  { label: 'Koltuk Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Koltuk Kaplama', icon: 'cube', color: '#8b5cf6' },
  { label: 'Halı Değişimi', icon: 'cube', color: '#8b5cf6' },
  { label: 'Tavan Döşemesi Değişimi', icon: 'cube', color: '#8b5cf6' },
  
  // Cam ve Ayna
  { label: 'Ön Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Arka Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Yan Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Cam Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Cam Filmi', icon: 'albums', color: '#06b6d4' },
  { label: 'Ayna Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Ayna Camı Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Silecek Değişimi', icon: 'rainy', color: '#3b82f6' },
  { label: 'Silecek Motoru Değişimi', icon: 'cog', color: '#fb7185' },
  
  // Elektrik ve Elektronik
  { label: 'Sigorta Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Röle Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Kontak Anahtarı Değişimi', icon: 'key', color: '#8b5cf6' },
  { label: 'Kilit Sistemi Tamiri', icon: 'lock-closed', color: '#64748b' },
  { label: 'Pencere Motoru Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Klima Kontrol Ünitesi Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Radyo Değişimi', icon: 'radio', color: '#8b5cf6' },
  { label: 'Hoparlör Değişimi', icon: 'volume-high', color: '#8b5cf6' },
  { label: 'Alarm Sistemi', icon: 'shield', color: '#10b981' },
  { label: 'Immobilizer Tamiri', icon: 'lock-closed', color: '#64748b' },
  
  // Diğer
  { label: 'Vergi', icon: 'document-text', color: '#9b59b6' },
  { label: 'Sigorta', icon: 'shield', color: '#10b981' },
  { label: 'Muayene', icon: 'checkmark-circle', color: '#10b981' },
  { label: 'Ruhsat İşlemleri', icon: 'document-text', color: '#9b59b6' },
  { label: 'Aksesuar Montajı', icon: 'cube', color: '#8b5cf6' },
  { label: 'Spoiler Montajı', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Krom Kaplama', icon: 'diamond', color: '#fbbf24' },
  { label: 'Film Çekimi', icon: 'camera', color: '#ef4444' },
  { label: 'Tenteli Cam', icon: 'albums', color: '#06b6d4' },
  { label: 'Diğer', icon: 'ellipsis-horizontal', color: '#94a3b8' }
];

export default function RepairShareScreen({ navigation, route }) {
  const [shares, setShares] = useState([]);
  const [filteredShares, setFilteredShares] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filters, setFilters] = useState({
    city: 'ALL',
    vehicleBrand: null,
    vehicleModel: null,
    partName: null,
    minPrice: null,
    maxPrice: null,
    minRating: null,
  });
  const [menuVisible, setMenuVisible] = useState(null);
  const [commentModalVisible, setCommentModalVisible] = useState(false);
  const [selectedShareId, setSelectedShareId] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    loadShares();
    loadUserProfile();
  }, []);

  const loadUserProfile = async () => {
    try {
      const profile = await getUserProfile();
      setUserProfile(profile);
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      if (route.params?.filters) {
        setFilters(route.params.filters);
      }
    });
    return unsubscribe;
  }, [navigation, route.params]);

  useEffect(() => {
    filterShares();
  }, [filters, shares]);

  const loadShares = async () => {
    try {
      const allShares = await getRepairShares();
      const sorted = allShares.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setShares(sorted);
    } catch (error) {
      console.error('Error loading repair shares:', error);
    }
  };

  const filterShares = () => {
    let filtered = [...shares];

    // Şehir filtresi
    if (filters.city && filters.city !== 'ALL') {
      filtered = filtered.filter(share => share.city === filters.city);
    }

    // Marka filtresi
    if (filters.vehicleBrand) {
      filtered = filtered.filter(share => share.vehicleBrand === filters.vehicleBrand);
    }

    // Model filtresi
    if (filters.vehicleModel) {
      filtered = filtered.filter(share => share.vehicleModel === filters.vehicleModel);
    }

    // Parça/İşlem filtresi
    if (filters.partName) {
      filtered = filtered.filter(share => share.partName === filters.partName);
    }

    // Fiyat filtresi
    if (filters.minPrice !== null) {
      filtered = filtered.filter(share => share.price >= filters.minPrice);
    }
    if (filters.maxPrice !== null) {
      filtered = filtered.filter(share => share.price <= filters.maxPrice);
    }

    // Rating filtresi
    if (filters.minRating !== null && filters.minRating > 0) {
      filtered = filtered.filter(share => share.rating >= filters.minRating);
    }

    setFilteredShares(filtered);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadShares();
    setRefreshing(false);
  };

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadShares();
    });
    return unsubscribe;
  }, [navigation]);

  const getAveragePrice = (partName) => {
    const samePartShares = shares.filter(s => s.partName === partName);
    if (samePartShares.length === 0) return null;
    const avg = samePartShares.reduce((sum, s) => sum + s.price, 0) / samePartShares.length;
    return Math.round(avg);
  };

  const getCityStats = () => {
    if (filters.city === 'ALL') return null;
    const cityShares = shares.filter(s => s.city === filters.city);
    if (cityShares.length === 0) return null;
    
    const avgPrice = cityShares.reduce((sum, s) => sum + s.price, 0) / cityShares.length;
    const avgRating = cityShares.reduce((sum, s) => sum + s.rating, 0) / cityShares.length;
    
    return {
      count: cityShares.length,
      avgPrice: Math.round(avgPrice),
      avgRating: avgRating.toFixed(1),
    };
  };

  const cityStats = getCityStats();

  const handleDeleteShare = async (shareId) => {
    console.log('=== handleDeleteShare START ===');
    console.log('shareId:', shareId);
    console.log('shareId type:', typeof shareId);
    
    if (!shareId) {
      console.error('ShareId is missing');
      Alert.alert('Hata', 'Paylaşım ID bulunamadı.');
      return;
    }
    
    // Onay iste
    Alert.alert(
      'Paylaşımı Sil',
      'Bu paylaşımı silmek istediğinize emin misiniz?',
      [
        { 
          text: 'İptal', 
          style: 'cancel',
          onPress: () => {
            console.log('Delete cancelled by user');
          }
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            console.log('✅ Delete confirmed by user, starting deletion...');
            try {
              console.log('Calling deleteRepairShare with shareId:', shareId);
              await deleteRepairShare(shareId);
              console.log('✅ deleteRepairShare completed successfully');
              
              console.log('Reloading shares...');
              await loadShares();
              console.log('✅ Shares reloaded successfully');
              
              Alert.alert('Başarılı', 'Paylaşım başarıyla silindi.');
            } catch (error) {
              console.error('❌ Delete error:', error);
              console.error('Error code:', error.code);
              console.error('Error message:', error.message);
              Alert.alert('Hata', error.message || 'Paylaşım silinirken bir hata oluştu.');
            }
          },
        },
      ],
      { cancelable: true }
    );
    console.log('=== handleDeleteShare END ===');
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) {
      Alert.alert('Uyarı', 'Lütfen bir yorum yazın.');
      return;
    }

    try {
      await addCommentToRepairShare(selectedShareId, {
        text: commentText.trim(),
        userName: userProfile?.name || 'Kullanıcı',
        userProfileImage: userProfile?.profileImage || null,
      });
      setCommentText('');
      setCommentModalVisible(false);
      setSelectedShareId(null);
      await loadShares();
    } catch (error) {
      Alert.alert('Hata', 'Yorum eklenirken bir hata oluştu.');
    }
  };

  const renderShareItem = ({ item }) => {
    const avgPrice = getAveragePrice(item.partName);
    const priceComparison = avgPrice ? item.price - avgPrice : 0;
    
    // partName'e göre ikon ve rengi bul
    const partInfo = VEHICLE_PARTS_AND_SERVICES.find(p => p.label === item.partName) || {
      icon: 'construct',
      color: '#00D4AA'
    };

    const comments = item.comments || [];
    const isMenuOpen = menuVisible === (item.shareId || item.id);

    return (
      <View style={[styles.shareCard, shadows.large]}>
        {/* Header */}
        <View style={styles.cardHeader}>
          <View style={styles.shareHeader}>
            <View style={styles.shareInfo}>
              <View style={styles.partNameContainer}>
                <View style={[styles.partIconContainer, { backgroundColor: partInfo.color + '15' }]}>
                  <Ionicons name={partInfo.icon} size={20} color={partInfo.color} />
                </View>
                <View style={styles.partNameWrapper}>
                  <Text style={styles.partName}>{item.partName}</Text>
                  {item.userName && (
                    <View style={styles.userNameContainer}>
                      {item.userProfileImage ? (
                        <Image 
                          source={{ uri: item.userProfileImage }} 
                          style={styles.userProfileImage}
                        />
                      ) : (
                        <View style={styles.userProfileImagePlaceholder}>
                          <Ionicons name="person" size={10} color={colors.textTertiary} />
                        </View>
                      )}
                      <Text style={styles.userName}>{item.userName}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.headerRight}>
            <View style={styles.priceContainer}>
                <Text style={[styles.price, { color: partInfo.color }]}>
                  {item.price.toLocaleString('tr-TR')} ₺
                </Text>
              {avgPrice && (
                <View style={[
                  styles.priceComparison,
                    { backgroundColor: priceComparison < 0 ? colors.success + '15' : colors.error + '15' }
                ]}>
                  <Ionicons 
                    name={priceComparison < 0 ? "arrow-down" : "arrow-up"} 
                      size={12} 
                    color={priceComparison < 0 ? colors.success : colors.error} 
                  />
                  <Text style={[
                    styles.priceComparisonText,
                    { color: priceComparison < 0 ? colors.success : colors.error }
                  ]}>
                    {Math.abs(priceComparison).toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
              )}
              </View>
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => setMenuVisible(isMenuOpen ? null : (item.shareId || item.id))}
              >
                <Ionicons name="ellipsis-vertical" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              {isMenuOpen && (
                <>
                  <View style={styles.menuDropdown}>
                    <TouchableOpacity
                      style={styles.menuDropdownItem}
                      activeOpacity={0.7}
                      onPress={async () => {
                        // Menüyü hemen kapat
                        setMenuVisible(null);
                        
                        // Kısa bir gecikme ekle (menünün kapanması için)
                        await new Promise(resolve => setTimeout(resolve, 100));
                        
                        const shareIdToDelete = item.id || item.shareId;
                        
                        console.log('=== DELETE BUTTON PRESSED ===');
                        console.log('item:', JSON.stringify(item, null, 2));
                        console.log('shareIdToDelete:', shareIdToDelete);
                        console.log('item.id:', item.id);
                        console.log('item.shareId:', item.shareId);
                        
                        if (!shareIdToDelete) {
                          console.error('ShareId is missing:', { item });
                          Alert.alert('Hata', 'Paylaşım ID bulunamadı.');
                          return;
                        }
                        
                        // Onay iste
                        Alert.alert(
                          'Paylaşımı Sil',
                          'Bu paylaşımı silmek istediğinize emin misiniz?',
                          [
                            { 
                              text: 'İptal', 
                              style: 'cancel'
                            },
                            {
                              text: 'Sil',
                              style: 'destructive',
                              onPress: async () => {
                                try {
                                  console.log('=== DELETING SHARE ===');
                                  console.log('shareIdToDelete:', shareIdToDelete);
                                  await deleteRepairShare(shareIdToDelete);
                                  console.log('=== SHARE DELETED, RELOADING ===');
                                  await loadShares();
                                  Alert.alert('Başarılı', 'Paylaşım silindi.');
                                } catch (error) {
                                  console.error('=== DELETE ERROR ===');
                                  console.error('Error:', error);
                                  console.error('Error message:', error.message);
                                  console.error('Error code:', error.code);
                                  Alert.alert('Hata', error.message || 'Silme işlemi başarısız.');
                                }
                              }
                            }
                          ],
                          { cancelable: true }
                        );
                      }}
                    >
                      <Ionicons name="trash-outline" size={18} color={colors.error} />
                      <Text style={styles.menuDropdownItemText}>Sil</Text>
                    </TouchableOpacity>
                  </View>
                  {/* Overlay - Dropdown dışına tıklandığında kapanması için */}
                  <TouchableOpacity
                    style={styles.menuOverlayForDropdown}
                    activeOpacity={1}
                    onPress={() => {
                      setMenuVisible(null);
                    }}
                  />
                </>
              )}
            </View>
            </View>
          </View>

        {/* Card Content */}
        <View style={styles.cardContent}>

          {/* Service and Location Info */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <View style={styles.infoItem}>
                <Ionicons name="business" size={16} color={colors.primary} />
                <Text style={styles.serviceName}>{item.serviceName}</Text>
              </View>
              <View style={styles.infoItem}>
                <Ionicons name="location" size={16} color="#00D4AA" />
                <Text style={styles.city}>{item.city}</Text>
              </View>
            </View>
          </View>

          {/* Vehicle Brand */}
          {item.vehicleBrand && (
            <View style={styles.vehicleBrandContainer}>
              <Ionicons name="car" size={16} color={colors.textSecondary} />
              <Text style={styles.vehicleBrand}>{item.vehicleBrand}</Text>
              {item.vehicleModel && (
                <Text style={styles.vehicleModel}> • {item.vehicleModel}</Text>
              )}
            </View>
          )}

          {/* Description */}
          {item.description && (
            <View style={styles.descriptionContainer}>
              <Text style={styles.description}>{item.description}</Text>
            </View>
          )}

          {/* Yorumlar Bölümü */}
          {comments.length > 0 && (
            <View style={styles.commentsSection}>
              <Text style={styles.commentsTitle}>Yorumlar ({comments.length})</Text>
              {comments.slice(0, 2).map((comment) => (
                <View key={comment.commentId} style={styles.commentItem}>
                  <View style={styles.commentHeader}>
                    {comment.userProfileImage ? (
                      <Image 
                        source={{ uri: comment.userProfileImage }} 
                        style={styles.commentUserImage}
                      />
                    ) : (
                      <View style={styles.commentUserImagePlaceholder}>
                        <Ionicons name="person" size={10} color={colors.textTertiary} />
                      </View>
                    )}
                    <Text style={styles.commentUserName}>{comment.userName}</Text>
                    <Text style={styles.commentDate}>
                      {format(new Date(comment.createdAt), 'dd MMM', { locale: tr })}
                    </Text>
                  </View>
                  <Text style={styles.commentText}>{comment.text}</Text>
                </View>
              ))}
              {comments.length > 2 && (
                <TouchableOpacity
                  style={styles.moreCommentsButton}
                  onPress={() => {
                    setSelectedShareId(item.shareId);
                    setCommentModalVisible(true);
                  }}
                >
                  <Text style={styles.moreCommentsText}>
                    +{comments.length - 2} yorum daha
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>

        {/* Footer with Actions - Instagram Style */}
        <View style={styles.cardFooter}>
          <View style={styles.footerActions}>
            {/* Yorum Butonu */}
            <TouchableOpacity
              style={styles.footerActionButton}
              onPress={() => {
                setSelectedShareId(item.shareId);
                setCommentModalVisible(true);
              }}
            >
              <Ionicons name="chatbubble-outline" size={22} color={colors.textPrimary} />
              <Text style={styles.footerActionText}>
                {comments.length > 0 ? comments.length : 'Yorum'}
              </Text>
            </TouchableOpacity>

            {/* Rating */}
            <View style={styles.footerActionButton}>
              <View style={styles.ratingStarsInline}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Ionicons
                  key={star}
                  name={star <= item.rating ? 'star' : 'star-outline'}
                    size={16}
                  color="#fbbf24"
                    style={styles.starIconInline}
                />
              ))}
            </View>
              <Text style={styles.ratingTextInline}>{item.rating.toFixed(1)}</Text>
          </View>

            {/* Tarih */}
            <View style={styles.footerActionButton}>
              <Ionicons name="time-outline" size={18} color={colors.textTertiary} />
              <Text style={styles.footerDateText}>
                {format(new Date(item.createdAt), 'dd MMM', { locale: tr })}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleWrapper}>
            <View style={styles.headerIconContainer}>
              <LinearGradient
                colors={['#00D4AA', '#00B894']}
                style={styles.headerIconGradient}
              >
                <Ionicons name="share-social" size={20} color={colors.backgroundSecondary} />
              </LinearGradient>
            </View>
            <View style={styles.headerTextWrapper}>
              <Text style={styles.headerTitle}>Tamir Paylaşımları</Text>
              <Text style={styles.headerSubtitle}>Topluluk deneyimleri</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.shareButton}
            onPress={() => navigation.navigate('AddRepairShare')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#00D4AA', '#00B894']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.shareButtonGradient}
            >
              <Ionicons name="add" size={18} color={colors.backgroundSecondary} />
              <Text style={styles.shareButtonText}>Paylaş</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Filter Button */}
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => navigation.navigate('RepairShareFilter', { filters: filters })}
          activeOpacity={0.8}
        >
          <View style={styles.filterButtonContent}>
            <Ionicons name="filter" size={20} color="#00D4AA" />
            <Text style={styles.filterButtonText}>
              {filters.city === 'ALL' && !filters.vehicleBrand && !filters.vehicleModel && !filters.partName && !filters.minPrice && !filters.maxPrice && !filters.minRating
                ? 'Filtrele' 
                : 'Filtrelenmiş'}
            </Text>
            {(filters.city !== 'ALL' || filters.vehicleBrand || filters.vehicleModel || filters.partName || filters.minPrice || filters.maxPrice || filters.minRating) && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>
                  {[
                    filters.city !== 'ALL' ? 1 : 0,
                    filters.vehicleBrand ? 1 : 0,
                    filters.vehicleModel ? 1 : 0,
                    filters.partName ? 1 : 0,
                    filters.minPrice || filters.maxPrice ? 1 : 0,
                    filters.minRating ? 1 : 0,
                  ].reduce((a, b) => a + b, 0)}
                </Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        {/* City Stats */}
        {cityStats && (
          <View style={styles.cityStatsCard}>
            <View style={styles.cityStatsRow}>
              <View style={styles.cityStatItem}>
                <Text style={styles.cityStatValue}>{cityStats.count}</Text>
                <Text style={styles.cityStatLabel}>Paylaşım</Text>
              </View>
              <View style={styles.cityStatDivider} />
              <View style={styles.cityStatItem}>
                <Text style={styles.cityStatValue}>{cityStats.avgPrice.toLocaleString('tr-TR')} ₺</Text>
                <Text style={styles.cityStatLabel}>Ortalama Fiyat</Text>
              </View>
              <View style={styles.cityStatDivider} />
              <View style={styles.cityStatItem}>
                <View style={styles.ratingStars}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Ionicons
                      key={star}
                      name={star <= cityStats.avgRating ? 'star' : 'star-outline'}
                      size={12}
                      color="#fbbf24"
                    />
                  ))}
                </View>
                <Text style={styles.cityStatLabel}>Ortalama ({cityStats.avgRating})</Text>
              </View>
            </View>
          </View>
        )}
      </View>

      <FlatList
        data={filteredShares}
        renderItem={renderShareItem}
        keyExtractor={(item) => item.id || item.shareId || Math.random().toString()}
        contentContainerStyle={[styles.listContent, { paddingBottom: 80 }]} // TAB_BAR_HEIGHT (64) + SAFE_OFFSET (16)
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        onScrollBeginDrag={() => {
          setMenuVisible(null);
        }}
        onMomentumScrollBegin={() => {
          setMenuVisible(null);
        }}
        onScrollEndDrag={() => {
          setMenuVisible(null);
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="people-outline" size={64} color={colors.textMuted} />
            <Text style={styles.emptyText}>Henüz paylaşım yok</Text>
            <Text style={styles.emptySubtext}>İlk paylaşımı siz yapın!</Text>
          </View>
        }
      />



      {/* Yorum Ekleme Modal */}
      <Modal
        visible={commentModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setCommentModalVisible(false);
          setCommentText('');
          setSelectedShareId(null);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.commentModalContainer}
        >
              <TouchableOpacity
            style={styles.commentModalOverlay}
            activeOpacity={1}
                onPress={() => {
              setCommentModalVisible(false);
              setCommentText('');
              setSelectedShareId(null);
                }}
          />
          <View style={styles.commentModalContent}>
            <View style={styles.commentModalHeader}>
              <Text style={styles.commentModalTitle}>Yorum Yap</Text>
                  <TouchableOpacity
                    onPress={() => {
                  setCommentModalVisible(false);
                  setCommentText('');
                  setSelectedShareId(null);
                }}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
                  </TouchableOpacity>
            </View>

            <ScrollView style={styles.commentModalBody} showsVerticalScrollIndicator={false}>
              <TextInput
                style={styles.commentInput}
                placeholder="Yorumunuzu yazın..."
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={4}
                value={commentText}
                onChangeText={setCommentText}
                autoFocus
              />
            </ScrollView>

            <View style={styles.commentModalFooter}>
              <TouchableOpacity
                style={[styles.commentSubmitButton, !commentText.trim() && styles.commentSubmitButtonDisabled]}
                onPress={handleAddComment}
                disabled={!commentText.trim()}
              >
                <LinearGradient
                  colors={commentText.trim() ? ['#00D4AA', '#00B894'] : [colors.textMuted, colors.textMuted]}
                  style={styles.commentSubmitButtonGradient}
                >
                  <Ionicons name="send" size={18} color="#FFFFFF" />
                  <Text style={styles.commentSubmitButtonText}>Gönder</Text>
                </LinearGradient>
              </TouchableOpacity>
          </View>
        </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    paddingTop: spacing.lg + 10,
    borderBottomWidth: 0,
    ...(Platform.OS === 'android' 
      ? { elevation: 8 }
      : {
          shadowColor: '#00D4AA',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 12,
        }
    ),
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerTitleWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginRight: spacing.md,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          shadowColor: '#00D4AA',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 6,
        }
    ),
  },
  headerIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextWrapper: {
    flex: 1,
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  headerSubtitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
  },
  shareButton: {
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 6,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          shadowColor: '#00D4AA',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 8,
        }
    ),
  },
  shareButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs,
  },
  shareButtonText: {
    ...typography.body,
    color: colors.backgroundSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  filterButton: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
    ...shadows.small,
    borderWidth: 1.5,
    borderColor: '#00D4AA' + '30',
  },
  filterButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  filterButtonText: {
    ...typography.body,
    flex: 1,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  filterBadge: {
    backgroundColor: '#00D4AA',
    borderRadius: borderRadius.full,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterBadgeText: {
    ...typography.caption,
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 11,
  },
  pickerModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '70%',
    ...shadows.large,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  pickerModalTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundTertiary,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.sm,
  },
  pickerScrollView: {
    maxHeight: 400,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  pickerItemActive: {
    backgroundColor: '#00D4AA' + '10',
  },
  pickerItemText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  pickerItemTextActive: {
    color: '#00D4AA',
    fontWeight: '700',
  },
  cityInputButton: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    marginBottom: spacing.md,
    minHeight: 50,
  },
  cityInputContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  cityInputText: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
  },
  cityInputPlaceholder: {
    color: colors.textMuted,
  },
  cityPickerContainer: {
    flex: 1,
    padding: spacing.md,
  },
  cityStatsCard: {
    backgroundColor: colors.primary + '08',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginTop: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  cityStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  cityStatItem: {
    alignItems: 'center',
    flex: 1,
  },
  cityStatValue: {
    ...typography.h4,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  cityStatLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  cityStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.divider,
  },
  ratingStars: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  listContainer: {
    flex: 1,
    position: 'relative',
  },
  listContent: {
    padding: spacing.md,
  },
  shareCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    marginHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 8,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          shadowColor: '#000',
          shadowOffset: {
            width: 0,
            height: 16,
          },
          shadowOpacity: 0.5,
          shadowRadius: 30,
        }
    ),
  },
  cardHeader: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider + '30',
  },
  cardContent: {
    padding: spacing.md,
  },
  shareHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  shareInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  partNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  partIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  partNameWrapper: {
    flex: 1,
  },
  partName: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 16,
    marginBottom: spacing.xs,
  },
  userNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: 2,
  },
  userProfileImage: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  userProfileImagePlaceholder: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '500',
    fontSize: 12,
  },
  infoSection: {
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
    backgroundColor: colors.backgroundTertiary,
  },
  serviceName: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  city: {
    ...typography.bodySmall,
    color: '#00D4AA',
    fontWeight: '700',
    fontSize: 13,
  },
  priceContainer: {
    alignItems: 'flex-end',
    gap: spacing.xs,
  },
  price: {
    ...typography.h4,
    fontWeight: '700',
    fontSize: 18,
  },
  priceComparison: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
    gap: 3,
  },
  priceComparisonText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fbbf24' + '15',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: '#fbbf24' + '30',
  },
  starIcon: {
    marginRight: 1,
  },
  ratingText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '700',
    marginLeft: spacing.xs,
    fontSize: 14,
  },
  vehicleBrandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    padding: spacing.md,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    gap: spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
  vehicleIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  vehicleBrand: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  descriptionContainer: {
    marginBottom: spacing.sm,
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
    flex: 1,
  },
  cardFooter: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider + '30',
  },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    gap: spacing.md,
  },
  footerActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
    justifyContent: 'center',
  },
  footerActionText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  ratingStarsInline: {
    flexDirection: 'row',
    gap: 2,
  },
  starIconInline: {
    margin: 0,
  },
  ratingTextInline: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
    marginLeft: spacing.xs,
  },
  footerDateText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontWeight: '500',
    fontSize: 12,
    marginLeft: spacing.xs,
  },
  avgPriceText: {
    ...typography.caption,
    color: colors.textTertiary,
    fontStyle: 'italic',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl * 2,
  },
  emptyText: {
    ...typography.h4,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  emptySubtext: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.md,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalTitle: {
    ...typography.h3,
    fontWeight: 'bold',
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.backgroundTertiary,
    ...typography.body,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: spacing.md,
  },
  saveButton: {
    backgroundColor: colors.primary,
    padding: spacing.md + 2,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.medium,
  },
  saveButtonText: {
    ...typography.button,
  },
  // 3 Nokta Menü Stilleri
  headerRight: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    position: 'relative',
  },
  menuWrapper: {
    position: 'relative',
  },
  menuButton: {
    padding: spacing.xs,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuDropdown: {
    position: 'absolute',
    top: 42,
    right: 0,
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.md,
    minWidth: 140,
    ...shadows.large,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    zIndex: 1005,
    elevation: 15,
    overflow: 'hidden',
  },
  menuOverlayForDropdown: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1004,
    backgroundColor: 'transparent',
  },
  menuDropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  menuDropdownItemText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: '600',
  },
  // Yorum Stilleri
  commentsSection: {
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider + '30',
  },
  commentsTitle: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  commentItem: {
    marginBottom: spacing.md,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider + '50',
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  commentUserImage: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  commentUserImagePlaceholder: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  commentUserName: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  commentDate: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
  },
  commentText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
    marginLeft: 28,
  },
  moreCommentsButton: {
    marginTop: spacing.xs,
  },
  moreCommentsText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  // Yorum Modal Stilleri
  commentModalContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  commentModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  commentModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingTop: spacing.lg,
    maxHeight: '70%',
    ...shadows.large,
  },
  commentModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  commentModalTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  commentModalBody: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  commentInput: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    minHeight: 100,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  commentModalFooter: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  commentSubmitButton: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.medium,
  },
  commentSubmitButtonDisabled: {
    opacity: 0.5,
  },
  commentSubmitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  commentSubmitButtonText: {
    ...typography.button,
    color: '#FFFFFF',
  },
});
