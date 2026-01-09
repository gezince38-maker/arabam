import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Platform,
  Modal,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getVehicles, saveFuelRecord, getFuelRecords } from '../services/database';
import { getCurrentUser } from '../services/authService';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const FUEL_TYPES = [
  { key: 'PETROL', label: 'Benzin', icon: 'water', color: '#3b82f6' },
  { key: 'DIESEL', label: 'Dizel', icon: 'flame', color: '#f59e0b' },
  { key: 'LPG', label: 'LPG', icon: 'cube', color: '#10b981' },
  { key: 'ELECTRIC', label: 'Elektrik', icon: 'flash', color: '#8b5cf6' },
];

export default function AddFuelScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [fuelType, setFuelType] = useState('PETROL');
  const [date, setDate] = useState(new Date());
  const [liters, setLiters] = useState('');
  const [pricePerLiter, setPricePerLiter] = useState('');
  const [totalPrice, setTotalPrice] = useState('');
  const [km, setKm] = useState('');
  const [station, setStation] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showFuelTypePicker, setShowFuelTypePicker] = useState(false);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    loadVehicle();
  }, []);

  useEffect(() => {
    // Otomatik toplam tutar hesaplama
    if (liters && pricePerLiter) {
      const total = parseFloat(liters) * parseFloat(pricePerLiter);
      setTotalPrice(total.toFixed(2));
      // Karşılaştırma hesapla
      calculateComparison(parseFloat(liters), parseFloat(pricePerLiter));
    } else {
      setTotalPrice('');
      setComparison(null);
    }
  }, [liters, pricePerLiter]);

  const loadVehicle = async () => {
    const vehicles = await getVehicles();
    if (vehicles.length > 0) {
      setVehicle(vehicles[0]);
      // Son km'yi al
      const fuelRecords = await getFuelRecords(vehicles[0].vehicleId);
      if (fuelRecords.length > 0) {
        const sorted = fuelRecords.sort((a, b) => new Date(b.date) - new Date(a.date));
        setKm(sorted[0].km?.toString() || '');
        // Son fiyatı da öner
        if (sorted[0].pricePerLiter) {
          setPricePerLiter(sorted[0].pricePerLiter.toString());
        }
      }
    } else {
      Alert.alert('Hata', 'Önce bir araç eklemeniz gerekiyor.');
      navigation.goBack();
    }
  };

  const calculateComparison = async (currentLiters, currentPrice) => {
    if (!vehicle) return;

    try {
      const fuelRecords = await getFuelRecords(vehicle.vehicleId);
      if (fuelRecords.length === 0) return;

      // Aynı yakıt türü için son kayıtları al
      const sameTypeRecords = fuelRecords
        .filter(r => r.fuelType === fuelType)
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

      if (sameTypeRecords.length === 0) return;

      const lastRecord = sameTypeRecords[0];
      const avgPrice = sameTypeRecords.reduce((sum, r) => sum + (r.pricePerLiter || 0), 0) / sameTypeRecords.length;

      const priceDiff = currentPrice - (lastRecord.pricePerLiter || 0);
      const priceDiffPercent = lastRecord.pricePerLiter > 0 
        ? ((priceDiff / lastRecord.pricePerLiter) * 100).toFixed(1)
        : 0;

      const totalDiff = (currentLiters * currentPrice) - (lastRecord.liters * lastRecord.pricePerLiter);

      setComparison({
        lastPrice: lastRecord.pricePerLiter,
        avgPrice,
        priceDiff,
        priceDiffPercent,
        totalDiff,
        isCheaper: priceDiff < 0,
        message: priceDiff < 0
          ? `Son alımda litre başına ${Math.abs(priceDiff).toFixed(2)} ₺ daha az ödediniz`
          : `Son alımda litre başına ${priceDiff.toFixed(2)} ₺ daha fazla ödediniz`,
      });
    } catch (error) {
      console.error('Error calculating comparison:', error);
    }
  };

  const handleSave = async () => {
    if (!liters || parseFloat(liters) <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir litre miktarı girin.');
      return;
    }
    if (!pricePerLiter || parseFloat(pricePerLiter) <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir litre fiyatı girin.');
      return;
    }
    if (!km || parseInt(km.replace(/\./g, '')) <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir kilometre girin.');
      return;
    }

    setLoading(true);
    try {
      await saveFuelRecord({
        vehicleId: vehicle.vehicleId,
        fuelType,
        date: date.toISOString(),
        liters: parseFloat(liters),
        pricePerLiter: parseFloat(pricePerLiter),
        totalPrice: parseFloat(totalPrice),
        km: parseInt(km.replace(/\./g, '')),
        station,
      });

      navigation.goBack();
    } catch (error) {
      Alert.alert('Hata', 'Yakıt kaydedilirken bir hata oluştu.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getFuelTypeInfo = (key) => {
    return FUEL_TYPES.find(type => type.key === key) || FUEL_TYPES[0];
  };

  // Kilometre formatlama fonksiyonu (binlik ayırıcı: 10.000)
  const formatKm = (value) => {
    let cleaned = value.replace(/[^\d]/g, '');
    if (!cleaned) return '';
    const formatted = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return formatted;
  };

  const handleKmChange = (value) => {
    const formatted = formatKm(value);
    setKm(formatted);
  };

  const selectedFuelType = getFuelTypeInfo(fuelType);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <View style={styles.headerIconContainer}>
            <LinearGradient
              colors={[selectedFuelType.color, selectedFuelType.color + 'CC']}
              style={styles.headerIconGradient}
            >
              <Ionicons name={selectedFuelType.icon} size={24} color={colors.backgroundSecondary} />
            </LinearGradient>
          </View>
          <Text style={styles.headerTitle}>Yakıt Ekle</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView 
          ref={scrollViewRef}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
        >
          {/* Fuel Type Selection */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Yakıt Türü *</Text>
            <TouchableOpacity
              style={styles.fuelTypeSelectButton}
              onPress={() => setShowFuelTypePicker(true)}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[selectedFuelType.color + '15', selectedFuelType.color + '08']}
                style={styles.fuelTypeSelectButtonGradient}
              >
                <View style={[styles.fuelTypeSelectIconContainer, { backgroundColor: selectedFuelType.color + '20' }]}>
                  <Ionicons name={selectedFuelType.icon} size={24} color={selectedFuelType.color} />
                </View>
                <Text style={[styles.fuelTypeSelectText, { color: selectedFuelType.color }]}>
                  {selectedFuelType.label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Comparison Card */}
          {comparison && (
            <View style={styles.comparisonCard}>
              <LinearGradient
                colors={[
                  comparison.isCheaper ? colors.success + '15' : colors.error + '15',
                  comparison.isCheaper ? colors.success + '08' : colors.error + '08',
                ]}
                style={styles.comparisonCardGradient}
              >
                <View style={styles.comparisonHeader}>
                  <View style={[
                    styles.comparisonIconContainer,
                    { backgroundColor: comparison.isCheaper ? colors.success + '25' : colors.error + '25' }
                  ]}>
                    <Ionicons 
                      name={comparison.isCheaper ? "trending-down" : "trending-up"} 
                      size={20} 
                      color={comparison.isCheaper ? colors.success : colors.error} 
                    />
                  </View>
                  <Text style={styles.comparisonTitle}>Veri Kıyaslaması</Text>
                </View>
                <View style={styles.comparisonContent}>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.comparisonLabel}>Son Alım:</Text>
                    <Text style={styles.comparisonValue}>
                      {comparison.lastPrice.toFixed(2)} ₺/L
                    </Text>
                  </View>
                  <View style={styles.comparisonRow}>
                    <Text style={styles.comparisonLabel}>Ortalama:</Text>
                    <Text style={styles.comparisonValue}>
                      {comparison.avgPrice.toFixed(2)} ₺/L
                    </Text>
                  </View>
                  <View style={[
                    styles.comparisonMessage,
                    { backgroundColor: comparison.isCheaper ? colors.success + '20' : colors.error + '20' }
                  ]}>
                    <Text style={[
                      styles.comparisonMessageText,
                      { color: comparison.isCheaper ? colors.success : colors.error }
                    ]}>
                      {comparison.message}
                    </Text>
                    {Math.abs(comparison.priceDiffPercent) > 0 && (
                      <Text style={[
                        styles.comparisonPercent,
                        { color: comparison.isCheaper ? colors.success : colors.error }
                      ]}>
                        (%{Math.abs(comparison.priceDiffPercent)})
                      </Text>
                    )}
                  </View>
                </View>
              </LinearGradient>
            </View>
          )}

          {/* Date */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Tarih *</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[selectedFuelType.color + '15', selectedFuelType.color + '08']}
                style={styles.dateButtonGradient}
              >
                <Ionicons name="calendar" size={20} color={selectedFuelType.color} />
                <Text style={styles.dateText}>
                  {format(date, 'dd MMMM yyyy', { locale: tr })}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </LinearGradient>
            </TouchableOpacity>
            {Platform.OS === 'ios' && showDatePicker && (
              <Modal
                visible={showDatePicker}
                transparent={true}
                animationType="slide"
                onRequestClose={() => setShowDatePicker(false)}
              >
                <TouchableOpacity 
                  style={styles.datePickerModalContainer}
                  activeOpacity={1}
                  onPress={() => setShowDatePicker(false)}
                >
                  <View 
                    style={styles.datePickerModalContent}
                    onStartShouldSetResponder={() => true}
                  >
                    <View style={styles.datePickerHeader}>
                      <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                        <Text style={styles.datePickerCancel}>İptal</Text>
                      </TouchableOpacity>
                      <Text style={styles.datePickerTitle}>Tarih Seçin</Text>
                      <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                        <Text style={styles.datePickerDone}>Tamam</Text>
                      </TouchableOpacity>
                    </View>
                    <View style={styles.datePickerWrapper}>
                      <DateTimePicker
                        value={date}
                        mode="date"
                        display="spinner"
                        locale="tr_TR"
                        onChange={(event, selectedDate) => {
                          if (selectedDate) {
                            setDate(selectedDate);
                          }
                        }}
                        style={styles.datePicker}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              </Modal>
            )}
            {Platform.OS === 'android' && showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display="default"
                locale="tr_TR"
                onChange={(event, selectedDate) => {
                  setShowDatePicker(false);
                  if (event.type !== 'dismissed' && selectedDate) {
                    setDate(selectedDate);
                  }
                }}
              />
            )}
          </View>

          {/* Liters */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Litre Miktarı *</Text>
            <View style={[styles.inputContainer, { borderColor: selectedFuelType.color + '30' }]}>
              <Ionicons name="water" size={20} color={selectedFuelType.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={liters}
                onChangeText={setLiters}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Price Per Liter */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Litre Fiyatı (₺) *</Text>
            <View style={[styles.inputContainer, { borderColor: selectedFuelType.color + '30' }]}>
              <Ionicons name="cash" size={20} color={selectedFuelType.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={pricePerLiter}
                onChangeText={setPricePerLiter}
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          {/* Total Price - Auto Calculated */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Toplam Tutar (₺)</Text>
            <View style={[styles.inputContainer, styles.totalPriceContainer, { borderColor: colors.success + '30', backgroundColor: colors.success + '08' }]}>
              <Ionicons name="calculator" size={20} color={colors.success} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, styles.disabledInput]}
                value={totalPrice ? totalPrice.replace('.', ',') : ''}
                editable={false}
                placeholder="Otomatik hesaplanır"
                placeholderTextColor={colors.textMuted}
              />
              {totalPrice && (
                <View style={styles.totalPriceBadge}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.totalPriceBadgeText}>Hesaplandı</Text>
                </View>
              )}
            </View>
          </View>

          {/* KM */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Kilometre *</Text>
            <View style={[styles.inputContainer, { borderColor: selectedFuelType.color + '30' }]}>
              <Ionicons name="speedometer" size={20} color={selectedFuelType.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={km}
                onChangeText={handleKmChange}
                placeholder="Araç kilometresi"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
              />
            </View>
          </View>

          {/* Station */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>İstasyon Adı</Text>
            <View style={[styles.inputContainer, { borderColor: selectedFuelType.color + '30' }]}>
              <Ionicons name="business" size={20} color={selectedFuelType.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={station}
                onChangeText={setStation}
                placeholder="Örn: Shell, BP, Opet"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, loading && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={loading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#00D4AA', '#00B894']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.saveButtonGradient}
            >
              {loading ? (
                <ActivityIndicator color={colors.backgroundSecondary} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={20} color={colors.backgroundSecondary} />
                  <Text style={styles.saveButtonText}>Kaydet</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Fuel Type Picker Modal */}
      <Modal
        visible={showFuelTypePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowFuelTypePicker(false)}
      >
        <View style={styles.fuelTypePickerModalContainer}>
          <View style={styles.fuelTypePickerModalContent}>
            <View style={styles.fuelTypePickerHeader}>
              <Text style={styles.fuelTypePickerTitle}>Yakıt Türü Seçin</Text>
              <TouchableOpacity onPress={() => setShowFuelTypePicker(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.fuelTypePickerScrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.fuelTypePickerScrollContent}
            >
              <View style={styles.fuelTypePickerGrid}>
                {FUEL_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.fuelTypePickerItem,
                      fuelType === type.key && styles.fuelTypePickerItemActive,
                    ]}
                    onPress={() => {
                      setFuelType(type.key);
                      setShowFuelTypePicker(false);
                    }}
                    activeOpacity={0.7}
                  >
                    {fuelType === type.key ? (
                      <LinearGradient
                        colors={[type.color + '20', type.color + '10']}
                        style={styles.fuelTypePickerItemGradient}
                      >
                        <View style={[styles.fuelTypePickerItemIconContainer, { backgroundColor: type.color + '25' }]}>
                          <Ionicons name={type.icon} size={32} color={type.color} />
                        </View>
                        <Text style={[styles.fuelTypePickerItemLabel, { color: type.color }]}>
                          {type.label}
                        </Text>
                        <View style={styles.fuelTypePickerItemCheck}>
                          <Ionicons name="checkmark-circle" size={24} color={type.color} />
                        </View>
                      </LinearGradient>
                    ) : (
                      <>
                        <View style={styles.fuelTypePickerItemIconContainer}>
                          <Ionicons name={type.icon} size={32} color={colors.textTertiary} />
                        </View>
                        <Text style={styles.fuelTypePickerItemLabel}>
                          {type.label}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    paddingTop: spacing.lg + 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    ...shadows.small,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing.sm,
    overflow: 'hidden',
    ...shadows.small,
  },
  headerIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  section: {
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
    color: colors.textPrimary,
  },
  fuelTypeSelectButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.small,
  },
  fuelTypeSelectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  fuelTypeSelectIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fuelTypeSelectText: {
    ...typography.body,
    flex: 1,
    fontWeight: '600',
    fontSize: 16,
  },
  fuelTypePickerModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  fuelTypePickerModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
    ...shadows.large,
  },
  fuelTypePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  fuelTypePickerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  fuelTypePickerScrollView: {
    maxHeight: 500,
  },
  fuelTypePickerScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  fuelTypePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  fuelTypePickerItem: {
    width: '47%',
    minHeight: 140,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.cardBorder,
    ...shadows.medium,
  },
  fuelTypePickerItemActive: {
    borderWidth: 2.5,
    ...shadows.large,
  },
  fuelTypePickerItemGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    position: 'relative',
  },
  fuelTypePickerItemIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  fuelTypePickerItemLabel: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 14,
    color: colors.textTertiary,
  },
  fuelTypePickerItemCheck: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  // Comparison Card
  comparisonCard: {
    marginBottom: spacing.lg,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.medium,
  },
  comparisonCardGradient: {
    padding: spacing.md + 4,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    borderRadius: borderRadius.lg,
  },
  comparisonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  comparisonIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  comparisonTitle: {
    ...typography.body,
    fontWeight: '700',
    color: colors.textPrimary,
    fontSize: 15,
  },
  comparisonContent: {
    marginTop: spacing.sm,
  },
  comparisonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  comparisonLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  comparisonValue: {
    ...typography.body,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  comparisonMessage: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.sm,
  },
  comparisonMessageText: {
    ...typography.bodySmall,
    fontWeight: '500',
    flex: 1,
  },
  comparisonPercent: {
    ...typography.bodySmall,
    fontWeight: 'bold',
    marginLeft: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  disabledInput: {
    opacity: 0.8,
  },
  totalPriceContainer: {
    position: 'relative',
  },
  totalPriceBadge: {
    position: 'absolute',
    right: spacing.md,
    top: '50%',
    transform: [{ translateY: -10 }],
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
    gap: spacing.xs,
  },
  totalPriceBadgeText: {
    ...typography.caption,
    color: colors.success,
    fontSize: 10,
    fontWeight: '700',
  },
  dateButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.small,
  },
  dateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  dateText: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  datePickerModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  datePickerModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingBottom: spacing.lg,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  datePickerCancel: {
    ...typography.body,
    color: colors.textTertiary,
  },
  datePickerTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  datePickerDone: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '700',
  },
  datePickerWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
  },
  datePicker: {
    width: '100%',
    height: 200,
  },
  saveButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.large,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md + 4,
    gap: spacing.sm,
  },
  saveButtonText: {
    ...typography.button,
    color: colors.backgroundSecondary,
    fontWeight: '700',
    fontSize: 16,
  },
});
