import React, { useEffect } from 'react';
import Svg, { Circle } from 'react-native-svg';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors, FontFamily, FontSize } from '../theme';

const phases = ['Menstrual', 'Follicular', 'Ovulatory', 'Luteal'] as const;
const phaseColors = [Colors.coral, Colors.roseGold, Colors.accent, Colors.midnight];

// Map color names to actual colors
const colorMap: Record<string, string> = {
  coral: Colors.coral,
  roseGold: Colors.roseGold,
  accent: Colors.accent,
  midnight: Colors.midnight,
};

interface CycleRingProps {
  phaseIdx: number;
  day: number;
  phase: string;
}

/**
 * CycleRing — 4-segment SVG ring with pulsing glow.
 * Matches the web CycleRing component exactly.
 */
export function CycleRing({ phaseIdx, day, phase }: CycleRingProps) {
  const size = 220;
  const r = size / 2 - 14;
  const circumference = 2 * Math.PI * r;
  const segLen = circumference / phases.length;

  const glowScale = useSharedValue(1);

  useEffect(() => {
    glowScale.value = withRepeat(
      withSequence(
        withTiming(1.08, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Pulsing glow behind ring */}
      <Animated.View
        style={[
          {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: Colors.roseGold,
            opacity: 0.2,
          },
          glowStyle,
        ]}
      />

      {/* Ring SVG — rotated -90° to start from top */}
      <Svg
        width={size}
        height={size}
        style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}
      >
        {phases.map((_, i) => {
          const offset = -(i * segLen);
          const isActive = i === phaseIdx;
          const colorsArr = [Colors.coral, Colors.roseGold, Colors.accent, Colors.midnight];
          return (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={colorsArr[i]}
              strokeWidth={isActive ? 14 : 6}
              fill="none"
              strokeDasharray={`${segLen - 6} ${circumference}`}
              strokeDashoffset={offset}
              opacity={isActive ? 1 : 0.35}
              strokeLinecap="round"
            />
          );
        })}
      </Svg>

      {/* Center labels */}
      <View style={styles.center}>
        <Text style={styles.dayLabel}>Day {day}</Text>
        <Text style={styles.phase}>{phase}</Text>
        <Text style={styles.phaseSmall}>phase</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
  },
  dayLabel: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  phase: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['3xl'],
    color: Colors.foreground,
  },
  phaseSmall: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    marginTop: 4,
  },
});
