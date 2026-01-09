import { getExpenses, getFuelRecords, getMaintenanceRecords, getRepairShares, getUserProfile } from './database';
import { 
  differenceInDays, 
  addDays, 
  subMonths, 
  startOfMonth, 
  endOfMonth,
  subYears,
  startOfYear,
  endOfYear,
  format,
  parseISO,
} from 'date-fns';

// Bakım aralıkları (km cinsinden)
const MAINTENANCE_INTERVALS = {
  OIL_CHANGE: 10000,
  FILTER: 15000,
  BRAKE_PAD: 25000,
  SPARK_PLUG: 30000,
  TIMING_BELT: 90000,
  BATTERY_YEARS: 3,
  TIRE: 50000,
};

// Gelişmiş ML Tahmin Modeli - Lineer Regresyon benzeri
const predictMaintenanceDate = (historicalData, interval, currentKm, avgDailyKm) => {
  if (historicalData.length === 0) {
    return addDays(new Date(), (interval / avgDailyKm));
  }

  // Geçmiş bakım aralıklarını analiz et
  const intervals = [];
  for (let i = 1; i < historicalData.length; i++) {
    const diff = historicalData[i].km - historicalData[i - 1].km;
    intervals.push(diff);
  }

  // Ortalama aralık hesapla (geçmiş verilere göre)
  const avgInterval = intervals.length > 0
    ? intervals.reduce((a, b) => a + b, 0) / intervals.length
    : interval;

  // Son bakımdan bu yana geçen km
  const lastMaintenance = historicalData[historicalData.length - 1];
  const kmSinceLast = currentKm - lastMaintenance.km;
  const remainingKm = avgInterval - kmSinceLast;

  if (remainingKm <= 0) {
    return new Date(); // Hemen gerekli
  }

  const daysUntil = remainingKm / avgDailyKm;
  return addDays(new Date(), daysUntil);
};

// Ortalama günlük km hesaplama
export const calculateAverageDailyKm = async (vehicleId) => {
  try {
    const fuelRecords = await getFuelRecords(vehicleId);
    if (fuelRecords.length < 2) return 0;

    const sortedRecords = fuelRecords.sort((a, b) => new Date(a.date) - new Date(b.date));
    const firstRecord = sortedRecords[0];
    const lastRecord = sortedRecords[sortedRecords.length - 1];

    const totalKm = lastRecord.km - firstRecord.km;
    const days = differenceInDays(new Date(lastRecord.date), new Date(firstRecord.date));

    return days > 0 ? totalKm / days : 0;
  } catch (error) {
    console.error('Error calculating average daily km:', error);
    return 0;
  }
};

// Son bakım tarihinden sonraki km hesaplama
export const getKmSinceLastMaintenance = async (vehicleId, maintenanceType) => {
  try {
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const currentKm = await getCurrentKm(vehicleId);

    const relevantRecords = maintenanceRecords
      .filter(r => r.type === maintenanceType)
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    if (relevantRecords.length === 0) return currentKm;

    const lastMaintenance = relevantRecords[0];
    return currentKm - lastMaintenance.km;
  } catch (error) {
    console.error('Error getting km since last maintenance:', error);
    return 0;
  }
};

