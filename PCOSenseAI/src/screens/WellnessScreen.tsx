import React, { useState, useEffect, useRef } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity,
  StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withTiming, Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Moon, ExternalLink } from 'lucide-react-native';
import { useAppContext } from '../store/AppContext';
import { Reveal }    from '../components/Reveal';
import { GlassCard } from '../components/GlassCard';
import { MacroDonut } from '../components/MacroDonut';
import {
  Colors, Gradients, FontFamily, FontSize,
  Radius, Spacing, Shadows,
} from '../theme';

const TABS = ['Nutrition', 'Activity', 'Lifestyle'] as const;
type Tab = (typeof TABS)[number];

const gradientMap: Record<string, [string, string]> = {
  roseGold: Gradients.roseGold,
  mint:     Gradients.mint,
  amber:    Gradients.amber,
  coral:    Gradients.coral,
};

const colorMap: Record<string, string> = {
  roseGold: Colors.roseGold,
  mint:     Colors.mint,
  amber:    Colors.amber,
  coral:    Colors.coral,
};

const stressTips: Record<string, string> = {
  '😌': 'Wonderful! Keep prioritizing restful pauses today.',
  '🙂': 'Great to hear. A balanced nervous system is key.',
  '😐': 'Steady. Remember to take a few deep belly breaths.',
  '😟': 'Take it easy. Maybe a 5-minute warm herbal tea break?',
  '😣': 'High cortisol alert. Swap high-intensity tasks for gentle stretching or a short walk.'
};

function getWorkoutDuration(phase: string): string {
  switch (phase?.toLowerCase()) {
    case 'menstrual': return '20-30 Min';
    case 'follicular': return '35-45 Min';
    case 'ovulatory': return '40-50 Min';
    case 'luteal': return '25-35 Min';
    default: return '30 Min';
  }
}

function getWorkoutIntensity(phase: string): string {
  switch (phase?.toLowerCase()) {
    case 'menstrual': return 'Low';
    case 'follicular': return 'Medium-High';
    case 'ovulatory': return 'High';
    case 'luteal': return 'Low-Medium';
    default: return 'Medium';
  }
}

function getWorkoutDescription(phase: string): string {
  switch (phase?.toLowerCase()) {
    case 'menstrual':
      return 'During menstruation, hormone levels are low, and energy is naturally lower. Prioritize restorative, gentle movements to promote pelvic circulation without overtaxing your body.';
    case 'follicular':
      return 'Your energy and tolerance to stress are highest during the follicular phase. Lean into resistance training to build strength, optimize hormone sensitivity, and boost metabolism.';
    case 'ovulatory':
      return 'Estrogen peaks, bringing high physical strength, endurance, and confidence. This is the optimal window to push your physical limits with demanding workouts or high-intensity intervals.';
    case 'luteal':
      return 'Progesterone rises, which can increase body temperature, resting heart rate, and fatigue. Pivot toward steady-state aerobic exercises and strength training to manage cortisol.';
    default:
      return 'Support your hormones by adjusting your physical activity to match your body’s monthly cycle phases.';
  }
}

function getWorkoutExercises(phase: string): string[] {
  switch (phase?.toLowerCase()) {
    case 'menstrual':
      return [
        'Gentle restorative yoga (Yin/Hatha) — 15 mins',
        'Light walking or dynamic pelvic stretches — 10 mins',
        'Diaphragmatic deep breathing exercises — 5 mins'
      ];
    case 'follicular':
      return [
        'Warm-up mobility work — 5 mins',
        'Goblet Squats — 3 sets of 10 reps',
        'Dumbbell Shoulder Press — 3 sets of 12 reps',
        'Plank hold — 3 sets of 45 seconds',
        'Cool-down dynamic stretching — 5 mins'
      ];
    case 'ovulatory':
      return [
        'Dynamic active warm-up — 5 mins',
        'High Intensity Interval Training (HIIT) — 15 mins',
        'Barbell Deadlifts or kettlebell swings — 4 sets of 8 reps',
        'Lunges with dumbbells — 3 sets of 12 reps each side',
        'Cool-down and breathwork — 5 mins'
      ];
    case 'luteal':
      return [
        'Steady-state slow jog or brisk walk — 20 mins',
        'Bodyweight Pilates (focus on core and posture) — 10 mins',
        'Gentle hamstring and hip openers — 5 mins'
      ];
    default:
      return [
        'Warm-up active mobility — 5 mins',
        'Bodyweight squat and push-up circuits — 15 mins',
        'Cool-down stretching — 5 mins'
      ];
  }
}

