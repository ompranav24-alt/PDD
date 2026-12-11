import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Keyboard } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Home, FlaskConical, FileText, Salad, User } from 'lucide-react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Colors, FontFamily, FontSize, Gradients, Radius, Shadows } from '../theme';

const TABS = [
  { name: 'Home',     label: 'Home',    Icon: Home },
  { name: 'Analyze',  label: 'Analyze', Icon: FlaskConical },
  { name: 'Report',   label: 'Report',  Icon: FileText },
  { name: 'Wellness', label: 'Wellness',Icon: Salad },
  { name: 'Profile',  label: 'Profile', Icon: User },
] as const;

const TAB_W = 58; // min-w-[58px]

export function CustomTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const activeIdx = state.index;
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Pill position animation — ALL hooks must be called before any conditional return
  const pillX = useSharedValue(activeIdx * TAB_W);

  useEffect(() => {
    pillX.value = withTiming(activeIdx * TAB_W, {
      duration: 220,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
  }, [activeIdx]);

  const pillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
  }));

  // Conditional return AFTER all hooks have been called
  if (keyboardVisible) return null;

  return (
    <View
      style={[
        styles.wrapper,
        { paddingBottom: Math.max(insets.bottom, 8) },
      ]}
    >
      <View style={styles.bar}>
        {/* Sliding pill indicator */}
        <Animated.View style={[styles.pillWrapper, pillStyle]} pointerEvents="none">
          <LinearGradient
            colors={Gradients.roseGold}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.pill}
          />
        </Animated.View>

        {/* Tab buttons */}
        {TABS.map((tab, i) => {
          const active = i === activeIdx;
          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tab}
              onPress={() => navigation.navigate(tab.name)}
              accessibilityLabel={tab.label}
              accessibilityRole="button"
              activeOpacity={0.7}
            >
              <tab.Icon
                size={20}
                color={active ? Colors.primaryForeground : Colors.mutedForeground}
                strokeWidth={active ? 2.4 : 1.8}
              />
              <Text style={[styles.label, { color: active ? Colors.primaryForeground : Colors.mutedForeground }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 50,
  },
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.glassStrong,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingHorizontal: 8,
    paddingVertical: 8,
    ...Shadows.card,
    position: 'relative',
    overflow: 'hidden',
  },
  pillWrapper: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: TAB_W,
    bottom: 8,
    borderRadius: Radius.pill,
    overflow: 'hidden',
  },
  pill: {
    flex: 1,
    borderRadius: Radius.pill,
  },
  tab: {
    width: TAB_W,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    gap: 2,
    borderRadius: Radius.pill,
  },
  label: {
    fontFamily: FontFamily.sansMedium,
    fontSize: 10,
  },
});
