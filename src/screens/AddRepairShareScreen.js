import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { saveRepairShare, getUserProfile } from '../services/database';
import { getCurrentUser } from '../services/authService';
import { colors, spacing, borderRadius, typography, shadows } from '../constants/theme';

// Araç Markaları Listesi
const CAR_BRANDS = [
  'Acura', 'Alfa Romeo', 'Aston Martin', 'Audi', 'Bentley', 'BMW', 'Bugatti', 'Buick',
  'Cadillac', 'Chevrolet', 'Chrysler', 'Citroën', 'Dacia', 'Dodge', 'Ferrari', 'Fiat',
  'Ford', 'Genesis', 'GMC', 'Honda', 'Hyundai', 'Infiniti', 'Jaguar', 'Jeep', 'Kia',
  'Lamborghini', 'Land Rover', 'Lexus', 'Lincoln', 'Maserati', 'Mazda', 'McLaren',
  'Mercedes-Benz', 'Mini', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche',
  'Ram', 'Renault', 'Rolls-Royce', 'Saab', 'SEAT', 'Skoda', 'Subaru', 'Suzuki',
  'Tesla', 'Toyota', 'Volkswagen', 'Volvo'
].sort();

// Marka-Model İlişkisi (ProfileScreen'den kopyalandı)
const CAR_MODELS = {
  'Acura': ['ILX', 'TLX', 'RLX', 'RDX', 'MDX', 'NSX', 'Integra', 'ZDX'],
  'Alfa Romeo': ['Giulia', 'Stelvio', 'Tonale', '4C', 'Giulietta', 'MiTo', '159', 'Brera'],
  'Aston Martin': ['Vantage', 'DB11', 'DBS', 'DBX', 'DB12', 'Valhalla', 'Valkyrie', 'DBS Superleggera'],
  'Audi': ['A1', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8', 'Q2', 'Q3', 'Q4 e-tron', 'Q5', 'Q7', 'Q8', 'e-tron', 'e-tron GT', 'TT', 'R8', 'RS3', 'RS4', 'RS5', 'RS6', 'RS7', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
  'Bentley': ['Continental GT', 'Continental GTC', 'Flying Spur', 'Bentayga', 'Bentayga EWB', 'Mulliner'],
  'BMW': ['1 Series', '2 Series', '3 Series', '4 Series', '5 Series', '6 Series', '7 Series', '8 Series', 'X1', 'X2', 'X3', 'X4', 'X5', 'X6', 'X7', 'XM', 'Z4', 'iX', 'iX1', 'iX3', 'i4', 'i5', 'i7', 'iX5', 'M2', 'M3', 'M4', 'M5', 'M8', 'X3 M', 'X4 M', 'X5 M', 'X6 M'],
  'Bugatti': ['Chiron', 'Divo', 'Centodieci', 'Bolide', 'Mistral', 'La Voiture Noire'],
  'Buick': ['Encore', 'Encore GX', 'Envision', 'Enclave', 'Regal', 'LaCrosse', 'Cascada'],
  'Cadillac': ['CT4', 'CT5', 'CT6', 'XT4', 'XT5', 'XT6', 'Escalade', 'Lyriq', 'Celestiq', 'CT4-V', 'CT5-V'],
  'Chevrolet': ['Spark', 'Sonic', 'Cruze', 'Malibu', 'Impala', 'Trax', 'Trailblazer', 'Equinox', 'Blazer', 'Traverse', 'Tahoe', 'Suburban', 'Silverado', 'Colorado', 'Corvette', 'Camaro', 'Bolt EV', 'Bolt EUV'],
  'Chrysler': ['300', 'Pacifica', 'Voyager', 'Aspen'],
  'Citroën': ['C1', 'C3', 'C3 Aircross', 'C4', 'C4 Cactus', 'C4 Picasso', 'C5 Aircross', 'C5 X', 'Berlingo', 'Jumper', 'SpaceTourer', 'e-C3', 'e-C4', 'Ami'],
  'Dacia': ['Sandero', 'Logan', 'Duster', 'Dokker', 'Lodgy', 'Spring', 'Jogger'],
  'Dodge': ['Challenger', 'Charger', 'Durango', 'Journey', 'Hornet', 'Grand Caravan'],
  'Ferrari': ['488', 'F8 Tributo', 'Roma', 'Portofino', 'SF90 Stradale', '296 GTB', '296 GTS', 'F12berlinetta', '812 Superfast', 'GTC4Lusso', 'LaFerrari'],
  'Fiat': ['500', '500X', '500L', '500e', 'Panda', 'Tipo', 'Egea', 'Doblo', 'Ducato', 'Fiorino', 'Linea', 'Bravo', 'Punto', 'Freemont'],
  'Ford': ['Fiesta', 'Focus', 'Mondeo', 'Mustang', 'Mustang Mach-E', 'EcoSport', 'Kuga', 'Edge', 'Explorer', 'Expedition', 'Bronco', 'Bronco Sport', 'Ranger', 'F-150', 'F-250', 'F-350', 'Transit', 'Puma', 'S-Max', 'Galaxy', 'Maverick'],
  'Genesis': ['G70', 'G80', 'G90', 'GV70', 'GV80', 'GV60', 'GV90'],
  'GMC': ['Terrain', 'Acadia', 'Yukon', 'Yukon XL', 'Sierra', 'Sierra HD', 'Canyon', 'Hummer EV'],
  'Honda': ['Civic', 'Accord', 'CR-V', 'HR-V', 'Pilot', 'Passport', 'Ridgeline', 'Insight', 'e:NS1', 'Jazz', 'City', 'Legend', 'NSX', 'Odyssey', 'Pilot', 'HR-V e:HEV'],
  'Hyundai': ['i10', 'i20', 'i30', 'Elantra', 'Sonata', 'Tucson', 'Santa Fe', 'Kona', 'IONIQ', 'IONIQ 5', 'IONIQ 6', 'Palisade', 'Accent', 'Venue', 'Nexo', 'Genesis'],
  'Infiniti': ['Q50', 'Q60', 'Q70', 'QX50', 'QX55', 'QX60', 'QX80', 'QX30'],
  'Jaguar': ['XE', 'XF', 'XJ', 'E-Pace', 'F-Pace', 'I-Pace', 'F-Type', 'E-Pace P300'],
  'Jeep': ['Renegade', 'Compass', 'Cherokee', 'Grand Cherokee', 'Wrangler', 'Gladiator', 'Wagoneer', 'Grand Wagoneer', 'Avenger'],
  'Kia': ['Picanto', 'Rio', 'Ceed', 'Optima', 'K5', 'Stinger', 'Sportage', 'Sorento', 'Seltos', 'EV6', 'EV9', 'Niro', 'Soul', 'Carnival', 'Telluride'],
  'Lamborghini': ['Huracán', 'Huracán EVO', 'Huracán STO', 'Aventador', 'Urus', 'Revuelto', 'Gallardo', 'Countach'],
  'Land Rover': ['Discovery', 'Discovery Sport', 'Defender', 'Range Rover', 'Range Rover Sport', 'Range Rover Evoque', 'Range Rover Velar'],
  'Lexus': ['IS', 'ES', 'GS', 'LS', 'UX', 'NX', 'RX', 'GX', 'LX', 'LC', 'RC', 'LFA'],
  'Lincoln': ['MKZ', 'MKX', 'Navigator', 'Aviator', 'Corsair', 'Continental', 'Nautilus'],
  'Maserati': ['Ghibli', 'Quattroporte', 'Levante', 'MC20', 'Grecale', 'GranTurismo', 'GranCabrio'],
  'Mazda': ['Mazda2', 'Mazda3', 'Mazda6', 'CX-3', 'CX-5', 'CX-9', 'CX-30', 'CX-50', 'CX-60', 'CX-90', 'MX-5', 'MX-30'],
  'McLaren': ['720S', '765LT', 'Artura', 'GT', '570S', '600LT', '650S', 'P1', 'Senna', 'Elva'],
  'Mercedes-Benz': ['A-Class', 'B-Class', 'C-Class', 'E-Class', 'S-Class', 'GLA', 'GLB', 'GLC', 'GLE', 'GLS', 'G-Class', 'CLA', 'CLS', 'SL', 'AMG GT', 'EQC', 'EQS', 'EQE', 'EQA', 'EQB', 'EQV', 'Maybach S-Class', 'Maybach GLS'],
  'Mini': ['Cooper', 'Cooper S', 'Countryman', 'Clubman', 'Paceman', 'Roadster', 'Coupe', 'Convertible'],
  'Mitsubishi': ['Mirage', 'Lancer', 'Outlander', 'Eclipse Cross', 'ASX', 'Pajero', 'Montero', 'i-MiEV'],
  'Nissan': ['Micra', 'Sentra', 'Altima', 'Maxima', 'Qashqai', 'X-Trail', 'Pathfinder', 'Armada', 'Leaf', 'Ariya', 'Rogue', 'Murano', '370Z', 'GT-R', 'Juke', 'Kicks'],
  'Opel': ['Corsa', 'Astra', 'Insignia', 'Crossland', 'Grandland X', 'Mokka', 'Combo', 'Vivaro', 'Zafira', 'Meriva', 'Adam', 'Ampera'],
  'Peugeot': ['208', '308', '508', '2008', '3008', '5008', 'Partner', 'Expert', 'Traveller', 'e-208', 'e-2008', 'e-2008', 'RCZ', '5008'],
  'Porsche': ['911', '718 Boxster', '718 Cayman', 'Panamera', 'Macan', 'Cayenne', 'Taycan', 'Carrera', 'Turbo', 'GT3', 'GT4'],
  'Ram': ['1500', '2500', '3500', 'ProMaster', 'ProMaster City', 'Rebel', 'TRX'],
  'Renault': ['Clio', 'Megane', 'Talisman', 'Captur', 'Kadjar', 'Koleos', 'Duster', 'Zoe', 'Twingo', 'Symbol', 'Fluence', 'Latitude', 'Scenic', 'Kangoo', 'Master'],
  'Rolls-Royce': ['Ghost', 'Wraith', 'Dawn', 'Cullinan', 'Phantom', 'Spectre'],
  'Saab': ['9-3', '9-5', '9-7X', '900', '9000'],
  'SEAT': ['Ibiza', 'Leon', 'Ateca', 'Tarraco', 'Arona', 'Formentor', 'Born', 'Alhambra', 'Toledo'],
  'Skoda': ['Fabia', 'Octavia', 'Superb', 'Kamiq', 'Karoq', 'Kodiaq', 'Enyaq', 'Scala', 'Kushaq'],
  'Subaru': ['Impreza', 'Legacy', 'Outback', 'Forester', 'Ascent', 'BRZ', 'Solterra', 'WRX', 'Crosstrek'],
  'Suzuki': ['Swift', 'Baleno', 'SX4', 'Vitara', 'S-Cross', 'Jimny', 'Ignis', 'Splash', 'Grand Vitara'],
  'Tesla': ['Model S', 'Model 3', 'Model X', 'Model Y', 'Cybertruck', 'Roadster', 'Model S Plaid'],
  'Toyota': ['Yaris', 'Corolla', 'Camry', 'Prius', 'RAV4', 'Highlander', 'Land Cruiser', 'Hilux', 'C-HR', 'bZ4X', 'Auris', 'Avensis', 'Aygo', 'Yaris Cross', 'Crown'],
  'Volkswagen': ['Polo', 'Golf', 'Jetta', 'Passat', 'Arteon', 'Tiguan', 'Touareg', 'T-Cross', 'T-Roc', 'ID.3', 'ID.4', 'ID.Buzz', 'ID.5', 'ID.7', 'Scirocco', 'Beetle', 'Touran', 'Sharan'],
  'Volvo': ['S60', 'S90', 'V60', 'V90', 'XC40', 'XC60', 'XC90', 'C40', 'EX30', 'EX90', 'V40', 'V70']
};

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
  // Ekspertiz her zaman en üstte
  if (a.label === 'Ekspertiz') return -1;
  if (b.label === 'Ekspertiz') return 1;
  return a.label.localeCompare(b.label);
});