function workoutTagStyle(phase: string): any {
  let color = Colors.roseGold;
  if (phase?.toLowerCase() === 'menstrual') color = Colors.mint;
  else if (phase?.toLowerCase() === 'ovulatory') color = Colors.amber;
  else if (phase?.toLowerCase() === 'luteal') color = Colors.coral;
  
  return {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: 8,
    color,
    textTransform: 'uppercase',
    letterSpacing: 1.5
  };
}

function getDynamicNutrition(report: any) {
  const phenotype = report?.patient?.phenotype || 'A';
  
  if (phenotype === 'A' || phenotype === 'B') {
    return {
      macros: [
        { label: 'Protein', pct: 30, color: 'roseGold' },
        { label: 'Healthy Fats', pct: 40, color: 'amber' },
        { label: 'Low-GI Carbs', pct: 30, color: 'mint' },
      ],
      foods: [
        { emoji: '🥑', name: 'Avocado' },
        { emoji: '🐟', name: 'Wild Salmon' },
        { emoji: '🥬', name: 'Leafy Greens' },
        { emoji: '🫘', name: 'Lentils' },
        { emoji: '🥚', name: 'Eggs' },
        { emoji: '🌰', name: 'Walnuts' },
        { emoji: '🥦', name: 'Broccoli' },
        { emoji: '🫐', name: 'Berries' },
        { emoji: '🫒', name: 'Olive Oil' },
      ],
      supplements: [
        { name: 'Myo-Inositol 40:1', dose: '4g daily (Improves insulin sensitivity & ovulation)' },
        { name: 'Omega-3 Fish Oil', dose: '2000mg daily (Lowers systemic inflammation)' },
        { name: 'Vitamin D3 + K2', dose: '5000 IU daily (Supports metabolic function & cellular pathways)' },
        { name: 'Magnesium Glycinate', dose: '350mg PM (Improves sleep and glucose disposal)' },
        { name: 'NAC (N-Acetyl Cysteine)', dose: '600mg BID (Boosts liver glutathione & limits androgens)' },
      ],
      recommendationNote: "Phenotype " + phenotype + " (Classic) has a strong focus on limiting insulin spikes (HOMA-IR) and controlling free androgens. A high-fat, moderate-protein, low-carbohydrate approach is optimal."
    };
  } else if (phenotype === 'C') {
    return {
      macros: [
        { label: 'Protein', pct: 30, color: 'roseGold' },
        { label: 'Healthy Fats', pct: 35, color: 'amber' },
        { label: 'Low-GI Carbs', pct: 35, color: 'mint' },
      ],
      foods: [
        { emoji: '🎃', name: 'Pumpkin Seeds' },
        { emoji: '🐟', name: 'Wild Salmon' },
        { emoji: '🌿', name: 'Spearmint Tea' },
        { emoji: '🫘', name: 'Chickpeas' },
        { emoji: '🥑', name: 'Avocado' },
        { emoji: '🥦', name: 'Brussels Sprouts' },
        { emoji: '🫐', name: 'Blueberries' },
        { emoji: '🥚', name: 'Eggs' },
        { emoji: '🥬', name: 'Kale' },
      ],
      supplements: [
        { name: 'Saw Palmetto', dose: '320mg daily (Lowers DHT conversion & stops hair loss)' },
        { name: 'Spearmint Extract', dose: 'BID (Clinical research shows reduced free testosterone)' },
        { name: 'Zinc Picolinate', dose: '30mg daily (Anti-androgenic and improves skin clarity)' },
        { name: 'Vitamin D3', dose: '2000 IU daily (Metabolic optimization)' },
        { name: 'Inositol', dose: '2g daily (Supports cycle regularity)' }
      ],
      recommendationNote: "Phenotype C (Ovulatory) has elevated free testosterone but regular cycles. Focus is strongly on anti-androgenic nutrition, zinc to counter DHT hair loss/acne, and spearmint."
    };
  } else {
    return {
      macros: [
        { label: 'Protein', pct: 25, color: 'roseGold' },
        { label: 'Healthy Fats', pct: 35, color: 'amber' },
        { label: 'Low-GI Carbs', pct: 40, color: 'mint' },
      ],
      foods: [
        { emoji: '🍠', name: 'Sweet Potato' },
        { emoji: '🫘', name: 'Quinoa' },
        { emoji: '🐟', name: 'Sardines' },
        { emoji: '🥥', name: 'Coconut Yogurt' },
        { emoji: '🥑', name: 'Avocado' },
        { emoji: '🥬', name: 'Spinach' },
        { emoji: '🌰', name: 'Almonds' },
        { emoji: '🫐', name: 'Blackberries' },
        { emoji: '🥚', name: 'Pastured Eggs' },
      ],
      supplements: [
        { name: 'Ashwagandha (KSM-66)', dose: '600mg daily (Lowers cortisol and supports adrenals)' },
        { name: 'Rhodiola Rosea', dose: '250mg AM (Supports energy and stress tolerance)' },
        { name: 'Magnesium Glycinate', dose: '400mg PM (Calms HPA-axis, improves sleep)' },
        { name: 'Vitamin B-Complex', dose: 'Daily (Essential cofactors for energy & mood)' },
        { name: 'Probiotics', dose: '15 Billion CFU (Improves microbiome & gut health)' }
      ],
      recommendationNote: "Phenotype D (Non-Hyperandrogenic) is often driven by HPA-axis stress or adrenal dysfunction rather than primary insulin resistance. Focus on complex carbohydrates, adaptogens to balance cortisol, and magnesium."
    };
  }
}

