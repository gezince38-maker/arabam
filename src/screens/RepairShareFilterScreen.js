import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

const TURKISH_CITIES = [
  'Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Amasya', 'Ankara', 'Antalya', 'Artvin',
  'Aydın', 'Balıkesir', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa',
  'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ',
  'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay',
  'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars',
  'Kastamonu', 'Kayseri', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya',
  'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde',
  'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas',
  'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van',
  'Yalova', 'Yozgat', 'Zonguldak'
];

const CAR_BRANDS = [
  'Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Bugatti', 'Buick',
  'Cadillac', 'Chevrolet', 'Chrysler', 'Citroën', 'Dacia', 'Dodge', 'Ferrari', 'Fiat',
  'Ford', 'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia',
  'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Maserati', 'Mazda', 'McLaren',
  'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche',
  'Ram', 'Renault', 'Rolls-Royce', 'Saab', 'SEAT', 'Skoda', 'Subaru', 'Suzuki',
  'Tesla', 'Toyota', 'Volkswagen', 'Volvo'
].sort();

const CAR_MODELS = {
  'Acura': ['ILX', 'TLX', 'RDX', 'MDX', 'NSX'],
  'Alfa Romeo': ['Giulia', 'Stelvio', '4C'],
  'Audi': ['A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q3', 'Q5', 'Q7', 'Q8', 'TT', 'R8'],
  'BMW': ['Seri 1', 'Seri 2', 'Seri 3', 'Seri 4', 'Seri 5', 'Seri 6', 'Seri 7', 'Seri 8', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'Z4', 'iX', 'i4'],
  'Mercedes-Benz': ['A Serisi', 'B Serisi', 'C Serisi', 'E Serisi', 'S Serisi', 'CLA', 'CLS', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G Serisi', 'AMG GT'],
  'Volkswagen': ['Polo', 'Golf', 'Jetta', 'Passat', 'Arteon', 'Tiguan', 'Touareg', 'T-Cross', 'T-Roc', 'ID.3', 'ID.4'],
  'Toyota': ['Yaris', 'Corolla', 'Camry', 'Prius', 'RAV4', 'Highlander', 'Land Cruiser', 'Hilux'],
  'Ford': ['Fiesta', 'Focus', 'Mondeo', 'Mustang', 'Kuga', 'Explorer', 'Edge', 'Ranger'],
  'Renault': ['Clio', 'Megane', 'Fluence', 'Talisman', 'Captur', 'Kadjar', 'Koleos', 'Duster'],
  'Hyundai': ['i10', 'i20', 'i30', 'Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Kona'],
  'Kia': ['Picanto', 'Rio', 'Ceed', 'Optima', 'Sportage', 'Sorento', 'Stonic', 'Niro'],
  'Nissan': ['Micra', 'Sentra', 'Altima', 'Maxima', 'Juke', 'Qashqai', 'X-Trail', 'Pathfinder'],
  'Honda': ['Civic', 'Accord', 'CR-V', 'HR-V', 'Pilot', 'Passport'],
  'Peugeot': ['208', '308', '508', '2008', '3008', '5008'],
  'Citroën': ['C3', 'C4', 'C5', 'C3 Aircross', 'C5 Aircross'],
  'Fiat': ['500', 'Panda', 'Tipo', 'Egea', 'Doblo', 'Fiorino'],
  'Opel': ['Corsa', 'Astra', 'Insignia', 'Crossland', 'Grandland', 'Mokka'],
  'Skoda': ['Fabia', 'Octavia', 'Superb', 'Kodiaq', 'Karoq', 'Kamiq'],
  'SEAT': ['Ibiza', 'Leon', 'Ateca', 'Tarraco', 'Arona'],
  'Volvo': ['S40', 'S60', 'S90', 'V40', 'V60', 'V90', 'XC40', 'XC60', 'XC90'],
  'Mazda': ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-9'],
  'Subaru': ['Impreza', 'Legacy', 'Outback', 'Forester', 'XV'],
  'Suzuki': ['Swift', 'SX4', 'Vitara', 'S-Cross', 'Grand Vitara'],
  'Dacia': ['Sandero', 'Logan', 'Duster', 'Lodgy', 'Dokker'],
  'Porsche': ['911', 'Cayenne', 'Macan', 'Panamera', 'Taycan'],
  'Jaguar': ['XE', 'XF', 'XJ', 'F-Pace', 'E-Pace', 'I-Pace'],
  'Land Rover': ['Discovery', 'Discovery Sport', 'Range Rover', 'Range Rover Sport', 'Range Rover Evoque', 'Defender'],
  'Lexus': ['IS', 'ES', 'GS', 'LS', 'NX', 'RX', 'GX', 'LX'],
  'Infiniti': ['Q50', 'Q60', 'Q70', 'QX30', 'QX50', 'QX60', 'QX80'],
  'Tesla': ['Model S', 'Model 3', 'Model X', 'Model Y'],
  'Ferrari': ['488', 'F8', 'SF90', 'Roma', 'Portofino'],
  'Lamborghini': ['Huracán', 'Aventador', 'Urus'],
  'Maserati': ['Ghibli', 'Quattroporte', 'Levante'],
  'Bentley': ['Continental', 'Flying Spur', 'Bentayga'],
  'Rolls-Royce': ['Ghost', 'Wraith', 'Dawn', 'Cullinan'],
  'McLaren': ['570S', '720S', 'GT', 'Artura'],
  'Aston Martin': ['DB11', 'Vantage', 'DBS', 'DBX'],
  'Bugatti': ['Chiron', 'Divo'],
  'Genesis': ['G70', 'G80', 'G90', 'GV70', 'GV80'],
  'Lincoln': ['MKZ', 'Continental', 'Navigator', 'Aviator'],
  'Cadillac': ['ATS', 'CTS', 'XTS', 'Escalade', 'XT4', 'XT5', 'XT6'],
  'Chevrolet': ['Spark', 'Cruze', 'Malibu', 'Impala', 'Equinox', 'Tahoe', 'Suburban'],
  'GMC': ['Terrain', 'Acadia', 'Yukon', 'Sierra'],
  'Ram': ['1500', '2500', '3500'],
  'Dodge': ['Charger', 'Challenger', 'Durango', 'Journey'],
  'Chrysler': ['300', 'Pacifica', 'Voyager'],
  'Buick': ['Encore', 'Envision', 'Enclave', 'LaCrosse'],
  'Saab': ['9-3', '9-5', '9-7X']
};

// Araç Parça/İşlem Listesi (ikonlu ve renkli)
const VEHICLE_PARTS_AND_SERVICES = [
  // Ekspertiz (En Üstte)
  { label: 'Ekspertiz', icon: 'clipboard', color: '#6366f1' },
  
  // Bakım İşlemleri
  { label: 'Yağ Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Motor Yağı Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Filtre Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Hava Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Yakıt Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Yağ Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Kabin Filtresi Değişimi', icon: 'funnel', color: '#10b981' },
  { label: 'Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Ön Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Arka Balata Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Buji Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Triger Seti Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Antifriz Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Şanzıman Yağı Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Diferansiyel Yağı Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Lastik Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Akü Değişimi', icon: 'battery-charging', color: '#f59e0b' },
  { label: 'Radyatör Temizliği', icon: 'water', color: '#3b82f6' },
  { label: 'Klima Bakımı', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Gazı Doldurma', icon: 'snow', color: '#06b6d4' },
  { label: 'Fren Hidroliği Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Direksiyon Hidroliği Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Radyatör Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Termostat Değişimi', icon: 'thermometer', color: '#ef4444' },
  { label: 'Su Pompası Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Vantilatör Kayışı Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Alternatör Kayışı Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Distribütör Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Radyatör Hortumu Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Kalorifer Hortumu Değişimi', icon: 'water', color: '#3b82f6' },
  
  // Onarım İşlemleri
  { label: 'Motor Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Motor Revizyonu', icon: 'construct', color: '#ef4444' },
  { label: 'Şanzıman Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Diferansiyel Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Fren Tamiri', icon: 'disc', color: '#ef4444' },
  { label: 'Fren Sistemi Tamiri', icon: 'disc', color: '#ef4444' },
  { label: 'ABS Tamiri', icon: 'warning', color: '#f59e0b' },
  { label: 'Direksiyon Tamiri', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Ön Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Arka Amortisör Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Süspansiyon Tamiri', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Rot Başı Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Rotil Değişimi', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Krank Mili Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Piston Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Segman Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Subap Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Subap Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Külbütör Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Külbütör Değişimi', icon: 'settings', color: '#8b5cf6' },
  { label: 'Egzoz Tamiri', icon: 'flame', color: '#f97316' },
  { label: 'Egzoz Borusu Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Katalitik Konvertör Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Muffler Değişimi', icon: 'flame', color: '#f97316' },
  { label: 'Yakıt Pompası Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Enjektör Temizliği', icon: 'water', color: '#3b82f6' },
  { label: 'Enjektör Değişimi', icon: 'water', color: '#3b82f6' },
  { label: 'Karbüratör Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Karbüratör Ayarı', icon: 'settings', color: '#8b5cf6' },
  { label: 'Debriyaj Tamiri', icon: 'cog', color: '#fb7185' },
  { label: 'Debriyaj Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Debriyaj Balatası Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Volan Değişimi', icon: 'disc', color: '#ef4444' },
  { label: 'Krank Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Karter Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Külbütör Keçesi Değişimi', icon: 'construct', color: '#ef4444' },
  { label: 'Klima Kompresörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Kondansatörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Klima Evaporatörü Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Elektrik Arızası', icon: 'flash', color: '#f59e0b' },
  { label: 'Alternatör Tamiri', icon: 'flash', color: '#f59e0b' },
  { label: 'Alternatör Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Marş Motoru Tamiri', icon: 'flash', color: '#f59e0b' },
  { label: 'Marş Motoru Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Buji Kablosu Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Bobin Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Sensör Değişimi', icon: 'radio', color: '#8b5cf6' },
  { label: 'Lamba Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Far Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Stop Lambası Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Sinyal Lambası Değişimi', icon: 'bulb', color: '#fbbf24' },
  { label: 'Flaşör Değişimi', icon: 'flash', color: '#f59e0b' },
  
  // Lastik ve Jant
  { label: 'Lastik Montajı', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Dengesi', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Rotasyonu', icon: 'disc', color: '#f59e0b' },
  { label: 'Jant Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Jant Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Stepne Değişimi', icon: 'disc', color: '#f59e0b' },
  { label: 'Lastik Patlak Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Lastik Yama', icon: 'construct', color: '#ef4444' },
  
  // Boya ve Kaporta
  { label: 'Boya İşlemi', icon: 'brush', color: '#ec4899' },
  { label: 'Kaput Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Tavan Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Kapı Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Çamurluk Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Tampon Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Bagaj Kapağı Boyası', icon: 'brush', color: '#ec4899' },
  { label: 'Kaporta Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Göçük Düzeltme', icon: 'hammer', color: '#ef4444' },
  { label: 'Çizik Giderme', icon: 'brush', color: '#ec4899' },
  { label: 'Cila İşlemi', icon: 'brush', color: '#ec4899' },
  { label: 'Detay Temizlik', icon: 'sparkles', color: '#06b6d4' },
  { label: 'İç Döşeme Temizliği', icon: 'sparkles', color: '#06b6d4' },
  { label: 'Koltuk Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Koltuk Kaplama', icon: 'cube', color: '#8b5cf6' },
  { label: 'Halı Değişimi', icon: 'cube', color: '#8b5cf6' },
  { label: 'Tavan Döşemesi Değişimi', icon: 'cube', color: '#8b5cf6' },
  
  // Cam ve Ayna
  { label: 'Ön Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Arka Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Yan Cam Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Cam Tamiri', icon: 'construct', color: '#ef4444' },
  { label: 'Cam Filmi', icon: 'albums', color: '#06b6d4' },
  { label: 'Ayna Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Ayna Camı Değişimi', icon: 'albums', color: '#06b6d4' },
  { label: 'Silecek Değişimi', icon: 'rainy', color: '#3b82f6' },
  { label: 'Silecek Motoru Değişimi', icon: 'cog', color: '#fb7185' },
  
  // Elektrik ve Elektronik
  { label: 'Sigorta Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Röle Değişimi', icon: 'flash', color: '#f59e0b' },
  { label: 'Kontak Anahtarı Değişimi', icon: 'key', color: '#8b5cf6' },
  { label: 'Kilit Sistemi Tamiri', icon: 'lock-closed', color: '#64748b' },
  { label: 'Pencere Motoru Değişimi', icon: 'cog', color: '#fb7185' },
  { label: 'Klima Kontrol Ünitesi Değişimi', icon: 'snow', color: '#06b6d4' },
  { label: 'Radyo Değişimi', icon: 'radio', color: '#8b5cf6' },
  { label: 'Hoparlör Değişimi', icon: 'volume-high', color: '#8b5cf6' },
  { label: 'Alarm Sistemi', icon: 'shield', color: '#10b981' },
  { label: 'Immobilizer Tamiri', icon: 'lock-closed', color: '#64748b' },
  
  // Diğer
  { label: 'Vergi', icon: 'document-text', color: '#9b59b6' },
  { label: 'Sigorta', icon: 'shield', color: '#10b981' },
  { label: 'Muayene', icon: 'checkmark-circle', color: '#10b981' },
  { label: 'Ruhsat İşlemleri', icon: 'document-text', color: '#9b59b6' },
  { label: 'Aksesuar Montajı', icon: 'cube', color: '#8b5cf6' },
  { label: 'Spoiler Montajı', icon: 'car-sport', color: '#4a90e2' },
  { label: 'Krom Kaplama', icon: 'diamond', color: '#fbbf24' },
  { label: 'Film Çekimi', icon: 'camera', color: '#ef4444' },
  { label: 'Tenteli Cam', icon: 'albums', color: '#06b6d4' },
  { label: 'Diğer', icon: 'ellipsis-horizontal', color: '#94a3b8' }
].sort((a, b) => {
  if (a.label === 'Ekspertiz') return -1;
  if (b.label === 'Ekspertiz') return 1;
  return a.label.localeCompare(b.label);
});

export default function RepairShareFilterScreen({ navigation, route }) {
  const { filters: initialFilters = {} } = route.params || {};
  
  const [selectedCity, setSelectedCity] = useState(initialFilters.city || 'ALL');
  const [selectedBrand, setSelectedBrand] = useState(initialFilters.vehicleBrand || '');
  const [selectedModel, setSelectedModel] = useState(initialFilters.vehicleModel || '');
  const [selectedPart, setSelectedPart] = useState(initialFilters.partName || '');
  const [minPrice, setMinPrice] = useState(initialFilters.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || '');
  const [minRating, setMinRating] = useState(initialFilters.minRating || 0);

  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [brandPickerVisible, setBrandPickerVisible] = useState(false);
  const [modelPickerVisible, setModelPickerVisible] = useState(false);
  const [partPickerVisible, setPartPickerVisible] = useState(false);

  const availableModels = selectedBrand && CAR_MODELS[selectedBrand] ? CAR_MODELS[selectedBrand] : [];

  const handleApplyFilters = () => {
    const filters = {
      city: selectedCity,
      vehicleBrand: selectedBrand || null,
      vehicleModel: selectedModel || null,
      partName: selectedPart || null,
      minPrice: minPrice ? parseFloat(minPrice.replace(/\./g, '').replace(',', '.')) : null,
      maxPrice: maxPrice ? parseFloat(maxPrice.replace(/\./g, '').replace(',', '.')) : null,
      minRating: minRating || null,
    };
    
    navigation.navigate('RepairShareMain', { filters });
  };

  const handleResetFilters = () => {
    setSelectedCity('ALL');
    setSelectedBrand('');
    setSelectedModel('');
    setSelectedPart('');
    setMinPrice('');
    setMaxPrice('');
    setMinRating(0);
  };

  const hasActiveFilters = selectedCity !== 'ALL' || selectedBrand || selectedModel || selectedPart || minPrice || maxPrice || minRating > 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Filtrele</Text>
        {hasActiveFilters && (
          <TouchableOpacity
            style={styles.resetButton}
            onPress={handleResetFilters}
          >
            <Text style={styles.resetButtonText}>Temizle</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Şehir Filtresi */}
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Şehir</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setCityPickerVisible(true)}
          >
            <Text style={[styles.pickerButtonText, selectedCity === 'ALL' && styles.pickerButtonTextPlaceholder]}>
              {selectedCity === 'ALL' ? 'Tüm Şehirler' : selectedCity}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Marka Filtresi */}
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Araç Markası</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setBrandPickerVisible(true)}
          >
            <Text style={[styles.pickerButtonText, !selectedBrand && styles.pickerButtonTextPlaceholder]}>
              {selectedBrand || 'Marka Seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Model Filtresi */}
        {selectedBrand && (
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Araç Modeli</Text>
            <TouchableOpacity
              style={styles.pickerButton}
              onPress={() => setModelPickerVisible(true)}
            >
              <Text style={[styles.pickerButtonText, !selectedModel && styles.pickerButtonTextPlaceholder]}>
                {selectedModel || 'Model Seçin'}
              </Text>
              <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Parça/İşlem Filtresi */}
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Parça/İşlem</Text>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={() => setPartPickerVisible(true)}
          >
            <Text style={[styles.pickerButtonText, !selectedPart && styles.pickerButtonTextPlaceholder]}>
              {selectedPart || 'Parça/İşlem Seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* Fiyat Aralığı */}
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Fiyat Aralığı</Text>
          <View style={styles.priceRangeContainer}>
            <View style={styles.priceInputContainer}>
              <Text style={styles.priceInputLabel}>Min</Text>
              <View style={styles.priceInput}>
                <TextInput
                  style={styles.priceInputText}
                  placeholder="0"
                  value={minPrice}
                  onChangeText={setMinPrice}
                  keyboardType="numeric"
                />
                <Text style={styles.priceInputCurrency}>₺</Text>
              </View>
            </View>
            <View style={styles.priceInputContainer}>
              <Text style={styles.priceInputLabel}>Max</Text>
              <View style={styles.priceInput}>
                <TextInput
                  style={styles.priceInputText}
                  placeholder="∞"
                  value={maxPrice}
                  onChangeText={setMaxPrice}
                  keyboardType="numeric"
                />
                <Text style={styles.priceInputCurrency}>₺</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Rating Filtresi */}
        <View style={styles.filterSection}>
          <Text style={styles.filterSectionTitle}>Minimum Puan</Text>
          <View style={styles.ratingContainer}>
            {[0, 1, 2, 3, 4, 5].map((rating) => (
              <TouchableOpacity
                key={rating}
                style={[styles.ratingOption, minRating === rating && styles.ratingOptionActive]}
                onPress={() => setMinRating(rating)}
              >
                <Text style={[styles.ratingOptionText, minRating === rating && styles.ratingOptionTextActive]}>
                  {rating === 0 ? 'Tümü' : `${rating}+`}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Apply Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.applyButton}
          onPress={handleApplyFilters}
        >
          <LinearGradient
            colors={['#00D4AA', '#00B894']}
            style={styles.applyButtonGradient}
          >
            <Ionicons name="checkmark" size={20} color="#FFFFFF" />
            <Text style={styles.applyButtonText}>Filtrele</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* City Picker Modal */}
      <Modal
        visible={cityPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCityPickerVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Şehir Seçin</Text>
              <TouchableOpacity onPress={() => setCityPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              <TouchableOpacity
                style={[styles.modalItem, selectedCity === 'ALL' && styles.modalItemActive]}
                onPress={() => {
                  setSelectedCity('ALL');
                  setCityPickerVisible(false);
                }}
              >
                <Text style={[styles.modalItemText, selectedCity === 'ALL' && styles.modalItemTextActive]}>
                  Tüm Şehirler
                </Text>
                {selectedCity === 'ALL' && (
                  <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                )}
              </TouchableOpacity>
              {TURKISH_CITIES.map((city) => (
                <TouchableOpacity
                  key={city}
                  style={[styles.modalItem, selectedCity === city && styles.modalItemActive]}
                  onPress={() => {
                    setSelectedCity(city);
                    setCityPickerVisible(false);
                  }}
                >
                  <Text style={[styles.modalItemText, selectedCity === city && styles.modalItemTextActive]}>
                    {city}
                  </Text>
                  {selectedCity === city && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Brand Picker Modal */}
      <Modal
        visible={brandPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBrandPickerVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Marka Seçin</Text>
              <TouchableOpacity onPress={() => setBrandPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {CAR_BRANDS.map((brand) => (
                <TouchableOpacity
                  key={brand}
                  style={[styles.modalItem, selectedBrand === brand && styles.modalItemActive]}
                  onPress={() => {
                    setSelectedBrand(brand);
                    setSelectedModel('');
                    setBrandPickerVisible(false);
                  }}
                >
                  <Text style={[styles.modalItemText, selectedBrand === brand && styles.modalItemTextActive]}>
                    {brand}
                  </Text>
                  {selectedBrand === brand && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Model Picker Modal */}
      <Modal
        visible={modelPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModelPickerVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Model Seçin</Text>
              <TouchableOpacity onPress={() => setModelPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {availableModels.map((model) => (
                <TouchableOpacity
                  key={model}
                  style={[styles.modalItem, selectedModel === model && styles.modalItemActive]}
                  onPress={() => {
                    setSelectedModel(model);
                    setModelPickerVisible(false);
                  }}
                >
                  <Text style={[styles.modalItemText, selectedModel === model && styles.modalItemTextActive]}>
                    {model}
                  </Text>
                  {selectedModel === model && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Part Picker Modal */}
      <Modal
        visible={partPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPartPickerVisible(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Parça/İşlem Seçin</Text>
              <TouchableOpacity onPress={() => setPartPickerVisible(false)}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollView}>
              {VEHICLE_PARTS_AND_SERVICES.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.modalItem, selectedPart === item.label && styles.modalItemActive]}
                  onPress={() => {
                    setSelectedPart(item.label);
                    setPartPickerVisible(false);
                  }}
                >
                  <View style={styles.modalItemContent}>
                    <Ionicons 
                      name={item.icon} 
                      size={20} 
                      color={selectedPart === item.label ? item.color : item.color + '80'} 
                    />
                    <Text style={[styles.modalItemText, selectedPart === item.label && styles.modalItemTextActive]}>
                      {item.label}
                    </Text>
                  </View>
                  {selectedPart === item.label && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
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
    padding: spacing.md,
    paddingTop: spacing.lg + 10,
    backgroundColor: colors.cardBackground,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  backButton: {
    padding: spacing.xs,
  },
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  resetButton: {
    padding: spacing.xs,
  },
  resetButtonText: {
    ...typography.body,
    color: colors.error,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  filterSection: {
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider + '30',
  },
  filterSectionTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  filterOptions: {
    gap: spacing.xs,
  },
  filterOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundTertiary,
  },
  filterOptionActive: {
    backgroundColor: '#00D4AA' + '15',
    borderWidth: 1,
    borderColor: '#00D4AA',
  },
  filterOptionText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  filterOptionTextActive: {
    color: '#00D4AA',
    fontWeight: '700',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  pickerButtonText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  pickerButtonTextPlaceholder: {
    color: colors.textTertiary,
  },
  priceRangeContainer: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  priceInputContainer: {
    flex: 1,
  },
  priceInputLabel: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  priceInput: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  priceInputText: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
  },
  priceInputCurrency: {
    ...typography.body,
    color: colors.textTertiary,
    marginLeft: spacing.xs,
  },
  ratingContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  ratingOption: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.full,
    backgroundColor: colors.backgroundTertiary,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  ratingOptionActive: {
    backgroundColor: '#00D4AA' + '15',
    borderColor: '#00D4AA',
  },
  ratingOptionText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  ratingOptionTextActive: {
    color: '#00D4AA',
    fontWeight: '700',
  },
  footer: {
    padding: spacing.md,
    backgroundColor: colors.cardBackground,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  applyButton: {
    borderRadius: borderRadius.md,
    overflow: 'hidden',
    ...shadows.medium,
  },
  applyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  applyButtonText: {
    ...typography.button,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '80%',
    ...shadows.large,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  modalTitle: {
    ...typography.h4,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalScrollView: {
    maxHeight: 400,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider + '30',
  },
  modalItemActive: {
    backgroundColor: '#00D4AA' + '10',
  },
  modalItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
  },
  modalItemText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  modalItemTextActive: {
    color: '#00D4AA',
    fontWeight: '700',
  },
});