export default function AddRepairShareScreen({ navigation }) {
  const [city, setCity] = useState('');
  const [serviceName, setServiceName] = useState('');
  const [vehicleBrand, setVehicleBrand] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [partName, setPartName] = useState('');
  const [price, setPrice] = useState('');
  const [rating, setRating] = useState(5);
  const [description, setDescription] = useState('');
  const [cityPickerVisible, setCityPickerVisible] = useState(false);
  const [brandPickerVisible, setBrandPickerVisible] = useState(false);
  const [modelPickerVisible, setModelPickerVisible] = useState(false);
  const [partPickerVisible, setPartPickerVisible] = useState(false);
  const scrollViewRef = useRef(null);
  const descriptionInputRef = useRef(null);

  // Fiyat formatlama fonksiyonu (Türk Lirası formatı: 1.234,56)
  const formatPrice = (value) => {
    // Sadece rakam ve virgül bırak
    let cleaned = value.replace(/[^\d,]/g, '');
    
    // Boşsa boş döndür
    if (!cleaned || cleaned === ',') {
      return '';
    }
    
    // Birden fazla virgül varsa sadece ilkini tut
    const commaIndex = cleaned.indexOf(',');
    if (commaIndex !== -1) {
      const beforeComma = cleaned.substring(0, commaIndex);
      let afterComma = cleaned.substring(commaIndex + 1).replace(/\D/g, '');
      // Virgülden sonra maksimum 2 rakam
      if (afterComma.length > 2) {
        afterComma = afterComma.substring(0, 2);
      }
      cleaned = beforeComma + ',' + afterComma;
    }
    
    // Tam sayı kısmını al
    const integerPart = commaIndex !== -1 ? cleaned.substring(0, commaIndex) : cleaned;
    
    // Binlik ayırıcı ekle (nokta)
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    
    // Virgül ve ondalık kısmı ekle
    if (commaIndex !== -1) {
      return formattedInteger + ',' + cleaned.substring(commaIndex + 1);
    }
    
    return formattedInteger;
  };

  // Fiyat değerini temizle (kaydetmek için)
  const parsePrice = (formattedPrice) => {
    if (!formattedPrice) return 0;
    // Noktaları kaldır, virgülü noktaya çevir
    const cleaned = formattedPrice.replace(/\./g, '').replace(',', '.');
    return parseFloat(cleaned) || 0;
  };

  const handlePriceChange = (value) => {
    const formatted = formatPrice(value);
    setPrice(formatted);
  };

  const handleShare = async () => {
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

    if (!city || !serviceName || !partName || !price) {
      Alert.alert('Hata', 'Lütfen tüm zorunlu alanları doldurun.');
      return;
    }

    try {
      const userProfile = await getUserProfile();
      const priceValue = parsePrice(price);
      // Marka ve modeli birleştir (geriye dönük uyumluluk için)
      const vehicleBrandModel = vehicleBrand && vehicleModel 
        ? `${vehicleBrand} ${vehicleModel}` 
        : vehicleBrand || vehicleModel || '';
      await saveRepairShare({
        city,
        serviceName,
        vehicleBrand: vehicleBrandModel,
        partName,
        price: priceValue,
        rating,
        description,
        userName: userProfile.name || 'Kullanıcı',
        userProfileImage: userProfile.profileImage || null,
      });

      navigation.goBack();
    } catch (error) {
      Alert.alert('Hata', 'Paylaşım eklenirken bir hata oluştu.');
      console.error(error);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tamir Paylaşımı Ekle</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
      <ScrollView 
          ref={scrollViewRef}
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.inputLabel}>Şehir *</Text>
        <TouchableOpacity
          style={styles.cityInputButton}
          onPress={() => setCityPickerVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.cityInputContent}>
            <Ionicons name="location" size={20} color="#00D4AA" />
            <Text style={[styles.cityInputText, !city && styles.cityInputPlaceholder]}>
              {city || 'Şehir seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <Text style={styles.inputLabel}>Servis/Usta Adı *</Text>
        <TextInput
          style={styles.input}
          value={serviceName}
          onChangeText={setServiceName}
          placeholder="ABC Oto Servis"
          placeholderTextColor={colors.textMuted}
        />

        <Text style={styles.inputLabel}>Araç Markası</Text>
        <TouchableOpacity
          style={styles.cityInputButton}
          onPress={() => setBrandPickerVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.cityInputContent}>
            <Ionicons name="car-sport" size={20} color="#00D4AA" />
            <Text style={[styles.cityInputText, !vehicleBrand && styles.cityInputPlaceholder]}>
              {vehicleBrand || 'Marka seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <Text style={styles.inputLabel}>Araç Modeli</Text>
        <TouchableOpacity
          style={styles.cityInputButton}
          onPress={() => {
            if (!vehicleBrand) {
              Alert.alert('Uyarı', 'Önce bir marka seçmelisiniz.');
              return;
            }
            setModelPickerVisible(true);
          }}
          activeOpacity={0.7}
        >
          <View style={styles.cityInputContent}>
            <Ionicons name="construct" size={20} color="#00D4AA" />
            <Text style={[styles.cityInputText, !vehicleModel && styles.cityInputPlaceholder]}>
              {vehicleModel || 'Model seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <Text style={styles.inputLabel}>Parça/İşlem *</Text>
        <TouchableOpacity
          style={styles.cityInputButton}
          onPress={() => setPartPickerVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.cityInputContent}>
            <Ionicons name="construct" size={20} color="#00D4AA" />
            <Text style={[styles.cityInputText, !partName && styles.cityInputPlaceholder]}>
              {partName || 'Parça/İşlem seçin'}
            </Text>
            <Ionicons name="chevron-down" size={20} color={colors.textTertiary} />
          </View>
        </TouchableOpacity>

        <Text style={styles.inputLabel}>Fiyat (₺) *</Text>
        <TextInput
          style={styles.input}
          value={price}
          onChangeText={handlePriceChange}
          placeholder="0,00"
          placeholderTextColor={colors.textMuted}
          keyboardType="numeric"
        />

        <Text style={styles.inputLabel}>Değerlendirme</Text>
        <View style={styles.ratingRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity
              key={star}
              onPress={() => setRating(star)}
            >
              <Ionicons
                name={star <= rating ? 'star' : 'star-outline'}
                size={32}
                color="#fbbf24"
              />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.inputLabel}>Açıklama</Text>
        <TextInput
          ref={descriptionInputRef}
          style={[styles.input, styles.textArea]}
          value={description}
          onChangeText={setDescription}
          placeholder="Fiyat performans hakkında yorumunuz"
          placeholderTextColor={colors.textMuted}
          multiline
          numberOfLines={3}
          onFocus={() => {
            // Klavye açıldığında input'u görünür yap
            setTimeout(() => {
              scrollViewRef.current?.scrollToEnd({ animated: true });
            }, 300);
          }}
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleShare}>
          <Text style={styles.saveButtonText}>Paylaş</Text>
        </TouchableOpacity>
      </ScrollView>
      </KeyboardAvoidingView>

      {/* City Picker Modal */}
      <Modal
        visible={cityPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setCityPickerVisible(false)}
        statusBarTranslucent={true}
      >
        <TouchableOpacity 
          style={styles.pickerModalContainer}
          activeOpacity={1}
          onPress={() => setCityPickerVisible(false)}
        >
          <TouchableOpacity 
            style={styles.pickerModalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.pickerModalHeader}>
              <TouchableOpacity onPress={() => setCityPickerVisible(false)}>
                <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.pickerModalTitle}>Şehir Seçin</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView 
              style={styles.pickerScrollView} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            >
              {TURKISH_CITIES.map((cityName) => (
                <TouchableOpacity
                  key={cityName}
                  style={[
                    styles.pickerItem,
                    city === cityName && styles.pickerItemActive
                  ]}
                  onPress={() => {
                    setCity(cityName);
                    setCityPickerVisible(false);
                  }}
                >
                  <Text style={[
                    styles.pickerItemText,
                    city === cityName && styles.pickerItemTextActive
                  ]}>
                    {cityName}
                  </Text>
                  {city === cityName && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Brand Picker Modal */}
      <Modal
        visible={brandPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setBrandPickerVisible(false)}
        statusBarTranslucent={true}
      >
        <TouchableOpacity 
          style={styles.pickerModalContainer}
          activeOpacity={1}
          onPress={() => setBrandPickerVisible(false)}
        >
          <TouchableOpacity 
            style={styles.pickerModalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.pickerModalHeader}>
              <TouchableOpacity onPress={() => setBrandPickerVisible(false)}>
                <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.pickerModalTitle}>Marka Seçin</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView 
              style={styles.pickerScrollView} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            >
              {CAR_BRANDS.map((brandName) => (
                <TouchableOpacity
                  key={brandName}
                  style={[
                    styles.pickerItem,
                    vehicleBrand === brandName && styles.pickerItemActive
                  ]}
                  onPress={() => {
                    setVehicleBrand(brandName);
                    setVehicleModel(''); // Marka değiştiğinde modeli sıfırla
                    setBrandPickerVisible(false);
                  }}
                >
                  <Text style={[
                    styles.pickerItemText,
                    vehicleBrand === brandName && styles.pickerItemTextActive
                  ]}>
                    {brandName}
                  </Text>
                  {vehicleBrand === brandName && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Model Picker Modal */}
      <Modal
        visible={modelPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModelPickerVisible(false)}
        statusBarTranslucent={true}
      >
        <TouchableOpacity 
          style={styles.pickerModalContainer}
          activeOpacity={1}
          onPress={() => setModelPickerVisible(false)}
        >
          <TouchableOpacity 
            style={styles.pickerModalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.pickerModalHeader}>
              <TouchableOpacity onPress={() => setModelPickerVisible(false)}>
                <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.pickerModalTitle}>
                {vehicleBrand ? `${vehicleBrand} Modelleri` : 'Model Seçin'}
              </Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView 
              style={styles.pickerScrollView} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            >
              {vehicleBrand && CAR_MODELS[vehicleBrand] ? (
                CAR_MODELS[vehicleBrand].map((modelName) => (
                  <TouchableOpacity
                    key={modelName}
                    style={[
                      styles.pickerItem,
                      vehicleModel === modelName && styles.pickerItemActive
                    ]}
                    onPress={() => {
                      setVehicleModel(modelName);
                      setModelPickerVisible(false);
                    }}
                  >
                    <Text style={[
                      styles.pickerItemText,
                      vehicleModel === modelName && styles.pickerItemTextActive
                    ]}>
                      {modelName}
                    </Text>
                    {vehicleModel === modelName && (
                      <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                    )}
                  </TouchableOpacity>
                ))
              ) : (
                <View style={styles.pickerItem}>
                  <Text style={styles.pickerItemText}>
                    {vehicleBrand ? 'Bu marka için model bulunamadı' : 'Önce bir marka seçin'}
                  </Text>
                </View>
              )}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Part/Service Picker Modal */}
      <Modal
        visible={partPickerVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPartPickerVisible(false)}
        statusBarTranslucent={true}
      >
        <TouchableOpacity 
          style={styles.pickerModalContainer}
          activeOpacity={1}
          onPress={() => setPartPickerVisible(false)}
        >
          <TouchableOpacity 
            style={styles.pickerModalContent}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.pickerModalHeader}>
              <TouchableOpacity onPress={() => setPartPickerVisible(false)}>
                <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
              </TouchableOpacity>
              <Text style={styles.pickerModalTitle}>Parça/İşlem Seçin</Text>
              <View style={{ width: 24 }} />
            </View>

            <ScrollView 
              style={styles.pickerScrollView} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: spacing.xl }}
            >
              {VEHICLE_PARTS_AND_SERVICES.map((item) => (
                <TouchableOpacity
                  key={item.label}
                  style={[
                    styles.pickerItem,
                    partName === item.label && styles.pickerItemActive
                  ]}
                  onPress={() => {
                    setPartName(item.label);
                    setPartPickerVisible(false);
                  }}
                >
                  <View style={styles.pickerItemContent}>
                    <Ionicons 
                      name={item.icon} 
                      size={20} 
                      color={partName === item.label ? item.color : item.color + '80'} 
                      style={styles.pickerItemIcon}
                    />
                    <Text style={[
                      styles.pickerItemText,
                      partName === item.label && styles.pickerItemTextActive
                    ]}>
                      {item.label}
                    </Text>
                  </View>
                  {partName === item.label && (
                    <Ionicons name="checkmark-circle" size={24} color="#00D4AA" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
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
  headerTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
  },
  inputLabel: {
    ...typography.body,
    fontWeight: '600',
    marginBottom: spacing.sm,
    marginTop: spacing.md,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.backgroundTertiary,
    ...typography.body,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    color: colors.textPrimary,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  ratingRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: spacing.md,
  },
  saveButton: {
    backgroundColor: colors.primary,
    padding: spacing.md + 2,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.medium,
  },
  saveButtonText: {
    ...typography.button,
    color: colors.backgroundSecondary,
  },
  cityInputButton: {
    backgroundColor: colors.backgroundTertiary,
    borderRadius: borderRadius.lg,
    borderWidth: 1.5,
    borderColor: colors.cardBorder,
    marginBottom: spacing.md,
    minHeight: 50,
  },
  cityInputContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  cityInputText: {
    ...typography.body,
    flex: 1,
    color: colors.textPrimary,
  },
  cityInputPlaceholder: {
    color: colors.textMuted,
  },
  pickerModalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  pickerModalContent: {
    backgroundColor: colors.cardBackground,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '70%',
    ...shadows.large,
  },
  pickerModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  pickerModalTitle: {
    ...typography.h3,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  pickerScrollView: {
    maxHeight: 400,
  },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.cardBorder,
  },
  pickerItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: spacing.sm,
  },
  pickerItemIcon: {
    marginRight: spacing.xs,
  },
  pickerItemActive: {
    backgroundColor: '#00D4AA' + '10',
  },
  pickerItemText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  pickerItemTextActive: {
    color: '#00D4AA',
    fontWeight: '700',
  },
});

