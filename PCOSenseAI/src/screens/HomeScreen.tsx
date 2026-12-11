import React, { useState, useEffect, useRef } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity,
  StyleSheet, Dimensions, FlatList,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Upload, Sparkles, Moon, Droplets, Activity } from 'lucide-react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { useAppContext } from '../store/AppContext';
import { Reveal }    from '../components/Reveal';
import { GlassCard } from '../components/GlassCard';
import { CycleRing } from '../components/CycleRing';
import {
  Colors, Gradients, FontFamily, FontSize,
  Radius, Spacing, Shadows,
} from '../theme';
import type { RootTabParamList } from '../navigation/AppNavigator';

const { width: SCREEN_W } = Dimensions.get('window');
const phases = ['Menstrual', 'Follicular', 'Ovulatory', 'Luteal'] as const;

type NavProp = BottomTabNavigationProp<RootTabParamList>;

function AnimatedNumber({ target, duration = 1200, isDecimal = false, isFocused = true, style }: { target: number; duration?: number; isDecimal?: boolean; isFocused?: boolean; style?: any }) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!isFocused) {
      setValue(0);
      return;
    }

    let startTimestamp: number | null = null;
    let animId: number;

    const step = (timestamp: number) => {
      if (!startTimestamp) startTimestamp = timestamp;
      const progress = Math.min((timestamp - startTimestamp) / duration, 1);
      const currentValue = progress * target;
      setValue(currentValue);
      if (progress < 1) {
        animId = requestAnimationFrame(step);
      } else {
        setValue(target);
      }
    };
    animId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(animId);
  }, [target, duration, isFocused]);

  return <Text style={style}>{isDecimal ? value.toFixed(1) : Math.floor(value)}</Text>;
}

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<NavProp>();
  const isFocused = useIsFocused();
  const { report } = useAppContext();
  const { patient, cyclePhase, cycleDay, riskScore } = report;
  const phaseIdx = phases.indexOf(cyclePhase as (typeof phases)[number]);
  
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (isFocused) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocused]);

  // Extract real clinical parameters from patient report
  const lhVal = report.hormones.find(h => h.name === 'LH')?.value || 14.2;
  const fshVal = report.hormones.find(h => h.name === 'FSH')?.value || 5.1;
  const ratio = lhVal / fshVal;
  
  const insulinVal = report.hormones.find(h => h.name === 'Fasting Insulin')?.value || 18;

  const todayCards = [
    { Icon: Sparkles, label: 'Risk',    value: riskScore, isDecimal: false, suffix: '', gradient: Gradients.coral },
    { Icon: Droplets, label: 'LH:FSH',  value: ratio,     isDecimal: true,  suffix: '', gradient: Gradients.roseGold },
    { Icon: Activity, label: 'Insulin', value: insulinVal,isDecimal: false, suffix: ' µIU', gradient: Gradients.mint },
  ];

  const insights = [
    { title: 'Your Hormones This Week',  body: 'LH:FSH trending high — common in the follicular phase. We\'re watching.', gradient: Gradients.roseGold },
    { title: 'Nutrition Tip',            body: 'Pair carbs with protein + fat to soften insulin spikes through ovulation.', gradient: Gradients.amber },
    { title: 'Cycle Insight',            body: 'You\'re on day 8 — energy will climb. Schedule strength training now.',     gradient: Gradients.mint },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero ── */}
        <Reveal delay={0}>
          <Text style={styles.greeting}>Good morning</Text>
          <Text style={styles.heroTitle}>
            Hello,{' '}
            <GradientText text={patient.name} />
          </Text>
        </Reveal>

        {/* ── Cycle ring ── */}
        <Reveal delay={0.1} style={styles.ringWrap}>
          <CycleRing phaseIdx={phaseIdx} day={cycleDay} phase={cyclePhase} />
        </Reveal>

        {/* ── Today strip ── */}
        <Reveal delay={0.2}>
          <Text style={styles.sectionLabel}>Your Today</Text>
        </Reveal>
        <View style={styles.todayGrid}>
          {todayCards.map((t, i) => (
            <Reveal key={t.label} delay={0.25 + i * 0.05} style={styles.todayCard}>
              <GlassCard rounded="lg" style={styles.todayCardInner}>
                <LinearGradient
                  colors={t.gradient}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={styles.todayIcon}
                >
                  <t.Icon size={16} color={Colors.primaryForeground} />
                </LinearGradient>
                <Text style={styles.todayLabel}>{t.label}</Text>
                <Text style={styles.todayValue}>
                  <AnimatedNumber target={t.value} isDecimal={t.isDecimal} isFocused={isFocused} style={styles.todayValue} />
                  {t.suffix}
                </Text>
              </GlassCard>
            </Reveal>
          ))}
        </View>

        {/* ── Insights List (stacked vertically) ── */}
        <Reveal delay={0.4}>
          <Text style={styles.sectionLabel}>Insights</Text>
        </Reveal>
        <View style={styles.insightsList}>
          {insights.map((c, i) => (
            <Reveal key={c.title} delay={0.45 + i * 0.08}>
              <GlassCard rounded="xl" style={styles.insightCard}>
                {/* Top gradient strip */}
                <LinearGradient
                  colors={c.gradient}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={styles.insightStrip}
                />
                <View style={styles.insightBody}>
                  <Text style={styles.insightTitle}>{c.title}</Text>
                  <Text style={styles.insightDesc}>{c.body}</Text>
                </View>
              </GlassCard>
            </Reveal>
          ))}
        </View>

        {/* ── Sleep strip ── */}
        <Reveal delay={0.6}>
          <GlassCard rounded="xl" style={styles.sleepCard}>
            <Moon size={20} color={Colors.accent} />
            <Text style={styles.sleepText}>
              Recommended sleep tonight:{' '}
              <Text style={styles.sleepBold}>8 Hours</Text>
              {' '}— supports recovery and balances cortisol pathways.
            </Text>
          </GlassCard>
        </Reveal>

        {/* Bottom padding so FAB doesn't cover content */}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── Floating "New Report" CTA ── */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => nav.navigate('Analyze')}
        activeOpacity={0.85}
        accessibilityLabel="New Report"
      >
        <LinearGradient
          colors={Gradients.roseGold}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.fabInner}
        >
          <Upload size={16} color={Colors.primaryForeground} />
          <Text style={styles.fabText}>New Report</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
}

