import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientView from '../components/GradientView';
import { getVehicles, getMaintenanceRecords, deleteMaintenanceRecord } from '../services/database';
import { Swipeable } from 'react-native-gesture-handler';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import ModernButton from '../components/ModernButton';
import EmptyState from '../components/EmptyState';

const MAINTENANCE_TYPES = {
  OIL_CHANGE: { label: 'Yağ Değişimi', icon: 'water', color: colors.primary },
  FILTER: { label: 'Filtre Değişimi', icon: 'funnel', color: colors.success },
  BRAKE_PAD: { label: 'Balata Değişimi', icon: 'disc', color: colors.error },
  SPARK_PLUG: { label: 'Buji Değişimi', icon: 'flash', color: colors.warning },
  TIMING_BELT: { label: 'Triger Seti', icon: 'settings', color: colors.categoryTax },
  ANTIFREEZE: { label: 'Antifriz', icon: 'snow', color: colors.info },
  TRANSMISSION_OIL: { label: 'Şanzıman Yağı', icon: 'cog', color: colors.categoryAccessory },
  TIRE: { label: 'Lastik Değişimi', icon: 'disc', color: colors.categoryOther },
  BATTERY: { label: 'Akü Değişimi', icon: 'battery-charging', color: colors.warning },
  OTHER: { label: 'Diğer', icon: 'construct', color: colors.categoryOther },
};

