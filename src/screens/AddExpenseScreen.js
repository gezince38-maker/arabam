import React, { useState, useEffect, useRef } from 'react';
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
import { getVehicles, saveExpense, getExpenses } from '../services/database';
import { predictExpenseCategoryAndPrice } from '../services/aiService';
import { getCurrentUser } from '../services/authService';
import DateTimePicker from '@react-native-community/datetimepicker';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';

const EXPENSE_CATEGORIES = [
  { key: 'MAINTENANCE', label: 'Bakım', icon: 'construct', color: colors.categoryMaintenance },
  { key: 'REPAIR', label: 'Onarım', icon: 'hammer', color: colors.categoryRepair },
  { key: 'TIRE', label: 'Lastik', icon: 'disc', color: colors.categoryTire },
  { key: 'FUEL', label: 'Yakıt', icon: 'water', color: colors.categoryFuel },
  { key: 'TAX', label: 'Vergi', icon: 'document-text', color: colors.categoryTax },
  { key: 'ACCESSORY', label: 'Aksesuar', icon: 'cube', color: colors.categoryAccessory },
  { key: 'INSURANCE', label: 'Sigorta', icon: 'shield', color: colors.categoryInsurance },
  { key: 'OTHER', label: 'Diğer', icon: 'ellipsis-horizontal', color: colors.categoryOther },
];

