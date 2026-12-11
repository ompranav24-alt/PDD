import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { Colors, Radius, Shadows } from '../theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  strong?: boolean;
  rounded?: keyof typeof Radius;
}

/**
 * GlassCard — mirrors the .glass and .glass-strong CSS utilities.
 * Semi-transparent background with glassBorder border.
 */
export function GlassCard({
  children,
  style,
  strong = false,
  rounded = 'xl',
}: GlassCardProps) {
  return (
    <View
      style={[
        styles.base,
        strong ? styles.strong : styles.normal,
        { borderRadius: Radius[rounded] },
        Shadows.card,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    overflow: 'hidden',
  },
  normal: {
    backgroundColor: Colors.glass,
  },
  strong: {
    backgroundColor: Colors.glassStrong,
  },
});
