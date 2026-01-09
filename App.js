import React, { useEffect, useState, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View, Animated, Text, ActivityIndicator, Platform, TouchableOpacity, Image, useColorScheme } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LottieView from 'lottie-react-native';
import { colors, shadows, borderRadius, spacing, typography } from './src/constants/theme';
import { updateAllReminders } from './src/services/notificationService';
import { getVehicles } from './src/services/database';
import { onAuthStateChange, getCurrentUser } from './src/services/authService';
import './src/config/firebase'; // Initialize Firebase

// Screens
import HomeScreen from './src/screens/HomeScreen';
import ExpensesScreen from './src/screens/ExpensesScreen';
import AddExpenseScreen from './src/screens/AddExpenseScreen';
import FuelScreen from './src/screens/FuelScreen';
import AddFuelScreen from './src/screens/AddFuelScreen';
import MaintenanceScreen from './src/screens/MaintenanceScreen';
import AddMaintenanceScreen from './src/screens/AddMaintenanceScreen';
import VehicleHealthScreen from './src/screens/VehicleHealthScreen';
import RepairShareScreen from './src/screens/RepairShareScreen';
import AddRepairShareScreen from './src/screens/AddRepairShareScreen';
import RepairShareFilterScreen from './src/screens/RepairShareFilterScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import AnalyticsScreen from './src/screens/AnalyticsScreen';
import LoginScreen from './src/screens/LoginScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

function HomeStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ title: 'Arabam', headerShown: false }} />
      <Stack.Screen name="VehicleHealth" component={VehicleHealthScreen} options={{ title: 'Araç Sağlığı', headerShown: false }} />
      <Stack.Screen name="Analytics" component={AnalyticsScreen} options={{ title: 'AI Analizler' }} />
    </Stack.Navigator>
  );
}

function ExpensesStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="ExpensesMain" component={ExpensesScreen} options={{ title: 'Masraflar', headerShown: false }} />
      <Stack.Screen name="AddExpense" component={AddExpenseScreen} options={{ title: 'Masraf Ekle', headerShown: false }} />
    </Stack.Navigator>
  );
}

function FuelStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="FuelMain" component={FuelScreen} options={{ title: 'Yakıt', headerShown: false }} />
      <Stack.Screen name="AddFuel" component={AddFuelScreen} options={{ title: 'Yakıt Ekle', headerShown: false }} />
    </Stack.Navigator>
  );
}

function MaintenanceStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="MaintenanceMain" component={MaintenanceScreen} options={{ title: 'Bakım', headerShown: false }} />
      <Stack.Screen name="AddMaintenance" component={AddMaintenanceScreen} options={{ title: 'Bakım Ekle', headerShown: false }} />
    </Stack.Navigator>
  );
}

function RepairShareStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="RepairShareMain" component={RepairShareScreen} options={{ title: 'Tamir Paylaşım', headerShown: false }} />
      <Stack.Screen name="AddRepairShare" component={AddRepairShareScreen} options={{ title: 'Tamir Paylaşımı Ekle', headerShown: false }} />
      <Stack.Screen name="RepairShareFilter" component={RepairShareFilterScreen} options={{ title: 'Filtrele', headerShown: false }} />
    </Stack.Navigator>
  );
}

function ProfileStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { 
          backgroundColor: colors.backgroundSecondary,
          elevation: 0,
          shadowOpacity: 0,
        },
        headerTintColor: colors.primary,
        headerTitleStyle: { 
          fontWeight: '700', 
          color: colors.textPrimary,
          fontSize: 18,
        },
        headerShadowVisible: false,
        cardStyle: { backgroundColor: colors.background },
        transitionSpec: {
          open: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
          close: {
            animation: 'timing',
            config: {
              duration: 300,
            },
          },
        },
      }}
    >
      <Stack.Screen name="ProfileMain" component={ProfileScreen} options={{ title: 'Profil', headerShown: false }} />
    </Stack.Navigator>
  );
}

