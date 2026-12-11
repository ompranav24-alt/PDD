import React, { useEffect } from 'react';
import Svg, { Circle, Defs, Filter, FeDropShadow } from 'react-native-svg';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
  useDerivedValue,
} from 'react-native-reanimated';
import { Colors, FontFamily, FontSize } from '../theme';
import { tierColor, tierLabel } from '../theme/colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface RadialGaugeProps {
  score: number;
  size?: number;
}

/**
 * RadialGauge — SVG animated arc with count-up number.
 * Matches the web RadialGauge.tsx exactly.
 */
export function RadialGauge({ score, size = 260 }: RadialGaugeProps) {
  const r = size / 2 - 14;
  const circumference = 2 * Math.PI * r;
  const color = tierColor(score);
  const label = tierLabel(score);

  const progress = useSharedValue(0);
  const displayScore = useSharedValue(0);

  useEffect(() => {
    const easing = Easing.bezier(0.34, 1.56, 0.64, 1);
    progress.value = withTiming(score / 100, { duration: 1600, easing });
    displayScore.value = withTiming(score, { duration: 1600, easing });
  }, [score]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: `${progress.value * circumference} ${circumference}`,
  }));

  // Derive integer display value
  const [display, setDisplay] = React.useState(0);
  useDerivedValue(() => {
    // RN Reanimated worklet-safe way to read rounded value
    return Math.round(displayScore.value);
  });

  // Use a JS-side listener for the display number
  useEffect(() => {
    const easing = Easing.bezier(0.34, 1.56, 0.64, 1);
    let frame: NodeJS.Timeout;
    const start = Date.now();
    const duration = 1600;
    const animate = () => {
      const elapsed = Date.now() - start;
      const t = Math.min(elapsed / duration, 1);
      setDisplay(Math.round(t * score));
      if (t < 1) frame = setTimeout(animate, 16);
    };
    frame = setTimeout(animate, 16);
    return () => clearTimeout(frame);
  }, [score]);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Rotated -90° to start arc from top */}
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        {/* Track */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={Colors.glassBorder}
          strokeWidth={12}
          fill="none"
        />
        {/* Animated arc */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={12}
          fill="none"
          strokeLinecap="round"
          animatedProps={animatedProps}
        />
      </Svg>

      {/* Center content */}
      <View style={styles.center}>
        <Text style={styles.label}>Risk Score</Text>
        <Text style={[styles.score, { color }]}>{display}</Text>
        <View style={[styles.badge, { borderColor: Colors.glassBorder }]}>
          <Text style={[styles.badgeText, { color }]}>{label}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  score: {
    fontFamily: FontFamily.displaySemiBold,
    fontSize: 72,
    lineHeight: 80,
  },
  badge: {
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
  },
});