// Mevcut km'yi hesapla (tüm kayıtlardan en yüksek KM)
export const getCurrentKm = async (vehicleId) => {
  try {
    // Tüm kayıtları al
    const expenses = await getExpenses(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    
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
    
    // Eğer hiç KM bulunamadıysa, 0 döndür
    return maxKm;
  } catch (error) {
    console.error('Error getting current km:', error);
    return 0;
  }
};

// Gelişmiş: Bir sonraki bakım km'sini tahmin et (ML ile)
export const predictNextMaintenanceKm = async (vehicleId, maintenanceType) => {
  try {
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const currentKm = await getCurrentKm(vehicleId);
    const avgDailyKm = await calculateAverageDailyKm(vehicleId);

    const relevantRecords = maintenanceRecords
      .filter(r => r.type === maintenanceType)
      .sort((a, b) => a.km - b.km);

    const interval = MAINTENANCE_INTERVALS[maintenanceType] || 10000;

    if (relevantRecords.length === 0) {
      return currentKm + interval;
    }

    // ML tahmin modeli kullan
    const predictedDate = predictMaintenanceDate(relevantRecords, interval, currentKm, avgDailyKm || 50);
    const daysUntil = differenceInDays(predictedDate, new Date());
    const predictedKm = currentKm + (daysUntil * (avgDailyKm || 50));

    return Math.max(currentKm + interval * 0.5, predictedKm);
  } catch (error) {
    console.error('Error predicting next maintenance km:', error);
    return 0;
  }
};

// Bir sonraki bakım tarihini tahmin et
export const predictNextMaintenanceDate = async (vehicleId, maintenanceType) => {
  try {
    const averageDailyKm = await calculateAverageDailyKm(vehicleId);
    if (averageDailyKm === 0) return null;

    const nextMaintenanceKm = await predictNextMaintenanceKm(vehicleId, maintenanceType);
    const currentKm = await getCurrentKm(vehicleId);
    const remainingKm = nextMaintenanceKm - currentKm;
    const daysUntilMaintenance = remainingKm / averageDailyKm;

    return addDays(new Date(), daysUntilMaintenance);
  } catch (error) {
    console.error('Error predicting next maintenance date:', error);
    return null;
  }
};

// Gelişmiş Yakıt Tüketim Trendi Analizi
export const analyzeFuelConsumptionTrend = async (vehicleId) => {
  try {
    const fuelRecords = await getFuelRecords(vehicleId);
    if (fuelRecords.length < 5) return null;

    const sortedRecords = fuelRecords
      .sort((a, b) => new Date(a.date) - new Date(b.date))
      .slice(-10); // Son 10 kayıt

    const consumptions = [];
    for (let i = 1; i < sortedRecords.length; i++) {
      const kmDiff = sortedRecords[i].km - sortedRecords[i - 1].km;
      const liters = sortedRecords[i].liters;
      if (kmDiff > 0) {
        const consumption = (liters / kmDiff) * 100; // L/100km
        consumptions.push(consumption);
      }
    }

    if (consumptions.length < 2) return null;

    // Trend analizi - basit lineer regresyon
    const recent = consumptions.slice(-5);
    const older = consumptions.slice(0, -5);

    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const olderAvg = older.length > 0 
      ? older.reduce((a, b) => a + b, 0) / older.length 
      : recentAvg;

    const changePercent = ((recentAvg - olderAvg) / olderAvg) * 100;
    const trend = recentAvg > olderAvg ? 'increasing' : 'decreasing';

    // Anomali tespiti
    const stdDev = Math.sqrt(
      recent.reduce((sum, val) => sum + Math.pow(val - recentAvg, 2), 0) / recent.length
    );
    const isAnomaly = stdDev > recentAvg * 0.2; // %20'den fazla sapma varsa anomali

    return {
      currentConsumption: recentAvg,
      previousConsumption: olderAvg,
      changePercent,
      isIncreasing: changePercent > 10,
      trend,
      isAnomaly,
      recommendation: changePercent > 15 
        ? 'Yakıt tüketiminde önemli artış var. Motor bakımı önerilir.'
        : changePercent < -10
        ? 'Yakıt tüketimi iyileşti. Mevcut bakım rutininizi sürdürün.'
        : 'Yakıt tüketimi normal seviyede.',
    };
  } catch (error) {
    console.error('Error analyzing fuel consumption trend:', error);
    return null;
  }
};

// Gelişmiş Bakım Alarmları - Daha detaylı ve akıllı
export const generateMaintenanceAlerts = async (vehicleId) => {
  try {
    const alerts = [];
    const currentKm = await getCurrentKm(vehicleId);
    const avgDailyKm = await calculateAverageDailyKm(vehicleId);

    // Yağ değişimi kontrolü
    const kmSinceOilChange = await getKmSinceLastMaintenance(vehicleId, 'OIL_CHANGE');
    const oilChangeInterval = MAINTENANCE_INTERVALS.OIL_CHANGE;
    
    if (kmSinceOilChange >= oilChangeInterval) {
      alerts.push({
        type: 'OIL_CHANGE',
        message: `Yağ değişimi gerekli! Son değişimden bu yana ${Math.round(kmSinceOilChange)} km geçti.`,
        priority: 'high',
        predictedKm: currentKm,
        predictedDate: await predictNextMaintenanceDate(vehicleId, 'OIL_CHANGE'),
        estimatedCost: 500, // Tahmini maliyet
      });
    } else if (kmSinceOilChange >= oilChangeInterval * 0.8) {
      const remainingKm = oilChangeInterval - kmSinceOilChange;
      const daysUntil = avgDailyKm > 0 ? remainingKm / avgDailyKm : null;
      alerts.push({
        type: 'OIL_CHANGE',
        message: `Yağ değişimi yaklaşıyor. ${Math.round(remainingKm)} km sonra gerekli.`,
        priority: 'medium',
        predictedKm: currentKm + remainingKm,
        predictedDate: daysUntil ? addDays(new Date(), daysUntil) : null,
        estimatedCost: 500,
      });
    }

    // Yakıt tüketim analizi
    const fuelTrend = await analyzeFuelConsumptionTrend(vehicleId);
    if (fuelTrend && fuelTrend.isIncreasing) {
      alerts.push({
        type: 'FUEL_CONSUMPTION',
        message: fuelTrend.recommendation || `Yakıt tüketimi %${Math.round(fuelTrend.changePercent)} arttı.`,
        priority: fuelTrend.changePercent > 20 ? 'high' : 'medium',
        predictedKm: currentKm,
        trend: fuelTrend,
      });
    }

    // Balata kontrolü
    const kmSinceBrakePad = await getKmSinceLastMaintenance(vehicleId, 'BRAKE_PAD');
    if (kmSinceBrakePad >= MAINTENANCE_INTERVALS.BRAKE_PAD) {
      alerts.push({
        type: 'BRAKE_PAD',
        message: `Balata değişimi gerekli! Son değişimden bu yana ${Math.round(kmSinceBrakePad)} km geçti.`,
        priority: 'high',
        predictedKm: currentKm,
        estimatedCost: 1500,
      });
    }

    // Triger seti kontrolü
    const kmSinceTimingBelt = await getKmSinceLastMaintenance(vehicleId, 'TIMING_BELT');
    if (kmSinceTimingBelt >= MAINTENANCE_INTERVALS.TIMING_BELT) {
      alerts.push({
        type: 'TIMING_BELT',
        message: `Triger seti değişimi gerekli! Son değişimden bu yana ${Math.round(kmSinceTimingBelt)} km geçti.`,
        priority: 'high',
        predictedKm: currentKm,
        estimatedCost: 3000,
      });
    }

    // Akü kontrolü (yıl bazlı)
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const batteryRecords = maintenanceRecords
      .filter(r => r.type === 'BATTERY')
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    
    if (batteryRecords.length > 0) {
      const lastBattery = batteryRecords[0];
      const yearsSince = differenceInDays(new Date(), new Date(lastBattery.date)) / 365;
      if (yearsSince >= MAINTENANCE_INTERVALS.BATTERY_YEARS) {
        alerts.push({
          type: 'BATTERY',
          message: `Akü değişimi gerekli! Son değişimden bu yana ${yearsSince.toFixed(1)} yıl geçti.`,
          priority: 'high',
          estimatedCost: 2000,
        });
      }
    }

    return alerts.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  } catch (error) {
    console.error('Error generating maintenance alerts:', error);
    return [];
  }
};

// Gelişmiş Araç Sağlık Puanı Hesaplama (Çok Faktörlü)
export const calculateVehicleHealthScore = async (vehicleId) => {
  try {
    let score = 100;
    const currentKm = await getCurrentKm(vehicleId);
    const expenses = await getExpenses(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);

    // 1. Bakım Gecikmeleri (0-30 puan) - Bakım yapıldığında puan artar
    const maintenanceScore = await calculateMaintenanceScore(vehicleId);
    score -= (30 - maintenanceScore);

    // 2. Yakıt Tüketim Trendi (0-20 puan)
    const fuelTrend = await analyzeFuelConsumptionTrend(vehicleId);
    if (fuelTrend) {
      if (fuelTrend.isIncreasing) {
        score -= Math.min(20, fuelTrend.changePercent * 0.5);
      } else if (fuelTrend.changePercent < -5) {
        score += 5; // İyileşme bonusu
      }
    }

    // 3. Masraf Analizi (0-15 puan) - Bakım masrafları hariç
    const expenseScore = calculateExpenseScore(expenses, currentKm);
    score -= expenseScore;

    // 4. Bakım Düzenliliği (0-15 puan) - Son bakımlar bonus verir
    const regularityScore = calculateMaintenanceRegularity(maintenanceRecords);
    score -= (15 - regularityScore);

    // 5. Araç Yaşı ve Kilometre (0-10 puan)
    const ageScore = calculateAgeScore(expenses, currentKm);
    score -= ageScore;

    // 6. Yakıt Kalitesi (0-10 puan)
    const fuelQualityScore = calculateFuelQualityScore(fuelRecords);
    score -= fuelQualityScore;

    // 7. Bakım Bonusu - Son 30 gün içinde bakım yapıldıysa ekstra bonus
    const recentMaintenance = maintenanceRecords.filter(r => {
      const daysSince = differenceInDays(new Date(), new Date(r.date));
      return daysSince <= 30;
    });
    if (recentMaintenance.length > 0) {
      score += Math.min(5, recentMaintenance.length * 2); // Her bakım için +2 puan, max +5
    }

    return Math.max(0, Math.min(100, Math.round(score)));
  } catch (error) {
    console.error('Error calculating vehicle health score:', error);
    return 50;
  }
};

// Bakım skoru hesaplama
const calculateMaintenanceScore = async (vehicleId) => {
  let score = 30;
  const maintenanceRecords = await getMaintenanceRecords(vehicleId);
  const kmSinceOilChange = await getKmSinceLastMaintenance(vehicleId, 'OIL_CHANGE');
  const oilChangeInterval = MAINTENANCE_INTERVALS.OIL_CHANGE;

  // Son 30 gün içinde bakım yapıldıysa bonus ver
  const recentMaintenance = maintenanceRecords.filter(r => {
    const daysSince = differenceInDays(new Date(), new Date(r.date));
    return daysSince <= 30;
  });
  
  if (recentMaintenance.length > 0) {
    // Son bakım yapıldığında bonus ver (her bakım için +3 puan, max +10)
    score += Math.min(10, recentMaintenance.length * 3);
  }

  // Bakım gecikmeleri kontrolü
  if (kmSinceOilChange > oilChangeInterval) {
    const overdue = kmSinceOilChange - oilChangeInterval;
    score -= Math.min(20, (overdue / 1000) * 2);
  } else if (kmSinceOilChange < oilChangeInterval * 0.5) {
    score += 5; // Erken bakım bonusu
  }

  return Math.max(0, Math.min(30, score));
};

// Masraf skoru hesaplama
const calculateExpenseScore = (expenses, currentKm) => {
  if (expenses.length === 0 || currentKm === 0) return 0;

  // Bakım masraflarını çıkar - bakım yapmak iyi bir şey, puanı düşürmemeli
  const nonMaintenanceExpenses = expenses.filter(e => 
    e.category !== 'MAINTENANCE' && e.category !== 'REPAIR'
  );
  
  const totalExpenses = nonMaintenanceExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const expensePerKm = totalExpenses / currentKm;

  // Normal aralık: 0.5-2 TL/km (sadece bakım dışı masraflar)
  if (expensePerKm > 3) return 15; // Çok yüksek
  if (expensePerKm > 2) return 10; // Yüksek
  if (expensePerKm > 1.5) return 5; // Orta
  return 0; // Normal
};

// Bakım düzenliliği skoru
const calculateMaintenanceRegularity = (maintenanceRecords) => {
  if (maintenanceRecords.length < 2) {
    // Tek bakım kaydı varsa, son bakımın yakınlığına göre puan ver
    if (maintenanceRecords.length === 1) {
      const daysSince = differenceInDays(new Date(), new Date(maintenanceRecords[0].date));
      if (daysSince <= 30) return 12; // Son 30 gün içinde bakım yapıldı
      if (daysSince <= 90) return 10; // Son 3 ay içinde
      return 8; // Daha eski
    }
    return 10;
  }

  const sorted = maintenanceRecords.sort((a, b) => new Date(a.date) - new Date(b.date));
  const intervals = [];
  
  for (let i = 1; i < sorted.length; i++) {
    const days = differenceInDays(new Date(sorted[i].date), new Date(sorted[i - 1].date));
    intervals.push(days);
  }

  if (intervals.length === 0) return 10;

  // Son bakımın yakınlığına göre bonus ver
  const lastMaintenance = sorted[sorted.length - 1];
  const daysSinceLast = differenceInDays(new Date(), new Date(lastMaintenance.date));
  let bonus = 0;
  if (daysSinceLast <= 30) bonus = 3; // Son 30 gün içinde bakım yapıldıysa bonus
  else if (daysSinceLast <= 90) bonus = 1; // Son 3 ay içinde

  // Standart sapma hesapla - düzenli bakım = düşük sapma
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const variance = intervals.reduce((sum, val) => sum + Math.pow(val - avg, 2), 0) / intervals.length;
  const stdDev = Math.sqrt(variance);
  const coefficient = stdDev / avg; // Varyasyon katsayısı

  // Düşük varyasyon = yüksek skor
  let baseScore = 0;
  if (coefficient < 0.2) baseScore = 15; // Çok düzenli
  else if (coefficient < 0.4) baseScore = 12; // Düzenli
  else if (coefficient < 0.6) baseScore = 8; // Orta
  else baseScore = 5; // Düzensiz

  return Math.min(15, baseScore + bonus);
};

// Araç yaşı skoru
const calculateAgeScore = (expenses, currentKm) => {
  if (expenses.length === 0) return 0;

  const oldestExpense = expenses.reduce((oldest, e) => {
    return new Date(e.date) < new Date(oldest.date) ? e : oldest;
  }, expenses[0]);

  const vehicleAge = differenceInDays(new Date(), new Date(oldestExpense.date)) / 365;
  const kmPerYear = currentKm / Math.max(1, vehicleAge);

  // Yüksek km/yıl = daha fazla aşınma
  if (kmPerYear > 30000) return 10;
  if (kmPerYear > 20000) return 7;
  if (kmPerYear > 15000) return 4;
  return 2;
};

// Yakıt kalitesi skoru
const calculateFuelQualityScore = (fuelRecords) => {
  if (fuelRecords.length < 3) return 0;

  // Fiyat değişkenliği analizi
  const prices = fuelRecords.map(r => r.pricePerLiter || 0).filter(p => p > 0);
  if (prices.length < 3) return 0;

  const avgPrice = prices.reduce((a, b) => a + b, 0) / prices.length;
  const variance = prices.reduce((sum, val) => sum + Math.pow(val - avgPrice, 2), 0) / prices.length;
  const stdDev = Math.sqrt(variance);

  // Yüksek fiyat değişkenliği = düşük kalite istasyonları
  if (stdDev > avgPrice * 0.3) return 10;
  if (stdDev > avgPrice * 0.2) return 7;
  if (stdDev > avgPrice * 0.1) return 4;
  return 2;
};

// Masraf Analizi ve Öneriler
export const analyzeExpensePatterns = async (vehicleId) => {
  try {
    const expenses = await getExpenses(vehicleId);
    if (expenses.length < 3) return null;

    const now = new Date();
    const thisMonth = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate.getMonth() === now.getMonth() &&
             expenseDate.getFullYear() === now.getFullYear();
    });

    const lastMonth = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      const lastMonthDate = subMonths(now, 1);
      return expenseDate.getMonth() === lastMonthDate.getMonth() &&
             expenseDate.getFullYear() === lastMonthDate.getFullYear();
    });

    const thisMonthTotal = thisMonth.reduce((sum, e) => sum + (e.amount || 0), 0);
    const lastMonthTotal = lastMonth.reduce((sum, e) => sum + (e.amount || 0), 0);

    // Kategori bazlı analiz
    const categoryTotals = {};
    expenses.forEach(expense => {
      const category = expense.category || 'OTHER';
      if (!categoryTotals[category]) {
        categoryTotals[category] = { total: 0, count: 0, avg: 0 };
      }
      categoryTotals[category].total += expense.amount || 0;
      categoryTotals[category].count += 1;
    });

    Object.keys(categoryTotals).forEach(cat => {
      categoryTotals[cat].avg = categoryTotals[cat].total / categoryTotals[cat].count;
    });

    // En pahalı kategori
    const mostExpensiveCategory = Object.keys(categoryTotals).reduce((a, b) =>
      categoryTotals[a].total > categoryTotals[b].total ? a : b
    );

    // Öneriler
    const recommendations = [];
    if (thisMonthTotal > lastMonthTotal * 1.2) {
      recommendations.push({
        type: 'warning',
        message: `Bu ay masraflarınız geçen aya göre %${Math.round(((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100)} arttı.`,
      });
    }

    if (categoryTotals[mostExpensiveCategory].total > thisMonthTotal * 0.4) {
      recommendations.push({
        type: 'info',
        message: `${mostExpensiveCategory} kategorisi toplam masrafınızın büyük bir kısmını oluşturuyor. Alternatif servisler araştırabilirsiniz.`,
      });
    }

    return {
      thisMonthTotal,
      lastMonthTotal,
      change: thisMonthTotal - lastMonthTotal,
      changePercent: lastMonthTotal > 0 ? ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100 : 0,
      categoryTotals,
      mostExpensiveCategory,
      recommendations,
    };
  } catch (error) {
    console.error('Error analyzing expense patterns:', error);
    return null;
  }
};