// ── Inline gradient text (rose-gold) ────────────────────────────────────────
function GradientText({ text }: { text: string }) {
  // On Android/iOS we can't clip a gradient to text easily without MaskedView.
  // We use the primary rose-gold color as a close approximation.
  return <Text style={styles.gradientText}>{text}</Text>;
}

// ── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },

  greeting: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 4,
  },
  heroTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['4xl'],
    color: Colors.foreground,
    marginTop: 4,
    letterSpacing: -0.5,
  },
  gradientText: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['4xl'],
    color: Colors.roseGold,
    letterSpacing: -0.5,
  },

  ringWrap: { marginTop: 32, alignItems: 'center' },

  sectionLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 2.5,
    marginTop: 40,
    marginBottom: 12,
  },

  todayGrid: { flexDirection: 'row', gap: 12 },
  todayCard: { flex: 1 },
  todayCardInner: { padding: 16 },
  todayIcon: {
    width: 36, height: 36,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  todayLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 10,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },
  todayValue: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.lg,
    color: Colors.foreground,
  },

  insightsList: { gap: 12 },
  insightCard: { overflow: 'hidden' },
  insightStrip: { height: 4, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl },
  insightBody: { padding: 20 },
  insightTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.lg,
    color: Colors.foreground,
    lineHeight: 24,
  },
  insightDesc: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    marginTop: 8,
    lineHeight: 20,
  },

  sleepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    marginTop: 32,
  },
  sleepText: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    lineHeight: 20,
  },
  sleepBold: {
    fontFamily: FontFamily.sansSemiBold,
    color: Colors.foreground,
  },

  fab: {
    position: 'absolute',
    bottom: 112,
    right: 20,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    ...Shadows.glow,
    zIndex: 40,
  },
  fabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  fabText: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.sm,
    color: Colors.primaryForeground,
  },
});
