import React from 'react';
import Svg, { Circle } from 'react-native-svg';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors, FontFamily, FontSize } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface MacroItem {
  label: string;
  pct: number;
  color: string; // key into Colors
}

interface MacroDonutProps {
  macros: MacroItem[];
  size?: number;
}

// Map color key to actual color value
const colorKeyMap: Record<string, string> = {
  roseGold: Colors.roseGold,
  amber: Colors.amber,
  mint: Colors.mint,
  coral: Colors.coral,
};

/**
 * MacroDonut — animated SVG donut chart matching web MacroDonut.
 */
export function MacroDonut({ macros, size = 120 }: MacroDonutProps) {
  const r = size / 2 - 12;
  const circumference = 2 * Math.PI * r;

  // Cumulative offset tracker
  let acc = 0;

  return (
    <Svg
      width={size}
      height={size}
      style={{ transform: [{ rotate: '-90deg' }] }}
    >
      {/* Track */}
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={Colors.glass}
        strokeWidth={14}
        fill="none"
      />
      {macros.map((m, i) => {
        const seg = (m.pct / 100) * circumference;
        const offset = -acc;
        acc += seg + 4;
        return (
          <AnimatedMacroArc
            key={m.label}
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colorKeyMap[m.color] ?? Colors.roseGold}
            seg={seg}
            circumference={circumference}
            offset={offset}
            delay={i * 100}
          />
        );
      })}
    </Svg>
  );
}

function AnimatedMacroArc({
  cx, cy, r, stroke, seg, circumference, offset, delay,
}: {
  cx: number; cy: number; r: number;
  stroke: string; seg: number;
  circumference: number; offset: number; delay: number;
}) {
  const progress = useSharedValue(0);

  React.useEffect(() => {
    progress.value = withDelay(
      delay,
      withTiming(1, { duration: 900, easing: Easing.bezier(0.34, 1.4, 0.64, 1) }),
    );
  }, []);

  const animatedProps = useAnimatedProps(() => ({
    strokeDasharray: `${progress.value * (seg - 4)} ${circumference}`,
    strokeDashoffset: offset,
  }));

  return (
    <AnimatedCircle
      cx={cx} cy={cy} r={r}
      stroke={stroke}
      strokeWidth={14}
      fill="none"
      strokeLinecap="round"
      animatedProps={animatedProps}
    />
  );
}