// Arıza Tahmin Algoritması
export const predictPotentialFailures = async (vehicleId) => {
  try {
    const predictions = [];
    const currentKm = await getCurrentKm(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const fuelTrend = await analyzeFuelConsumptionTrend(vehicleId);

    // Motor arızası riski
    const kmSinceOilChange = await getKmSinceLastMaintenance(vehicleId, 'OIL_CHANGE');
    if (kmSinceOilChange > MAINTENANCE_INTERVALS.OIL_CHANGE * 1.5) {
      predictions.push({
        component: 'Motor',
        risk: 'high',
        reason: 'Yağ değişimi çok gecikmiş. Motor aşınması riski yüksek.',
        estimatedCost: 5000,
        urgency: 'immediate',
      });
    }

    // Fren sistemi riski
    const kmSinceBrakePad = await getKmSinceLastMaintenance(vehicleId, 'BRAKE_PAD');
    if (kmSinceBrakePad > MAINTENANCE_INTERVALS.BRAKE_PAD * 1.2) {
      predictions.push({
        component: 'Fren Sistemi',
        risk: 'high',
        reason: 'Balata değişimi gecikmiş. Fren performansı düşebilir.',
        estimatedCost: 2000,
        urgency: 'high',
      });
    }

    // Yakıt sistemi riski
    if (fuelTrend && fuelTrend.isAnomaly) {
      predictions.push({
        component: 'Yakıt Sistemi',
        risk: 'medium',
        reason: 'Yakıt tüketiminde anormal değişiklikler tespit edildi.',
        estimatedCost: 1500,
        urgency: 'medium',
      });
    }

    return predictions;
  } catch (error) {
    console.error('Error predicting potential failures:', error);
    return [];
  }
};

// Hatırlatıcı Sistemi - Bakım Hatırlatıcıları
export const getMaintenanceReminders = async (vehicleId) => {
  try {
    const reminders = [];
    const currentKm = await getCurrentKm(vehicleId);
    const avgDailyKm = await calculateAverageDailyKm(vehicleId);

    const maintenanceTypes = ['OIL_CHANGE', 'FILTER', 'BRAKE_PAD', 'SPARK_PLUG', 'TIMING_BELT'];
    
    for (const type of maintenanceTypes) {
      const kmSince = await getKmSinceLastMaintenance(vehicleId, type);
      const interval = MAINTENANCE_INTERVALS[type] || 10000;
      const remainingKm = interval - kmSince;
      const daysUntil = avgDailyKm > 0 ? remainingKm / avgDailyKm : null;

      if (remainingKm <= 0) {
        reminders.push({
          type,
          message: `${getMaintenanceLabel(type)} değişimi gerekli!`,
          priority: 'high',
          daysUntil: 0,
          kmRemaining: 0,
        });
      } else if (remainingKm <= interval * 0.2) {
        reminders.push({
          type,
          message: `${getMaintenanceLabel(type)} değişimi yaklaşıyor.`,
          priority: 'medium',
          daysUntil: daysUntil ? Math.round(daysUntil) : null,
          kmRemaining: Math.round(remainingKm),
        });
      } else if (remainingKm <= interval * 0.5 && daysUntil && daysUntil <= 30) {
        reminders.push({
          type,
          message: `${getMaintenanceLabel(type)} değişimi için hazırlık yapabilirsiniz.`,
          priority: 'low',
          daysUntil: Math.round(daysUntil),
          kmRemaining: Math.round(remainingKm),
        });
      }
    }

    return reminders.sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
  } catch (error) {
    console.error('Error getting maintenance reminders:', error);
    return [];
  }
};

const getMaintenanceLabel = (type) => {
  const labels = {
    OIL_CHANGE: 'Yağ',
    FILTER: 'Filtre',
    BRAKE_PAD: 'Balata',
    SPARK_PLUG: 'Buji',
    TIMING_BELT: 'Triger Seti',
  };
  return labels[type] || type;
};

// Optimize Bakım Zamanı Önerisi
export const getOptimalMaintenanceTime = async (vehicleId) => {
  try {
    const reminders = await getMaintenanceReminders(vehicleId);
    const highPriority = reminders.filter(r => r.priority === 'high');
    const mediumPriority = reminders.filter(r => r.priority === 'medium');

    if (highPriority.length > 0) {
      return {
        recommendation: 'Acil bakım gerekli. En kısa sürede servise götürün.',
        urgency: 'high',
        items: highPriority.map(r => r.type),
      };
    }

    if (mediumPriority.length > 0) {
      const upcoming = mediumPriority.sort((a, b) => (a.daysUntil || 999) - (b.daysUntil || 999))[0];
      return {
        recommendation: `Önümüzdeki ${upcoming.daysUntil} gün içinde bakım yaptırmanız önerilir.`,
        urgency: 'medium',
        items: mediumPriority.map(r => r.type),
        suggestedDate: upcoming.daysUntil ? addDays(new Date(), upcoming.daysUntil) : null,
      };
    }

    return {
      recommendation: 'Araç bakım durumu iyi. Rutin kontrolleri sürdürün.',
      urgency: 'low',
      items: [],
    };
  } catch (error) {
    console.error('Error getting optimal maintenance time:', error);
    return null;
  }
};

// AI Destekli Kategori ve Fiyat Tahmini
export const predictExpenseCategoryAndPrice = async (vehicleId, description, km) => {
  try {
    const expenses = await getExpenses(vehicleId);
    const repairShares = await getRepairShares();
    const userProfile = await getUserProfile();
    const userCity = userProfile?.city || null;

    // Açıklamadan anahtar kelimeleri çıkar
    const descriptionLower = (description || '').toLowerCase();
    
    // Kategori tahmini - anahtar kelimelere göre
    const categoryKeywords = {
      MAINTENANCE: ['yağ', 'bakım', 'filtre', 'motor', 'servis', 'periyodik'],
      REPAIR: ['tamir', 'onarım', 'arıza', 'bozuk', 'kırık', 'değişim'],
      TIRE: ['lastik', 'tekerlek', 'jant', 'balans', 'rot'],
      FUEL: ['yakıt', 'benzin', 'dizel', 'lpg', 'depo'],
      TAX: ['vergi', 'mtv', 'trafik', 'sigorta'],
      ACCESSORY: ['aksesuar', 'parça', 'ekipman'],
      INSURANCE: ['sigorta', 'kasko', 'trafik sigortası'],
    };

    let predictedCategory = 'OTHER';
    let maxMatches = 0;

    Object.keys(categoryKeywords).forEach(cat => {
      const matches = categoryKeywords[cat].filter(keyword => 
        descriptionLower.includes(keyword)
      ).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        predictedCategory = cat;
      }
    });

    // RepairShare verilerinden fiyat önerisi
    let repairSharePrices = [];
    let cityBasedPrices = [];
    
    if (repairShares.length > 0) {
      // Açıklamadan parça/hizmet adını çıkarmaya çalış
      const partKeywords = descriptionLower.split(' ').filter(word => word.length > 3);
      
      // Benzer parça/hizmet adlarını bul
      const matchingShares = repairShares.filter(share => {
        const sharePartName = (share.partName || '').toLowerCase();
        const shareServiceName = (share.serviceName || '').toLowerCase();
        const shareDescription = (share.description || '').toLowerCase();
        
        // Parça adı, servis adı veya açıklamada eşleşme var mı?
        return partKeywords.some(keyword => 
          sharePartName.includes(keyword) || 
          shareServiceName.includes(keyword) ||
          shareDescription.includes(keyword)
        ) || 
        // Veya açıklamada paylaşılan parça/hizmet adı geçiyor mu?
        partKeywords.some(keyword => 
          sharePartName.includes(keyword) || 
          shareServiceName.includes(keyword)
        );
      });

      if (matchingShares.length > 0) {
        repairSharePrices = matchingShares.map(s => s.price);
        
        // Kullanıcının şehri varsa, şehir bazlı fiyatları da al
        if (userCity) {
          const cityShares = matchingShares.filter(s => s.city === userCity);
          if (cityShares.length > 0) {
            cityBasedPrices = cityShares.map(s => s.price);
          }
        }
      }
    }

    // Fiyat tahmini - önce RepairShare verilerini kullan, sonra kendi verilerini
    let predictedPrice = null;
    let priceSource = 'personal'; // 'repairShare', 'cityBased', 'personal'

    // Şehir bazlı RepairShare fiyatları varsa öncelik ver
    if (cityBasedPrices.length > 0) {
      const avg = cityBasedPrices.reduce((sum, p) => sum + p, 0) / cityBasedPrices.length;
      const sorted = [...cityBasedPrices].sort((a, b) => a - b);
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      
      predictedPrice = {
        average: Math.round(avg),
        recentAverage: Math.round(avg),
        min: Math.round(min),
        max: Math.round(max),
        suggested: Math.round(avg),
        source: 'cityBased',
        city: userCity,
        shareCount: cityBasedPrices.length,
      };
      priceSource = 'cityBased';
    }
    // RepairShare fiyatları varsa kullan
    else if (repairSharePrices.length > 0) {
      const avg = repairSharePrices.reduce((sum, p) => sum + p, 0) / repairSharePrices.length;
      const sorted = [...repairSharePrices].sort((a, b) => a - b);
      const min = sorted[0];
      const max = sorted[sorted.length - 1];
      
      predictedPrice = {
        average: Math.round(avg),
        recentAverage: Math.round(avg),
        min: Math.round(min),
        max: Math.round(max),
        suggested: Math.round(avg),
        source: 'repairShare',
        shareCount: repairSharePrices.length,
      };
      priceSource = 'repairShare';
    }
    // Kendi geçmiş verilerini kullan
    else if (expenses.length > 0) {
      const categoryExpenses = expenses.filter(e => e.category === predictedCategory);
      
      if (categoryExpenses.length > 0) {
        // Ortalama fiyat
        const avgPrice = categoryExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) / categoryExpenses.length;
        
        // Son 5 kaydın ortalaması (daha güncel)
        const recentExpenses = categoryExpenses
          .sort((a, b) => new Date(b.date) - new Date(a.date))
          .slice(0, 5);
        const recentAvg = recentExpenses.reduce((sum, e) => sum + (e.amount || 0), 0) / recentExpenses.length;
        
        // En yüksek ve en düşük
        const prices = categoryExpenses.map(e => e.amount || 0);
        const minPrice = Math.min(...prices);
        const maxPrice = Math.max(...prices);

        predictedPrice = {
          average: Math.round(avgPrice),
          recentAverage: Math.round(recentAvg),
          min: Math.round(minPrice),
          max: Math.round(maxPrice),
          suggested: Math.round(recentAvg),
          source: 'personal',
        };
      } else {
        // Kategori için veri yoksa, genel ortalamayı kullan
        const allAvg = expenses.reduce((sum, e) => sum + (e.amount || 0), 0) / expenses.length;
        predictedPrice = {
          average: Math.round(allAvg),
          recentAverage: Math.round(allAvg),
          min: Math.round(allAvg * 0.5),
          max: Math.round(allAvg * 2),
          suggested: Math.round(allAvg),
          source: 'personal',
        };
      }
    }

    // KM bazlı öneri (bakım için)
    let kmBasedSuggestion = null;
    if (km && predictedCategory === 'MAINTENANCE') {
      const currentKm = await getCurrentKm(vehicleId);
      const kmSinceLastMaintenance = await getKmSinceLastMaintenance(vehicleId, 'OIL_CHANGE');
      
      if (kmSinceLastMaintenance > 8000) {
        kmBasedSuggestion = {
          message: 'Son bakımdan bu yana 8000+ km geçmiş. Yağ değişimi önerilir.',
          priority: 'high',
        };
      }
    }

    // RepairShare verilerinden şehir bazlı bilgi ekle
    let cityInfo = null;
    if (repairShares.length > 0 && userCity) {
      const cityShares = repairShares.filter(s => s.city === userCity);
      if (cityShares.length > 0) {
        const avgCityPrice = cityShares.reduce((sum, s) => sum + s.price, 0) / cityShares.length;
        cityInfo = {
          city: userCity,
          averagePrice: Math.round(avgCityPrice),
          shareCount: cityShares.length,
        };
      }
    }

    return {
      category: predictedCategory,
      price: predictedPrice,
      confidence: maxMatches > 0 ? Math.min(maxMatches / 3, 1) : 0.3,
      kmBasedSuggestion,
      priceSource, // 'repairShare', 'cityBased', 'personal'
      cityInfo,
      repairShareMatch: repairSharePrices.length > 0,
    };
  } catch (error) {
    console.error('Error predicting expense category and price:', error);
    return null;
  }
};