export function WellnessScreen() {
  const insets  = useSafeAreaInsets();
  const { report: r } = useAppContext();
  const [tab, setTab] = useState<Tab>('Nutrition');
  
  const isFocused = useIsFocused();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (isFocused) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocused]);
  
  // Interactive States
  const [containerWidth, setContainerWidth] = useState(0);
  const [selectedStress, setSelectedStress] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<'none' | 'syncing' | 'synced'>('none');
  const [syncedApp, setSyncedApp] = useState<'Clue' | 'Flo' | null>(null);

  const nutritionData = getDynamicNutrition(r);

  // Animated pill for tab switcher
  const TAB_W = containerWidth ? (containerWidth - 8) / 3 : 106;
  const pillX = useSharedValue(0);
  useEffect(() => {
    if (containerWidth === 0) return;
    const idx = TABS.indexOf(tab);
    pillX.value = withTiming(idx * TAB_W, {
      duration: 220,
      easing: Easing.bezier(0.4, 0, 0.2, 1),
    });
  }, [tab, containerWidth, TAB_W]);
  
  const pillStyle = useAnimatedStyle(() => ({
    width: TAB_W,
    transform: [{ translateX: pillX.value }],
  }));

  const handleSyncPress = () => {
    if (syncStatus === 'synced') {
      Alert.alert(
        'Disconnect Sync',
        `Are you sure you want to disconnect your ${syncedApp} cycle tracker?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Disconnect',
            style: 'destructive',
            onPress: () => {
              setSyncStatus('none');
              setSyncedApp(null);
            },
          },
        ]
      );
    } else if (syncStatus === 'none') {
      Alert.alert(
        'Sync Cycle Tracker',
        'Choose a period tracking app to connect with PCOSense:',
        [
          {
            text: 'Connect Clue',
            onPress: () => startSyncing('Clue'),
          },
          {
            text: 'Connect Flo',
            onPress: () => startSyncing('Flo'),
          },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    }
  };

  const startSyncing = (app: 'Clue' | 'Flo') => {
    setSyncStatus('syncing');
    setSyncedApp(app);
    setTimeout(() => {
      setSyncStatus('synced');
    }, 1500);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Header ── */}
        <Reveal delay={0}>
          <Text style={styles.pageLabel}>Daily rituals</Text>
          <Text style={styles.pageTitle}>Wellness</Text>
        </Reveal>

        {/* ── Tab switcher ── */}
        <Reveal delay={0.1}>
          <View style={styles.tabBar} onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}>
            {/* Sliding pill */}
            <Animated.View style={[styles.tabPill, pillStyle]} pointerEvents="none">
              <LinearGradient
                colors={Gradients.roseGold}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
            {TABS.map((t) => {
              const active = tab === t;
              const emoji  = t === 'Nutrition' ? '🥗' : t === 'Activity' ? '🏃' : '🌙';
              return (
                <TouchableOpacity
                  key={t}
                  style={styles.tabBtn}
                  onPress={() => setTab(t)}
                  accessibilityLabel={`wellness-tab-${t}`}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.tabLabel, { color: active ? Colors.primaryForeground : Colors.mutedForeground }]}>
                    {emoji} {t}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Reveal>

        {/* ══ NUTRITION TAB ══ */}
        {tab === 'Nutrition' && (
          <View style={styles.tabContent}>
            {/* Clinical Phenotype Guidance */}
            <Reveal delay={0}>
              <GlassCard rounded="2xl" style={styles.card}>
                <Text style={styles.recommendationTitle}>Phenotype {r.patient.phenotype || 'Classic'} Diet Plan</Text>
                <Text style={styles.recommendationBody}>{nutritionData.recommendationNote}</Text>
              </GlassCard>
            </Reveal>

            <Reveal delay={0.05}>
              <GlassCard rounded="2xl" style={styles.card}>
                <Text style={styles.cardTitle}>Macro split</Text>
                <View style={styles.donutRow}>
                  <MacroDonut macros={nutritionData.macros} size={120} />
                  <View style={styles.macroLegend}>
                    {nutritionData.macros.map(m => (
                      <View key={m.label} style={styles.macroItem}>
                        <View style={[styles.macroDot, { backgroundColor: colorMap[m.color] ?? Colors.roseGold }]} />
                        <Text style={styles.macroLabel}>{m.label}</Text>
                        <Text style={styles.macroPct}>{m.pct}%</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </GlassCard>
            </Reveal>

            <Reveal delay={0.1}>
              <Text style={styles.sectionLabel}>Prioritize</Text>
              <View style={styles.foodGrid}>
                {nutritionData.foods.map((f, i) => (
                  <View key={f.name} style={styles.foodCell}>
                    <GlassCard rounded="lg" style={styles.foodCardInner}>
                      <Text style={styles.foodEmoji}>{f.emoji}</Text>
                      <Text style={styles.foodName}>{f.name}</Text>
                    </GlassCard>
                  </View>
                ))}
              </View>
            </Reveal>

            <Reveal delay={0.15}>
              <Text style={styles.sectionLabel}>Recommended supplements</Text>
              <View style={styles.suppList}>
                {nutritionData.supplements.map(s => (
                  <SupplementRow key={s.name} name={s.name} dose={s.dose} />
                ))}
              </View>
              <Text style={styles.disclaimerText}>
                ⚠️ Disclaimer: These suggestions are for educational purposes. Consult with your healthcare provider before starting any new supplement regimen.
              </Text>
            </Reveal>
          </View>
        )}

        {/* ══ ACTIVITY TAB ══ */}
        {tab === 'Activity' && (
          <View style={styles.tabContent}>
            <Reveal delay={0}>
              <Text style={styles.sectionLabel}>This week</Text>
              <View style={styles.weekGrid}>
                {r.week.map((d) => {
                  const isMuted = d.color === 'muted';
                  return (
                    <GlassCard key={d.day} rounded="lg" style={styles.weekCell}>
                      <Text style={styles.weekDay}>{d.day}</Text>
                      {isMuted ? (
                        <View style={[styles.weekBar, { backgroundColor: Colors.glass }]} />
                      ) : (
                        <LinearGradient
                          colors={gradientMap[d.color] ?? Gradients.roseGold}
                          start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
                          style={styles.weekBar}
                        />
                      )}
                      <Text style={styles.weekType}>{d.type}</Text>
                    </GlassCard>
                  );
                })}
              </View>
            </Reveal>

            <Reveal delay={0.05}>
              <GlassCard rounded="2xl" style={styles.card}>
                <Text style={styles.cardTitle}>Cycle-synced training</Text>
                <Text style={styles.cardBody}>
                  You're in{' '}
                  <Text style={styles.cardBodyBold}>{r.cyclePhase}</Text>
                  {' '}— energy levels align with this phase. Follow the training guidelines below to optimize your workouts.
                </Text>
              </GlassCard>
            </Reveal>

            {/* Today's Workout Recommendation */}
            <Reveal delay={0.1}>
              <GlassCard rounded="2xl" style={styles.card}>
                <View style={styles.workoutHeader}>
                  <Text style={workoutTagStyle(r.cyclePhase)}>
                    {r.cyclePhase} phase recommendation
                  </Text>
                  <Text style={styles.cardTitle}>Today's Recommended Workout</Text>
                </View>
                <View style={styles.workoutDetails}>
                  <View style={styles.workoutMeta}>
                    <Text style={styles.workoutMetaVal}>{getWorkoutDuration(r.cyclePhase)}</Text>
                    <Text style={styles.workoutMetaLbl}>Duration</Text>
                  </View>
                  <View style={styles.workoutDivider} />
                  <View style={styles.workoutMeta}>
                    <Text style={styles.workoutMetaVal}>{getWorkoutIntensity(r.cyclePhase)}</Text>
                    <Text style={styles.workoutMetaLbl}>Intensity</Text>
                  </View>
                </View>
                
                <Text style={styles.workoutDesc}>
                  {getWorkoutDescription(r.cyclePhase)}
                </Text>

                <View style={styles.exerciseList}>
                  {getWorkoutExercises(r.cyclePhase).map((ex, i) => (
                    <View key={i} style={styles.exerciseItem}>
                      <Text style={styles.exerciseDot}>•</Text>
                      <Text style={styles.exerciseText}>{ex}</Text>
                    </View>
                  ))}
                </View>
              </GlassCard>
            </Reveal>
          </View>
        )}

        {/* ══ LIFESTYLE TAB ══ */}
        {tab === 'Lifestyle' && (
          <View style={styles.tabContent}>
            <Reveal delay={0}>
              <GlassCard rounded="2xl" style={styles.sleepCard}>
                <SleepRingSvg />
                <View style={styles.sleepInfo}>
                  <Text style={styles.sleepSmall}>Last night</Text>
                  <Text style={styles.sleepBig}>7h 24m</Text>
                  <Text style={[styles.sleepStatus, { color: Colors.mint }]}>Restorative</Text>
                </View>
              </GlassCard>
            </Reveal>

            <Reveal delay={0.1}>
              <GlassCard rounded="2xl" style={styles.card}>
                <Text style={styles.cardTitle}>How stressed today?</Text>
                <View style={styles.emojiRow}>
                  {['😌', '🙂', '😐', '😟', '😣'].map(e => {
                    const active = selectedStress === e;
                    return (
                      <TouchableOpacity
                        key={e}
                        style={[
                          styles.emojiBtn,
                          active && styles.emojiBtnActive
                        ]}
                        onPress={() => setSelectedStress(e)}
                        accessibilityLabel={`wellness-stress-${e}`}
                        activeOpacity={0.7}
                      >
                        {active ? (
                          <LinearGradient
                            colors={Gradients.roseGold}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            style={StyleSheet.absoluteFill}
                          />
                        ) : null}
                        <Text style={styles.emoji}>{e}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {selectedStress && (
                  <View style={styles.stressTipContainer}>
                    <Text style={styles.stressTipText}>{stressTips[selectedStress]}</Text>
                  </View>
                )}
              </GlassCard>
            </Reveal>

            <Reveal delay={0.15}>
              <TouchableOpacity
                onPress={handleSyncPress}
                accessibilityLabel="wellness-sync-tracker"
                activeOpacity={0.8}
              >
                <GlassCard rounded="2xl" style={styles.syncCard}>
                  <View style={styles.syncLeft}>
                    {syncStatus === 'syncing' ? (
                      <ActivityIndicator size="small" color={Colors.accent} style={{ marginRight: 4 }} />
                    ) : (
                      <Moon
                        size={20}
                        color={syncStatus === 'synced' ? Colors.mint : Colors.accent}
                      />
                    )}
                    <View>
                      <Text style={styles.syncTitle}>
                        {syncStatus === 'synced' ? 'Cycle tracker synced' : syncStatus === 'syncing' ? 'Syncing cycle...' : 'Sync cycle tracker'}
                      </Text>
                      <Text style={styles.syncSub}>
                        {syncStatus === 'synced' ? `Connected via ${syncedApp}` : syncStatus === 'syncing' ? `Connecting to ${syncedApp}...` : 'Connect Clue or Flo'}
                      </Text>
                    </View>
                  </View>
                  {syncStatus === 'synced' ? (
                    <Text style={styles.syncedCheck}>✓</Text>
                  ) : (
                    <ExternalLink size={16} color={Colors.mutedForeground} />
                  )}
                </GlassCard>
              </TouchableOpacity>
            </Reveal>
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

// ── Supplement row ────────────────────────────────────────────────────────────
function SupplementRow({ name, dose }: { name: string; dose: string }) {
  return (
    <GlassCard rounded="lg" style={styles.suppRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.suppName}>{name}</Text>
        <Text style={styles.suppDose}>{dose}</Text>
      </View>
    </GlassCard>
  );
}

// ── Sleep ring SVG ────────────────────────────────────────────────────────────
function SleepRingSvg() {
  const size = 90;
  const r    = size / 2 - 8;
  const c    = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size/2} cy={size/2} r={r} stroke={Colors.glass} strokeWidth={8} fill="none" />
      <Circle
        cx={size/2} cy={size/2} r={r}
        stroke={Colors.mint} strokeWidth={8} fill="none"
        strokeLinecap="round"
        strokeDasharray={`${c * 0.92} ${c}`}
      />
    </Svg>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: Colors.background },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },

  pageLabel: {
    fontFamily: FontFamily.sans, fontSize: FontSize.xs,
    color: Colors.mutedForeground, textTransform: 'uppercase', letterSpacing: 4,
  },
  pageTitle: {
    fontFamily: FontFamily.display, fontSize: FontSize['3xl'],
    color: Colors.foreground, marginTop: 4, letterSpacing: -0.5,
  },

  // Tab bar
  tabBar: {
    flexDirection: 'row', position: 'relative',
    backgroundColor: Colors.glass, borderRadius: Radius.pill,
    borderWidth: 1, borderColor: Colors.glassBorder,
    padding: 4, marginTop: 20, overflow: 'hidden',
  },
  tabPill: {
    position: 'absolute', top: 4, bottom: 4,
    borderRadius: Radius.pill, overflow: 'hidden', left: 4,
  },
  tabBtn:   { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: Radius.pill },
  tabLabel: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.xs },

  tabContent: { marginTop: 24, gap: 24 },

  sectionLabel: {
    fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.xs,
    color: Colors.mutedForeground, textTransform: 'uppercase', letterSpacing: 2.5,
    marginBottom: 12,
  },

  card: { padding: 24 },
  cardTitle: { fontFamily: FontFamily.display, fontSize: FontSize.lg, color: Colors.foreground },
  cardBody:  { fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.mutedForeground, marginTop: 8, lineHeight: 20 },
  cardBodyBold: { fontFamily: FontFamily.sansMedium, color: Colors.foreground },
  recommendationTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.md,
    color: Colors.roseGold,
    marginBottom: 6,
  },
  recommendationBody: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    lineHeight: 18,
  },

  // Macro donut
  donutRow:    { flexDirection: 'row', alignItems: 'center', gap: 24, marginTop: 16 },
  macroLegend: { flex: 1, gap: 8 },
  macroItem:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  macroDot:    { width: 8, height: 8, borderRadius: 4 },
  macroLabel:  { flex: 1, fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.foreground },
  macroPct:    { fontFamily: FontFamily.sansMedium, fontSize: FontSize.sm, color: Colors.foreground },

  // Food grid
  foodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  foodCell: { width: '30%' },
  foodCardInner: { padding: 12, alignItems: 'center', aspectRatio: 1, justifyContent: 'center' },
  foodEmoji: { fontSize: 28 },
  foodName:  { fontFamily: FontFamily.sans, fontSize: 10, color: Colors.mutedForeground, marginTop: 4, textAlign: 'center' },

  // Supplement rows
  suppList: { gap: 8 },
  suppRow:  { padding: 12 },
  suppName: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.sm, color: Colors.foreground },
  suppDose: { fontFamily: FontFamily.sans, fontSize: 11, color: Colors.mutedForeground, marginTop: 4, lineHeight: 15 },
  disclaimerText: {
    fontFamily: FontFamily.sans,
    fontSize: 9,
    color: Colors.mutedForeground,
    lineHeight: 14,
    marginTop: 12,
    fontStyle: 'italic',
    textAlign: 'center',
    opacity: 0.8,
  },

  // Week activity grid
  weekGrid: { flexDirection: 'row', gap: 6, marginBottom: 24 },
  weekCell: { flex: 1, paddingVertical: 8, paddingHorizontal: 2, alignItems: 'center' },
  weekDay:  { fontFamily: FontFamily.sans, fontSize: 10, color: Colors.mutedForeground },
  weekBar:  { width: '100%', height: 48, borderRadius: Radius.pill, marginVertical: 4 },
  weekType: { fontFamily: FontFamily.sans, fontSize: 8, color: Colors.foreground, textAlign: 'center', lineHeight: 10 },

  // Activity Metrics Rows
  metricsRow: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  metricCell: { flex: 1, paddingVertical: 12, paddingHorizontal: 8, alignItems: 'center' },
  metricVal: { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.foreground },
  metricLbl: { fontFamily: FontFamily.sans, fontSize: 8, color: Colors.mutedForeground, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5, textAlign: 'center' },

  // Workout Recommended Details
  workoutHeader: { gap: 4 },
  workoutTag: { fontFamily: FontFamily.sansSemiBold, fontSize: 8, color: Colors.roseGold, textTransform: 'uppercase', letterSpacing: 1.5 },
  workoutDetails: { flexDirection: 'row', alignItems: 'center', marginTop: 12, gap: 16 },
  workoutMeta: { flex: 1 },
  workoutMetaVal: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.sm, color: Colors.foreground },
  workoutMetaLbl: { fontFamily: FontFamily.sans, fontSize: FontSize.xs - 2, color: Colors.mutedForeground, marginTop: 2 },
  workoutDivider: { width: 1, height: 24, backgroundColor: Colors.glassBorder },
  workoutDesc: { fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.mutedForeground, marginTop: 12, lineHeight: 18 },
  
  exerciseList: { marginTop: 16, gap: 8, marginBottom: 16 },
  exerciseItem: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  exerciseDot: { color: Colors.roseGold, fontSize: FontSize.sm, lineHeight: 14 },
  exerciseText: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.foreground, lineHeight: 14 },

  workoutBtn: { height: 44, borderRadius: Radius.lg, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  workoutBtnText: { fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.sm, color: Colors.primaryForeground },
  
  workoutActiveContainer: { marginTop: 16, gap: 8 },
  workoutProgressBg: { height: 6, backgroundColor: Colors.glass, borderRadius: 3, overflow: 'hidden' },
  workoutProgressBar: { height: '100%', backgroundColor: Colors.roseGold },
  workoutActiveText: { fontFamily: FontFamily.sans, fontSize: FontSize.xs - 2, color: Colors.mutedForeground, textAlign: 'center' },

  // Sleep card
  sleepCard: { flexDirection: 'row', alignItems: 'center', gap: 20, padding: 24 },
  sleepInfo: { flex: 1 },
  sleepSmall:  { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, textTransform: 'uppercase', letterSpacing: 2 },
  sleepBig:    { fontFamily: FontFamily.display, fontSize: FontSize['3xl'], color: Colors.foreground },
  sleepStatus: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, marginTop: 2 },

  // Stress emojis
  emojiRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 16 },
  emojiBtn: {
    width: 48, height: 48, borderRadius: 24,
    backgroundColor: Colors.glass, alignItems: 'center', justifyContent: 'center',
  },
  emojiBtnActive: {
    overflow: 'hidden',
  },
  stressTipContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: Radius.lg,
    borderLeftWidth: 3,
    borderLeftColor: Colors.roseGold,
  },
  stressTipText: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    lineHeight: 16,
  },
  emoji: { fontSize: 22 },

  // Sync row
  syncCard: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', padding: 20,
  },
  syncLeft:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  syncTitle: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.base, color: Colors.foreground },
  syncSub:   { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, marginTop: 2 },
  syncedCheck: {
    fontSize: 18,
    color: Colors.mint,
    fontFamily: FontFamily.sansSemiBold,
  },
});
