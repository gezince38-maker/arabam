import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getVehicles, getExpenses, getFuelRecords, getMaintenanceRecords } from '../services/database';
import { 
  calculateVehicleHealthScore, 
  getMaintenanceReminders,
  getCurrentKm,
  predictNextMaintenanceKm,
  analyzeFuelConsumptionTrend,
  generateMaintenanceAlerts,
} from '../services/aiService';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import CircularProgress from '../components/CircularProgress';
import InteractiveAlert from '../components/InteractiveAlert';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [healthScore, setHealthScore] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [lastExpense, setLastExpense] = useState(null);
  const [fuelAverage, setFuelAverage] = useState(null);
  const [nextMaintenanceKm, setNextMaintenanceKm] = useState(0);
  const [currentKm, setCurrentKm] = useState(0);
  const [maintenanceCountdown, setMaintenanceCountdown] = useState(null);
  const [alerts, setAlerts] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [totalFuel, setTotalFuel] = useState(0);
  const [lastMaintenance, setLastMaintenance] = useState(null);
  const [monthlyExpense, setMonthlyExpense] = useState(0);
  const [expenseCount, setExpenseCount] = useState(0);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadData();
    });
    return unsubscribe;
  }, [navigation]);

  const loadData = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);

        const vehicleId = selectedVehicle.vehicleId;
        
        // Sağlık puanı
        const score = await calculateVehicleHealthScore(vehicleId);
        setHealthScore(score);

        // Masraflar
        const expenses = await getExpenses(vehicleId);
        if (expenses.length > 0) {
          const sorted = expenses.sort((a, b) => new Date(b.date) - new Date(a.date));
          setLastExpense(sorted[0]);
          setExpenseCount(expenses.length);
          
          const total = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
          setTotalExpenses(total);

          // Bu ayın masrafı
          const now = new Date();
          const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
          const monthExpenses = expenses.filter(e => {
            const expenseDate = new Date(e.date);
            return expenseDate >= monthStart;
          });
          const monthTotal = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
          setMonthlyExpense(monthTotal);
        }

        // Yakıt kayıtları
        const fuelRecords = await getFuelRecords(vehicleId);
        if (fuelRecords.length >= 2) {
          const sorted = fuelRecords.sort((a, b) => new Date(a.date) - new Date(b.date));
          let totalConsumption = 0;
          let count = 0;
          
          for (let i = 1; i < sorted.length; i++) {
            const kmDiff = sorted[i].km - sorted[i - 1].km;
            const liters = sorted[i].liters;
            if (kmDiff > 0 && liters > 0 && kmDiff < 10000) {
              const consumption = (liters / kmDiff) * 100; // L/100km
              totalConsumption += consumption;
              count++;
            }
          }
          
          if (count > 0) {
            const avg = totalConsumption / count;
            setFuelAverage(avg);
          }

          // Toplam yakıt harcaması
          const total = fuelRecords.reduce((sum, f) => sum + (f.totalPrice || 0), 0);
          setTotalFuel(total);
        }

        // Son bakım
        const maintenanceRecords = await getMaintenanceRecords(vehicleId);
        if (maintenanceRecords.length > 0) {
          const sorted = maintenanceRecords.sort((a, b) => new Date(b.date) - new Date(a.date));
          setLastMaintenance(sorted[0]);
        }

        // Mevcut KM - Tüm kayıtlardan en yüksek KM'yi bul
        let maxKm = 0;
        
        // Expenses'den KM'leri kontrol et
        expenses.forEach(expense => {
          if (expense.km && expense.km > maxKm) {
            maxKm = expense.km;
          }
        });
        
        // Fuel records'dan KM'leri kontrol et
        fuelRecords.forEach(fuel => {
          if (fuel.km && fuel.km > maxKm) {
            maxKm = fuel.km;
          }
        });
        
        // Maintenance records'dan KM'leri kontrol et
        maintenanceRecords.forEach(maintenance => {
          if (maintenance.km && maintenance.km > maxKm) {
            maxKm = maintenance.km;
          }
        });
        
        // Eğer hiç KM bulunamadıysa, getCurrentKm kullan
        const currentKmValue = maxKm > 0 ? maxKm : await getCurrentKm(vehicleId);
        setCurrentKm(currentKmValue);
        
        const nextKm = await predictNextMaintenanceKm(vehicleId, 'OIL_CHANGE');
        setNextMaintenanceKm(nextKm);
        
        const remainingKm = nextKm - currentKmValue;
        if (remainingKm > 0) {
          setMaintenanceCountdown({
            km: remainingKm,
            type: 'OIL_CHANGE',
          });
        }

        // AI Bakım Uyarıları
        const maintenanceAlerts = await generateMaintenanceAlerts(vehicleId);
        setAlerts(maintenanceAlerts.slice(0, 3)); // İlk 3 uyarı
      }
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const getCategoryLabel = (category) => {
    const labels = {
      MAINTENANCE: 'Bakım',
      REPAIR: 'Onarım',
      FUEL: 'Yakıt',
      TIRE: 'Lastik',
      TAX: 'Vergi',
      ACCESSORY: 'Aksesuar',
      INSURANCE: 'Sigorta',
      OTHER: 'Diğer',
    };
    return labels[category] || 'Diğer';
  };

  const getCategoryIcon = (category) => {
    const icons = {
      MAINTENANCE: 'construct',
      REPAIR: 'build',
      FUEL: 'car',
      TIRE: 'disc',
      TAX: 'document-text',
      ACCESSORY: 'cube',
      INSURANCE: 'shield-checkmark',
      OTHER: 'ellipse',
    };
    return icons[category] || 'ellipse';
  };

  const getHealthStatus = (score) => {
    if (score >= 80) return { text: 'Mükemmel', color: colors.success };
    if (score >= 60) return { text: 'İyi', color: '#fbbf24' };
    if (score >= 40) return { text: 'Orta', color: '#f97316' };
    return { text: 'Dikkat', color: colors.error };
  };

  const getMaintenanceTypeLabel = (type) => {
    const labels = {
      OIL_CHANGE: 'Yağ Değişimi',
      FILTER: 'Filtre Değişimi',
      BRAKE_PAD: 'Balata Değişimi',
      SPARK_PLUG: 'Buji Değişimi',
      TIMING_BELT: 'Triger Seti',
      ANTIFREEZE: 'Antifriz',
      TRANSMISSION_OIL: 'Şanzıman Yağı',
      TIRE: 'Lastik Değişimi',
      BATTERY: 'Akü Değişimi',
      OTHER: 'Diğer',
    };
    return labels[type] || 'Bakım';
  };

  const healthStatus = getHealthStatus(healthScore);

  if (!vehicle) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="car-outline" size={80} color={colors.primary} />
          </View>
          <Text style={styles.emptyText}>Henüz araç eklenmemiş</Text>
          <Text style={styles.emptySubtext}>İlk aracınızı ekleyerek başlayın</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('Profile')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#00D4AA', '#00B894']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.addButtonGradient}
            >
              <Ionicons name="add" size={20} color={colors.backgroundSecondary} />
              <Text style={styles.addButtonText}>Araç Ekle</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: 80 }} // TAB_BAR_HEIGHT (64) + SAFE_OFFSET (16)
      >
        {/* Premium Hero Header with Enhanced Design - Oval Shape */}
        <View style={styles.heroHeaderContainer}>
          <LinearGradient
            colors={['#667eea', '#764ba2', '#8b5cf6', '#a78bfa']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroHeader}
          >
            {/* Decorative Background Elements */}
            <View style={styles.heroDecoration1} />
            <View style={styles.heroDecoration2} />
            <View style={styles.heroDecoration3} />
            
            <View style={styles.heroContent}>
              <View style={styles.heroTextContainer}>
                <View style={styles.heroGreetingContainer}>
                  <Text style={styles.heroGreeting}>Merhaba</Text>
                  <View style={styles.heroEmojiContainer}>
                    <Text style={styles.heroEmoji}>👋</Text>
            </View>
            </View>
                <Text style={styles.heroTitle} numberOfLines={1}>
                  {vehicle && vehicle.brand ? `${vehicle.brand} ${vehicle.model || ''}`.trim() : 'Araç'}
                </Text>
                <View style={styles.heroSubtitleContainer}>
                  <Ionicons name="speedometer" size={14} color="rgba(255,255,255,0.9)" />
                  <Text style={styles.heroSubtitle}>Araç Yönetim Paneli</Text>
          </View>
        </View>

              <View style={styles.heroIconWrapper}>
                <LinearGradient
                  colors={['rgba(255,255,255,0.35)', 'rgba(255,255,255,0.15)']}
                  style={styles.heroIconContainer}
                >
                  <View style={styles.heroIconInnerGlow} />
                  <Ionicons name="car-sport" size={44} color="#ffffff" />
                </LinearGradient>
                <View style={styles.heroIconShadow} />
              </View>
            </View>
            
            {/* Bottom Wave Decoration */}
            <View style={styles.heroWaveDecoration}>
              <View style={styles.heroWave1} />
              <View style={styles.heroWave2} />
            </View>
          </LinearGradient>
        </View>

        {/* Premium Bento Grid Layout - Modern Dashboard */}
        <View style={styles.bentoGrid}>
          {/* Health Score - Premium Large Card with Glassmorphism */}
          <LinearGradient
            colors={[healthStatus.color + '15', healthStatus.color + '08', '#ffffff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.bentoCard, styles.bentoCardLarge, styles.glassCard]}
          >
            <View style={styles.bentoCardHeader}>
              <View style={styles.bentoCardHeaderLeft}>
                <LinearGradient
                  colors={[healthStatus.color + '25', healthStatus.color + '15']}
                  style={styles.bentoIconContainerPremium}
                >
                  <Ionicons name="heart" size={24} color={healthStatus.color} />
                </LinearGradient>
                <View>
                <Text style={styles.bentoCardTitle}>Sağlık Puanı</Text>
                  <Text style={styles.bentoCardSubtitle}>Araç Durumu</Text>
                </View>
              </View>
            </View>
            <View style={styles.healthScoreModern}>
              <View style={styles.healthScoreLeft}>
                <View style={styles.healthScoreRow}>
                <Text style={styles.healthScoreValueModern}>{healthScore}</Text>
                <Text style={styles.healthScoreMaxModern}>/100</Text>
                </View>
                <View style={[styles.healthStatusBadgeModern, { backgroundColor: healthStatus.color + '20' }]}>
                  <View style={[styles.healthStatusDot, { backgroundColor: healthStatus.color }]} />
                  <Text style={[styles.healthStatusTextModern, { color: healthStatus.color }]}>
                    {healthStatus.text} Durum
                  </Text>
                </View>
              </View>
              <View style={styles.healthScoreRight}>
                <View style={styles.circularProgressContainer}>
                <CircularProgress
                  value={healthScore}
                  maxValue={100}
                    size={120}
                    strokeWidth={12}
                  label=""
                  subtitle=""
                />
              </View>
            </View>
            </View>
          </LinearGradient>

          {/* Stats - Premium 2x2 Grid with Glassmorphism */}
          <View style={styles.bentoStatsGrid}>
            <TouchableOpacity 
              style={[styles.bentoCard, styles.bentoCardSmall, styles.glassCard]}
              onPress={() => navigation.navigate('Expenses')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[colors.primary + '20', colors.primary + '08']}
                style={styles.bentoIconContainerPremium}
              >
                <Ionicons name="wallet" size={26} color={colors.primary} />
              </LinearGradient>
              <Text style={styles.bentoStatValue}>{totalExpenses.toLocaleString('tr-TR')} ₺</Text>
              <Text style={styles.bentoStatLabel}>Toplam Masraf</Text>
              <View style={styles.statTrendIndicator}>
                <Ionicons name="trending-up" size={14} color={colors.success} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.bentoCard, styles.bentoCardSmall, styles.glassCard]}
              onPress={() => navigation.navigate('Fuel')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[colors.success + '20', colors.success + '08']}
                style={styles.bentoIconContainerPremium}
              >
                <Ionicons name="flash" size={26} color={colors.success} />
              </LinearGradient>
              <Text style={styles.bentoStatValue}>{totalFuel.toLocaleString('tr-TR')} ₺</Text>
              <Text style={styles.bentoStatLabel}>Toplam Yakıt</Text>
              <View style={styles.statTrendIndicator}>
                <Ionicons name="pulse" size={14} color={colors.success} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.bentoCard, styles.bentoCardSmall, styles.glassCard]}
              onPress={() => navigation.navigate('Expenses')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[colors.warning + '20', colors.warning + '08']}
                style={styles.bentoIconContainerPremium}
              >
                <Ionicons name="calendar" size={26} color={colors.warning} />
              </LinearGradient>
              <Text style={styles.bentoStatValue}>{monthlyExpense.toLocaleString('tr-TR')} ₺</Text>
              <Text style={styles.bentoStatLabel}>Bu Ay</Text>
              <View style={styles.statTrendIndicator}>
                <Ionicons name="time" size={14} color={colors.warning} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.bentoCard, styles.bentoCardSmall, styles.glassCard]}
              onPress={() => navigation.navigate('Maintenance')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={[colors.textSecondary + '20', colors.textSecondary + '08']}
                style={styles.bentoIconContainerPremium}
              >
                <Ionicons name="stats-chart" size={26} color={colors.textSecondary} />
              </LinearGradient>
              <Text style={styles.bentoStatValue}>{expenseCount}</Text>
              <Text style={styles.bentoStatLabel}>Kayıt Sayısı</Text>
              <View style={styles.statTrendIndicator}>
                <Ionicons name="document-text" size={14} color={colors.textSecondary} />
              </View>
            </TouchableOpacity>
          </View>

          {/* Recent Activity - Premium Wide Cards */}
          <View style={styles.bentoWideRow}>
            {lastExpense && (
              <TouchableOpacity 
                style={[styles.bentoCard, styles.bentoCardWide, styles.glassCard, styles.cardWithGradient, styles.lastExpenseCard]}
                onPress={() => navigation.navigate('Expenses')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.primary + '15', colors.primary + '08', '#ffffff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradientOverlay}
                />
                <View style={styles.cardContent}>
                <View style={styles.bentoCardHeader}>
                  <View style={styles.bentoCardHeaderLeft}>
                      <LinearGradient
                        colors={[colors.primary, colors.primaryLight]}
                        style={styles.lastExpenseIconContainer}
                      >
                      <Ionicons 
                        name={getCategoryIcon(lastExpense.category)} 
                          size={26} 
                          color="#ffffff" 
                      />
                      </LinearGradient>
                      <View style={styles.lastExpenseHeaderText}>
                    <Text style={styles.bentoCardTitle}>Son Masraf</Text>
                  <Text style={styles.bentoCardDate}>
                          {format(new Date(lastExpense.date), 'dd MMM yyyy', { locale: tr })}
                  </Text>
                </View>
                    </View>
                    <View style={styles.lastExpenseArrow}>
                      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                    </View>
                  </View>
                  <View style={styles.lastExpenseAmountContainer}>
                <Text style={styles.bentoCardAmount}>
                  {lastExpense.amount.toLocaleString('tr-TR')} ₺
                </Text>
                    <LinearGradient
                      colors={[colors.primary + '20', colors.primary + '10']}
                      style={styles.categoryBadgePremium}
                    >
                      <Ionicons 
                        name={getCategoryIcon(lastExpense.category)} 
                        size={12} 
                        color={colors.primary} 
                        style={styles.badgeIcon}
                      />
                <Text style={styles.bentoCardCategory}>
                  {getCategoryLabel(lastExpense.category)}
                </Text>
                    </LinearGradient>
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {fuelAverage !== null && (
              <View style={[styles.bentoCard, styles.bentoCardWide, styles.glassCard, styles.cardWithGradient]}>
                <LinearGradient
                  colors={[colors.success + '12', '#ffffff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradientOverlay}
                />
                <View style={styles.cardContent}>
                <View style={styles.bentoCardHeader}>
                  <View style={styles.bentoCardHeaderLeft}>
                      <LinearGradient
                        colors={[colors.success + '25', colors.success + '15']}
                        style={styles.bentoIconContainerPremium}
                      >
                        <Ionicons name="speedometer" size={22} color={colors.success} />
                      </LinearGradient>
                      <View>
                    <Text style={styles.bentoCardTitle}>Yakıt Tüketimi</Text>
                        <Text style={styles.bentoCardSubtitle}>Ortalama</Text>
                      </View>
                  </View>
                </View>
                <Text style={styles.bentoCardAmount}>
                  {fuelAverage.toFixed(1)} L/100km
                </Text>
                <View style={styles.fuelProgressBar}>
                    <LinearGradient
                      colors={
                        fuelAverage <= 8 
                          ? [colors.success, colors.success + 'DD'] 
                          : fuelAverage <= 10 
                          ? [colors.warning, colors.warning + 'DD'] 
                          : [colors.error, colors.error + 'DD']
                      }
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    style={[
                      styles.fuelProgressFill, 
                        { width: `${Math.min((fuelAverage / 15) * 100, 100)}%` }
                    ]} 
                  />
                </View>
                  <View style={styles.categoryBadge}>
                    <Text style={[styles.bentoCardCategory, {
                      color: fuelAverage <= 8 ? colors.success : 
                             fuelAverage <= 10 ? colors.warning : colors.error
                    }]}>
                  {fuelAverage <= 8 ? 'Mükemmel' : fuelAverage <= 10 ? 'İyi' : 'Yüksek'}
                </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Maintenance Cards - Premium 2 Column */}
          <View style={styles.bentoWideRow}>
            {lastMaintenance && (
              <TouchableOpacity 
                style={[styles.bentoCard, styles.bentoCardMedium, styles.glassCard, styles.cardWithGradient, styles.lastMaintenanceCard]}
                onPress={() => navigation.navigate('Maintenance')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.success + '12', colors.success + '06', '#ffffff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradientOverlay}
                />
                <View style={styles.cardContent}>
                <View style={styles.bentoCardHeader}>
                  <View style={styles.bentoCardHeaderLeft}>
                      <LinearGradient
                        colors={[colors.success, '#6dd5a8']}
                        style={styles.lastMaintenanceIconContainer}
                      >
                        <Ionicons name="checkmark-circle" size={26} color="#ffffff" />
                      </LinearGradient>
                      <View style={styles.lastMaintenanceHeaderText}>
                    <Text style={styles.bentoCardTitle}>Son Bakım</Text>
                        <Text style={styles.bentoCardDate}>
                          {format(new Date(lastMaintenance.date), 'dd MMM yyyy', { locale: tr })}
                        </Text>
                  </View>
                </View>
                    <View style={styles.lastExpenseArrow}>
                      <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                    </View>
                  </View>
                  <View style={styles.lastMaintenanceContent}>
                <Text style={styles.bentoCardMainText}>
                  {getMaintenanceTypeLabel(lastMaintenance.type)}
                </Text>
                {lastMaintenance.km && (
                      <LinearGradient
                        colors={[colors.success + '20', colors.success + '10']}
                        style={styles.kmBadgePremium}
                      >
                        <Ionicons name="location" size={14} color={colors.success} />
                  <Text style={styles.bentoCardKm}>
                    {lastMaintenance.km.toLocaleString('tr-TR')} km
                  </Text>
                      </LinearGradient>
                )}
                  </View>
                </View>
              </TouchableOpacity>
            )}

            {maintenanceCountdown && (
              <View style={[styles.bentoCard, styles.bentoCardMedium, styles.glassCard, styles.cardWithGradient]}>
                <LinearGradient
                  colors={[colors.warning + '10', '#ffffff']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.cardGradientOverlay}
                />
                <View style={styles.cardContent}>
                <View style={styles.bentoCardHeader}>
                  <View style={styles.bentoCardHeaderLeft}>
                      <LinearGradient
                        colors={[colors.warning + '25', colors.warning + '15']}
                        style={styles.bentoIconContainerPremium}
                      >
                        <Ionicons name="time" size={22} color={colors.warning} />
                      </LinearGradient>
                    <Text style={styles.bentoCardTitle}>Sonraki Bakım</Text>
                  </View>
                </View>
                <Text style={styles.bentoCardMainText}>
                    {maintenanceCountdown.km.toLocaleString('tr-TR')} km
                </Text>
                  <Text style={styles.bentoCardSubText}>Kalan Mesafe</Text>
                <View style={styles.maintenanceProgressBarModern}>
                    <LinearGradient
                      colors={[colors.warning, colors.warning + 'DD']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                    style={[
                      styles.maintenanceProgressFillModern, 
                      { 
                          width: `${Math.min((currentKm / nextMaintenanceKm) * 100, 100)}%`
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.bentoCardSubText}>
                  {currentKm.toLocaleString('tr-TR')} / {nextMaintenanceKm.toLocaleString('tr-TR')} km
                </Text>
                </View>
              </View>
            )}
          </View>

          {/* Quick Actions - Premium Horizontal Row */}
          <View style={[styles.bentoCard, styles.glassCard]}>
            <View style={styles.sectionTitleContainer}>
              <Ionicons name="flash" size={20} color={colors.primary} />
            <Text style={styles.bentoSectionTitle}>Hızlı İşlemler</Text>
            </View>
            <View style={styles.quickActionsGridModern}>
              <TouchableOpacity
                style={styles.quickActionButtonModern}
                onPress={() => navigation.navigate('AddExpense')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.primary + '20', colors.primary + '08']}
                  style={styles.quickActionIconModern}
                >
                  <Ionicons name="add-circle" size={24} color={colors.primary} />
                </LinearGradient>
                <Text style={styles.quickActionTextModern} numberOfLines={2}>Masraf Ekle</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionButtonModern}
                onPress={() => navigation.navigate('AddFuel')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.success + '20', colors.success + '08']}
                  style={styles.quickActionIconModern}
                >
                  <Ionicons name="flash" size={24} color={colors.success} />
                </LinearGradient>
                <Text style={styles.quickActionTextModern} numberOfLines={2}>Yakıt Ekle</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionButtonModern}
                onPress={() => navigation.navigate('AddMaintenance')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.textSecondary + '20', colors.textSecondary + '08']}
                  style={styles.quickActionIconModern}
                >
                  <Ionicons name="settings" size={24} color={colors.textSecondary} />
                </LinearGradient>
                <Text style={styles.quickActionTextModern} numberOfLines={2}>Bakım Ekle</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.quickActionButtonModern}
                onPress={() => navigation.navigate('VehicleHealth')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={[colors.warning + '20', colors.warning + '08']}
                  style={styles.quickActionIconModern}
                >
                  <Ionicons name="analytics" size={24} color={colors.warning} />
                </LinearGradient>
                <Text style={styles.quickActionTextModern} numberOfLines={2}>Detaylı Analiz</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* AI Bakım Uyarıları - Etkileşimli */}
        {alerts.length > 0 && (
          <View style={styles.alertsSection}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="notifications" size={22} color={colors.primary} />
                <Text style={styles.sectionTitle}>AI Bakım Uyarıları</Text>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('Maintenance')}>
                <Text style={styles.seeAllText}>Tümünü Gör</Text>
              </TouchableOpacity>
            </View>
            {alerts.map((alert, index) => (
              <InteractiveAlert
                key={index}
                alert={alert}
                index={index}
                onPress={() => navigation.navigate('Maintenance')}
              />
            ))}
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  // Premium Hero Header - Enhanced Design - Oval Shape
  heroHeaderContainer: {
    marginBottom: spacing.lg,
    marginHorizontal: spacing.md,
    overflow: 'visible',
  },
  heroHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xl + 12,
    paddingBottom: spacing.xl + 20,
    borderRadius: borderRadius.xxl + 16,
    position: 'relative',
    marginTop: spacing.sm,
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
  heroContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    zIndex: 3,
    marginBottom: spacing.sm,
  },
  heroTextContainer: {
    flex: 1,
    paddingRight: spacing.md,
  },
  heroGreetingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
    gap: spacing.xs,
  },
  heroGreeting: {
    ...typography.caption,
    color: 'rgba(255, 255, 255, 0.95)',
    fontSize: 15,
    letterSpacing: 0.8,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  heroEmojiContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  heroEmoji: {
    fontSize: 16,
  },
  heroTitle: {
    ...typography.h1,
    fontSize: 34,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: -1.2,
    marginBottom: spacing.xs,
    textShadowColor: 'rgba(0, 0, 0, 0.15)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
    lineHeight: 40,
  },
  heroSubtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  heroSubtitle: {
    ...typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  heroIconWrapper: {
    position: 'relative',
    marginLeft: spacing.md,
  },
  heroIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    position: 'relative',
    overflow: 'hidden',
    ...shadows.large,
    elevation: 8,
  },
  heroIconInnerGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    top: -10,
    left: -10,
  },
  heroIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 24,
  },
  heroIconShadow: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
    top: 4,
    left: 4,
    zIndex: -1,
  },
  heroDecoration1: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    top: -80,
    right: -60,
    zIndex: 1,
  },
  heroDecoration2: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    bottom: -40,
    left: -40,
    zIndex: 1,
  },
  heroDecoration3: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    top: '30%',
    right: '20%',
    zIndex: 1,
  },
  heroWaveDecoration: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    zIndex: 2,
    overflow: 'hidden',
  },
  heroWave1: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xxl + 16,
    borderTopRightRadius: borderRadius.xxl + 16,
  },
  heroWave2: {
    position: 'absolute',
    bottom: -5,
    left: 0,
    right: 0,
    height: 25,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderTopLeftRadius: borderRadius.xxl + 12,
    borderTopRightRadius: borderRadius.xxl + 12,
  },
  // Bento Grid Layout
  bentoGrid: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  bentoCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xl + 6,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.08)',
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 4,
          overflow: 'visible',
        }
      : {
          overflow: 'hidden',
          ...shadows.soft
        }
    ),
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderColor: 'rgba(74, 144, 226, 0.12)',
  },
  cardWithGradient: {
    position: 'relative',
  },
  cardGradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: borderRadius.xl + 6,
  },
  cardContent: {
    position: 'relative',
    zIndex: 1,
  },
  bentoCardLarge: {
    marginBottom: spacing.xs,
  },
  bentoCardSmall: {
    width: (width - spacing.lg * 2 - spacing.md) / 2,
    padding: spacing.md + 4,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  bentoCardMedium: {
    flex: 1,
    minHeight: 140,
  },
  bentoCardWide: {
    flex: 1,
    minHeight: 130,
  },
  bentoCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  bentoCardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  bentoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bentoIconContainerPremium: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.1)',
  },
  bentoCardTitle: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  bentoCardSubtitle: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '500',
  },
  bentoCardDate: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  bentoCardAmount: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '900',
    fontSize: 28,
    letterSpacing: -0.8,
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  bentoCardCategory: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 11,
  },
  categoryBadge: {
    backgroundColor: 'rgba(74, 144, 226, 0.08)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
  },
  // Last Expense Card Premium Styles
  lastExpenseCard: {
    minHeight: 140,
  },
  lastExpenseIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    ...(Platform.OS === 'android' 
      ? { elevation: 4 }
      : shadows.medium
    ),
  },
  lastExpenseHeaderText: {
    marginLeft: spacing.sm,
  },
  lastExpenseArrow: {
    padding: spacing.xs,
  },
  lastExpenseAmountContainer: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  categoryBadgePremium: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.md + 2,
    alignSelf: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  badgeIcon: {
    marginRight: 2,
  },
  // Last Maintenance Card Premium Styles
  lastMaintenanceCard: {
    minHeight: 140,
  },
  lastMaintenanceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.medium,
    elevation: 4,
  },
  lastMaintenanceHeaderText: {
    marginLeft: spacing.sm,
  },
  lastMaintenanceContent: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  kmBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(74, 144, 226, 0.08)',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.md,
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  kmBadgePremium: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.md + 2,
    alignSelf: 'flex-start',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.success + '20',
  },
  bentoCardMainText: {
    ...typography.h4,
    color: colors.textPrimary,
    fontWeight: '700',
    fontSize: 16,
    marginBottom: spacing.sm,
    letterSpacing: -0.2,
  },
  bentoCardSubText: {
    ...typography.bodySmall,
    color: colors.textMuted,
    fontSize: 12,
    marginTop: spacing.xs,
  },
  bentoCardKm: {
    ...typography.bodySmall,
    color: colors.success,
    fontWeight: '700',
    fontSize: 12,
  },
  bentoStatsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  bentoStatValue: {
    ...typography.h3,
    color: colors.textPrimary,
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: -0.5,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  bentoStatLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '700',
    fontSize: 11,
    letterSpacing: 0.3,
    marginTop: spacing.xs,
  },
  statTrendIndicator: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(82, 201, 162, 0.1)',
    borderRadius: 12,
    padding: 4,
  },
  bentoWideRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  bentoSectionTitle: {
    ...typography.h4,
    color: colors.textPrimary,
    fontWeight: '800',
    marginBottom: spacing.md,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  // Health Score Modern
  healthScoreModern: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
    marginTop: spacing.sm,
  },
  healthScoreLeft: {
    flex: 1,
    zIndex: 1,
  },
  healthScoreRight: {
    alignItems: 'center',
    zIndex: 1,
  },
  healthScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  healthScoreValueModern: {
    ...typography.h1,
    fontSize: 48,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -1.5,
  },
  healthScoreMaxModern: {
    ...typography.h3,
    fontSize: 22,
    fontWeight: '600',
    color: colors.textMuted,
    marginLeft: spacing.xs,
  },
  circularProgressContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 60,
    padding: 4,
  },
  healthStatusBadgeModern: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 6,
    paddingVertical: spacing.xs + 4,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.1)',
  },
  healthStatusTextModern: {
    ...typography.bodySmall,
    fontWeight: '700',
    fontSize: 12,
    letterSpacing: 0.3,
  },
  healthStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs,
  },
  // Fuel Progress
  fuelProgressBar: {
    height: 8,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.05)',
  },
  fuelProgressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  // Maintenance Progress Modern
  maintenanceProgressBarModern: {
    height: 10,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.05)',
  },
  maintenanceProgressFillModern: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  // Quick Actions Modern - Horizontal Row (No Scroll)
  quickActionsGridModern: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  quickActionButtonModern: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    minWidth: 0,
  },
  quickActionIconModern: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
    borderWidth: 1,
    borderColor: 'rgba(74, 144, 226, 0.1)',
  },
  quickActionTextModern: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 10,
    letterSpacing: 0.1,
    textAlign: 'center',
    lineHeight: 13,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.primary + '10',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  emptyText: {
    ...typography.h3,
    marginBottom: spacing.sm,
  },
  emptySubtext: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: spacing.lg,
  },
  addButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.medium,
  },
  addButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  addButtonText: {
    ...typography.button,
    color: colors.backgroundSecondary,
    fontWeight: '700',
  },
  // Modern Header
  header: {
    backgroundColor: colors.cardBackground,
    padding: spacing.lg,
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
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  seeAllText: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  // Health Score Section
  healthScoreSection: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  healthCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    borderWidth: 0,
    ...shadows.soft,
    elevation: 0,
  },
  healthCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  healthScoreLeft: {
    flex: 1,
    paddingRight: spacing.md,
  },
  healthScoreRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  healthCardTitle: {
    ...typography.body,
    marginBottom: spacing.sm,
    color: colors.textTertiary,
    fontWeight: '600',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  healthScoreRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.sm,
  },
  healthScoreValue: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '800',
    fontSize: 32,
    letterSpacing: -1,
  },
  healthScoreMax: {
    ...typography.body,
    color: colors.textMuted,
    fontWeight: '500',
    fontSize: 16,
    marginLeft: spacing.xs,
  },
  healthStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    alignSelf: 'flex-start',
  },
  healthStatusText: {
    ...typography.caption,
    fontWeight: '600',
    fontSize: 11,
    letterSpacing: 0.2,
  },
  // Stats Grid - 4'lü
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md + 4,
  },
  statCard: {
    width: (width - spacing.lg * 2 - spacing.md) / 2,
    borderRadius: borderRadius.xl + 4,
    backgroundColor: colors.cardBackground,
    borderWidth: 0,
    ...shadows.soft,
    elevation: 0,
  },
  statCardContent: {
    padding: spacing.lg,
    paddingVertical: spacing.lg + 8,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
  },
  statIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md + 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  statValue: {
    ...typography.h2,
    color: colors.textPrimary,
    fontWeight: '800',
    marginBottom: spacing.xs,
    fontSize: 22,
    letterSpacing: -0.5,
  },
  statLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontWeight: '600',
    fontSize: 13,
    letterSpacing: 0.2,
  },
  // Quick Stats Row
  quickStatsRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md + 4,
  },
  quickCard: {
    flex: 1,
    borderRadius: borderRadius.xl + 4,
    backgroundColor: colors.cardBackground,
    borderWidth: 0,
    ...shadows.soft,
    elevation: 0,
  },
  quickCardGradient: {
    padding: spacing.lg,
    minHeight: 160,
  },
  quickCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  quickCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  quickCardTitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
    fontSize: 11,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  quickCardAmount: {
    ...typography.h2,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontSize: 24,
    letterSpacing: -0.5,
  },
  quickCardDate: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
    marginBottom: spacing.xs,
  },
  quickCardCategory: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
    fontSize: 11,
  },
  fuelMiniBar: {
    height: 4,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  fuelMiniBarFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  // Maintenance Row
  maintenanceRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xl,
    gap: spacing.md + 4,
  },
  maintenanceInfoCard: {
    flex: 1,
    borderRadius: borderRadius.xl + 4,
    backgroundColor: colors.cardBackground,
    borderWidth: 0,
    ...shadows.soft,
    elevation: 0,
  },
  maintenanceInfoGradient: {
    padding: spacing.lg,
    minHeight: 160,
  },
  maintenanceInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  maintenanceInfoIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  maintenanceInfoTitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '600',
    fontSize: 11,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  maintenanceInfoType: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  maintenanceInfoDate: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
    marginBottom: spacing.xs,
  },
  maintenanceInfoKm: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '500',
    fontSize: 11,
  },
  maintenanceCountdownCard: {
    flex: 1,
    borderRadius: borderRadius.xl + 4,
    backgroundColor: colors.cardBackground,
    borderWidth: 0,
    ...shadows.soft,
    elevation: 0,
  },
  maintenanceCountdownGradient: {
    padding: spacing.lg,
    minHeight: 160,
  },
  maintenanceCountdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  maintenanceCountdownIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  maintenanceCountdownTitle: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '500',
    fontSize: 12,
  },
  maintenanceCountdownKm: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.warning,
    marginBottom: spacing.sm,
    fontSize: 20,
  },
  maintenanceProgressBar: {
    height: 6,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginBottom: spacing.xs,
  },
  maintenanceProgressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  maintenanceCountdownSubtext: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  maintenanceCountdownProgress: {
    height: 6,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
    overflow: 'hidden',
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  maintenanceCountdownProgressFill: {
    height: '100%',
    borderRadius: borderRadius.full,
  },
  maintenanceCountdownStatus: {
    ...typography.caption,
    color: colors.textMuted,
    fontSize: 11,
  },
  // Quick Actions
  quickActionsSection: {
    marginTop: spacing.md,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.lg,
  },
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  quickActionButtonMinimal: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    minWidth: 60,
  },
  quickActionTextMinimal: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: spacing.xs,
    fontSize: 11,
    letterSpacing: 0.1,
  },
  // Alerts Section
  alertsSection: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  bottomPadding: {
    height: spacing.xl,
  },
});
