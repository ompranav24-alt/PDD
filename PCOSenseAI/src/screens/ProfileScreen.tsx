import React, { useState, useEffect, useRef } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity, StyleSheet,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Bell, Share2, Moon, Minus, Plus, LogOut } from 'lucide-react-native';
import { useAppContext } from '../store/AppContext';
import { Reveal }    from '../components/Reveal';
import { GlassCard } from '../components/GlassCard';
import {
  Colors, Gradients, FontFamily, FontSize,
  Radius, Spacing, Shadows,
} from '../theme';

// settings and history constants removed to be computed dynamically inside the component

export function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const {
    report,
    lastPeriodDate,
    setLastPeriodDate,
    cycleLength,
    setCycleLength,
    isDoctorSharingEnabled,
    setIsDoctorSharingEnabled,
    userProfile,
    logout
  } = useAppContext();
  const { patient } = report;
  
  const isFocused = useIsFocused();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (isFocused) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocused]);

  const getRiskTier = (score: number) => {
    if (score >= 75) return { label: 'Very High', color: Colors.destructive };
    if (score >= 60) return { label: 'High', color: Colors.coral };
    if (score >= 40) return { label: 'Moderate', color: Colors.amber };
    return { label: 'Low', color: Colors.mint };
  };

  const currentTier = getRiskTier(report.riskScore);

  const dynamicHistory = [
    { date: 'Today (Active analysis)', score: report.riskScore, tier: currentTier.label, color: currentTier.color },
    { date: 'Last month',   score: 72, tier: 'High',      color: Colors.coral },
    { date: '3 months ago', score: 78, tier: 'Very High', color: Colors.destructive },
  ];

  // Helper to find initial days ago for LMP
  const getDaysAgo = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const lmp = new Date(dateStr);
    lmp.setHours(0, 0, 0, 0);
    const diff = today.getTime() - lmp.getTime();
    return Math.max(0, Math.floor(diff / (86400 * 1000)));
  };

  // Local draft states
  const [tempCycleLength, setTempCycleLength] = useState<number>(cycleLength);
  const [tempDaysAgo, setTempDaysAgo] = useState<number>(() => getDaysAgo(lastPeriodDate));
  const [saved, setSaved] = useState<boolean>(false);

  // Formatted date preview
  const getFormattedLMP = (daysAgo: number) => {
    const d = new Date();
    d.setDate(d.getDate() - daysAgo);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };
  const formattedLMP = getFormattedLMP(tempDaysAgo);

  // Real-time estimated cycle day and phase calculation preview
  const getPreviewState = (daysAgo: number, length: number) => {
    const cycleDay = (daysAgo % length) + 1;
    let cyclePhase = 'Follicular';
    if (cycleDay <= 5) {
      cyclePhase = 'Menstrual';
    } else if (cycleDay <= length - 15) {
      cyclePhase = 'Follicular';
    } else if (cycleDay === length - 14) {
      cyclePhase = 'Ovulatory';
    } else {
      cyclePhase = 'Luteal';
    }
    return { cycleDay, cyclePhase };
  };
  const { cycleDay: previewDay, cyclePhase: previewPhase } = getPreviewState(tempDaysAgo, tempCycleLength);

  // Commit changes to AppContext
  const handleSaveCycle = () => {
    const lmpDate = new Date();
    lmpDate.setDate(lmpDate.getDate() - tempDaysAgo);
    setLastPeriodDate(lmpDate.toISOString().split('T')[0]);
    setCycleLength(tempCycleLength);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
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
          <Text style={styles.pageLabel}>Your space</Text>
          <Text style={styles.pageTitle}>Profile</Text>
        </Reveal>

        {/* ── Patient card ── */}
        <Reveal delay={0.1}>
          <GlassCard rounded="2xl" style={styles.patientCard}>
            <View style={styles.patientRow}>
              <LinearGradient
                colors={Gradients.roseGold}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.avatar}
              >
                <Text style={styles.avatarText}>
                  {userProfile ? userProfile.name[0].toUpperCase() : patient.name[0]}
                </Text>
              </LinearGradient>
              <View style={styles.patientInfo}>
                <Text style={styles.patientName}>
                  {userProfile ? userProfile.name : patient.name}
                </Text>
                <Text style={styles.patientMeta}>
                  {userProfile
                    ? `Joined ${userProfile.joinedDate}`
                    : `${patient.age} · Last report ${patient.lastReport}`}
                </Text>
              </View>
            </View>
            <LinearGradient
              colors={Gradients.coral}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.phenotypeBadge}
            >
              <Text style={styles.phenotypeBadgeText}>
                Phenotype {patient.phenotype} · Classic
              </Text>
            </LinearGradient>
          </GlassCard>
        </Reveal>

        {/* ── Cycle Tracking Card ── */}
        <Reveal delay={0.12}>
          <Text style={styles.sectionLabel}>Cycle Tracking</Text>
          <GlassCard rounded="2xl" style={styles.cycleCard}>
            <Text style={styles.cycleCardTitle}>Personalize Your Rhythms</Text>
            <Text style={styles.cycleCardSubtitle}>
              Update your cycle parameters to keep your daily home feed synchronized.
            </Text>

            {/* Stepper: Cycle Length */}
            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlLabel}>Average Cycle Length</Text>
                <Text style={styles.controlDesc}>Typical interval between periods</Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTempCycleLength(prev => Math.max(21, prev - 1))}
                  activeOpacity={0.7}
                  accessibilityLabel="Decrease average cycle length"
                >
                  <Minus size={16} color={Colors.foreground} />
                </TouchableOpacity>
                <Text style={styles.stepperVal}>{tempCycleLength} days</Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTempCycleLength(prev => Math.min(45, prev + 1))}
                  activeOpacity={0.7}
                  accessibilityLabel="Increase average cycle length"
                >
                  <Plus size={16} color={Colors.foreground} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Stepper: Days Ago LMP */}
            <View style={styles.controlRow}>
              <View style={styles.controlInfo}>
                <Text style={styles.controlLabel}>Last Period Started</Text>
                <Text style={styles.controlDesc}>
                  {tempDaysAgo === 0
                    ? 'Started today'
                    : tempDaysAgo === 1
                    ? 'Started yesterday'
                    : `${tempDaysAgo} days ago`}
                </Text>
              </View>
              <View style={styles.stepper}>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTempDaysAgo(prev => Math.max(0, prev - 1))}
                  activeOpacity={0.7}
                  accessibilityLabel="Decrease days since last period"
                >
                  <Minus size={16} color={Colors.foreground} />
                </TouchableOpacity>
                <Text style={styles.stepperVal}>
                  {tempDaysAgo === 0 ? 'Today' : `${tempDaysAgo}d ago`}
                </Text>
                <TouchableOpacity
                  style={styles.stepperBtn}
                  onPress={() => setTempDaysAgo(prev => Math.min(60, prev + 1))}
                  activeOpacity={0.7}
                  accessibilityLabel="Increase days since last period"
                >
                  <Plus size={16} color={Colors.foreground} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Dynamic Preview Strip */}
            <View style={styles.previewStrip}>
              <View style={styles.previewColumn}>
                <Text style={styles.previewLabel}>Last Period Date</Text>
                <Text style={styles.previewValue}>{formattedLMP}</Text>
              </View>
              <View style={styles.previewColumnRight}>
                <Text style={styles.previewLabel}>Estimated Status</Text>
                <Text style={styles.previewValue}>
                  Day {previewDay} · <Text style={{ color: Colors.roseGold }}>{previewPhase}</Text>
                </Text>
              </View>
            </View>

            {/* Save Button */}
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSaveCycle}
              accessibilityLabel="profile-save-rhythms-button"
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={Gradients.roseGold}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={styles.saveBtnInner}
              >
                <Text style={styles.saveBtnText}>
                  {saved ? 'Rhythms Saved! ✓' : 'Save & Apply Rhythms'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </GlassCard>
        </Reveal>

        {/* ── History timeline ── */}
        <Reveal delay={0.15}>
          <Text style={styles.sectionLabel}>History</Text>
          <View style={styles.timeline}>
            {/* Vertical line */}
            <View style={styles.timelineVLine} />
            {dynamicHistory.map(h => (
              <View key={h.date} style={styles.historyRow}>
                <View style={[styles.historyDot, { backgroundColor: h.color }]} />
                <GlassCard rounded="lg" style={styles.historyCard}>
                  <View style={styles.historyHeader}>
                    <Text style={styles.historyDate}>{h.date}</Text>
                    <Text style={[styles.historyScore, { color: h.color }]}>{h.score}</Text>
                  </View>
                  <Text style={styles.historyTier}>{h.tier} risk</Text>
                </GlassCard>
              </View>
            ))}
          </View>
        </Reveal>

        {/* ── Settings ── */}
        <Reveal delay={0.2}>
          <Text style={styles.sectionLabel}>Settings</Text>
          <View style={styles.settingsList}>
            <TouchableOpacity 
              activeOpacity={0.7}
              onPress={() => setIsDoctorSharingEnabled(!isDoctorSharingEnabled)}
              accessibilityLabel="Toggle doctor sharing"
            >
              <GlassCard rounded="lg" style={styles.settingRow}>
                <Share2 size={16} color={Colors.accent} />
                <Text style={styles.settingLabel}>Doctor sharing</Text>
                <View style={[
                  styles.checkbox,
                  isDoctorSharingEnabled && styles.checkboxChecked
                ]}>
                  {isDoctorSharingEnabled && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
              </GlassCard>
            </TouchableOpacity>

            {userProfile && (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={logout}
                accessibilityLabel="Sign out of your account"
              >
                <GlassCard rounded="lg" style={styles.settingRow}>
                  <LogOut size={16} color={Colors.accent} />
                  <Text style={styles.settingLabel}>Sign out</Text>
                  <ChevronRight size={16} color={Colors.mutedForeground} />
                </GlassCard>
              </TouchableOpacity>
            )}
          </View>
        </Reveal>

        {/* ── Motivational card ── */}
        <Reveal delay={0.25}>
          <GlassCard rounded="2xl" style={styles.motivCard}>
            <Text style={styles.motivTitle}>
              PCOS is{' '}
              <Text style={styles.motivHighlight}>manageable</Text>.
            </Text>
            <Text style={styles.motivBody}>
              With the right data, rhythms and support, your cycle becomes a teacher — not a struggle. You're not alone.
            </Text>
          </GlassCard>
        </Reveal>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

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

  sectionLabel: {
    fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.xs,
    color: Colors.mutedForeground, textTransform: 'uppercase', letterSpacing: 2.5,
    marginTop: 32, marginBottom: 12,
  },

  // Patient card
  patientCard: { padding: 24, marginTop: 24 },
  patientRow:  { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText:   { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.primaryForeground },
  patientInfo:  { flex: 1 },
  patientName:  { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.foreground },
  patientMeta:  { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, marginTop: 4 },
  phenotypeBadge: {
    marginTop: 16, alignSelf: 'flex-start',
    borderRadius: Radius.pill, paddingHorizontal: 12, paddingVertical: 4,
  },
  phenotypeBadgeText: {
    fontFamily: FontFamily.sansMedium, fontSize: 11, color: Colors.primaryForeground,
  },

  // Cycle Card
  cycleCard: { padding: 20, marginTop: 8 },
  cycleCardTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.lg,
    color: Colors.foreground,
  },
  cycleCardSubtitle: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    marginTop: 4,
    lineHeight: 16,
    marginBottom: 20,
  },
  controlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  controlInfo: {
    flex: 1,
    paddingRight: 12,
  },
  controlLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.sm,
    color: Colors.foreground,
  },
  controlDesc: {
    fontFamily: FontFamily.sans,
    fontSize: 11,
    color: Colors.mutedForeground,
    marginTop: 2,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    padding: 4,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  stepperVal: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.foreground,
    minWidth: 64,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.glassBorder,
    marginVertical: 4,
  },
  previewStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(212, 149, 122, 0.08)',
    borderRadius: Radius.xl,
    padding: 14,
    marginTop: 20,
    borderWidth: 1,
    borderColor: 'rgba(212, 149, 122, 0.15)',
  },
  previewColumn: {
    flex: 1,
  },
  previewColumnRight: {
    alignItems: 'flex-end',
  },
  previewLabel: {
    fontFamily: FontFamily.sans,
    fontSize: 10,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  previewValue: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.xs,
    color: Colors.foreground,
    marginTop: 4,
  },
  saveBtn: {
    marginTop: 18,
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  saveBtnInner: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: FontSize.sm,
    color: Colors.primaryForeground,
  },

  // History
  timeline:      { paddingLeft: 20, position: 'relative' },
  timelineVLine: {
    position: 'absolute', left: 26, top: 8, bottom: 8,
    width: 1, backgroundColor: Colors.glassBorder,
  },
  historyRow:  { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 },
  historyDot:  { width: 12, height: 12, borderRadius: 6, marginLeft: -6 },
  historyCard: { flex: 1, padding: 12 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  historyDate:   { fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.foreground },
  historyScore:  { fontFamily: FontFamily.display, fontSize: FontSize.xl },
  historyTier:   { fontFamily: FontFamily.sans, fontSize: 11, color: Colors.mutedForeground, marginTop: 2 },

  // Settings
  settingsList: { gap: 8 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  settingLabel: { flex: 1, fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.foreground },
  settingValue: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground },

  // Checkbox styles
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  checkboxChecked: {
    backgroundColor: Colors.roseGold,
    borderColor: Colors.roseGold,
  },
  checkboxCheck: {
    color: Colors.primaryForeground,
    fontSize: 10,
    fontFamily: FontFamily.sansBold,
    lineHeight: 14,
  },

  // Motivational card
  motivCard: { padding: 24, marginTop: 32 },
  motivTitle: {
    fontFamily: FontFamily.display, fontSize: FontSize['2xl'],
    color: Colors.foreground, lineHeight: 32, letterSpacing: -0.5,
  },
  motivHighlight: { color: Colors.roseGold },
  motivBody: {
    fontFamily: FontFamily.sans, fontSize: FontSize.sm,
    color: Colors.mutedForeground, marginTop: 8, lineHeight: 20,
  },
});