// Zaman Serisi Analizi - Aylık, Yıllık Trendler
export const analyzeTimeSeries = async (vehicleId, period = 'monthly') => {
  try {
    const expenses = await getExpenses(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);

    if (expenses.length === 0 && fuelRecords.length === 0) return null;

    const now = new Date();
    const timeSeries = {
      expenses: [],
      fuel: [],
      maintenance: [],
      period,
    };

    if (period === 'monthly') {
      // Son 12 ay
      for (let i = 11; i >= 0; i--) {
        const monthDate = subMonths(now, i);
        const monthStart = startOfMonth(monthDate);
        const monthEnd = endOfMonth(monthDate);

        const monthExpenses = expenses.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= monthStart && expenseDate <= monthEnd;
        });
        const monthTotal = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

        const monthFuel = fuelRecords.filter(f => {
          const fuelDate = new Date(f.date);
          return fuelDate >= monthStart && fuelDate <= monthEnd;
        });
        const monthFuelTotal = monthFuel.reduce((sum, f) => sum + (f.totalPrice || 0), 0);

        const monthMaintenance = maintenanceRecords.filter(m => {
          const maintDate = new Date(m.date);
          return maintDate >= monthStart && maintDate <= monthEnd;
        });

        timeSeries.expenses.push({
          date: format(monthDate, 'MMM yyyy'),
          value: monthTotal,
          count: monthExpenses.length,
        });

        timeSeries.fuel.push({
          date: format(monthDate, 'MMM yyyy'),
          value: monthFuelTotal,
          count: monthFuel.length,
        });

        timeSeries.maintenance.push({
          date: format(monthDate, 'MMM yyyy'),
          count: monthMaintenance.length,
        });
      }
    } else if (period === 'yearly') {
      // Son 5 yıl
      for (let i = 4; i >= 0; i--) {
        const yearDate = subYears(now, i);
        const yearStart = startOfYear(yearDate);
        const yearEnd = endOfYear(yearDate);

        const yearExpenses = expenses.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= yearStart && expenseDate <= yearEnd;
        });
        const yearTotal = yearExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

        const yearFuel = fuelRecords.filter(f => {
          const fuelDate = new Date(f.date);
          return fuelDate >= yearStart && fuelDate <= yearEnd;
        });
        const yearFuelTotal = yearFuel.reduce((sum, f) => sum + (f.totalPrice || 0), 0);

        timeSeries.expenses.push({
          date: format(yearDate, 'yyyy'),
          value: yearTotal,
          count: yearExpenses.length,
        });

        timeSeries.fuel.push({
          date: format(yearDate, 'yyyy'),
          value: yearFuelTotal,
          count: yearFuel.length,
        });
      }
    }

    return timeSeries;
  } catch (error) {
    console.error('Error analyzing time series:', error);
    return null;
  }
};