export default function MaintenanceScreen({ navigation }) {
  const [maintenanceRecords, setMaintenanceRecords] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const swipeableRefs = useRef({});

  useEffect(() => {
    loadMaintenanceRecords();
  }, []);

  const loadMaintenanceRecords = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const records = await getMaintenanceRecords(selectedVehicle.vehicleId);
        const sorted = records.sort((a, b) => new Date(b.date) - new Date(a.date));
        setMaintenanceRecords(sorted);
      }
    } catch (error) {
      console.error('Error loading maintenance records:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMaintenanceRecords();
    setRefreshing(false);
  };

  const getMaintenanceInfo = (type) => {
    return MAINTENANCE_TYPES[type] || MAINTENANCE_TYPES.OTHER;
  };

  const handleDeleteMaintenanceRecord = async (maintenanceId, item) => {
    Alert.alert(
      'Bakım Kaydını Sil',
      'Bu bakım kaydını silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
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
              await deleteMaintenanceRecord(maintenanceId);
              await loadMaintenanceRecords();
            } catch (error) {
              console.error('Error deleting maintenance record:', error);
              Alert.alert('Hata', 'Bakım kaydı silinirken bir hata oluştu.');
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
          onPress={() => handleDeleteMaintenanceRecord(item.maintenanceId, item)}
          activeOpacity={0.8}
        >
          <Ionicons name="trash" size={22} color="#ffffff" />
          <Text style={styles.deleteActionText}>Sil</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderMaintenanceItem = ({ item }) => {
    const maintenanceInfo = getMaintenanceInfo(item.type);
    return (
      <Swipeable
        ref={(ref) => {
          if (ref) {
            swipeableRefs.current[item.maintenanceId] = ref;
          }
        }}
        renderRightActions={() => renderRightActions(item)}
        rightThreshold={40}
        overshootRight={false}
        onSwipeableWillOpen={() => {
          // Diğer açık swipeable'ları kapat
          Object.keys(swipeableRefs.current).forEach((key) => {
            if (key !== item.maintenanceId && swipeableRefs.current[key]) {
              swipeableRefs.current[key].close();
            }
          });
        }}
      >
      <TouchableOpacity style={styles.maintenanceCard} activeOpacity={0.8}>
        {/* Card Gradient Background */}
        <GradientView
          colors={[maintenanceInfo.color + '12', maintenanceInfo.color + '05', colors.cardBackground]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          {/* Header Section */}
          <View style={styles.cardHeader}>
            <View style={styles.headerLeft}>
              <View style={styles.maintenanceIconContainer}>
                <LinearGradient
                  colors={[maintenanceInfo.color, maintenanceInfo.color + 'CC']}
                  style={styles.maintenanceIconGradient}
                >
                  <Ionicons name={maintenanceInfo.icon} size={24} color={colors.backgroundSecondary} />
                </LinearGradient>
              </View>
              <View style={styles.maintenanceInfo}>
                <Text style={styles.maintenanceType}>{maintenanceInfo.label}</Text>
                <View style={styles.maintenanceMeta}>
                  <View style={styles.metaItem}>
                    <Ionicons name="calendar" size={14} color={colors.textTertiary} />
                    <Text style={styles.maintenanceDate}>
                      {format(new Date(item.date), 'dd MMM yyyy', { locale: tr })}
                    </Text>
                  </View>
                  {item.km && (
                    <View style={styles.metaItem}>
                      <Ionicons name="speedometer" size={14} color={colors.textTertiary} />
                      <Text style={styles.maintenanceKm}>{item.km.toLocaleString('tr-TR')} km</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.priceContainer}>
              <View style={[styles.priceBadge, { backgroundColor: maintenanceInfo.color + '15', borderColor: maintenanceInfo.color + '30' }]}>
                <Ionicons name="cash" size={16} color={maintenanceInfo.color} />
                <Text style={[styles.priceText, { color: maintenanceInfo.color }]}>
                  {item.cost.toLocaleString('tr-TR')} ₺
                </Text>
              </View>
            </View>
          </View>

          {/* Info Section */}
          {(item.serviceName || item.partInfo) && (
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                {item.serviceName && (
                  <LinearGradient
                    colors={[colors.primary + '15', colors.primary + '08']}
                    style={styles.infoItem}
                  >
                    <Ionicons name="business" size={16} color={colors.primary} />
                    <Text style={styles.infoText}>{item.serviceName}</Text>
                  </LinearGradient>
                )}
                {item.partInfo && (
                  <LinearGradient
                    colors={[colors.info + '15', colors.info + '08']}
                    style={styles.infoItem}
                  >
                    <Ionicons name="construct" size={16} color={colors.info} />
                    <Text style={styles.infoText}>{item.partInfo}</Text>
                  </LinearGradient>
                )}
              </View>
            </View>
          )}

          {/* Description */}
          {item.details && (
            <View style={styles.descriptionContainer}>
              <Ionicons name="document-text-outline" size={16} color={colors.textTertiary} style={styles.descriptionIcon} />
              <Text style={styles.descriptionText}>{item.details}</Text>
            </View>
          )}

          {/* Footer */}
          <View style={styles.cardFooter}>
            <View style={styles.footerLeft}>
              <View style={styles.footerBadge}>
                <Ionicons name="time-outline" size={14} color={colors.textTertiary} />
                <Text style={styles.footerText}>
                  {format(new Date(item.date), 'dd MMM yyyy', { locale: tr })}
                </Text>
              </View>
            </View>
            <View style={styles.footerRight}>
              <View style={[styles.typeBadge, { backgroundColor: maintenanceInfo.color + '10' }]}>
                <Text style={[styles.typeBadgeText, { color: maintenanceInfo.color }]}>
                  {maintenanceInfo.label}
                </Text>
              </View>
            </View>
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
                <Ionicons name="settings" size={20} color={colors.backgroundSecondary} />
              </LinearGradient>
            </View>
            <View style={styles.headerTextWrapper}>
              <Text style={styles.headerTitle}>Bakım Kayıtları</Text>
              <Text style={styles.headerSubtitle}>Araç bakım geçmişiniz</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddMaintenance')}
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
      </View>

      <FlatList
        data={maintenanceRecords}
        renderItem={renderMaintenanceItem}
        keyExtractor={(item) => item.maintenanceId}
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
            icon="construct-outline"
            title="Henüz bakım kaydı yok"
            subtitle="Bakım kayıtlarınızı burada görebilirsiniz. İlk bakım kaydınızı ekleyerek başlayın."
            actionLabel="Bakım Ekle"
            onAction={() => navigation.navigate('AddMaintenance')}
            iconColor={colors.primary}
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
  maintenanceCard: {
    borderRadius: borderRadius.xl,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...(Platform.OS === 'android' 
      ? { 
          backgroundColor: colors.cardBackground,
          elevation: 8,
          overflow: 'visible',
        }
      : {
          backgroundColor: 'transparent',
          overflow: 'hidden',
          ...shadows.large
        }
    ),
  },
  cardGradient: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
    ...(Platform.OS === 'android' 
      ? { overflow: 'hidden', borderRadius: borderRadius.xl }
      : {}
    ),
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  headerLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  maintenanceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginRight: spacing.md,
    overflow: 'hidden',
    ...(Platform.OS === 'android' 
      ? { elevation: 4 }
      : shadows.medium
    ),
  },
  maintenanceIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  maintenanceInfo: {
    flex: 1,
  },
  maintenanceType: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontSize: 19,
  },
  maintenanceMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
  },
  maintenanceDate: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  maintenanceKm: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  priceContainer: {
    alignItems: 'flex-end',
    marginLeft: spacing.sm,
  },
  priceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    borderWidth: 1.5,
    gap: spacing.xs,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  priceText: {
    ...typography.h4,
    fontWeight: '700',
    fontSize: 17,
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
    ...(Platform.OS === 'android' 
      ? { elevation: 2 }
      : shadows.small
    ),
  },
  infoText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '600',
    fontSize: 13,
  },
  descriptionContainer: {
    flexDirection: 'row',
    backgroundColor: colors.backgroundTertiary,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.warning,
    gap: spacing.sm,
  },
  descriptionIcon: {
    marginTop: 2,
  },
  descriptionText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.md,
  },
  footerText: {
    ...typography.caption,
    color: colors.textTertiary,
    fontWeight: '500',
    fontSize: 12,
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  typeBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
  },
  typeBadgeText: {
    ...typography.caption,
    fontWeight: '700',
    fontSize: 11,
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

