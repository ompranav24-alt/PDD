import 'react-native-reanimated';
import React from 'react';
import { View, StyleSheet, StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  useFonts,
  Fraunces_400Regular,
  Fraunces_500Medium,
  Fraunces_600SemiBold,
  Fraunces_700Bold,
} from '@expo-google-fonts/fraunces';
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from '@expo-google-fonts/dm-sans';
import { LinearGradient } from 'expo-linear-gradient';
import { AppNavigator } from './src/navigation/AppNavigator';
import { Colors } from './src/theme';

import { AppProvider } from './src/store/AppContext';

export default function App() {
  const [fontsLoaded] = useFonts({
    Fraunces_400Regular,
    Fraunces_500Medium,
    Fraunces_600SemiBold,
    Fraunces_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
  });

  if (!fontsLoaded) {
    // Render solid background while fonts load (matches app background)
    return <View style={styles.loading} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} translucent />

      {/* Mesh gradient background — fixed behind everything */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* Top-left plum blob */}
        <LinearGradient
          colors={['#4D2E66', 'transparent']}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[styles.blob, { top: -40, left: -60, width: 260, height: 260 }]}
        />
        {/* Top-right rose blob */}
        <LinearGradient
          colors={['#6A3068', 'transparent']}
          start={{ x: 1, y: 0 }} end={{ x: 0, y: 1 }}
          style={[styles.blob, { top: -20, right: -40, width: 220, height: 220 }]}
        />
        {/* Bottom-left coral blob */}
        <LinearGradient
          colors={['#4D3030', 'transparent']}
          start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }}
          style={[styles.blob, { bottom: 100, left: -40, width: 200, height: 200 }]}
        />
        {/* Bottom-right midnight blob */}
        <LinearGradient
          colors={['#3D2766', 'transparent']}
          start={{ x: 1, y: 1 }} end={{ x: 0, y: 0 }}
          style={[styles.blob, { bottom: 60, right: -40, width: 240, height: 240 }]}
        />
      </View>

      <AppProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  blob: {
    position: 'absolute',
    borderRadius: 999,
    opacity: 0.8,
  },
});