// Korelasyon Analizi - Masraflar ve Yakıt Tüketimi
export const analyzeCorrelations = async (vehicleId) => {
  try {
    const expenses = await getExpenses(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const currentKm = await getCurrentKm(vehicleId);

    if (expenses.length < 5 || fuelRecords.length < 5) return null;

    // 1. Masraflar ve Yakıt Tüketimi Korelasyonu
    const monthlyData = [];
    const now = new Date();
    
    for (let i = 11; i >= 0; i--) {
      const monthDate = subMonths(now, i);
      const monthStart = startOfMonth(monthDate);
      const monthEnd = endOfMonth(monthDate);

      const monthExpenses = expenses.filter(e => {
        const expenseDate = new Date(e.date);
        return expenseDate >= monthStart && expenseDate <= monthEnd;
      });
      const expenseTotal = monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

      const monthFuel = fuelRecords.filter(f => {
        const fuelDate = new Date(f.date);
        return fuelDate >= monthStart && fuelDate <= monthEnd;
      });
      
      let avgConsumption = 0;
      if (monthFuel.length >= 2) {
        const sorted = monthFuel.sort((a, b) => new Date(a.date) - new Date(b.date));
        let totalConsumption = 0;
        let count = 0;
        for (let j = 1; j < sorted.length; j++) {
          const kmDiff = sorted[j].km - sorted[j - 1].km;
          const liters = sorted[j].liters;
          if (kmDiff > 0) {
            totalConsumption += (liters / kmDiff) * 100;
            count++;
          }
        }
        avgConsumption = count > 0 ? totalConsumption / count : 0;
      }

      monthlyData.push({
        expense: expenseTotal,
        consumption: avgConsumption,
      });
    }

    // Pearson korelasyon katsayısı hesaplama
    const calculateCorrelation = (x, y) => {
      const n = x.length;
      if (n === 0) return 0;

      const sumX = x.reduce((a, b) => a + b, 0);
      const sumY = y.reduce((a, b) => a + b, 0);
      const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
      const sumX2 = x.reduce((sum, val) => sum + val * val, 0);
      const sumY2 = y.reduce((sum, val) => sum + val * val, 0);

      const numerator = n * sumXY - sumX * sumY;
      const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

      return denominator === 0 ? 0 : numerator / denominator;
    };

    const expenseValues = monthlyData.map(d => d.expense);
    const consumptionValues = monthlyData.map(d => d.consumption).filter(c => c > 0);
    const expenseValuesFiltered = expenseValues.slice(0, consumptionValues.length);

    const expenseFuelCorrelation = calculateCorrelation(expenseValuesFiltered, consumptionValues);

    // 2. Bakım Sıklığı ve Araç Sağlığı Korelasyonu
    const maintenanceFrequency = maintenanceRecords.length / Math.max(1, currentKm / 10000);
    const healthScore = await calculateVehicleHealthScore(vehicleId);
    const maintenanceHealthCorrelation = Math.min(1, maintenanceFrequency / 2); // Basitleştirilmiş

    // 3. Kilometre Başına Masraf
    const expensePerKm = currentKm > 0 
      ? expenses.reduce((sum, e) => sum + (e.amount || 0), 0) / currentKm 
      : 0;

    // 4. Yıllık Bakım Maliyeti
    const nowYear = new Date();
    const yearStart = startOfYear(nowYear);
    const yearEnd = endOfYear(nowYear);
    const yearlyMaintenance = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate >= yearStart && expenseDate <= yearEnd && 
             (e.category === 'MAINTENANCE' || e.category === 'REPAIR');
    });
    const yearlyMaintenanceCost = yearlyMaintenance.reduce((sum, e) => sum + (e.amount || 0), 0);

    return {
      expenseFuelCorrelation: Math.round(expenseFuelCorrelation * 100) / 100,
      maintenanceHealthCorrelation: Math.round(maintenanceHealthCorrelation * 100) / 100,
      expensePerKm: Math.round(expensePerKm * 100) / 100,
      yearlyMaintenanceCost: Math.round(yearlyMaintenanceCost),
      insights: {
        expenseFuel: expenseFuelCorrelation > 0.5 
          ? 'Masraflar ve yakıt tüketimi arasında güçlü bir ilişki var. Yakıt tüketimi arttıkça masraflar da artıyor olabilir.'
          : expenseFuelCorrelation < -0.5
          ? 'Masraflar ve yakıt tüketimi arasında ters bir ilişki var.'
          : 'Masraflar ve yakıt tüketimi arasında zayıf bir ilişki var.',
        maintenance: maintenanceFrequency > 1
          ? 'Bakım sıklığınız iyi. Düzenli bakım araç sağlığınızı koruyor.'
          : 'Bakım sıklığınızı artırmanız önerilir.',
      },
    };
  } catch (error) {
    console.error('Error analyzing correlations:', error);
    return null;
  }
};