export default function AddExpenseScreen({ navigation }) {
  const [vehicle, setVehicle] = useState(null);
  const [category, setCategory] = useState('MAINTENANCE');
  const [date, setDate] = useState(new Date());
  const [km, setKm] = useState('');
  const [description, setDescription] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [amount, setAmount] = useState('');
  const [partInfo, setPartInfo] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef(null);

  const selectedCategory = EXPENSE_CATEGORIES.find(cat => cat.key === category) || EXPENSE_CATEGORIES[0];

  // Para formatlama fonksiyonu (binlik ayırıcı: 1.000,00)
  const formatPrice = (value) => {
    let cleaned = value.replace(/[^\d,]/g, '');
    if (!cleaned || cleaned === ',') {
      return '';
    }
    const commaIndex = cleaned.indexOf(',');
    if (commaIndex !== -1) {
      const beforeComma = cleaned.substring(0, commaIndex);
      let afterComma = cleaned.substring(commaIndex + 1).replace(/\D/g, '');
      if (afterComma.length > 2) {
        afterComma = afterComma.substring(0, 2);
      }
      cleaned = beforeComma + ',' + afterComma;
    }
    const integerPart = commaIndex !== -1 ? cleaned.substring(0, commaIndex) : cleaned;
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    if (commaIndex !== -1) {
      return formattedInteger + ',' + cleaned.substring(commaIndex + 1);
    }
    return formattedInteger;
  };

  const parsePrice = (formattedPrice) => {
    if (!formattedPrice) return 0;
    const cleaned = formattedPrice.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  };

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

  const handleAmountChange = (value) => {
    const formatted = formatPrice(value);
    setAmount(formatted);
  };

  const handleKmChange = (value) => {
    const formatted = formatKm(value);
    setKm(formatted);
  };

  useEffect(() => {
    loadVehicle();
  }, []);

  useEffect(() => {
    // Açıklama veya KM değiştiğinde AI önerisi al
    if (description.length > 3 || km.length > 0) {
      const timeoutId = setTimeout(() => {
        getAISuggestion();
      }, 800); // Debounce: 800ms bekle

      return () => clearTimeout(timeoutId);
    } else {
      setAiSuggestion(null);
    }
  }, [description, km]);

  const loadVehicle = async () => {
    const vehicles = await getVehicles();
    if (vehicles.length > 0) {
      setVehicle(vehicles[0]);
    } else {
      Alert.alert('Hata', 'Önce bir araç eklemeniz gerekiyor.');
      navigation.goBack();
    }
  };

  const getAISuggestion = async () => {
    if (!vehicle || (!description && !km)) return;

    setLoadingSuggestion(true);
    try {
      const suggestion = await predictExpenseCategoryAndPrice(
        vehicle.vehicleId,
        description,
        km ? parseKm(km) : null
      );

      if (suggestion) {
        setAiSuggestion(suggestion);
        // Kategori önerisini otomatik seç (yüksek güvenilirlikse)
        if (suggestion.confidence > 0.5) {
          setCategory(suggestion.category);
        }
      }
    } catch (error) {
      console.error('Error getting AI suggestion:', error);
    } finally {
      setLoadingSuggestion(false);
    }
  };

  const applySuggestion = (suggestedPrice) => {
    setAmount(formatPrice(suggestedPrice.toString()));
  };

  const handleSave = async () => {
    // Auth kontrolü
    const user = getCurrentUser();
    if (!user) {
      Alert.alert(
        'Giriş Gerekli',
        'Veri eklemek için giriş yapmanız gerekiyor.',
        [
          { text: 'İptal', style: 'cancel' },
          { text: 'Giriş Yap', onPress: () => navigation.navigate('Login') },
        ]
      );
      return;
    }

    const amountValue = parsePrice(amount);
    if (!amount || amountValue <= 0) {
      Alert.alert('Hata', 'Lütfen geçerli bir tutar girin.');
      return;
    }

    setLoading(true);
    try {
      await saveExpense({
        vehicleId: vehicle.vehicleId,
        category,
        date: date.toISOString(),
        km: km ? parseKm(km) : null,
        description,
        serviceName,
        amount: amountValue,
        partInfo,
      });

      navigation.goBack();
    } catch (error) {
      Alert.alert('Hata', 'Masraf kaydedilirken bir hata oluştu.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryInfo = (key) => {
    return EXPENSE_CATEGORIES.find(cat => cat.key === key) || EXPENSE_CATEGORIES[7];
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerIconContainer}>
          <LinearGradient
            colors={[selectedCategory.color, selectedCategory.color + 'CC']}
            style={styles.headerIconGradient}
          >
            <Ionicons name="wallet" size={20} color={colors.backgroundSecondary} />
          </LinearGradient>
        </View>
        <Text style={styles.headerTitle}>Masraf Ekle</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* AI Öneri Kartı */}
          {aiSuggestion && (
            <View style={styles.aiSuggestionCard}>
              <View style={styles.aiSuggestionHeader}>
                <Ionicons name="sparkles" size={20} color={colors.primary} />
                <Text style={styles.aiSuggestionTitle}>AI Önerisi</Text>
                {loadingSuggestion && (
                  <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: spacing.sm }} />
                )}
              </View>
              
              {aiSuggestion.category && (
                <View style={styles.suggestionRow}>
                  <Text style={styles.suggestionLabel}>Önerilen Kategori:</Text>
                  <TouchableOpacity
                    style={[
                      styles.suggestionChip,
                      category === aiSuggestion.category && styles.suggestionChipActive
                    ]}
                    onPress={() => setCategory(aiSuggestion.category)}
                  >
                    <Ionicons 
                      name={getCategoryInfo(aiSuggestion.category).icon} 
                      size={16} 
                      color={category === aiSuggestion.category ? colors.primary : colors.textPrimary} 
                    />
                    <Text style={[
                      styles.suggestionChipText,
                      category === aiSuggestion.category && styles.suggestionChipTextActive
                    ]}>
                      {getCategoryInfo(aiSuggestion.category).label}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {aiSuggestion.price && (
                <View style={styles.suggestionRow}>
                  <View style={styles.suggestionLabelRow}>
                    <Text style={styles.suggestionLabel}>Tahmini Fiyat:</Text>
                    {aiSuggestion.priceSource === 'cityBased' && aiSuggestion.cityInfo && (
                      <View style={styles.cityBadge}>
                        <Ionicons name="location" size={12} color={colors.primary} />
                        <Text style={styles.cityBadgeText}>
                          {aiSuggestion.cityInfo.city} ({aiSuggestion.cityInfo.shareCount} paylaşım)
                        </Text>
                      </View>
                    )}
                    {aiSuggestion.priceSource === 'repairShare' && (
                      <View style={styles.shareBadge}>
                        <Ionicons name="people" size={12} color={colors.success} />
                        <Text style={styles.shareBadgeText}>
                          Topluluk verisi ({aiSuggestion.price.shareCount || 0} paylaşım)
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.priceSuggestions}>
                    <TouchableOpacity
                      style={styles.priceChip}
                      onPress={() => applySuggestion(aiSuggestion.price.suggested)}
                    >
                      <Text style={styles.priceChipText}>
                        {aiSuggestion.price.suggested.toLocaleString('tr-TR')} ₺
                      </Text>
                      <Text style={styles.priceChipLabel}>
                        {aiSuggestion.priceSource === 'cityBased' ? 'Şehir Ortalaması' : 
                         aiSuggestion.priceSource === 'repairShare' ? 'Topluluk Ortalaması' : 
                         'Önerilen'}
                      </Text>
                    </TouchableOpacity>
                    <View style={styles.priceRange}>
                      <Text style={styles.priceRangeText}>
                        {aiSuggestion.price.min.toLocaleString('tr-TR')} - {aiSuggestion.price.max.toLocaleString('tr-TR')} ₺
                      </Text>
                      <Text style={styles.priceRangeLabel}>Aralık</Text>
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Kategori *</Text>
            <TouchableOpacity
              style={styles.categorySelectButton}
              onPress={() => setShowCategoryPicker(true)}
              activeOpacity={0.7}
            >
              <LinearGradient
                colors={[selectedCategory.color + '15', selectedCategory.color + '08']}
                style={styles.categorySelectButtonGradient}
              >
                <View style={[styles.categorySelectIconContainer, { backgroundColor: selectedCategory.color + '20' }]}>
                  <Ionicons name={selectedCategory.icon} size={24} color={selectedCategory.color} />
                </View>
                <Text style={[styles.categorySelectText, { color: selectedCategory.color }]}>
                  {selectedCategory.label}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Amount */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Tutar (₺) *</Text>
            <View style={[styles.inputContainer, { borderColor: selectedCategory.color + '30' }]}>
              <Ionicons name="cash" size={20} color={selectedCategory.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="0,00"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
              />
            </View>
            {aiSuggestion?.price && !amount && (
              <TouchableOpacity
                style={styles.quickFillButton}
                onPress={() => applySuggestion(aiSuggestion.price.suggested)}
              >
                <Ionicons name="flash" size={14} color={colors.primary} />
                <Text style={styles.quickFillText}>
                  {aiSuggestion.price.suggested.toLocaleString('tr-TR')} ₺ önerisini kullan
                </Text>
              </TouchableOpacity>
            )}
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
                colors={[selectedCategory.color + '15', selectedCategory.color + '08']}
                style={styles.dateButtonGradient}
              >
                <Ionicons name="calendar" size={20} color={selectedCategory.color} />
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
            <Text style={styles.inputLabel}>Kilometre</Text>
            <View style={[styles.inputContainer, { borderColor: selectedCategory.color + '30' }]}>
              <Ionicons name="speedometer" size={20} color={selectedCategory.color} style={styles.inputIcon} />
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

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Açıklama</Text>
            <View style={[styles.inputContainer, { borderColor: selectedCategory.color + '30' }]}>
              <Ionicons name="document-text" size={20} color={selectedCategory.color} style={[styles.inputIcon, styles.textAreaIcon]} />
              <TextInput
                style={[styles.input, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Masraf açıklaması (AI önerileri için detaylı yazın)"
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={3}
              />
            </View>
            <Text style={styles.hintText}>
              💡 Açıklama yazdıkça AI otomatik kategori ve fiyat önerisi sunar
            </Text>
          </View>

          {/* Service Name */}
          <View style={styles.section}>
            <Text style={styles.inputLabel}>Servis/Usta Adı</Text>
            <View style={[styles.inputContainer, { borderColor: selectedCategory.color + '30' }]}>
              <Ionicons name="business" size={20} color={selectedCategory.color} style={styles.inputIcon} />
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
            <View style={[styles.inputContainer, { borderColor: selectedCategory.color + '30' }]}>
              <Ionicons name="construct" size={20} color={selectedCategory.color} style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={partInfo}
                onChangeText={setPartInfo}
                placeholder="Değiştirilen parça bilgisi"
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
              colors={[selectedCategory.color, selectedCategory.color + 'CC']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.saveButtonGradient}
            >
              {loading ? (
                <ActivityIndicator color={colors.backgroundSecondary} />
              ) : (
                <>
                  <Ionicons name="save" size={20} color={colors.backgroundSecondary} />
                  <Text style={styles.saveButtonText}>Kaydet</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Category Picker Modal */}
      <Modal
        visible={showCategoryPicker}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCategoryPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowCategoryPicker(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Kategori Seç</Text>
              <TouchableOpacity
                onPress={() => setShowCategoryPicker(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
              <View style={styles.categoryGrid}>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <TouchableOpacity
                    key={cat.key}
                    style={[
                      styles.categoryModalItem,
                      category === cat.key && styles.categoryModalItemActive,
                    ]}
                    onPress={() => {
                      setCategory(cat.key);
                      setShowCategoryPicker(false);
                    }}
                  >
                    <View style={[
                      styles.categoryModalIconContainer,
                      category === cat.key && { backgroundColor: cat.color },
                    ]}>
                      <Ionicons
                        name={cat.icon}
                        size={28}
                        color={category === cat.key ? colors.backgroundSecondary : cat.color}
                      />
                    </View>
                    <Text style={[
                      styles.categoryModalLabel,
                      category === cat.key && { color: cat.color, fontWeight: '700' },
                    ]}>
                      {cat.label}
                    </Text>
                    {category === cat.key && (
                      <Ionicons name="checkmark-circle" size={24} color={cat.color} />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </TouchableOpacity>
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
    ...shadows.small,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  headerIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    marginRight: spacing.sm,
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
    flex: 1,
  },
  keyboardView: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  section: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.lg,
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
  },
  // AI Suggestion Card
  aiSuggestionCard: {
    backgroundColor: colors.primary + '08',
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.primary + '30',
    ...shadows.small,
  },
  aiSuggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  aiSuggestionTitle: {
    ...typography.body,
    fontWeight: '600',
    marginLeft: spacing.sm,
    color: colors.primary,
  },
  suggestionRow: {
    marginBottom: spacing.md,
  },
  suggestionLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignSelf: 'flex-start',
  },
  suggestionChipActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary + '15',
  },
  suggestionChipText: {
    ...typography.bodySmall,
    marginLeft: spacing.xs,
    color: colors.textPrimary,
  },
  suggestionChipTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  priceSuggestions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  priceChip: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
    alignItems: 'center',
    minWidth: 100,
  },
  priceChipText: {
    ...typography.body,
    fontWeight: 'bold',
    color: '#fff',
  },
  priceChipLabel: {
    ...typography.caption,
    color: '#fff',
    fontSize: 10,
    marginTop: 2,
  },
  priceRange: {
    flex: 1,
    paddingLeft: spacing.sm,
  },
  priceRangeText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  priceRangeLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 10,
    marginTop: 2,
  },
  suggestionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
    flexWrap: 'wrap',
  },
  cityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '15',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  cityBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontSize: 11,
    fontWeight: '600',
  },
  shareBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '15',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  shareBadgeText: {
    ...typography.caption,
    color: colors.success,
    fontSize: 11,
    fontWeight: '600',
  },
  // Category Select Button
  categorySelectButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.small,
  },
  categorySelectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    minHeight: 60,
  },
  categorySelectIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  categorySelectText: {
    ...typography.body,
    flex: 1,
    fontWeight: '600',
    fontSize: 16,
  },
  // Input Container
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    paddingHorizontal: spacing.md,
    minHeight: 56,
  },
  inputIcon: {
    marginRight: spacing.md,
  },
  textAreaIcon: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
  },
  input: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
    fontSize: 16,
    paddingVertical: spacing.md,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: spacing.md,
  },
  hintText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    fontStyle: 'italic',
  },
  quickFillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.primary + '10',
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  quickFillText: {
    ...typography.bodySmall,
    color: colors.primary,
    marginLeft: spacing.xs,
    fontWeight: '500',
  },
  // Date Button
  dateButton: {
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.small,
  },
  dateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    minHeight: 60,
  },
  dateText: {
    ...typography.body,
    flex: 1,
    marginLeft: spacing.md,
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
    paddingBottom: spacing.xl,
  },
  datePickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  datePickerCancel: {
    ...typography.body,
    color: colors.textSecondary,
  },
  datePickerTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  datePickerDone: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
  },
  datePickerWrapper: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  datePicker: {
    width: '100%',
  },
  // Save Button
  saveButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.medium,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md + 4,
    gap: spacing.sm,
  },
  saveButtonText: {
    ...typography.button,
    color: colors.backgroundSecondary,
    fontWeight: '700',
  },
  // Category Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '70%',
    ...shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  modalTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalCloseButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScrollView: {
    maxHeight: 500,
  },
  categoryGrid: {
    padding: spacing.lg,
  },
  categoryModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.backgroundTertiary,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryModalItemActive: {
    backgroundColor: colors.cardBackground,
    borderColor: colors.primary + '30',
  },
  categoryModalIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  categoryModalLabel: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
    fontWeight: '500',
  },
});
