import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientView from '../components/GradientView';
import LottieView from 'lottie-react-native';
import { getVehicles, getFuelRecords, deleteFuelRecord } from '../services/database';
import { Swipeable } from 'react-native-gesture-handler';
import { format } from 'date-fns';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import ModernButton from '../components/ModernButton';
import EmptyState from '../components/EmptyState';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function FuelScreen({ navigation }) {
  const [fuelRecords, setFuelRecords] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [averageConsumption, setAverageConsumption] = useState(0);
  const [totalSpent, setTotalSpent] = useState(0);
  const swipeableRefs = useRef({});

  useEffect(() => {
    loadFuelRecords();
  }, []);

  // Ekran her göründüğünde verileri yenile
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadFuelRecords();
    });
    return unsubscribe;
  }, [navigation]);

  const loadFuelRecords = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const records = await getFuelRecords(selectedVehicle.vehicleId);
        const sorted = records.sort((a, b) => new Date(b.date) - new Date(a.date));
        setFuelRecords(sorted);

        // Ortalama tüketim hesapla - Düzeltilmiş algoritma
        if (sorted.length >= 2) {
          const sortedByDate = [...sorted].sort((a, b) => new Date(a.date) - new Date(b.date));
          let totalLiters = 0;
          let totalKm = 0;
          
          // Her yakıt doldurma arasındaki tüketimi hesapla
          for (let i = 1; i < sortedByDate.length; i++) {
            const currentKm = sortedByDate[i].km || 0;
            const previousKm = sortedByDate[i - 1].km || 0;
            const kmDiff = currentKm - previousKm;
            
            // Geçerli km farkı varsa (pozitif ve mantıklı bir değer - 10.000 km'den az)
            if (kmDiff > 0 && kmDiff < 10000) {
              const currentLiters = sortedByDate[i].liters || 0;
              if (currentLiters > 0) {
                totalLiters += currentLiters;
                totalKm += kmDiff;
              }
            }
          }
          
          if (totalKm > 0 && totalLiters > 0) {
            const avg = (totalLiters / totalKm) * 100;
            setAverageConsumption(avg);
          } else {
            setAverageConsumption(0);
          }
        } else {
          setAverageConsumption(0);
        }

        // Toplam harcama
        const total = sorted.reduce((sum, r) => sum + (r.totalPrice || 0), 0);
        setTotalSpent(total);
      }
    } catch (error) {
      console.error('Error loading fuel records:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFuelRecords();
    setRefreshing(false);
  };

  const getFuelTypeLabel = (type) => {
    const types = {
      PETROL: 'Benzin',
      DIESEL: 'Dizel',
      LPG: 'LPG',
      ELECTRIC: 'Elektrik',
    };
    return types[type] || type;
  };

  const getFuelTypeConfig = (type) => {
    const configs = {
      PETROL: {
        label: 'Benzin',
        icon: 'water',
        colors: ['#3b82f6', '#2563eb', '#1d4ed8'],
        lightColors: ['#3b82f620', '#3b82f610'],
        iconBg: '#3b82f625',
      },
      DIESEL: {
        label: 'Dizel',
        icon: 'flame',
        colors: ['#f59e0b', '#d97706', '#b45309'],
        lightColors: ['#f59e0b20', '#f59e0b10'],
        iconBg: '#f59e0b25',
      },
      LPG: {
        label: 'LPG',
        icon: 'cube',
        colors: ['#10b981', '#059669', '#047857'],
        lightColors: ['#10b98120', '#10b98110'],
        iconBg: '#10b98125',
      },
      ELECTRIC: {
        label: 'Elektrik',
        icon: 'flash',
        colors: ['#8b5cf6', '#7c3aed', '#6d28d9'],
        lightColors: ['#8b5cf620', '#8b5cf610'],
        iconBg: '#8b5cf625',
      },
    };
    return configs[type] || configs.PETROL;
  };

  // Lottie animasyon efektleri
  const FuelAnimationEffect = ({ fuelType }) => {
    // Lottie dosya yolları
    const getLottieSource = () => {
      switch (fuelType) {
        case 'PETROL':
          try {
            return require('../../assets/lottie/benzin.json');
          } catch (e) {
            return null;
          }
        case 'DIESEL':
          try {
            return require('../../assets/lottie/dizel.json');
          } catch (e) {
            return null;
          }
        case 'LPG':
          try {
            return require('../../assets/lottie/lpg.json');
          } catch (e) {
            return null;
          }
        case 'ELECTRIC':
          try {
            return require('../../assets/lottie/elektirik.json');
          } catch (e) {
            return null;
          }
        default:
          return null;
      }
    };

    const lottieSource = getLottieSource();
    const fuelConfig = getFuelTypeConfig(fuelType);

    // Lottie dosyası yoksa hiçbir şey gösterme (dosyalar eklenene kadar)
    if (!lottieSource) {
      return null;
    }

      return (
        <View style={styles.animationContainer} pointerEvents="none">
        <LottieView
          source={lottieSource}
          autoPlay
          loop
          style={styles.lottieAnimation}
          resizeMode="cover"
          speed={1}
        />
        </View>
      );
  };

  const handleDeleteFuelRecord = async (recordId, item) => {
    Alert.alert(
      'Yakıt Kaydını Sil',
      'Bu yakıt kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
      [
        {
          text: 'İptal',
          style: 'cancel',
        },
        {
          text: 'Sil',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteFuelRecord(recordId);
              await loadFuelRecords();
            } catch (error) {
              console.error('Error deleting fuel record:', error);
              Alert.alert('Hata', 'Yakıt kaydı silinirken bir hata oluştu.');
            }
          },
        },
      ],
      { cancelable: true }
    );
  };

  const renderRightActions = (item) => {
      return (
      <View style={styles.deleteActionContainer}>
        <TouchableOpacity
          style={styles.deleteAction}
          onPress={() => handleDeleteFuelRecord(item.recordId, item)}
          activeOpacity={0.8}
        >
          <Ionicons name="trash" size={22} color="#ffffff" />
          <Text style={styles.deleteActionText}>Sil</Text>
        </TouchableOpacity>
        </View>
      );
  };

  const renderFuelItem = ({ item }) => {
    const fuelConfig = getFuelTypeConfig(item.fuelType);
    
    return (
      <Swipeable
        ref={(ref) => {
          if (ref) {
            swipeableRefs.current[item.recordId] = ref;
          }
        }}
        renderRightActions={() => renderRightActions(item)}
        rightThreshold={40}
        overshootRight={false}
        onSwipeableWillOpen={() => {
          // Diğer açık swipeable'ları kapat
          Object.keys(swipeableRefs.current).forEach((key) => {
            if (key !== item.recordId && swipeableRefs.current[key]) {
              swipeableRefs.current[key].close();
            }
          });
        }}
      >
      <TouchableOpacity style={styles.fuelCard} activeOpacity={0.9}>
        <GradientView
          colors={fuelConfig.lightColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fuelCardGradient}
        >
          {/* Animasyonlu efekt */}
          <FuelAnimationEffect fuelType={item.fuelType} />
          {/* Header with Icon and Type */}
          <View style={[styles.fuelCardHeader, { zIndex: 1 }]}>
            <View style={styles.fuelCardLeft}>
              <View style={[styles.fuelIconContainer, { backgroundColor: fuelConfig.iconBg }]}>
                <LinearGradient
                  colors={fuelConfig.colors}
                  style={styles.fuelIconGradient}
                >
                  <Ionicons name={fuelConfig.icon} size={28} color={colors.backgroundSecondary} />
                </LinearGradient>
              </View>
              <View style={styles.fuelTypeInfo}>
                <Text style={[styles.fuelType, { color: fuelConfig.colors[0] }]}>
                  {fuelConfig.label}
                </Text>
                <View style={styles.fuelMetaRow}>
                  <View style={styles.fuelMetaItem}>
                    <Ionicons name="calendar-outline" size={12} color={colors.textTertiary} />
                    <Text style={styles.fuelDate}>
                      {format(new Date(item.date), 'dd MMM yyyy')}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
            <View style={[styles.fuelPriceBadge, { borderColor: fuelConfig.colors[0] + '40', backgroundColor: fuelConfig.colors[0] + '15' }]}>
              <Text style={[styles.fuelPriceText, { color: fuelConfig.colors[0] }]}>
                {item.totalPrice.toLocaleString('tr-TR')} ₺
              </Text>
            </View>
          </View>

          {/* Details Section */}
          <View style={[styles.fuelCardDetails, { zIndex: 1 }]}>
            <View style={styles.fuelDetailRow}>
              <View style={styles.fuelDetailItem}>
                <View style={[styles.fuelDetailIconContainer, { backgroundColor: fuelConfig.colors[0] + '20' }]}>
                  <Ionicons name="water" size={16} color={fuelConfig.colors[0]} />
                </View>
                <View style={styles.fuelDetailTextContainer}>
                  <Text style={styles.fuelDetailLabel}>Litre</Text>
                  <Text style={[styles.fuelDetailValue, { color: fuelConfig.colors[0] }]}>
                    {item.liters} L
                  </Text>
                </View>
              </View>

              <View style={styles.fuelDetailItem}>
                <View style={[styles.fuelDetailIconContainer, { backgroundColor: fuelConfig.colors[0] + '20' }]}>
                  <Ionicons name="cash" size={16} color={fuelConfig.colors[0]} />
                </View>
                <View style={styles.fuelDetailTextContainer}>
                  <Text style={styles.fuelDetailLabel}>Litre Fiyatı</Text>
                  <Text style={[styles.fuelDetailValue, { color: fuelConfig.colors[0] }]}>
                    {item.pricePerLiter.toFixed(2)} ₺/L
                  </Text>
                </View>
              </View>

              <View style={styles.fuelDetailItem}>
                <View style={[styles.fuelDetailIconContainer, { backgroundColor: fuelConfig.colors[0] + '20' }]}>
                  <Ionicons name="speedometer" size={16} color={fuelConfig.colors[0]} />
                </View>
                <View style={styles.fuelDetailTextContainer}>
                  <Text style={styles.fuelDetailLabel}>Kilometre</Text>
                  <Text style={[styles.fuelDetailValue, { color: fuelConfig.colors[0] }]}>
                    {item.km.toLocaleString('tr-TR')} km
                  </Text>
                </View>
              </View>
            </View>

            {item.station && (
              <View style={styles.fuelStationContainer}>
                <View style={[styles.fuelStationIconContainer, { backgroundColor: fuelConfig.colors[0] + '20' }]}>
                  <Ionicons name="business" size={14} color={fuelConfig.colors[0]} />
                </View>
                <Text style={[styles.fuelStationText, { color: colors.textSecondary }]}>
                  {item.station}
                </Text>
              </View>
            )}
          </View>
        </GradientView>
      </TouchableOpacity>
      </Swipeable>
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
                <Ionicons name="flash" size={20} color={colors.backgroundSecondary} />
              </LinearGradient>
            </View>
            <View style={styles.headerTextWrapper}>
              <Text style={styles.headerTitle}>Yakıt Kayıtları</Text>
              <Text style={styles.headerSubtitle}>Yakıt tüketim geçmişiniz</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddFuel')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#00D4AA', '#00B894']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.addButtonGradient}
            >
              <Ionicons name="add" size={18} color={colors.backgroundSecondary} />
              <Text style={styles.addButtonText}>Ekle</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="speedometer" size={20} color={colors.primary} />
            </View>
            <Text style={styles.statLabel}>Ortalama Tüketim</Text>
            <Text style={styles.statValue}>
              {averageConsumption > 0 ? averageConsumption.toFixed(2) : '--'} L/100km
            </Text>
          </View>
          <View style={styles.statCard}>
            <View style={styles.statIconContainer}>
              <Ionicons name="cash" size={20} color={colors.success} />
            </View>
            <Text style={styles.statLabel}>Toplam Harcama</Text>
            <Text style={styles.statValue}>{totalSpent.toLocaleString('tr-TR')} ₺</Text>
          </View>
        </View>
      </View>

      <FlatList
        data={fuelRecords}
        renderItem={renderFuelItem}
        keyExtractor={(item) => item.recordId}
        contentContainerStyle={[styles.listContent, { paddingBottom: 80 }]} // TAB_BAR_HEIGHT (64) + SAFE_OFFSET (16)
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        onScrollBeginDrag={() => {
          // Scroll başladığında açık swipeable'ları kapat
          Object.keys(swipeableRefs.current).forEach((key) => {
            if (swipeableRefs.current[key]) {
              swipeableRefs.current[key].close();
            }
          });
        }}
        ListEmptyComponent={
          <EmptyState
            icon="water-outline"
            title="Henüz yakıt kaydı yok"
            subtitle="Yakıt alımlarınızı kaydederek tüketim takibinizi yapabilirsiniz."
            actionLabel="Yakıt Ekle"
            onAction={() => navigation.navigate('AddFuel')}
            iconColor={colors.categoryFuel}
          />
        }
      />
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
    elevation: 8,
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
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
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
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
  addButton: {
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#00D4AA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.sm + 2,
    gap: spacing.xs,
  },
  addButtonText: {
    ...typography.body,
    color: colors.backgroundSecondary,
    fontWeight: '700',
    fontSize: 14,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.backgroundTertiary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
    fontSize: 11,
  },
  statValue: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 16,
  },
  listContent: {
    padding: spacing.md,
  },
  deleteActionContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 90,
    paddingHorizontal: spacing.sm,
  },
  deleteAction: {
    backgroundColor: colors.error,
    justifyContent: 'center',
    alignItems: 'center',
    width: 70,
    height: 70,
    borderRadius: borderRadius.lg,
    gap: spacing.xs,
  },
  deleteActionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  fuelCard: {
    marginBottom: spacing.md,
    borderRadius: borderRadius.xl,
    ...(Platform.OS === 'android' 
      ? { 
          backgroundColor: colors.cardBackground,
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.medium
        }
    ),
  },
  fuelCardGradient: {
    padding: spacing.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: borderRadius.xl,
    position: 'relative',
    ...(Platform.OS === 'android' 
      ? { overflow: 'hidden' }
      : { overflow: 'visible' }
    ),
  },
  animationContainer: {
    position: 'absolute',
    top: -48,
    left: 0,
    right: 0,
    bottom: -48,
    width: '100%',
    zIndex: 0,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  lottieAnimation: {
    width: '120%',
    height: '120%',
    opacity: 0.6,
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  absoluteFill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  fuelCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  fuelCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  fuelIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: spacing.md,
    overflow: 'hidden',
    ...shadows.small,
  },
  fuelIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fuelTypeInfo: {
    flex: 1,
  },
  fuelType: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  fuelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  fuelMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  fuelDate: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 11,
  },
  fuelPriceBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    ...shadows.small,
  },
  fuelPriceText: {
    ...typography.h4,
    fontWeight: '700',
    fontSize: 16,
  },
  fuelCardDetails: {
    marginTop: spacing.sm,
  },
  fuelDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  fuelDetailItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  fuelDetailIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fuelDetailTextContainer: {
    flex: 1,
  },
  fuelDetailLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 10,
    marginBottom: 2,
  },
  fuelDetailValue: {
    ...typography.bodySmall,
    fontWeight: '600',
    fontSize: 12,
  },
  fuelStationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder + '50',
  },
  fuelStationIconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fuelStationText: {
    ...typography.caption,
    fontSize: 11,
    fontWeight: '500',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xxl * 2,
  },
  emptyText: {
    ...typography.h3,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
});

