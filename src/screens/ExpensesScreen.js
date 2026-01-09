import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  Dimensions,
  ScrollView,
  Modal,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientView from '../components/GradientView';
import { PieChart } from 'react-native-chart-kit';
import Svg, { Path, Polygon, Text as SvgText, G, Circle, Defs, LinearGradient as SvgLinearGradient, Stop } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
  interpolate,
  useAnimatedReaction,
} from 'react-native-reanimated';
import { getVehicles, getExpenses, getFuelRecords, deleteExpense } from '../services/database';
import { Swipeable } from 'react-native-gesture-handler';
import { format, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths, subYears } from 'date-fns';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';
import ModernButton from '../components/ModernButton';
import EmptyState from '../components/EmptyState';

const { width } = Dimensions.get('window');

const EXPENSE_CATEGORIES = {
  MAINTENANCE: { label: 'Bakım', icon: 'construct', color: colors.categoryMaintenance },
  REPAIR: { label: 'Onarım', icon: 'hammer', color: colors.categoryRepair },
  TIRE: { label: 'Lastik', icon: 'disc', color: colors.categoryTire },
  FUEL: { label: 'Yakıt', icon: 'water', color: colors.categoryFuel },
  TAX: { label: 'Vergi', icon: 'document-text', color: colors.categoryTax },
  ACCESSORY: { label: 'Aksesuar', icon: 'cube', color: colors.categoryAccessory },
  INSURANCE: { label: 'Sigorta', icon: 'shield', color: colors.categoryInsurance },
  OTHER: { label: 'Diğer', icon: 'ellipsis-horizontal', color: colors.categoryOther },
};

const FILTER_OPTIONS = [
  { key: 'ALL', label: 'Tümü', icon: 'apps' },
  { key: 'THIS_MONTH', label: 'Bu Ay', icon: 'calendar' },
  { key: 'LAST_MONTH', label: 'Geçen Ay', icon: 'calendar-outline' },
  { key: 'THIS_YEAR', label: 'Bu Yıl', icon: 'calendar-number' },
  { key: 'LAST_YEAR', label: 'Geçen Yıl', icon: 'calendar-clear' },
];

