import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { LineChart, BarChart } from 'react-native-chart-kit';
import { Ionicons } from '@expo/vector-icons';
import { getVehicles } from '../services/database';
import {
  analyzeExpensePatterns,
  analyzeFuelConsumptionTrend,
  predictPotentialFailures,
  getOptimalMaintenanceTime,
  analyzeTimeSeries,
  analyzeCorrelations,
  calculateAdvancedMetrics,
  analyzeUserBehavior,
} from '../services/aiService';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

const { width } = Dimensions.get('window');

export default function AnalyticsScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expenseAnalysis, setExpenseAnalysis] = useState(null);
  const [fuelTrend, setFuelTrend] = useState(null);
  const [failurePredictions, setFailurePredictions] = useState([]);
  const [maintenanceRecommendation, setMaintenanceRecommendation] = useState(null);
  const [timeSeries, setTimeSeries] = useState(null);
  const [correlations, setCorrelations] = useState(null);
  const [advancedMetrics, setAdvancedMetrics] = useState(null);
  const [userBehavior, setUserBehavior] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState('monthly');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    loadAnalytics();
  }, [selectedPeriod]);

  const loadAnalytics = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const vehicleId = selectedVehicle.vehicleId;

        // Tüm analizleri yükle
        const [
          expenseData,
          fuelData,
          failures,
          maintenance,
          timeSeriesData,
          correlationsData,
          metricsData,
          behaviorData,
        ] = await Promise.all([
          analyzeExpensePatterns(vehicleId),
          analyzeFuelConsumptionTrend(vehicleId),
          predictPotentialFailures(vehicleId),
          getOptimalMaintenanceTime(vehicleId),
          analyzeTimeSeries(vehicleId, selectedPeriod),
          analyzeCorrelations(vehicleId),
          calculateAdvancedMetrics(vehicleId),
          analyzeUserBehavior(vehicleId),
        ]);

        setExpenseAnalysis(expenseData);
        setFuelTrend(fuelData);
        setFailurePredictions(failures);
        setMaintenanceRecommendation(maintenance);
        setTimeSeries(timeSeriesData);
        setCorrelations(correlationsData);
        setAdvancedMetrics(metricsData);
        setUserBehavior(behaviorData);
      }
    } catch (error) {
      console.error('Error loading analytics:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  const renderTimeSeriesChart = () => {
    if (!timeSeries || timeSeries.expenses.length === 0) return null;

    const labels = timeSeries.expenses.map(e => e.date.substring(0, 3));
    const expenseData = timeSeries.expenses.map(e => e.value);
    const fuelData = timeSeries.fuel.map(f => f.value);

    return (
      <View style={styles.chartContainer}>
        <Text style={styles.chartTitle}>Zaman Serisi Analizi</Text>
        <LineChart
          data={{
            labels,
            datasets: [
              {
                data: expenseData,
                color: (opacity = 1) => `rgba(239, 68, 68, ${opacity})`,
                strokeWidth: 2,
              },
              {
                data: fuelData,
                color: (opacity = 1) => `rgba(37, 99, 235, ${opacity})`,
                strokeWidth: 2,
              },
            ],
          }}
          width={width - 64}
          height={220}
          chartConfig={{
            backgroundColor: colors.cardBackground,
            backgroundGradientFrom: colors.cardBackground,
            backgroundGradientTo: colors.cardBackground,
            decimalPlaces: 0,
            color: (opacity = 1) => `rgba(15, 23, 42, ${opacity})`,
            labelColor: (opacity = 1) => `rgba(15, 23, 42, ${opacity})`,
            style: {
              borderRadius: borderRadius.lg,
            },
            propsForDots: {
              r: '4',
              strokeWidth: '2',
            },
          }}
          bezier
          style={styles.chart}
        />
        <View style={styles.chartLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.legendText}>Masraflar</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: colors.primary }]} />
            <Text style={styles.legendText}>Yakıt</Text>
          </View>
        </View>
      </View>
    );
  };

  if (!vehicle) {
    return (
      <View style={styles.container}>
        <View style={styles.emptyContainer}>
          <Ionicons name="analytics-outline" size={64} color={colors.primary} />
          <Text style={styles.emptyText}>Araç bulunamadı</Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      {/* Tab Navigation */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.tabActive]}
          onPress={() => setActiveTab('overview')}
        >
          <Text style={[styles.tabText, activeTab === 'overview' && styles.tabTextActive]}>
            Genel Bakış
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'analytics' && styles.tabActive]}
          onPress={() => setActiveTab('analytics')}
        >
          <Text style={[styles.tabText, activeTab === 'analytics' && styles.tabTextActive]}>
            Analitik
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'behavior' && styles.tabActive]}
          onPress={() => setActiveTab('behavior')}
        >
          <Text style={[styles.tabText, activeTab === 'behavior' && styles.tabTextActive]}>
            Davranış
          </Text>
        </TouchableOpacity>
      </View>

      {/* Period Selector */}
      <View style={styles.periodContainer}>
        <TouchableOpacity
          style={[styles.periodButton, selectedPeriod === 'monthly' && styles.periodButtonActive]}
          onPress={() => setSelectedPeriod('monthly')}
        >
          <Text style={[styles.periodText, selectedPeriod === 'monthly' && styles.periodTextActive]}>
            Aylık
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.periodButton, selectedPeriod === 'yearly' && styles.periodButtonActive]}
          onPress={() => setSelectedPeriod('yearly')}
        >
          <Text style={[styles.periodText, selectedPeriod === 'yearly' && styles.periodTextActive]}>
            Yıllık
          </Text>
        </TouchableOpacity>
      </View>

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <>
          {/* Advanced Metrics */}
          {advancedMetrics && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Derinlemesine Metrikler</Text>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.metricGrid}>
                  <View style={styles.metricItem}>
                    <Ionicons name="speedometer" size={24} color={colors.primary} />
                    <Text style={styles.metricValue}>
                      {advancedMetrics.avgConsumptionPerKm} L/100km
                    </Text>
                    <Text style={styles.metricLabel}>Ortalama Tüketim</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Ionicons name="cash" size={24} color={colors.success} />
                    <Text style={styles.metricValue}>
                      {advancedMetrics.yearlyMaintenanceCost.toLocaleString('tr-TR')} ₺
                    </Text>
                    <Text style={styles.metricLabel}>Yıllık Bakım</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Ionicons name="car" size={24} color={colors.warning} />
                    <Text style={styles.metricValue}>
                      {advancedMetrics.expensePerKm.toLocaleString('tr-TR')} ₺/km
                    </Text>
                    <Text style={styles.metricLabel}>Km Başına Masraf</Text>
                  </View>
                  <View style={styles.metricItem}>
                    <Ionicons name="construct" size={24} color={colors.error} />
                    <Text style={styles.metricValue}>
                      {advancedMetrics.avgMaintenanceInterval > 0 
                        ? (advancedMetrics.avgMaintenanceInterval / 1000).toFixed(1) + 'k km'
                        : '--'}
                    </Text>
                    <Text style={styles.metricLabel}>Ort. Bakım Aralığı</Text>
                  </View>
                </View>
              </View>
            </View>
          )}

          {/* Expense Analysis */}
          {expenseAnalysis && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Masraf Analizi</Text>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Bu Ay</Text>
                  <Text style={styles.statValue}>
                    {expenseAnalysis.thisMonthTotal.toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Geçen Ay</Text>
                  <Text style={styles.statValue}>
                    {expenseAnalysis.lastMonthTotal.toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
                <View style={[styles.statRow, styles.highlightRow]}>
                  <Text style={styles.statLabel}>Değişim</Text>
                  <Text style={[
                    styles.statValue,
                    { color: expenseAnalysis.change >= 0 ? colors.error : colors.success }
                  ]}>
                    {expenseAnalysis.change >= 0 ? '+' : ''}
                    {expenseAnalysis.change.toLocaleString('tr-TR')} ₺
                    {' '}({expenseAnalysis.changePercent >= 0 ? '+' : ''}
                    {expenseAnalysis.changePercent.toFixed(1)}%)
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Fuel Trend */}
          {fuelTrend && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Yakıt Tüketim Trendi</Text>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Mevcut Tüketim</Text>
                  <Text style={styles.statValue}>
                    {fuelTrend.currentConsumption.toFixed(2)} L/100km
                  </Text>
                </View>
                <View style={styles.statRow}>
                  <Text style={styles.statLabel}>Önceki Ortalama</Text>
                  <Text style={styles.statValue}>
                    {fuelTrend.previousConsumption.toFixed(2)} L/100km
                  </Text>
                </View>
                <View style={[styles.statRow, styles.highlightRow]}>
                  <Text style={styles.statLabel}>Değişim</Text>
                  <Text style={[
                    styles.statValue,
                    { color: fuelTrend.isIncreasing ? colors.error : colors.success }
                  ]}>
                    {fuelTrend.changePercent >= 0 ? '+' : ''}
                    {fuelTrend.changePercent.toFixed(1)}%
                  </Text>
                </View>
              </View>
            </View>
          )}
        </>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && (
        <>
          {/* Time Series Chart */}
          {renderTimeSeriesChart()}

          {/* Correlation Analysis */}
          {correlations && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Korelasyon Analizi</Text>
              <View style={[styles.card, shadows.card]}>
                <View style={styles.correlationItem}>
                  <View style={styles.correlationHeader}>
                    <Ionicons name="link" size={20} color={colors.primary} />
                    <Text style={styles.correlationTitle}>Masraflar ↔ Yakıt Tüketimi</Text>
                  </View>
                  <View style={styles.correlationValueContainer}>
                    <View style={styles.correlationBar}>
                      <View 
                        style={[
                          styles.correlationBarFill,
                          { 
                            width: `${Math.abs(correlations.expenseFuelCorrelation) * 100}%`,
                            backgroundColor: correlations.expenseFuelCorrelation > 0 
                              ? colors.primary 
                              : colors.error,
                          }
                        ]} 
                      />
                    </View>
                    <Text style={styles.correlationValue}>
                      {correlations.expenseFuelCorrelation.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={styles.correlationInsight}>
                    {correlations.insights.expenseFuel}
                  </Text>
                </View>

                <View style={styles.correlationDivider} />

                <View style={styles.correlationItem}>
                  <View style={styles.correlationHeader}>
                    <Ionicons name="heart" size={20} color={colors.success} />
                    <Text style={styles.correlationTitle}>Bakım Sıklığı ↔ Araç Sağlığı</Text>
                  </View>
                  <View style={styles.correlationValueContainer}>
                    <View style={styles.correlationBar}>
                      <View 
                        style={[
                          styles.correlationBarFill,
                          { 
                            width: `${correlations.maintenanceHealthCorrelation * 100}%`,
                            backgroundColor: colors.success,
                          }
                        ]} 
                      />
                    </View>
                    <Text style={styles.correlationValue}>
                      {correlations.maintenanceHealthCorrelation.toFixed(2)}
                    </Text>
                  </View>
                  <Text style={styles.correlationInsight}>
                    {correlations.insights.maintenance}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Failure Predictions */}
          {failurePredictions.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Arıza Risk Analizi</Text>
              {failurePredictions.map((prediction, index) => (
                <View key={index} style={[styles.card, shadows.card, styles.predictionCard]}>
                  <View style={styles.predictionHeader}>
                    <Ionicons
                      name="warning"
                      size={24}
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
                </View>
              ))}
            </View>
          )}
        </>
      )}

      {/* Behavior Tab */}
      {activeTab === 'behavior' && userBehavior && (
        <>
          {/* User Behavior Analysis */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Kullanıcı Davranış Analizi</Text>
            
            {/* Maintenance Habits */}
            <View style={[styles.card, shadows.card]}>
              <View style={styles.behaviorHeader}>
                <Ionicons name="construct" size={24} color={colors.primary} />
                <Text style={styles.behaviorTitle}>Bakım Alışkanlıkları</Text>
              </View>
              <View style={styles.behaviorContent}>
                <View style={styles.behaviorRow}>
                  <Text style={styles.behaviorLabel}>Ortalama Gecikme:</Text>
                  <Text style={[
                    styles.behaviorValue,
                    { color: userBehavior.maintenanceHabits.averageDelay > 0 ? colors.error : colors.success }
                  ]}>
                    {userBehavior.maintenanceHabits.averageDelay > 0 ? '+' : ''}
                    {userBehavior.maintenanceHabits.averageDelay} km
                  </Text>
                </View>
                <View style={styles.behaviorRow}>
                  <Text style={styles.behaviorLabel}>Tutarlılık:</Text>
                  <View style={styles.consistencyBar}>
                    <View 
                      style={[
                        styles.consistencyBarFill,
                        { 
                          width: `${userBehavior.maintenanceHabits.consistency}%`,
                          backgroundColor: userBehavior.maintenanceHabits.consistency > 70 
                            ? colors.success 
                            : userBehavior.maintenanceHabits.consistency > 40 
                            ? colors.warning 
                            : colors.error,
                        }
                      ]} 
                    />
                  </View>
                  <Text style={styles.behaviorValue}>
                    {userBehavior.maintenanceHabits.consistency.toFixed(0)}%
                  </Text>
                </View>
              </View>
            </View>

            {/* Expense Habits */}
            <View style={[styles.card, shadows.card, { marginTop: spacing.md }]}>
              <View style={styles.behaviorHeader}>
                <Ionicons name="cash" size={24} color={colors.warning} />
                <Text style={styles.behaviorTitle}>Masraf Alışkanlıkları</Text>
              </View>
              <View style={styles.behaviorContent}>
                <View style={styles.behaviorRow}>
                  <Text style={styles.behaviorLabel}>Aylık Ortalama:</Text>
                  <Text style={styles.behaviorValue}>
                    {userBehavior.expenseHabits.averageMonthlyExpense.toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
                <View style={styles.behaviorRow}>
                  <Text style={styles.behaviorLabel}>Trend:</Text>
                  <View style={[
                    styles.trendBadge,
                    { 
                      backgroundColor: userBehavior.expenseHabits.spendingTrend === 'increasing' 
                        ? colors.error + '15' 
                        : userBehavior.expenseHabits.spendingTrend === 'decreasing'
                        ? colors.success + '15'
                        : colors.backgroundTertiary,
                    }
                  ]}>
                    <Ionicons 
                      name={
                        userBehavior.expenseHabits.spendingTrend === 'increasing' 
                          ? 'trending-up' 
                          : userBehavior.expenseHabits.spendingTrend === 'decreasing'
                          ? 'trending-down'
                          : 'remove'
                      }
                      size={16}
                      color={
                        userBehavior.expenseHabits.spendingTrend === 'increasing' 
                          ? colors.error 
                          : userBehavior.expenseHabits.spendingTrend === 'decreasing'
                          ? colors.success
                          : colors.textTertiary
                      }
                    />
                    <Text style={[
                      styles.trendText,
                      {
                        color: userBehavior.expenseHabits.spendingTrend === 'increasing' 
                          ? colors.error 
                          : userBehavior.expenseHabits.spendingTrend === 'decreasing'
                          ? colors.success
                          : colors.textTertiary
                      }
                    ]}>
                      {userBehavior.expenseHabits.spendingTrend === 'increasing' 
                        ? 'Artış' 
                        : userBehavior.expenseHabits.spendingTrend === 'decreasing'
                        ? 'Azalış'
                        : 'Stabil'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Personalized Recommendations */}
            {userBehavior.recommendations && userBehavior.recommendations.length > 0 && (
              <View style={[styles.card, shadows.card, { marginTop: spacing.md }]}>
                <View style={styles.behaviorHeader}>
                  <Ionicons name="bulb" size={24} color={colors.warning} />
                  <Text style={styles.behaviorTitle}>Kişiselleştirilmiş Öneriler</Text>
                </View>
                {userBehavior.recommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendationItem}>
                    <Ionicons
                      name={rec.priority === 'high' ? 'warning' : 'information-circle'}
                      size={20}
                      color={rec.priority === 'high' ? colors.error : colors.warning}
                    />
                    <Text style={styles.recommendationText}>{rec.message}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </>
      )}

      {/* Maintenance Recommendation */}
      {maintenanceRecommendation && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bakım Önerisi</Text>
          <View style={[styles.card, shadows.card]}>
            <View style={styles.recommendationHeader}>
              <Ionicons
                name={maintenanceRecommendation.urgency === 'high' ? 'alert-circle' : 
                      maintenanceRecommendation.urgency === 'medium' ? 'information-circle' : 'checkmark-circle'}
                size={32}
                color={maintenanceRecommendation.urgency === 'high' ? colors.error :
                       maintenanceRecommendation.urgency === 'medium' ? colors.warning : colors.success}
              />
              <Text style={styles.recommendationMainText}>
                {maintenanceRecommendation.recommendation}
              </Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.bottomPadding} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  emptyText: {
    ...typography.h3,
    marginTop: spacing.md,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: colors.primary,
  },
  tabText: {
    ...typography.body,
    color: colors.textTertiary,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  periodContainer: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
  },
  periodButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundTertiary,
    marginRight: spacing.sm,
  },
  periodButtonActive: {
    backgroundColor: colors.primary + '15',
    borderWidth: 1,
    borderColor: colors.primary,
  },
  periodText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  periodTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    marginBottom: spacing.md,
  },
  card: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  metricItem: {
    width: '48%',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
  },
  metricValue: {
    ...typography.h4,
    fontWeight: 'bold',
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
  },
  metricLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  highlightRow: {
    backgroundColor: colors.backgroundTertiary,
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    borderBottomWidth: 0,
  },
  statLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  statValue: {
    ...typography.h4,
    fontWeight: '600',
  },
  chartContainer: {
    marginHorizontal: spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...shadows.card,
  },
  chartTitle: {
    ...typography.h4,
    marginBottom: spacing.md,
  },
  chart: {
    marginVertical: spacing.sm,
    borderRadius: borderRadius.md,
  },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: spacing.md,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.xs,
  },
  legendText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  correlationItem: {
    marginBottom: spacing.md,
  },
  correlationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  correlationTitle: {
    ...typography.body,
    fontWeight: '600',
    marginLeft: spacing.sm,
  },
  correlationValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  correlationBar: {
    flex: 1,
    height: 8,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.sm,
    marginRight: spacing.sm,
    overflow: 'hidden',
  },
  correlationBarFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
  },
  correlationValue: {
    ...typography.bodySmall,
    fontWeight: '600',
    minWidth: 50,
    textAlign: 'right',
  },
  correlationInsight: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    fontStyle: 'italic',
  },
  correlationDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  predictionCard: {
    marginBottom: spacing.md,
  },
  predictionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  predictionInfo: {
    marginLeft: spacing.sm,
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
  behaviorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  behaviorTitle: {
    ...typography.h4,
    marginLeft: spacing.sm,
    fontWeight: '600',
  },
  behaviorContent: {
    marginTop: spacing.sm,
  },
  behaviorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  behaviorLabel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  behaviorValue: {
    ...typography.body,
    fontWeight: '600',
  },
  consistencyBar: {
    flex: 1,
    height: 8,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.sm,
    marginHorizontal: spacing.sm,
    overflow: 'hidden',
  },
  consistencyBarFill: {
    height: '100%',
    borderRadius: borderRadius.sm,
  },
  trendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  trendText: {
    ...typography.caption,
    marginLeft: spacing.xs,
    fontWeight: '600',
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.sm,
  },
  recommendationText: {
    ...typography.bodySmall,
    marginLeft: spacing.sm,
    flex: 1,
  },
  recommendationHeader: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  recommendationMainText: {
    ...typography.body,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 24,
  },
  bottomPadding: {
    height: spacing.xl,
  },
});
