import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { getVehicles, getExpenses, getFuelRecords, getMaintenanceRecords } from '../services/database';
import {
  calculateVehicleHealthScore,
  analyzeFuelConsumptionTrend,
  getCurrentKm,
  predictNextMaintenanceKm,
  generateMaintenanceAlerts,
  predictPotentialFailures,
} from '../services/aiService';
import { PieChart } from 'react-native-chart-kit';
import { Dimensions } from 'react-native';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

const screenWidth = Dimensions.get('window').width;

export default function VehicleHealthScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [healthScore, setHealthScore] = useState(0);
  const [fuelTrend, setFuelTrend] = useState(null);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [totalExpenses, setTotalExpenses] = useState(0);
  const [mostExpensivePart, setMostExpensivePart] = useState(null);
  const [nextMaintenanceKm, setNextMaintenanceKm] = useState(0);
  const [currentKm, setCurrentKm] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [failurePredictions, setFailurePredictions] = useState([]);
  const [maintenanceHistory, setMaintenanceHistory] = useState([]);
  const [expenseHistory, setExpenseHistory] = useState([]);
  const [filterCategory, setFilterCategory] = useState('ALL');
  const [filterPeriod, setFilterPeriod] = useState('ALL');

  useEffect(() => {
    loadHealthData();
  }, []);

  const loadHealthData = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const vehicleId = selectedVehicle.vehicleId;

        const score = await calculateVehicleHealthScore(vehicleId);
        setHealthScore(score);

        const trend = await analyzeFuelConsumptionTrend(vehicleId);
        setFuelTrend(trend);

        const expenses = await getExpenses(vehicleId);
        const total = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
        setTotalExpenses(total);

        // Kategori dağılımı
        const categoryMap = {};
        expenses.forEach((e) => {
          categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
        });
        const categories = Object.entries(categoryMap).map(([key, value]) => ({
          name: key,
          amount: value,
          color: getCategoryColor(key),
        }));
        categories.sort((a, b) => b.amount - a.amount);
        setExpenseCategories(categories);

        // En pahalı parça
        const parts = expenses.filter((e) => e.partInfo);
        if (parts.length > 0) {
          const mostExpensive = parts.reduce((max, e) =>
            e.amount > max.amount ? e : max
          );
          setMostExpensivePart(mostExpensive);
        }

        const km = await getCurrentKm(vehicleId);
        setCurrentKm(km);

        const nextKm = await predictNextMaintenanceKm(vehicleId, 'OIL_CHANGE');
        setNextMaintenanceKm(nextKm);

        // AI Alerts ve Predictions
        const maintenanceAlerts = await generateMaintenanceAlerts(vehicleId);
        setAlerts(maintenanceAlerts);

        const failures = await predictPotentialFailures(vehicleId);
        setFailurePredictions(failures);

        // Bakım geçmişi
        const maintenanceRecords = await getMaintenanceRecords(vehicleId);
        setMaintenanceHistory(maintenanceRecords.sort((a, b) => new Date(b.date) - new Date(a.date)));

        // Masraf geçmişi
        setExpenseHistory(expenses.sort((a, b) => new Date(b.date) - new Date(a.date)));
      }
    } catch (error) {
      console.error('Error loading health data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHealthData();
    setRefreshing(false);
  };

  const getCategoryColor = (category) => {
    const categoryColors = {
      MAINTENANCE: colors.categoryMaintenance,
      REPAIR: colors.categoryRepair,
      TIRE: colors.categoryTire,
      FUEL: colors.categoryFuel,
      TAX: colors.categoryTax,
      ACCESSORY: colors.categoryAccessory,
      INSURANCE: colors.categoryInsurance,
      OTHER: colors.categoryOther,
    };
    return categoryColors[category] || colors.categoryOther;
  };

  const getHealthColor = (score) => {
    if (score >= 80) return colors.healthGood;
    if (score >= 60) return colors.healthMedium;
    return colors.healthBad;
  };

  const getHealthStatus = (score) => {
    if (score >= 80) return { text: 'Mükemmel', color: colors.success };
    if (score >= 60) return { text: 'İyi', color: colors.warning };
    return { text: 'Dikkat', color: colors.error };
  };

  const healthStatus = getHealthStatus(healthScore);

  const getCategoryLabel = (category) => {
    const labels = {
      MAINTENANCE: 'Bakım',
      REPAIR: 'Onarım',
      TIRE: 'Lastik',
      FUEL: 'Yakıt',
      TAX: 'Vergi',
      ACCESSORY: 'Aksesuar',
      INSURANCE: 'Sigorta',
      OTHER: 'Diğer',
    };
    return labels[category] || category;
  };

  const getCategoryIcon = (category) => {
    const icons = {
      MAINTENANCE: 'construct',
      REPAIR: 'hammer',
      TIRE: 'disc',
      FUEL: 'car',
      TAX: 'document-text',
      ACCESSORY: 'cube',
      INSURANCE: 'shield-checkmark',
      OTHER: 'ellipse',
    };
    return icons[category] || 'ellipse';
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

  const preparePieChartData = () => {
    if (expenseCategories.length === 0) return null;

    return expenseCategories.slice(0, 5).map((cat) => ({
      name: getCategoryLabel(cat.name),
      amount: cat.amount,
      color: cat.color,
      legendFontColor: colors.textPrimary,
      legendFontSize: 11,
    }));
  };

  const pieData = preparePieChartData();

  return (
    <SafeAreaView style={styles.container}>
      {/* Simple Header */}
      <View style={styles.simpleHeader}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Araç Sağlığı</Text>
        <View style={styles.headerSpacer} />
      </View>

    <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Health Score - Modern Card */}
      <View style={styles.healthCardContainer}>
        <LinearGradient
          colors={['#06b6d4', '#0891b2', '#0e7490', '#155e75']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.healthCard}
        >
          <Text style={styles.healthTitle}>Araç Sağlık Puanı</Text>
          <View style={styles.healthScoreContainer}>
            <Text style={[styles.healthScore, { color: colors.backgroundSecondary }]}>
              {healthScore}
            </Text>
            <Text style={[styles.healthScoreLabel, { color: colors.backgroundSecondary + 'CC' }]}>
              / 100
            </Text>
          </View>
          <View style={styles.healthBar}>
            <View
              style={[
                styles.healthBarFill,
                {
                  width: `${healthScore}%`,
                  backgroundColor: colors.backgroundSecondary,
                },
              ]}
            />
          </View>
          <Text style={[styles.healthStatus, { color: colors.backgroundSecondary }]}>
            {healthScore >= 80 ? 'Mükemmel Durum' : 
             healthScore >= 60 ? 'İyi Durum' : 
             'Dikkat Gerekli'}
          </Text>
        </LinearGradient>
      </View>

      {/* Stats */}
      <View style={styles.statsSection}>
        <View style={[styles.statCard, shadows.card]}>
          <View style={[styles.statIconContainer, { backgroundColor: colors.primary + '15' }]}>
            <Ionicons name="speedometer" size={24} color={colors.primary} />
          </View>
          <Text style={styles.statValue}>{currentKm.toLocaleString('tr-TR')} km</Text>
          <Text style={styles.statLabel}>Mevcut Kilometre</Text>
        </View>
        <View style={[styles.statCard, shadows.card]}>
          <View style={[styles.statIconContainer, { backgroundColor: colors.warning + '15' }]}>
            <Ionicons name="construct" size={24} color={colors.warning} />
          </View>
          <Text style={styles.statValue}>
            {nextMaintenanceKm > 0 ? (nextMaintenanceKm - currentKm).toLocaleString('tr-TR') : '--'} km
          </Text>
          <Text style={styles.statLabel}>Sonraki Bakım</Text>
        </View>
      </View>

      {/* AI Alerts */}
      {alerts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI Bakım Uyarıları</Text>
          {alerts.map((alert, index) => (
            <View key={index} style={[styles.alertCard, shadows.card]}>
              <Ionicons
                name={alert.priority === 'high' ? 'warning' : 'information-circle'}
                size={24}
                color={alert.priority === 'high' ? colors.error : colors.warning}
              />
              <View style={styles.alertContent}>
                <Text style={styles.alertMessage}>{alert.message}</Text>
                {alert.estimatedCost && (
                  <Text style={styles.alertCost}>
                    Tahmini Maliyet: {alert.estimatedCost.toLocaleString('tr-TR')} ₺
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Failure Predictions */}
      {failurePredictions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Arıza Risk Analizi</Text>
          {failurePredictions.map((prediction, index) => (
            <View key={index} style={[styles.predictionCard, shadows.card]}>
              <View style={styles.predictionHeader}>
                <Ionicons
                  name="warning"
                  size={28}
                  color={prediction.risk === 'high' ? colors.error : colors.warning}
                />
                <View style={styles.predictionInfo}>
                  <Text style={styles.predictionComponent}>{prediction.component}</Text>
                  <Text style={[
                    styles.predictionRisk,
                    { color: prediction.risk === 'high' ? colors.error : colors.warning }
                  ]}>
                    {prediction.risk === 'high' ? 'Yüksek Risk' : 'Orta Risk'}
                  </Text>
                </View>
              </View>
              <Text style={styles.predictionReason}>{prediction.reason}</Text>
              <View style={styles.predictionFooter}>
                <Text style={styles.predictionCost}>
                  Tahmini Maliyet: {prediction.estimatedCost.toLocaleString('tr-TR')} ₺
                </Text>
                <Text style={styles.predictionUrgency}>
                  Aciliyet: {prediction.urgency === 'immediate' ? 'Acil' : 
                            prediction.urgency === 'high' ? 'Yüksek' : 'Orta'}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Fuel Trend */}
      {fuelTrend && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Yakıt Tüketim Trendi</Text>
          <View style={[styles.trendCard, shadows.card]}>
            <View style={styles.trendRow}>
              <Text style={styles.trendLabel}>Mevcut Tüketim</Text>
              <Text style={styles.trendValue}>
                {fuelTrend.currentConsumption.toFixed(2)} L/100km
              </Text>
            </View>
            <View style={styles.trendRow}>
              <Text style={styles.trendLabel}>Önceki Ortalama</Text>
              <Text style={styles.trendValue}>
                {fuelTrend.previousConsumption.toFixed(2)} L/100km
              </Text>
            </View>
            <View style={[styles.trendRow, styles.highlightRow]}>
              <Text style={styles.trendLabel}>Değişim</Text>
              <Text style={[
                styles.trendValue,
                { color: fuelTrend.isIncreasing ? colors.error : colors.success }
              ]}>
                {fuelTrend.changePercent > 0 ? '+' : ''}
                {fuelTrend.changePercent.toFixed(1)}%
              </Text>
            </View>
            {fuelTrend.recommendation && (
              <View style={styles.recommendationBox}>
                <Ionicons name="bulb" size={20} color={colors.warning} />
                <Text style={styles.recommendationText}>{fuelTrend.recommendation}</Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Expense Categories */}
      {pieData && pieData.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Masraf Kategorileri</Text>
          <View style={[styles.chartContainer, shadows.card]}>
            <PieChart
              data={pieData}
              width={screenWidth - 64}
              height={220}
              chartConfig={{
                color: (opacity = 1) => `rgba(15, 23, 42, ${opacity})`,
              }}
              accessor="amount"
              backgroundColor="transparent"
              paddingLeft="15"
              absolute
            />
          </View>
        </View>
      )}

      {/* Most Expensive Part */}
      {mostExpensivePart && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>En Pahalı Parça Değişimi</Text>
          <View style={[styles.partCard, shadows.card]}>
            <Text style={styles.partName}>{mostExpensivePart.partInfo}</Text>
            <Text style={styles.partAmount}>
              {mostExpensivePart.amount.toLocaleString('tr-TR')} ₺
            </Text>
            <Text style={styles.partDate}>
              {new Date(mostExpensivePart.date).toLocaleDateString('tr-TR')}
            </Text>
          </View>
        </View>
      )}

      {/* Bakım ve Masraf Geçmişi */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Bakım ve Masraf Geçmişi</Text>
        </View>

        {/* Filtreler */}
        <View style={styles.filterContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filterCategory === 'ALL' && styles.filterChipActive
              ]}
              onPress={() => setFilterCategory('ALL')}
            >
              <Text style={[
                styles.filterChipText,
                filterCategory === 'ALL' && styles.filterChipTextActive
              ]}>
                Tümü
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filterCategory === 'MAINTENANCE' && styles.filterChipActive
              ]}
              onPress={() => setFilterCategory('MAINTENANCE')}
            >
              <Text style={[
                styles.filterChipText,
                filterCategory === 'MAINTENANCE' && styles.filterChipTextActive
              ]}>
                Bakım
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.filterChip,
                filterCategory === 'EXPENSE' && styles.filterChipActive
              ]}
              onPress={() => setFilterCategory('EXPENSE')}
            >
              <Text style={[
                styles.filterChipText,
                filterCategory === 'EXPENSE' && styles.filterChipTextActive
              ]}>
                Masraf
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {/* Bakım Geçmişi */}
        {(filterCategory === 'ALL' || filterCategory === 'MAINTENANCE') && maintenanceHistory.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historySectionTitle}>Bakım Kayıtları</Text>
            {maintenanceHistory.slice(0, 5).map((record, index) => (
              <View key={index} style={[styles.historyCard, shadows.card]}>
                <View style={styles.historyCardHeader}>
                  <View style={[styles.historyIconContainer, { backgroundColor: colors.primary + '15' }]}>
                    <Ionicons name="construct" size={20} color={colors.primary} />
                  </View>
                  <View style={styles.historyCardInfo}>
                    <Text style={styles.historyCardTitle}>{getMaintenanceTypeLabel(record.type) || 'Bakım'}</Text>
                    <Text style={styles.historyCardDate}>
                      {format(new Date(record.date), 'dd MMMM yyyy', { locale: tr })}
                    </Text>
                  </View>
                  {record.km && (
                    <Text style={styles.historyCardKm}>{record.km.toLocaleString('tr-TR')} km</Text>
                  )}
                </View>
                {record.description && (
                  <Text style={styles.historyCardDescription}>{record.description}</Text>
                )}
              </View>
            ))}
          </View>
        )}

        {/* Masraf Geçmişi */}
        {(filterCategory === 'ALL' || filterCategory === 'EXPENSE') && expenseHistory.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historySectionTitle}>Masraf Kayıtları</Text>
            {expenseHistory
              .filter(e => filterCategory === 'ALL' || filterCategory === 'EXPENSE')
              .slice(0, 5)
              .map((expense, index) => (
                <View key={index} style={[styles.historyCard, shadows.card]}>
                  <View style={styles.historyCardHeader}>
                    <View style={[
                      styles.historyIconContainer,
                      { backgroundColor: getCategoryColor(expense.category) + '15' }
                    ]}>
                      <Ionicons 
                        name={getCategoryIcon(expense.category)} 
                        size={20} 
                        color={getCategoryColor(expense.category)} 
                      />
                    </View>
                    <View style={styles.historyCardInfo}>
                      <Text style={styles.historyCardTitle}>
                        {getCategoryLabel(expense.category)}
                      </Text>
                      <Text style={styles.historyCardDate}>
                        {format(new Date(expense.date), 'dd MMMM yyyy', { locale: tr })}
                      </Text>
                    </View>
                    <Text style={styles.historyCardAmount}>
                      {expense.amount.toLocaleString('tr-TR')} ₺
                    </Text>
                  </View>
                  {expense.description && (
                    <Text style={styles.historyCardDescription} numberOfLines={2}>
                      {expense.description}
                    </Text>
                  )}
                  {expense.km && (
                    <Text style={styles.historyCardKm}>
                      {expense.km.toLocaleString('tr-TR')} km
                    </Text>
                  )}
                </View>
              ))}
          </View>
        )}

        {maintenanceHistory.length === 0 && expenseHistory.length === 0 && (
          <View style={styles.emptyHistory}>
            <Ionicons name="document-text-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyHistoryText}>Henüz kayıt yok</Text>
          </View>
        )}
      </View>

      {/* Total Expenses */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Toplam Masraf</Text>
        <View style={[styles.totalCard, shadows.card]}>
          <Text style={styles.totalAmount}>
            {totalExpenses.toLocaleString('tr-TR')} ₺
          </Text>
          <Text style={styles.totalLabel}>Araç için toplam harcama</Text>
        </View>
      </View>

      <View style={styles.bottomPadding} />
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
  // Simple Header
  simpleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundTertiary,
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  headerSpacer: {
    width: 40,
  },
  healthCardContainer: {
    margin: spacing.lg,
    marginBottom: spacing.lg,
  },
  healthCard: {
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
    ...shadows.medium,
  },
  healthTitle: {
    ...typography.h4,
    color: colors.backgroundSecondary + 'CC',
    marginBottom: spacing.md,
  },
  healthScoreContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: spacing.md,
  },
  healthScore: {
    fontSize: 56,
    fontWeight: 'bold',
  },
  healthScoreLabel: {
    fontSize: 28,
    marginLeft: spacing.sm,
  },
  healthBar: {
    height: 12,
    backgroundColor: colors.backgroundSecondary + '30',
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  healthBarFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
  },
  healthStatus: {
    ...typography.bodySmall,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  statsSection: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.xs,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  statValue: {
    ...typography.h4,
    marginBottom: spacing.xs,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h4,
    marginBottom: spacing.md,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  alertCard: {
    flexDirection: 'row',
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  alertMessage: {
    ...typography.body,
    marginBottom: spacing.xs,
  },
  alertCost: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
  },
  predictionCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  predictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  predictionInfo: {
    marginLeft: spacing.md,
    flex: 1,
  },
  predictionComponent: {
    ...typography.h4,
    marginBottom: spacing.xs,
  },
  predictionRisk: {
    ...typography.caption,
    fontWeight: 'bold',
  },
  predictionReason: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  predictionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  predictionCost: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: '600',
  },
  predictionUrgency: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  trendCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  highlightRow: {
    backgroundColor: colors.backgroundTertiary,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  trendLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  trendValue: {
    ...typography.h4,
    fontWeight: '600',
  },
  recommendationBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.warning + '15',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  recommendationText: {
    ...typography.bodySmall,
    marginLeft: spacing.sm,
    flex: 1,
    color: colors.textPrimary,
  },
  chartContainer: {
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  partCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  partName: {
    ...typography.h4,
    marginBottom: spacing.sm,
  },
  partAmount: {
    ...typography.h2,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  partDate: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  totalCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
  },
  totalAmount: {
    ...typography.h1,
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  totalLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  bottomPadding: {
    height: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  filterContainer: {
    marginBottom: spacing.md,
  },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.backgroundTertiary,
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  filterChipActive: {
    backgroundColor: colors.primary + '15',
    borderColor: colors.primary,
  },
  filterChipText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  filterChipTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  historySection: {
    marginTop: spacing.md,
  },
  historySectionTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
    color: colors.textSecondary,
  },
  historyCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md + 4,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  historyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  historyCardInfo: {
    flex: 1,
  },
  historyCardTitle: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  historyCardDate: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  historyCardAmount: {
    ...typography.h4,
    fontWeight: 'bold',
    color: colors.primary,
  },
  historyCardKm: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  historyCardDescription: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
  emptyHistory: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emptyHistoryText: {
    ...typography.body,
    color: colors.textTertiary,
    marginTop: spacing.sm,
  },
});