// Modern iOS Native Bottom Navigation Bar
function CustomTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  
  // Icon sources - using existing icons exactly as they are
  const iconSources = {
    Home: require('./assets/icon/anasayfa.png'),
    Expenses: require('./assets/icon/masraflar.png'),
    Fuel: require('./assets/icon/yakıt.png'),
    Maintenance: require('./assets/icon/bakım.png'),
    RepairShare: require('./assets/icon/paylasım.png'),
    Profile: require('./assets/icon/profil.png'),
  };
  
  // Separate Home from side routes
  const allRoutes = state.routes;
  const homeRoute = allRoutes.find(r => r.name === 'Home');
  const sideRoutes = allRoutes.filter(r => r.name !== 'Home');
  const leftRoutes = sideRoutes.slice(0, 3);
  const rightRoutes = sideRoutes.slice(3);
  
  // Simple tap feedback animations
  const scaleAnimsRef = useRef({});
  
  allRoutes.forEach((route) => {
    if (!scaleAnimsRef.current[route.key]) {
      scaleAnimsRef.current[route.key] = new Animated.Value(1);
    }
  });
  
  const handlePress = (route, onPressCallback) => {
    const scaleAnim = scaleAnimsRef.current[route.key];
    if (!scaleAnim) return;
    
    // Elegant tap feedback: subtle scale
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.92,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
    
    onPressCallback();
  };
  
  const renderSideIcon = (route, isLeft = true) => {
    const { options } = descriptors[route.key];
    const focused = state.index === state.routes.findIndex(r => r.key === route.key);
    const iconSource = iconSources[route.name];
    
    const onPress = () => {
      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });
      if (!focused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };
    
    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="button"
        accessibilityState={focused ? { selected: true } : {}}
        accessibilityLabel={options.tabBarAccessibilityLabel}
        testID={options.tabBarTestID}
        onPress={() => handlePress(route, onPress)}
        style={styles.sideButton}
        activeOpacity={0.7}
      >
        <Animated.View 
          style={[
            styles.sideIconContainer,
            { transform: [{ scale: scaleAnimsRef.current[route.key] || 1 }] }
          ]}
        >
          <Image 
            source={iconSource}
            style={[
              styles.sideIcon,
              { opacity: focused ? 1 : 0.5 }
            ]}
            resizeMode="contain"
          />
          {focused && <View style={styles.activeIndicator} />}
        </Animated.View>
      </TouchableOpacity>
    );
  };
  
  return (
    <View style={[styles.tabBarWrapper, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {/* Floating Pill Container */}
      <View style={styles.tabBarContainer}>
        {/* Background - MORE VISIBLE */}
        {Platform.OS === 'ios' ? (
          <BlurView 
            intensity={40}
            style={StyleSheet.absoluteFill}
            tint={isDark ? 'dark' : 'light'}
          />
        ) : (
          <View 
            style={[
              StyleSheet.absoluteFill,
              styles.tabBarBackground,
              { 
                backgroundColor: isDark 
                  ? 'rgba(15, 15, 15, 0.95)' 
                  : 'rgba(255, 255, 255, 0.95)',
              }
            ]} 
          />
        )}
        
        {/* Icons Row */}
        <View style={styles.iconsRow}>
          {/* Left Icons */}
          {leftRoutes.map(route => renderSideIcon(route, true))}
          
          {/* Center Home Button - Elevated */}
          {homeRoute && (() => {
            const { options } = descriptors[homeRoute.key];
            const focused = state.index === state.routes.findIndex(r => r.key === homeRoute.key);
            const iconSource = iconSources[homeRoute.name];
            
            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: homeRoute.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(homeRoute.name);
              }
            };
            
            return (
              <TouchableOpacity
                key={homeRoute.key}
                accessibilityRole="button"
                accessibilityState={focused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel}
                testID={options.tabBarTestID}
                onPress={() => handlePress(homeRoute, onPress)}
                style={styles.centerButton}
                activeOpacity={0.8}
              >
                <Animated.View
                  style={[
                    styles.centerButtonContainer,
                    {
                      transform: [
                        { scale: Animated.multiply(scaleAnimsRef.current[homeRoute.key] || 1, focused ? 1.15 : 1) },
                        { translateY: -12 }
                      ],
                      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
                    }
                  ]}
                >
                  <Image 
                    source={iconSource}
                    style={styles.centerIcon}
                    resizeMode="contain"
                  />
                </Animated.View>
              </TouchableOpacity>
            );
          })()}
          
          {/* Right Icons */}
          {rightRoutes.map(route => renderSideIcon(route, false))}
        </View>
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeStack} 
        options={{ title: 'Ana Sayfa' }}
      />
      <Tab.Screen 
        name="Expenses" 
        component={ExpensesStack} 
        options={{ title: 'Masraflar' }}
      />
      <Tab.Screen 
        name="Fuel" 
        component={FuelStack} 
        options={{ title: 'Yakıt' }}
      />
      <Tab.Screen 
        name="Maintenance" 
        component={MaintenanceStack} 
        options={{ title: 'Bakım' }}
      />
      <Tab.Screen 
        name="RepairShare" 
        component={RepairShareStack} 
        options={{ title: 'Tamir Paylaşım' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileStack} 
        options={{ title: 'Profil' }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Minimum loading süresi (animasyonun görünmesi için)
    const minLoadingTime = 1500; // 1.5 saniye
    const startTime = Date.now();

    // İlk yüklemede mevcut kullanıcıyı kontrol et
    // Bu sayede uygulama açıldığında hemen kullanıcı bilgisi alınır
    // Firebase Authentication otomatik olarak oturum bilgisini saklar
    const currentUser = getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
    }

    // Auth state değişikliklerini dinle
    // Firebase onAuthStateChanged hemen mevcut auth state ile callback'i çağırır
    // Eğer kullanıcı daha önce giriş yaptıysa, currentUser null olmayacak ve ana ekran gösterilecek
    const unsubscribe = onAuthStateChange((currentUser) => {
      console.log('Auth state changed:', currentUser ? 'User logged in' : 'User logged out');
      setUser(currentUser);
      
      // Minimum loading süresini kontrol et
      const elapsedTime = Date.now() - startTime;
      const remainingTime = Math.max(0, minLoadingTime - elapsedTime);
      
      setTimeout(() => {
        setLoading(false);
      }, remainingTime);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    // Kullanıcı giriş yaptığında hatırlatıcıları güncelle
    if (user && user.uid) {
      const initializeReminders = async () => {
        try {
          // Kısa bir gecikme ekle ki auth.currentUser tam olarak hazır olsun
          await new Promise(resolve => setTimeout(resolve, 500));
          const vehicles = await getVehicles();
          if (vehicles && vehicles.length > 0) {
            await updateAllReminders();
          }
        } catch (error) {
          console.error('Error initializing reminders:', error);
          // Hata durumunda sessizce devam et
        }
      };
      initializeReminders();
    }
  }, [user]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LottieView
          source={require('./assets/lottie/login.json')}
          autoPlay
          loop
          style={styles.lottieAnimation}
          resizeMode="contain"
          speed={1}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}
        >
          <Stack.Screen 
            name="MainTabs" 
            component={MainTabs} 
          />
          <Stack.Screen 
            name="Login" 
            component={LoginScreen} 
            options={{ 
              title: 'Giriş Yap', 
              headerShown: false,
              presentation: 'fullScreenModal',
            }} 
          />
        </Stack.Navigator>
      </NavigationContainer>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  lottieAnimation: {
    width: '100%',
    height: '100%',
    maxWidth: 400,
    maxHeight: 400,
  },
  // Modern iOS Native Bottom Navigation Bar
  tabBarWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  tabBarContainer: {
    width: '100%',
    height: 72,
    borderRadius: 28,
    overflow: 'visible',
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.12,
          shadowRadius: 24,
        }
      : {
          elevation: 10,
        }
    ),
  },
  tabBarBackground: {
    borderRadius: 24,
  },
  iconsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    height: '100%',
    position: 'relative',
    paddingHorizontal: 8,
  },
  // Side Icons
  sideButton: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sideIconContainer: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  sideIcon: {
    width: 26,
    height: 26,
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  // Center Home Button - VISIBLY ELEVATED
  centerButton: {
    position: 'absolute',
    left: '50%',
    marginLeft: -32,
    zIndex: 100,
    width: 64,
    height: 64,
    justifyContent: 'center',
    alignItems: 'center',
    top: -12, // More elevated
  },
  centerButtonContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.backgroundSecondary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.primary + '20',
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.25,
          shadowRadius: 16,
        }
      : {
          elevation: 10,
        }
    ),
  },
  centerIcon: {
    width: 36,
    height: 36,
  },
});