// Helper function to convert hex to rgba
const hexToRgba = (hex, alpha) => {
  // Hex renk formatını temizle
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.slice(0, 2), 16);
  const g = parseInt(cleanHex.slice(2, 4), 16);
  const b = parseInt(cleanHex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export default function ExpensesScreen({ navigation }) {
  const [expenses, setExpenses] = useState([]);
  const [filteredExpenses, setFilteredExpenses] = useState([]);
  const [fuelRecords, setFuelRecords] = useState([]);
  const [vehicle, setVehicle] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [totalAmount, setTotalAmount] = useState(0);
  const [filteredAmount, setFilteredAmount] = useState(0);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [chartData, setChartData] = useState([]);
  const [animationValues, setAnimationValues] = useState({});
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const swipeableRefs = useRef({});
  
  const chartWidth = Math.min(width - 40, 400); // Grafik boyutu büyütüldü

  useEffect(() => {
    loadExpenses();
  }, []);

  // Ekran her göründüğünde verileri yenile
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadExpenses();
    });
    return unsubscribe;
  }, [navigation]);

  const loadExpenses = async () => {
    try {
      const vehicles = await getVehicles();
      if (vehicles.length > 0) {
        const selectedVehicle = vehicles[0];
        setVehicle(selectedVehicle);
        const vehicleExpenses = await getExpenses(selectedVehicle.vehicleId);
        const sorted = vehicleExpenses.sort((a, b) => new Date(b.date) - new Date(a.date));
        setExpenses(sorted);
        const total = sorted.reduce((sum, e) => sum + (e.amount || 0), 0);
        setTotalAmount(total);
        
        // Yakıt kayıtlarını da yükle
        const fuelList = await getFuelRecords(selectedVehicle.vehicleId);
        setFuelRecords(fuelList);
        
        // Kategori bazlı masraf dağılımı için grafik verisi hazırla
        const categoryTotals = {};
        sorted.forEach(expense => {
          const category = expense.category || 'OTHER';
          if (!categoryTotals[category]) {
            categoryTotals[category] = 0;
          }
          categoryTotals[category] += expense.amount || 0;
        });

        const pieData = Object.keys(categoryTotals)
          .filter(cat => categoryTotals[cat] > 0)
          .map(category => ({
            name: EXPENSE_CATEGORIES[category]?.label || 'Diğer',
            amount: categoryTotals[category],
            color: EXPENSE_CATEGORIES[category]?.color || colors.categoryOther,
            legendFontColor: colors.textPrimary,
            legendFontSize: 11,
          }))
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 6); // En fazla 6 kategori göster

        setChartData(pieData);
        applyFilters(sorted, activeFilter, searchQuery);
      }
    } catch (error) {
      console.error('Error loading expenses:', error);
    }
  };

  const applyFilters = (expenseList, filter, search) => {
    let filtered = [...expenseList];

    // Tarih filtresi
    const now = new Date();
    switch (filter) {
      case 'THIS_MONTH':
        filtered = filtered.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= startOfMonth(now) && expenseDate <= endOfMonth(now);
        });
        break;
      case 'LAST_MONTH':
        const lastMonth = subMonths(now, 1);
        filtered = filtered.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= startOfMonth(lastMonth) && expenseDate <= endOfMonth(lastMonth);
        });
        break;
      case 'THIS_YEAR':
        filtered = filtered.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= startOfYear(now) && expenseDate <= endOfYear(now);
        });
        break;
      case 'LAST_YEAR':
        const lastYear = subYears(now, 1);
        filtered = filtered.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= startOfYear(lastYear) && expenseDate <= endOfYear(lastYear);
        });
        break;
    }

    // Arama filtresi
    if (search.trim()) {
      const query = search.toLowerCase();
      filtered = filtered.filter(e => 
        (e.description && e.description.toLowerCase().includes(query)) ||
        (e.serviceName && e.serviceName.toLowerCase().includes(query)) ||
        (e.partInfo && e.partInfo.toLowerCase().includes(query)) ||
        (EXPENSE_CATEGORIES[e.category]?.label.toLowerCase().includes(query))
      );
    }

    setFilteredExpenses(filtered);
    const total = filtered.reduce((sum, e) => sum + (e.amount || 0), 0);
    setFilteredAmount(total);
  };

  useEffect(() => {
    applyFilters(expenses, activeFilter, searchQuery);
    
    // Filtrelenmiş veriler için grafik güncelle
    if (expenses.length > 0) {
      const filtered = [...expenses];
      let filteredList = filtered;
      
      // Tarih filtresi
      const now = new Date();
      switch (activeFilter) {
        case 'THIS_MONTH':
          filteredList = filtered.filter(e => {
            const expenseDate = new Date(e.date);
            return expenseDate >= startOfMonth(now) && expenseDate <= endOfMonth(now);
          });
          break;
        case 'LAST_MONTH':
          const lastMonth = subMonths(now, 1);
          filteredList = filtered.filter(e => {
            const expenseDate = new Date(e.date);
            return expenseDate >= startOfMonth(lastMonth) && expenseDate <= endOfMonth(lastMonth);
          });
          break;
        case 'THIS_YEAR':
          filteredList = filtered.filter(e => {
            const expenseDate = new Date(e.date);
            return expenseDate >= startOfYear(now) && expenseDate <= endOfYear(now);
          });
          break;
        case 'LAST_YEAR':
          const lastYear = subYears(now, 1);
          filteredList = filtered.filter(e => {
            const expenseDate = new Date(e.date);
            return expenseDate >= startOfYear(lastYear) && expenseDate <= endOfYear(lastYear);
          });
          break;
      }

      // Arama filtresi
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        filteredList = filteredList.filter(e => 
          (e.description && e.description.toLowerCase().includes(query)) ||
          (e.serviceName && e.serviceName.toLowerCase().includes(query)) ||
          (e.partInfo && e.partInfo.toLowerCase().includes(query)) ||
          (EXPENSE_CATEGORIES[e.category]?.label.toLowerCase().includes(query))
        );
      }

      // Filtrelenmiş veriler için grafik verisi
      const categoryTotals = {};
      filteredList.forEach(expense => {
        const category = expense.category || 'OTHER';
        if (!categoryTotals[category]) {
          categoryTotals[category] = 0;
        }
        categoryTotals[category] += expense.amount || 0;
      });

      // Masraf kategorileri için grafik verisi
      const expenseChartData = Object.keys(categoryTotals)
        .filter(cat => categoryTotals[cat] > 0)
        .map(category => ({
          name: EXPENSE_CATEGORIES[category]?.label || 'Diğer',
          amount: categoryTotals[category],
          color: EXPENSE_CATEGORIES[category]?.color || colors.categoryOther,
          type: 'expense',
          icon: EXPENSE_CATEGORIES[category]?.icon || 'receipt',
          legendFontColor: colors.textPrimary,
          legendFontSize: 11,
        }));

      // Yakıt için grafik verisi - Tüm yakıt türlerini tek kategoride birleştir
      const totalFuelAmount = fuelRecords.reduce((sum, record) => sum + (record.totalPrice || 0), 0);
      
      const fuelChartData = totalFuelAmount > 0 ? [{
        name: 'Yakıt',
        amount: totalFuelAmount,
        color: '#00D4AA', // Turkuaz renk (yakıt sayfasındaki renk)
        type: 'fuel',
        icon: 'flash',
        legendFontColor: colors.textPrimary,
        legendFontSize: 11,
      }] : [];

      // Masraf ve yakıt verilerini birleştir
      const combinedData = [...expenseChartData, ...fuelChartData]
        .sort((a, b) => b.amount - a.amount)
        .slice(0, 7); // En fazla 7 kategori göster

      setChartData(combinedData);
      
      // Animasyonları başlat
      if (combinedData.length > 0) {
        // Animation values state'ini sıfırla
        const initialValues = {};
        combinedData.forEach((_, index) => {
          initialValues[index] = 0;
        });
        setAnimationValues(initialValues);
        
        // Her segment için animasyon başlat - zaman bazlı (shared value kullanmadan)
        combinedData.forEach((_, index) => {
          const startTime = Date.now();
          const totalDuration = 1500 + index * 200;
          
          const checkInterval = setInterval(() => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(1, Math.max(0, elapsed / totalDuration));
            
            setAnimationValues(prev => {
              if (Math.abs((prev[index] || 0) - progress) > 0.01) {
                return { ...prev, [index]: progress };
              }
              return prev;
            });
            
            if (progress >= 1) {
              clearInterval(checkInterval);
              setAnimationValues(prev => ({ ...prev, [index]: 1 }));
            }
          }, 16); // ~60fps
        });
        
        // Glow animasyonu kaldırıldı - render sırasında shared value okunmamalı
        // Glow efekti sabit opacity ile yapılıyor
      }
    }
  }, [activeFilter, searchQuery, expenses, fuelRecords]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadExpenses();
    setRefreshing(false);
  };

  const getCategoryInfo = (category) => {
    return EXPENSE_CATEGORIES[category] || EXPENSE_CATEGORIES.OTHER;
  };

  const handleDeleteExpense = async (expenseId, item) => {
    Alert.alert(
      'Masrafı Sil',
      'Bu masrafı silmek istediğinize emin misiniz? Bu işlem geri alınamaz.',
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
              await deleteExpense(expenseId);
              await loadExpenses();
            } catch (error) {
              console.error('Error deleting expense:', error);
              Alert.alert('Hata', 'Masraf silinirken bir hata oluştu.');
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
          onPress={() => {
            // Sil butonuna tıklandığında swipeable'ı kapat
            if (swipeableRefs.current[item.expenseId]) {
              swipeableRefs.current[item.expenseId].close();
            }
            handleDeleteExpense(item.expenseId, item);
          }}
          activeOpacity={0.8}
        >
          <Ionicons name="trash" size={22} color="#ffffff" />
          <Text style={styles.deleteActionText}>Sil</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderExpenseItem = ({ item }) => {
    const categoryInfo = getCategoryInfo(item.category);
    return (
      <Swipeable
        ref={(ref) => {
          if (ref) {
            swipeableRefs.current[item.expenseId] = ref;
          }
        }}
        renderRightActions={() => renderRightActions(item)}
        rightThreshold={40}
        overshootRight={false}
        friction={2.5}
        overshootFriction={10}
        enableTrackpadTwoFingerGesture={false}
        onSwipeableWillOpen={() => {
          // Diğer açık swipeable'ları kapat
          Object.keys(swipeableRefs.current).forEach((key) => {
            if (key !== item.expenseId && swipeableRefs.current[key]) {
              swipeableRefs.current[key].close();
            }
          });
        }}
      >
      <View style={styles.expenseCard}>
        {/* Card Gradient Background */}
        <GradientView
          colors={[
            categoryInfo.color + '12',
            categoryInfo.color + '05',
            colors.cardBackground,
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.expenseCardGradient}
        >
          <TouchableOpacity activeOpacity={0.8} style={styles.expenseCardTouchable}>
            {/* Header Section */}
          <View style={styles.expenseCardHeader}>
            <View style={styles.expenseCardLeft}>
              <View style={styles.categoryIconContainer}>
                <LinearGradient
                  colors={[categoryInfo.color, categoryInfo.color + 'CC']}
                  style={styles.categoryIconGradient}
                >
                  <Ionicons name={categoryInfo.icon} size={24} color={colors.backgroundSecondary} />
                </LinearGradient>
              </View>
              <View style={styles.expenseTypeInfo}>
                <Text style={styles.expenseCategory}>{categoryInfo.label}</Text>
                <View style={styles.expenseMetaRow}>
                  <View style={styles.expenseMetaItem}>
                    <Ionicons name="calendar" size={14} color={colors.textTertiary} />
                    <Text style={styles.expenseDate}>
                      {format(new Date(item.date), 'dd MMM yyyy')}
                    </Text>
                  </View>
                  {item.km && (
                    <View style={styles.expenseMetaItem}>
                      <Ionicons name="speedometer" size={14} color={colors.textTertiary} />
                      <Text style={styles.expenseKm}>{item.km.toLocaleString('tr-TR')} km</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={styles.priceContainer}>
              <View style={[styles.priceBadge, { backgroundColor: categoryInfo.color + '15', borderColor: categoryInfo.color + '30' }]}>
                <Ionicons name="cash" size={16} color={categoryInfo.color} />
                <Text style={[styles.priceText, { color: categoryInfo.color }]}>
                  {item.amount.toLocaleString('tr-TR')} ₺
                </Text>
              </View>
            </View>
          </View>

          {/* Info Section */}
          {(item.serviceName || item.description) && (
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
                {item.description && (
                  <LinearGradient
                    colors={[colors.info + '15', colors.info + '08']}
                    style={styles.infoItem}
                  >
                    <Ionicons name="document-text" size={16} color={colors.info} />
                    <Text style={styles.infoText} numberOfLines={1}>{item.description}</Text>
                  </LinearGradient>
                )}
              </View>
            </View>
          )}

          {/* Description */}
          {item.description && item.description.length > 30 && (
            <View style={styles.descriptionContainer}>
              <Ionicons name="document-text-outline" size={16} color={colors.textTertiary} style={styles.descriptionIcon} />
              <Text style={styles.descriptionText}>{item.description}</Text>
            </View>
          )}

          {/* Footer */}
          <View style={styles.cardFooter}>
            <View style={styles.footerLeft}>
              <View style={styles.footerBadge}>
                <Ionicons name="time-outline" size={14} color={colors.textTertiary} />
                <Text style={styles.footerText}>
                  {format(new Date(item.date), 'dd MMM yyyy')}
                </Text>
              </View>
            </View>
            <View style={styles.footerRight}>
              <View style={[styles.typeBadge, { backgroundColor: categoryInfo.color + '10' }]}>
                <Text style={[styles.typeBadgeText, { color: categoryInfo.color }]}>
                  {categoryInfo.label}
                </Text>
              </View>
            </View>
          </View>
          </TouchableOpacity>
        </GradientView>
      </View>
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
                <Ionicons name="wallet" size={20} color={colors.backgroundSecondary} />
              </LinearGradient>
            </View>
            <View style={styles.headerTextWrapper}>
              <Text style={styles.headerTitle}>Masraflar</Text>
              <Text style={styles.headerSubtitle}>Masraf geçmişiniz</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => navigation.navigate('AddExpense')}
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

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
        contentContainerStyle={{ paddingBottom: 80 }} // TAB_BAR_HEIGHT (64) + SAFE_OFFSET (16)
        onScrollBeginDrag={() => {
          // Scroll başladığında açık swipeable'ları kapat
          Object.keys(swipeableRefs.current).forEach((key) => {
            if (swipeableRefs.current[key]) {
              swipeableRefs.current[key].close();
            }
          });
        }}
      >
        <View style={styles.header}>
          {/* Yuvarlak Grafik - Kategori Dağılımı */}
          {chartData.length > 0 && (
            <LinearGradient
              colors={[colors.cardBackground, colors.backgroundTertiary + '40']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.chartCard, shadows.large]}
            >
              {/* Başlık ve İkon */}
              <View style={styles.chartHeader}>
                <View style={styles.chartTitleContainer}>
                  <LinearGradient
                    colors={[colors.primary + '20', colors.primary + '10']}
                    style={styles.chartIconContainer}
                  >
                    <Ionicons name="pie-chart" size={22} color={colors.primary} />
                  </LinearGradient>
                  <View style={styles.chartTitleWrapper}>
                    <Text style={styles.chartTitle}>Masraflar</Text>
                    <Text style={styles.chartSubtitle}>Kategori ve yakıt türü analizi</Text>
                  </View>
                </View>
                <View style={styles.chartBadge}>
                  <Ionicons name="stats-chart" size={14} color={colors.primary} />
                  <Text style={styles.chartBadgeText}>{chartData.length} Kategori</Text>
                </View>
              </View>

              {/* Grafik Container - Hexagon Merkezli Infographic */}
              <View style={styles.chartWrapper}>
                <View style={styles.chartContainer}>
                  <Svg width={chartWidth} height={chartWidth} viewBox={`-40 -40 ${chartWidth + 80} ${chartWidth + 80}`}>
                    <Defs>
                      {/* Gradient definitions for segments */}
                      {chartData.map((item, index) => (
                        <SvgLinearGradient key={`gradient-${index}`} id={`gradient-${index}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <Stop offset="0%" stopColor={item.color} stopOpacity="1" />
                          <Stop offset="50%" stopColor={item.color} stopOpacity="0.9" />
                          <Stop offset="100%" stopColor={item.color} stopOpacity="0.6" />
                        </SvgLinearGradient>
                      ))}
                      {/* Shadow filter for depth */}
                      <SvgLinearGradient id="shadowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                        <Stop offset="0%" stopColor="#000000" stopOpacity="0" />
                        <Stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
                      </SvgLinearGradient>
                    </Defs>
                    {(() => {
                      const centerX = chartWidth / 2;
                      const centerY = chartWidth / 2;
                      const outerRadius = chartWidth / 2 - 30; // Daha küçük halka
                      const innerRadius = 120; // Daha ince halka için innerRadius büyütüldü
                      let currentAngle = -90;
                      const total = chartData.reduce((sum, item) => sum + item.amount, 0);
                      
                      return chartData.map((item, index) => {
                        const percentage = (item.amount / total) * 100;
                        const fullAngle = (percentage / 100) * 360;
                        
                        // Animasyonlu açı - state'ten al
                        const animProgress = animationValues[index] || 0;
                        const animatedAngle = fullAngle * animProgress;
                        const startAngle = currentAngle;
                        const endAngle = currentAngle + animatedAngle;
                        
                        const startAngleRad = (startAngle * Math.PI) / 180;
                        const endAngleRad = (endAngle * Math.PI) / 180;
                        const midAngle = (startAngle + endAngle) / 2;
                        const midAngleRad = (midAngle * Math.PI) / 180;
                        
                        // Segment path (donut segment)
                        const x1 = centerX + outerRadius * Math.cos(startAngleRad);
                        const y1 = centerY + outerRadius * Math.sin(startAngleRad);
                        const x2 = centerX + outerRadius * Math.cos(endAngleRad);
                        const y2 = centerY + outerRadius * Math.sin(endAngleRad);
                        const x3 = centerX + innerRadius * Math.cos(endAngleRad);
                        const y3 = centerY + innerRadius * Math.sin(endAngleRad);
                        const x4 = centerX + innerRadius * Math.cos(startAngleRad);
                        const y4 = centerY + innerRadius * Math.sin(startAngleRad);
                        
                        const largeArcFlag = animatedAngle > 180 ? 1 : 0;
                        const pathData = [
                          `M ${x1} ${y1}`,
                          `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}`,
                          `L ${x3} ${y3}`,
                          `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${x4} ${y4}`,
                          'Z'
                        ].join(' ');
                        
                        // Text pozisyonu (segment ortası, halkanın içinde)
                        // Segment genişliğine göre içeride veya dışarıda
                        const segmentWidth = outerRadius - innerRadius;
                        const isSmallSegment = fullAngle < 20; // Küçük segmentler için dışarıya taşı
                        const textRadius = isSmallSegment 
                          ? outerRadius + 25 // Küçük segmentler için dışarıda
                          : (outerRadius + innerRadius) / 2 - 5; // Büyük segmentler için içeride
                        const textX = centerX + textRadius * Math.cos(midAngleRad);
                        const textY = centerY + textRadius * Math.sin(midAngleRad);
                        
                        // Yazıyı halka şeklinde döndürmek için açı hesaplama
                        // Üst yarıda (90-270 derece arası) yazıyı ters çevir
                        const textRotation = midAngle;
                        const shouldFlip = midAngle > 90 && midAngle < 270;
                        const adjustedRotation = shouldFlip ? textRotation + 180 : textRotation;
                        
                        // Glow efekti için opacity - sabit değer (render sırasında shared value okunmamalı)
                        const glowOpacity = 0.4;
                        
                        // Kategori veya yakıt türü bilgisi
                        const categoryInfo = item.type === 'fuel' 
                          ? { icon: item.icon, color: item.color }
                          : getCategoryInfo(Object.keys(EXPENSE_CATEGORIES).find(key => EXPENSE_CATEGORIES[key].label === item.name) || 'OTHER');
                        
                        currentAngle += fullAngle; // Full angle for next segment
                        
                        return (
                          <G key={index}>
                            {/* Deep shadow layer - en altta */}
                            <Path
                              d={pathData}
                              fill="#000000"
                              opacity={0.2}
                              transform={`translate(4, 4)`}
                            />
                            {/* Medium shadow layer */}
                            <Path
                              d={pathData}
                              fill="#000000"
                              opacity={0.15}
                              transform={`translate(2, 2)`}
                            />
                            {/* Glow effect - Multiple layers for depth */}
                            <Path
                              d={pathData}
                              fill={item.color}
                              opacity={0.2}
                              stroke={item.color}
                              strokeWidth="20"
                              strokeLinecap="round"
                            />
                            <Path
                              d={pathData}
                              fill={item.color}
                              opacity={0.15}
                              stroke={item.color}
                              strokeWidth="16"
                              strokeLinecap="round"
                            />
                            <Path
                              d={pathData}
                              fill={item.color}
                              opacity={0.1}
                              stroke={item.color}
                              strokeWidth="12"
                              strokeLinecap="round"
                            />
                            {/* Main segment with gradient */}
                            <Path
                              d={pathData}
                              fill={`url(#gradient-${index})`}
                              opacity={1}
                              stroke="#FFFFFF"
                              strokeWidth="5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            {/* Inner highlight - üst kısım */}
                            <Path
                              d={pathData}
                              fill="none"
                              stroke="rgba(255, 255, 255, 0.5)"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            {/* Outer highlight - alt kısım */}
                            <Path
                              d={pathData}
                              fill="none"
                              stroke="rgba(255, 255, 255, 0.2)"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                            />
                            {/* Inner shadow for depth */}
                            <Path
                              d={pathData}
                              fill="none"
                              stroke="rgba(0, 0, 0, 0.1)"
                              strokeWidth="1"
                              strokeLinecap="round"
                            />
                          </G>
                        );
                      });
                    })()}
                    
                  </Svg>
                  
                </View>
              </View>

              {/* Toplam Masraf */}
              <View style={styles.totalExpenseContainer}>
                <View style={styles.totalExpenseLeft}>
                  <View style={styles.totalExpenseIconContainer}>
                    <Ionicons name="wallet" size={18} color="#8B5CF6" />
                  </View>
                  <Text style={styles.totalExpenseLabel}>Toplam Masraf</Text>
                </View>
                <View style={styles.totalExpenseRight}>
                  <Text style={styles.totalExpenseAmount}>
                    {(activeFilter === 'ALL' ? totalAmount : filteredAmount).toLocaleString('tr-TR')} ₺
                  </Text>
                </View>
              </View>

              {/* Kategori Özeti */}
              <View style={styles.categorySummary}>
                <Text style={styles.categorySummaryTitle}>En Yüksek Kategoriler</Text>
                {chartData.slice(0, 3).map((item, index) => {
                  const percentage = ((item.amount / (activeFilter === 'ALL' ? totalAmount : filteredAmount)) * 100).toFixed(1);
                  return (
                    <View key={index} style={styles.categoryItem}>
                      <View style={styles.categoryItemLeft}>
                        <View style={[styles.categoryDot, { backgroundColor: item.color }]} />
                        <Text style={styles.categoryName} numberOfLines={1}>{item.name}</Text>
                      </View>
                      <View style={styles.categoryItemRight}>
                        <View style={styles.categoryBarContainer}>
                          <View 
                            style={[
                              styles.categoryBar, 
                              { 
                                width: `${percentage}%`,
                                backgroundColor: item.color + '40',
                              }
                            ]} 
                          />
                        </View>
                        <Text style={[styles.categoryAmount, { color: item.color }]}>
                          {percentage}%
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </LinearGradient>
          )}

          {/* Filtrelenmiş durumda toplam bilgisi */}
          {activeFilter !== 'ALL' && (
            <View style={styles.filterInfoCard}>
              <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
              <Text style={styles.filterInfoText}>
                Toplam: {totalAmount.toLocaleString('tr-TR')} ₺
              </Text>
            </View>
          )}
        
        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchInputWrapper}>
            <Ionicons name="search" size={20} color={colors.textMuted} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Ara..."
              placeholderTextColor={colors.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Filter Button */}
        <TouchableOpacity
          style={styles.filterButton}
          onPress={() => setFilterModalVisible(true)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#00D4AA', '#00B894']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.filterButtonGradient}
          >
            <Ionicons 
              name={FILTER_OPTIONS.find(f => f.key === activeFilter)?.icon || 'filter'} 
              size={18} 
              color={colors.backgroundSecondary} 
            />
            <Text style={styles.filterButtonText}>
              {FILTER_OPTIONS.find(f => f.key === activeFilter)?.label || 'Filtrele'}
            </Text>
            <Ionicons name="chevron-down" size={16} color={colors.backgroundSecondary} />
          </LinearGradient>
        </TouchableOpacity>

        {/* Filter Modal */}
        <Modal
          visible={filterModalVisible}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setFilterModalVisible(false)}
        >
          <TouchableOpacity
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setFilterModalVisible(false)}
          >
            <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Filtre Seç</Text>
                <TouchableOpacity
                  onPress={() => setFilterModalVisible(false)}
                  style={styles.modalCloseButton}
                >
                  <Ionicons name="close" size={24} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
              <ScrollView style={styles.modalScrollView} showsVerticalScrollIndicator={false}>
                {FILTER_OPTIONS.map((filter) => (
                  <TouchableOpacity
                    key={filter.key}
                    style={[
                      styles.modalFilterItem,
                      activeFilter === filter.key && styles.modalFilterItemActive,
                    ]}
                    onPress={() => {
                      setActiveFilter(filter.key);
                      setFilterModalVisible(false);
                    }}
                  >
                    <View style={[
                      styles.modalFilterIconContainer,
                      activeFilter === filter.key && styles.modalFilterIconContainerActive,
                    ]}>
                      <Ionicons
                        name={filter.icon}
                        size={22}
                        color={activeFilter === filter.key ? colors.backgroundSecondary : colors.textSecondary}
                      />
                    </View>
                    <Text style={[
                      styles.modalFilterText,
                      activeFilter === filter.key && styles.modalFilterTextActive,
                    ]}>
                      {filter.label}
                    </Text>
                    {activeFilter === filter.key && (
                      <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </TouchableOpacity>
        </Modal>
        </View>

        {/* Masraf Listesi */}
        {filteredExpenses.length > 0 ? (
          <View style={styles.listContainer}>
            {filteredExpenses.map((item) => (
              <View key={item.expenseId}>
                {renderExpenseItem({ item })}
              </View>
            ))}
          </View>
        ) : (
          <EmptyState
            icon="receipt-outline"
            title={searchQuery || activeFilter !== 'ALL' 
              ? 'Filtreye uygun kayıt bulunamadı' 
              : 'Henüz masraf kaydı yok'}
            subtitle={searchQuery || activeFilter !== 'ALL'
              ? 'Filtreleri değiştirmeyi deneyin'
              : 'Masraflarınızı kaydederek takip edebilirsiniz.'}
            actionLabel={!searchQuery && activeFilter === 'ALL' ? 'Masraf Ekle' : undefined}
            onAction={!searchQuery && activeFilter === 'ALL' ? () => navigation.navigate('AddExpense') : undefined}
            iconColor={colors.primary}
          />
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
  header: {
    backgroundColor: colors.cardBackground,
    padding: spacing.md,
    paddingTop: spacing.lg + 10,
    borderBottomWidth: 0,
    elevation: 8,
    shadowColor: '#4a90e2',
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
    shadowColor: '#4a90e2',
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
    shadowColor: '#4a90e2',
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
  scrollView: {
    flex: 1,
  },
  header: {
    padding: spacing.lg,
    paddingBottom: spacing.md,
  },
  // Chart Card
  chartCard: {
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xl,
    paddingBottom: spacing.md,
    borderBottomWidth: 2,
    borderBottomColor: colors.cardBorder + '40',
  },
  chartTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  chartIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
    ...shadows.small,
  },
  chartTitleWrapper: {
    flex: 1,
  },
  chartTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 2,
  },
  chartSubtitle: {
    ...typography.caption,
    fontSize: 11,
    color: colors.textTertiary,
  },
  chartBadge: {
    backgroundColor: colors.primary + '15',
    paddingHorizontal: spacing.md + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  chartBadgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
    fontSize: 12,
  },
  chartWrapper: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.lg,
  },
  chartContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: Math.min(width - 100, 320),
    height: Math.min(width - 100, 320),
    alignSelf: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 12,
  },
  svgChartContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  segmentIconOverlay: {
    position: 'absolute',
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  totalExpenseContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    padding: spacing.md,
    paddingVertical: spacing.md + 4,
    borderRadius: borderRadius.lg,
    marginTop: spacing.md,
    marginHorizontal: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: '#8B5CF6',
    ...shadows.small,
  },
  totalExpenseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  totalExpenseIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#8B5CF6' + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  totalExpenseLabel: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  totalExpenseRight: {
    alignItems: 'flex-end',
  },
  totalExpenseAmount: {
    ...typography.h3,
    color: '#8B5CF6',
    fontWeight: '700',
    fontSize: 18,
  },
  categorySummary: {
    marginTop: spacing.xl,
    paddingTop: spacing.lg,
    borderTopWidth: 2,
    borderTopColor: colors.cardBorder,
  },
  categorySummaryTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  filterInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary + '08',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  filterInfoText: {
    ...typography.bodySmall,
    color: colors.primary,
    marginLeft: spacing.sm,
    fontWeight: '500',
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
    justifyContent: 'space-between',
  },
  categoryItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: spacing.md,
  },
  categoryItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 100,
  },
  categoryDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
    borderWidth: 2,
    borderColor: colors.cardBackground,
    ...shadows.small,
  },
  categoryName: {
    ...typography.bodySmall,
    flex: 1,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  categoryBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: colors.cardBorder,
    borderRadius: 3,
    marginRight: spacing.sm,
    overflow: 'hidden',
  },
  categoryBar: {
    height: '100%',
    borderRadius: 3,
  },
  categoryAmount: {
    ...typography.bodySmall,
    fontWeight: '700',
    minWidth: 45,
    textAlign: 'right',
  },
  totalCard: {
    backgroundColor: colors.cardBackground,
    padding: spacing.lg,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...shadows.card,
  },
  totalLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  totalAmount: {
    ...typography.h1,
  },
  totalSubtext: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  searchContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.cardBackground,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    ...shadows.small,
  },
  searchIcon: {
    marginRight: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    paddingVertical: spacing.md,
    color: colors.textPrimary,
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
  listContainer: {
    padding: spacing.lg,
    paddingTop: spacing.md,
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
    ...(Platform.OS === 'android' 
      ? { elevation: 5 }
      : {
          shadowColor: colors.error,
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.3,
          shadowRadius: 4,
        }
    ),
  },
  deleteActionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  expenseCard: {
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
  expenseCardGradient: {
    borderRadius: borderRadius.xl,
    width: '100%',
    minHeight: 100,
    padding: spacing.lg,
    paddingBottom: spacing.md,
    ...(Platform.OS === 'android' 
      ? { overflow: 'hidden' }
      : {}
    ),
  },
  expenseCardTouchable: {
    width: '100%',
    flex: 1,
  },
  expenseCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  expenseCardLeft: {
    flexDirection: 'row',
    flex: 1,
    alignItems: 'flex-start',
  },
  categoryIconContainer: {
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
  categoryIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  expenseTypeInfo: {
    flex: 1,
  },
  expenseCategory: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.sm,
    fontSize: 19,
  },
  expenseMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    ...(Platform.OS === 'android' 
      ? { marginHorizontal: -spacing.xs }
      : { gap: spacing.md }
    ),
  },
  expenseMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    ...(Platform.OS === 'android' 
      ? { marginHorizontal: spacing.xs, marginVertical: spacing.xs }
      : { gap: spacing.xs }
    ),
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
  },
  expenseDate: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  expenseKm: {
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
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 2,
          marginRight: spacing.xs,
        }
      : { 
          gap: spacing.xs,
          ...shadows.small,
        }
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
    ...(Platform.OS === 'android' 
      ? { marginHorizontal: -spacing.xs }
      : { gap: spacing.sm }
    ),
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    ...(Platform.OS === 'android' 
      ? { 
          elevation: 2,
          marginHorizontal: spacing.xs,
          marginVertical: spacing.xs,
        }
      : { 
          gap: spacing.xs,
          ...shadows.small,
        }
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
    ...(Platform.OS === 'android' 
      ? { marginRight: spacing.sm }
      : { gap: spacing.sm }
    ),
  },
  descriptionIcon: {
    marginTop: 2,
  },
  descriptionText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.cardBorder + '40',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  footerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    ...(Platform.OS === 'android' 
      ? { marginRight: spacing.xs }
      : { gap: spacing.xs }
    ),
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.full,
  },
  footerText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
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
  },
  typeBadgeText: {
    ...typography.bodySmall,
    fontWeight: '700',
    fontSize: 12,
  },
  expenseDetailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  expenseDetailIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  expenseDetailTextContainer: {
    flex: 1,
  },
  expenseDetailLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    fontSize: 10,
    marginBottom: 2,
  },
  expenseDetailValue: {
    ...typography.bodySmall,
    fontWeight: '600',
    fontSize: 12,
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
  filterButton: {
    marginHorizontal: spacing.lg,
    marginVertical: spacing.md,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.medium,
  },
  filterButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  filterButtonText: {
    ...typography.body,
    color: colors.backgroundSecondary,
    fontWeight: '600',
    fontSize: 15,
  },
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
    maxHeight: 400,
  },
  modalFilterItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder + '40',
  },
  modalFilterItemActive: {
    backgroundColor: '#00D4AA' + '15',
  },
  modalFilterIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.backgroundTertiary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  modalFilterIconContainerActive: {
    backgroundColor: '#00D4AA',
  },
  modalFilterText: {
    ...typography.body,
    flex: 1,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  modalFilterTextActive: {
    color: colors.textPrimary,
    fontWeight: '700',
  },
});