// Derinlemesine Metrikler
export const calculateAdvancedMetrics = async (vehicleId) => {
  try {
    const expenses = await getExpenses(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const currentKm = await getCurrentKm(vehicleId);

    if (expenses.length === 0 || fuelRecords.length === 0) return null;

    // Kilometre başına yakıt tüketimi
    let totalFuel = 0;
    let totalKm = 0;
    const sortedFuel = fuelRecords.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    for (let i = 1; i < sortedFuel.length; i++) {
      const kmDiff = sortedFuel[i].km - sortedFuel[i - 1].km;
      const liters = sortedFuel[i].liters;
      if (kmDiff > 0) {
        totalFuel += liters;
        totalKm += kmDiff;
      }
    }
    const avgConsumptionPerKm = totalKm > 0 ? (totalFuel / totalKm) * 100 : 0; // L/100km

    // Yıllık bakım maliyeti
    const now = new Date();
    const yearStart = startOfYear(now);
    const yearEnd = endOfYear(now);
    const yearlyExpenses = expenses.filter(e => {
      const expenseDate = new Date(e.date);
      return expenseDate >= yearStart && expenseDate <= yearEnd;
    });
    const yearlyCost = yearlyExpenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    // Ortalama bakım aralığı
    const sortedMaintenance = maintenanceRecords.sort((a, b) => a.km - b.km);
    let avgMaintenanceInterval = 0;
    if (sortedMaintenance.length >= 2) {
      const intervals = [];
      for (let i = 1; i < sortedMaintenance.length; i++) {
        intervals.push(sortedMaintenance[i].km - sortedMaintenance[i - 1].km);
      }
      avgMaintenanceInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    }

    // En pahalı kategori
    const categoryTotals = {};
    expenses.forEach(e => {
      const cat = e.category || 'OTHER';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + (e.amount || 0);
    });
    const mostExpensiveCategory = Object.keys(categoryTotals).reduce((a, b) =>
      categoryTotals[a] > categoryTotals[b] ? a : b
    );

    // Toplam masraf
    const totalExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

    return {
      avgConsumptionPerKm: Math.round(avgConsumptionPerKm * 100) / 100,
      yearlyMaintenanceCost: Math.round(yearlyCost),
      avgMaintenanceInterval: Math.round(avgMaintenanceInterval),
      mostExpensiveCategory,
      totalExpense: Math.round(totalExpense),
      expensePerKm: currentKm > 0 ? Math.round((totalExpense / currentKm) * 100) / 100 : 0,
      totalMaintenanceCount: maintenanceRecords.length,
      totalFuelRecords: fuelRecords.length,
    };
  } catch (error) {
    console.error('Error calculating advanced metrics:', error);
    return null;
  }
};

// Kullanıcı Davranış Analizi
export const analyzeUserBehavior = async (vehicleId) => {
  try {
    const expenses = await getExpenses(vehicleId);
    const maintenanceRecords = await getMaintenanceRecords(vehicleId);
    const fuelRecords = await getFuelRecords(vehicleId);
    const currentKm = await getCurrentKm(vehicleId);

    // Bakım alışkanlıkları
    const maintenanceHabits = {
      oilChanges: maintenanceRecords.filter(m => m.type === 'OIL_CHANGE'),
      averageDelay: 0,
      consistency: 0,
    };

    if (maintenanceHabits.oilChanges.length >= 3) {
      const sorted = maintenanceHabits.oilChanges.sort((a, b) => a.km - b.km);
      const intervals = [];
      for (let i = 1; i < sorted.length; i++) {
        intervals.push(sorted[i].km - sorted[i - 1].km);
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
      const recommendedInterval = MAINTENANCE_INTERVALS.OIL_CHANGE;
      maintenanceHabits.averageDelay = Math.round(avgInterval - recommendedInterval);
      
      // Tutarlılık: standart sapma düşükse tutarlı
      const variance = intervals.reduce((sum, val) => sum + Math.pow(val - avgInterval, 2), 0) / intervals.length;
      const stdDev = Math.sqrt(variance);
      maintenanceHabits.consistency = Math.max(0, 100 - (stdDev / avgInterval) * 100);
    }

    // Masraf alışkanlıkları
    const expenseHabits = {
      averageMonthlyExpense: 0,
      mostFrequentCategory: 'OTHER',
      spendingTrend: 'stable',
    };

    if (expenses.length > 0) {
      const now = new Date();
      const monthlyTotals = [];
      for (let i = 5; i >= 0; i--) {
        const monthDate = subMonths(now, i);
        const monthStart = startOfMonth(monthDate);
        const monthEnd = endOfMonth(monthDate);
        const monthExpenses = expenses.filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate >= monthStart && expenseDate <= monthEnd;
        });
        monthlyTotals.push(monthExpenses.reduce((sum, e) => sum + (e.amount || 0), 0));
      }
      expenseHabits.averageMonthlyExpense = Math.round(monthlyTotals.reduce((a, b) => a + b, 0) / monthlyTotals.length);

      // Kategori sıklığı
      const categoryCounts = {};
      expenses.forEach(e => {
        const cat = e.category || 'OTHER';
        categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
      });
      expenseHabits.mostFrequentCategory = Object.keys(categoryCounts).reduce((a, b) =>
        categoryCounts[a] > categoryCounts[b] ? a : b
      );

      // Trend analizi
      const recent = monthlyTotals.slice(-3);
      const older = monthlyTotals.slice(0, -3);
      if (older.length > 0) {
        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length;
        const change = ((recentAvg - olderAvg) / olderAvg) * 100;
        if (change > 10) expenseHabits.spendingTrend = 'increasing';
        else if (change < -10) expenseHabits.spendingTrend = 'decreasing';
      }
    }

    // Kişiselleştirilmiş öneriler
    const recommendations = [];
    
    if (maintenanceHabits.averageDelay > 2000) {
      recommendations.push({
        type: 'maintenance',
        priority: 'high',
        message: `Son 3 bakımınızda yağ değişimlerini ortalama ${maintenanceHabits.averageDelay} km geç yaptınız. Bu defa erken yapmanızı öneriyoruz.`,
      });
    }

    if (expenseHabits.spendingTrend === 'increasing') {
      recommendations.push({
        type: 'expense',
        priority: 'medium',
        message: 'Masraflarınız son dönemde artış gösteriyor. Alternatif servisler araştırabilirsiniz.',
      });
    }

    if (maintenanceHabits.consistency < 50) {
      recommendations.push({
        type: 'consistency',
        priority: 'low',
        message: 'Bakım aralıklarınız tutarsız. Daha düzenli bakım yaptırmanız önerilir.',
      });
    }

    return {
      maintenanceHabits,
      expenseHabits,
      recommendations,
      totalRecords: {
        expenses: expenses.length,
        maintenance: maintenanceRecords.length,
        fuel: fuelRecords.length,
      },
    };
  } catch (error) {
    console.error('Error analyzing user behavior:', error);
    return null;
  }
};
