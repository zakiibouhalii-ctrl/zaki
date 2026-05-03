import '../src/i18n'; // init i18n
import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, I18nManager } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

import { useAuthStore, useLangStore } from './src/store';
import { colors } from './src/theme';

// Screens
import LanguageScreen        from './src/screens/auth/LanguageScreen';
import OnboardingScreen      from './src/screens/auth/OnboardingScreen';
import { LoginScreen, OTPScreen } from './src/screens/auth/LoginScreen';
import HomeScreen            from './src/screens/buyer/HomeScreen';
import { BrowseScreen, FavoritesScreen } from './src/screens/buyer/BrowseScreen';
import { OfferDetailScreen, ConfirmationScreen } from './src/screens/buyer/OfferDetailScreen';
import ProfileScreen         from './src/screens/shared/ProfileScreen';
import AccountScreen         from './src/screens/shared/AccountScreen';
import { PublishOfferScreen, MyOffersScreen } from './src/screens/seller/SellerScreens';

SplashScreen.preventAutoHideAsync();

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// ─── TAB ICONS ───────────────────────────────────────────────────
const TAB_ICONS = {
  Discover:  { active: '🧭', inactive: '🧭' },
  Browse:    { active: '🔍', inactive: '🔍' },
  Delivery:  { active: '📦', inactive: '📦' },
  Favorites: { active: '❤️',  inactive: '🤍' },
  Profile:   { active: '👤', inactive: '👤' },
};

function TabIcon({ name, focused }) {
  return (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>
      {focused ? TAB_ICONS[name]?.active : TAB_ICONS[name]?.inactive}
    </Text>
  );
}

// ─── MAIN TABS ───────────────────────────────────────────────────
function MainTabs() {
  const { t } = useTranslation();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textHint,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500', marginTop: -2 },
        tabBarStyle: {
          borderTopWidth: 0.5, borderTopColor: colors.border,
          paddingBottom: 8, paddingTop: 4, height: 64,
          backgroundColor: colors.white,
        },
      })}
    >
      <Tab.Screen name="Discover"  component={HomeScreen}      options={{ tabBarLabel: t('tabs.discover') }} />
      <Tab.Screen name="Browse"    component={BrowseScreen}    options={{ tabBarLabel: t('tabs.browse') }} />
      <Tab.Screen name="Delivery"  component={MyOffersScreen}  options={{ tabBarLabel: t('tabs.delivery') }} />
      <Tab.Screen name="Favorites" component={FavoritesScreen} options={{ tabBarLabel: t('tabs.favorites') }} />
      <Tab.Screen name="Profile"   component={ProfileScreen}   options={{ tabBarLabel: t('tabs.profile') }} />
    </Tab.Navigator>
  );
}

// ─── AUTH STACK ──────────────────────────────────────────────────
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Language"   component={LanguageScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Login"      component={LoginScreen} />
      <Stack.Screen name="OTP"        component={OTPScreen} />
    </Stack.Navigator>
  );
}

// ─── ROOT NAVIGATOR ──────────────────────────────────────────────
function RootNavigator() {
  const { token } = useAuthStore();
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token ? (
        <>
          <Stack.Screen name="Main"         component={MainTabs} />
          <Stack.Screen name="OfferDetail"  component={OfferDetailScreen} options={{ presentation: 'card' }} />
          <Stack.Screen name="Confirmation" component={ConfirmationScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="PublishOffer" component={PublishOfferScreen} options={{ presentation: 'modal' }} />
          <Stack.Screen name="MyOffers"     component={MyOffersScreen} />
          <Stack.Screen name="Account"      component={AccountScreen} options={{ presentation: 'modal' }} />
        </>
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
}

// ─── APP ─────────────────────────────────────────────────────────
export default function App() {
  const [appReady, setAppReady] = useState(false);
  const { setToken, setUser } = useAuthStore();
  const { setLang } = useLangStore();

  const [fontsLoaded] = useFonts({
    Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold,
  });

  useEffect(() => {
    const init = async () => {
      try {
        // Charger la langue sauvegardée
        const savedLang = await AsyncStorage.getItem('@matramich_lang');
        if (savedLang) {
          setLang(savedLang);
          if (savedLang === 'ar') I18nManager.forceRTL(true);
        }
        // Charger le token JWT
        const token = await AsyncStorage.getItem('@matramich_token');
        const userStr = await AsyncStorage.getItem('@matramich_user');
        if (token && userStr) {
          setToken(token);
          setUser(JSON.parse(userStr));
        }
      } catch (e) {
        console.warn('Init error:', e);
      } finally {
        setAppReady(true);
      }
    };
    init();
  }, []);

  useEffect(() => {
    if (appReady && fontsLoaded) SplashScreen.hideAsync();
  }, [appReady, fontsLoaded]);

  if (!appReady || !fontsLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 40, fontWeight: '700', color: '#fff' }}>
          matra<Text style={{ color: '#F39C12' }}>mich</Text>
        </Text>
        <ActivityIndicator color="#fff" style={{ marginTop: 24 }} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
