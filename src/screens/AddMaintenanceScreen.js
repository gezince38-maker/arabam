import React, { useState, useEffect, Fragment, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Modal,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { getVehicles, saveMaintenanceRecord, saveExpense } from '../services/database';
import { getCurrentUser } from '../services/authService';
import { getCurrentKm } from '../services/aiService';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const MAINTENANCE_TYPES = [
  { key: 'OIL_CHANGE', label: 'Yağ Değişimi', icon: 'water', color: colors.primary },
  { key: 'FILTER', label: 'Filtre Değişimi', icon: 'funnel', color: colors.success },
  { key: 'BRAKE_PAD', label: 'Balata Değişimi', icon: 'disc', color: colors.error },
  { key: 'SPARK_PLUG', label: 'Buji Değişimi', icon: 'flash', color: colors.warning },
  { key: 'TIMING_BELT', label: 'Triger Seti', icon: 'settings', color: '#a78bfa' },
  { key: 'ANTIFREEZE', label: 'Antifriz', icon: 'snow', color: colors.info },
  { key: 'TRANSMISSION_OIL', label: 'Şanzıman Yağı', icon: 'cog', color: '#fb7185' },
  { key: 'TIRE', label: 'Lastik Değişimi', icon: 'disc', color: colors.categoryOther },
  { key: 'BATTERY', label: 'Akü Değişimi', icon: 'battery-charging', color: colors.warning },
  { key: 'OTHER', label: 'Diğer', icon: 'construct', color: colors.categoryOther },
];

export default function AddMaintenanceScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [maintenanceType, setMaintenanceType] = useState('OIL_CHANGE');
  const [date, setDate] = useState(new Date());
  const [km, setKm] = useState('');
  const [cost, setCost] = useState('');
  const [details, setDetails] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [partInfo, setPartInfo] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTypePicker, setShowTypePicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef(null);
  const detailsInputRef = useRef(null);

  // Kilometre formatlama fonksiyonu (binlik ayırıcı: 10.000)
  const formatKm = (value) => {
    let cleaned = value.replace(/[^\d]/g, '');
    if (!cleaned) return '';
    const formatted = cleaned.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return formatted;
  };

  const parseKm = (formattedKm) => {
    if (!formattedKm) return 0;
    const cleaned = formattedKm.replace(/\./g, '');
    return parseInt(cleaned) || 0;
  };

  useEffect(() => {
    loadVehicle();
  }, []);

  const loadVehicle = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const currentKm = await getCurrentKm(selectedVehicle.vehicleId);
        setKm(formatKm(currentKm.toString()));
      } else {
        Alert.alert('Hata', 'Önce bir araç eklemeniz gerekiyor.');
        navigation.goBack();
      }
    } catch (error) {
      Alert.alert('Hata', 'Araç bilgileri yüklenirken bir hata oluştu.');
    }
  };

  const handleSave = async () => {
    const costValue = parsePrice(cost);
    if (!cost || costValue <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir tutar girin.');
      return;
    }
    const kmValue = parseKm(km);
    if (!km || kmValue <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir kilometre girin.');
      return;
    }

    setLoading(true);
    try {
      // Bakım kaydı oluştur
      await saveMaintenanceRecord({
        vehicleId: vehicle.vehicleId,
        type: maintenanceType,
        date: date.toISOString(),
        km: kmValue,
        cost: parsePrice(cost),
        details: details || null,
        serviceName: serviceName || null,
        partInfo: partInfo || null,
      });

      // Aynı zamanda masraf olarak da kaydet
      const costValue = parsePrice(cost);
      await saveExpense({
        vehicleId: vehicle.vehicleId,
        category: 'MAINTENANCE',
        date: date.toISOString(),
        km: kmValue,
        description: `${MAINTENANCE_TYPES.find(t => t.key === maintenanceType)?.label}${details ? ': ' + details : ''}`,
        serviceName: serviceName || null,
        amount: costValue,
        partInfo: partInfo || null,
      });

      navigation.goBack();
    } catch (error) {
      Alert.alert('Hata', 'Bakım kaydedilirken bir hata oluştu.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const selectedType = MAINTENANCE_TYPES.find(t => t.key === maintenanceType);

  // Fiyat formatlama fonksiyonu (Türk Lirası formatı: 1.234,56)
  const formatPrice = (value) => {
    let cleaned = value.replace(/[^\d,]/g, '');
    if (!cleaned || cleaned === ',') return '';
    const commaIndex = cleaned.indexOf(',');
    if (commaIndex !== -1) {
      const beforeComma = cleaned.substring(0, commaIndex);
      let afterComma = cleaned.substring(commaIndex + 1).replace(/\D/g, '');
      if (afterComma.length > 2) afterComma = afterComma.substring(0, 2);
      cleaned = beforeComma + ',' + afterComma;
    }
    const integerPart = commaIndex !== -1 ? cleaned.substring(0, commaIndex) : cleaned;
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (commaIndex !== -1) return formattedInteger + ',' + cleaned.substring(commaIndex + 1);
    return formattedInteger;
  };

  const parsePrice = (formattedPrice) => {
    if (!formattedPrice) return 0;
    const cleaned = formattedPrice.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  };

  const handleCostChange = (value) => {
    const formatted = formatPrice(value);
    setCost(formatted);
  };

  const handleKmChange = (value) => {
    const formatted = formatKm(value);
    setKm(formatted);
  };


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
              colors={[selectedType.color, selectedType.color + 'CC']}
              style={styles.headerIconGradient}
            >
              <Ionicons name={selectedType.icon} size={24} color={colors.backgroundSecondary} />
            </LinearGradient>
          </View>
          <Text style={styles.headerTitle}>Bakım Ekle</Text>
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
        {/* Maintenance Type Selection */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Bakım Türü *</Text>
          <TouchableOpacity
            style={styles.typeSelectButton}
            onPress={() => setShowTypePicker(true)}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={[selectedType.color + '15', selectedType.color + '08']}
              style={styles.typeSelectButtonGradient}
            >
              <View style={[styles.typeSelectIconContainer, { backgroundColor: selectedType.color + '20' }]}>
                <Ionicons name={selectedType.icon} size={24} color={selectedType.color} />
              </View>
              <Text style={[styles.typeSelectText, { color: selectedType.color }]}>
                {selectedType.label}
              </Text>
              <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
            </LinearGradient>
          </TouchableOpacity>
        </View>

        {/* Date */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Tarih *</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={[selectedType.color + '15', selectedType.color + '08']}
              style={styles.dateButtonGradient}
            >
              <Ionicons name="calendar" size={20} color={selectedType.color} />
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

        {/* KM */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Kilometre *</Text>
          <View style={[styles.inputContainer, { borderColor: selectedType.color + '30' }]}>
            <Ionicons name="speedometer" size={20} color={selectedType.color} style={styles.inputIcon} />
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

        {/* Cost */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Tutar (₺) *</Text>
          <View style={[styles.inputContainer, { borderColor: selectedType.color + '30' }]}>
            <Ionicons name="cash" size={20} color={selectedType.color} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={cost}
              onChangeText={handleCostChange}
              placeholder="0,00"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
            />
          </View>
        </View>

        {/* Service Name */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Servis/Usta Adı</Text>
          <View style={[styles.inputContainer, { borderColor: selectedType.color + '30' }]}>
            <Ionicons name="business" size={20} color={selectedType.color} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={serviceName}
              onChangeText={setServiceName}
              placeholder="Örn: ABC Oto Servis"
              placeholderTextColor={colors.textMuted}
            />
          </View>
        </View>

        {/* Part Info */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Parça Bilgisi</Text>
          <View style={[styles.inputContainer, { borderColor: selectedType.color + '30' }]}>
            <Ionicons name="construct" size={20} color={selectedType.color} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={partInfo}
              onChangeText={setPartInfo}
              placeholder="Değiştirilen parça bilgisi"
              placeholderTextColor={colors.textMuted}
            />
          </View>
        </View>

        {/* Details */}
        <View style={styles.section}>
          <Text style={styles.inputLabel}>Detaylar</Text>
          <View style={[styles.inputContainer, { borderColor: selectedType.color + '30' }]}>
            <Ionicons name="document-text" size={20} color={selectedType.color} style={[styles.inputIcon, styles.textAreaIcon]} />
            <TextInput
              ref={detailsInputRef}
              style={[styles.input, styles.textArea]}
              value={details}
              onChangeText={setDetails}
              placeholder="Ek bilgiler"
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={4}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 300);
              }}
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

      {/* Maintenance Type Picker Modal */}
      <Modal
        visible={showTypePicker}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTypePicker(false)}
      >
        <View style={styles.typePickerModalContainer}>
          <View style={styles.typePickerModalContent}>
            <View style={styles.typePickerHeader}>
              <Text style={styles.typePickerTitle}>Bakım Türü Seçin</Text>
              <TouchableOpacity onPress={() => setShowTypePicker(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView 
              style={styles.typePickerScrollView}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.typePickerScrollContent}
            >
              <View style={styles.typePickerGrid}>
                {MAINTENANCE_TYPES.map((type) => (
                  <TouchableOpacity
                    key={type.key}
                    style={[
                      styles.typePickerItem,
                      maintenanceType === type.key && styles.typePickerItemActive,
                    ]}
                    onPress={() => {
                      setMaintenanceType(type.key);
                      setShowTypePicker(false);
                    }}
                    activeOpacity={0.7}
                  >
                    {maintenanceType === type.key ? (
                      <LinearGradient
                        colors={[type.color + '20', type.color + '10']}
                        style={styles.typePickerItemGradient}
                      >
                        <View style={[styles.typePickerItemIconContainer, { backgroundColor: type.color + '25' }]}>
                          <Ionicons name={type.icon} size={32} color={type.color} />
                        </View>
                        <Text style={[styles.typePickerItemLabel, { color: type.color }]}>
                          {type.label}
                        </Text>
                        <View style={styles.typePickerItemCheck}>
                          <Ionicons name="checkmark-circle" size={24} color={type.color} />
                        </View>
                      </LinearGradient>
                    ) : (
                      <>
                        <View style={styles.typePickerItemIconContainer}>
                          <Ionicons name={type.icon} size={32} color={colors.textTertiary} />
                        </View>
                        <Text style={styles.typePickerItemLabel}>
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
  typeSelectButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.small,
  },
  typeSelectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  typeSelectIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeSelectText: {
    ...typography.body,
    flex: 1,
    fontWeight: '600',
    fontSize: 16,
  },
  typePickerModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  typePickerModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '85%',
    ...shadows.large,
  },
  typePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  typePickerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  typePickerScrollView: {
    maxHeight: 500,
  },
  typePickerScrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
  },
  typePickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  typePickerItem: {
    width: '47%',
    minHeight: 140,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: colors.cardBorder,
    ...shadows.medium,
  },
  typePickerItemActive: {
    borderWidth: 2.5,
    ...shadows.large,
  },
  typePickerItemGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    position: 'relative',
  },
  typePickerItemIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  typePickerItemLabel: {
    ...typography.body,
    fontWeight: '700',
    textAlign: 'center',
    fontSize: 14,
    color: colors.textTertiary,
  },
  typePickerItemCheck: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    paddingHorizontal: spacing.md,
  },
  inputIcon: {
    marginRight: spacing.sm,
  },
  textAreaIcon: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: spacing.md,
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
});


