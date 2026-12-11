import React, { useEffect } from 'react';
import { ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';

interface RevealProps {
  children: React.ReactNode;
  delay?: number;   // seconds (matches web convention)
  style?: ViewStyle;
}

/**
 * Reveal — matches the web Framer Motion scroll-reveal animation.
 * opacity: 0→1, translateY: 24→0, spring-ish easing, 600ms.
 */
export function Reveal({ children, delay = 0, style }: RevealProps) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(24);

  useEffect(() => {
    const delayMs = delay * 1000;
    const easing = Easing.bezier(0.34, 1.56, 0.64, 1);
    opacity.value = withDelay(delayMs, withTiming(1, { duration: 600, easing }));
    translateY.value = withDelay(delayMs, withTiming(0, { duration: 600, easing }));
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[animStyle, style]}>
      {children}
    </Animated.View>
  );
}
