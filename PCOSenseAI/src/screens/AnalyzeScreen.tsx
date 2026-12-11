import React, { useState, useEffect, useRef } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue, useAnimatedStyle,
  withTiming, withRepeat, withSequence, Easing,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dna, TestTube, Syringe, Upload, Check } from 'lucide-react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import * as DocumentPicker from 'expo-document-picker';
import { useAppContext } from '../store/AppContext';
import { fetchAnalysis, uploadMedicalReport } from '../services/api';
import { Reveal }    from '../components/Reveal';
import { GlassCard } from '../components/GlassCard';
import {
  Colors, Gradients, FontFamily, FontSize,
  Radius, Spacing, Shadows,
} from '../theme';
import type { RootTabParamList } from '../navigation/AppNavigator';

type NavProp = BottomTabNavigationProp<RootTabParamList>;

const SOURCE_CARDS = [
  {
    id: 'genomic', Icon: Dna,      title: 'Genomic File',   hint: '.vcf / 23andMe raw',
    gradient: Gradients.roseGold,
    detail: 'We scan SNPs in FSHR, LHCGR, DENND1A, THADA, YAP1, CYP11A1, AMH & INSR — mapped to insulin, androgen and folliculogenesis pathways.',
  },
  {
    id: 'blood',   Icon: TestTube, title: 'Blood Report',   hint: 'PDF / image / values',
    gradient: Gradients.amber,
    detail: 'Fasting glucose, HbA1c, insulin, HOMA-IR, LH, FSH, AMH, testosterone, DHEA-S, prolactin, TSH, Vit D — flagged by severity.',
  },
  {
    id: 'hormone', Icon: Syringe,  title: 'Hormone Panel',  hint: 'Estradiol / SHBG / FAI',
    gradient: Gradients.mint,
    detail: 'Estradiol, Day-21 progesterone, SHBG and FAI mapped to Rotterdam phenotype A/B/C/D.',
  },
] as const;

const STAGES = ['Reading', 'Extracting', 'Scoring', 'Generating Report'];

export function AnalyzeScreen() {
  const insets = useSafeAreaInsets();
  const nav = useNavigation<NavProp>();
  const isFocused = useIsFocused();
  const scrollRef = useRef<ScrollView>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    if (isFocused) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocused]);

  // Bouncing upload icon
  const bounceY = useSharedValue(0);
  useEffect(() => {
    bounceY.value = withRepeat(
      withSequence(
        withTiming(-6, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
        withTiming(0,  { duration: 1100, easing: Easing.inOut(Easing.ease) }),
      ),
      -1,
    );
  }, []);
  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: bounceY.value }],
  }));

  const { setReport } = useAppContext();

  const handleUploadClick = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) {
        return;
      }

      const asset = res.assets[0];
      
      // Start visual analysis loading overlay
      setProgress(0);
      let i = 0;
      const t = setInterval(() => {
        i++;
        if (i < STAGES.length) {
          setProgress(i);
        }
      }, 750);

      try {
        // Send the actual selected file to our FastAPI backend!
        const liveReport = await uploadMedicalReport(
          asset.uri,
          asset.name,
          asset.mimeType || 'application/pdf'
        );
        
        // Sync calculated diagnostics into context
        setReport(liveReport);
        
      } catch (err) {
        console.log("PDF analysis failed, fallback to mock details:", err);
      } finally {
        setTimeout(() => {
          clearInterval(t);
          setProgress(null);
          nav.navigate('Report');
        }, 2200);
      }
      
    } catch (err) {
      console.log('Document picker failed:', err);
    }
  };

  const startAnalysis = async () => {
    setProgress(0);
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (i < STAGES.length) {
        setProgress(i);
      }
    }, 700);

    try {
      // Mock sending our high-fidelity sample report parameters to the backend
      const samplePayload = {
        patient_name: "Aanya Sharma",
        patient_age: 26,
        cycle_day: 8,
        cycle_phase: "Follicular",
        lh: 14.3,
        fsh: 5.1,
        free_testosterone: 82.0,
        fasting_insulin: 16.5,
        fasting_glucose: 95.0,
        vitamin_d: 18.0,
        has_fshr_mut: true,
        has_ins_mut: false
      };
      
      // Perform the live network call to our FastAPI calculation engine!
      const liveReport = await fetchAnalysis(samplePayload);
      
      // Synchronize the clinical result into the React global context!
      setReport(liveReport);
      
    } catch (err) {
      console.log("Analysis fetch failed, retaining default mock:", err);
      // Failsafe in case server is offline/unreachable
    } finally {
      // Allow progress checklist to finish cleanly
      setTimeout(() => {
        clearInterval(t);
        setProgress(null);
        nav.navigate('Report');
      }, 2500);
    }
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
          <Text style={styles.stepLabel}>Step 1</Text>
          <Text style={styles.title}>Upload your data</Text>
          <Text style={styles.subtitle}>Drop a file, or tap a card to choose what you have.</Text>
        </Reveal>

        {/* ── Upload zone ── */}
        <Reveal delay={0.1}>
          <TouchableOpacity 
            activeOpacity={0.85} 
            style={styles.uploadZone}
            onPress={handleUploadClick}
            accessibilityLabel="Upload medical report"
          >
            <Animated.View style={[styles.uploadIconWrap, bounceStyle]}>
              <LinearGradient
                colors={Gradients.roseGold}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={styles.uploadIconGrad}
              >
                <Upload size={20} color={Colors.primaryForeground} />
              </LinearGradient>
            </Animated.View>
            <Text style={styles.uploadTitle}>Drop or tap to upload</Text>
            <Text style={styles.uploadHint}>PDF · image · .vcf · .txt</Text>
          </TouchableOpacity>
        </Reveal>

        {/* ── Source cards ── */}
        <Text style={styles.sectionLabel}>Choose a source</Text>
        <View style={styles.cardList}>
          {SOURCE_CARDS.map((c, i) => (
            <Reveal key={c.id} delay={0.15 + i * 0.06}>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => setOpenId(openId === c.id ? null : c.id)}
                accessibilityLabel={`source-card-${c.id}`}
              >
                <GlassCard rounded="xl" style={styles.sourceCard}>
                  <View style={styles.sourceRow}>
                    <LinearGradient
                      colors={c.gradient}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                      style={styles.sourceIcon}
                    >
                      <c.Icon size={20} color={Colors.primaryForeground} />
                    </LinearGradient>
                    <View style={styles.sourceText}>
                      <Text style={styles.sourceTitle}>{c.title}</Text>
                      <Text style={styles.sourceHint}>{c.hint}</Text>
                    </View>
                  </View>
                  {openId === c.id && (
                    <Text style={styles.sourceDetail}>{c.detail}</Text>
                  )}
                </GlassCard>
              </TouchableOpacity>
            </Reveal>
          ))}
        </View>

        {/* ── Run Analysis button ── */}
        <Reveal delay={0.5}>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={startAnalysis}
            style={styles.runBtn}
            accessibilityLabel="Run Analysis"
          >
            <LinearGradient
              colors={Gradients.roseGold}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={styles.runBtnInner}
            >
              <Text style={styles.runBtnText}>Run Analysis</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Reveal>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* ── Analysis overlay ── */}
      {progress !== null && (
        <View style={styles.overlay}>
          <GlassCard strong rounded="2xl" style={styles.overlayCard}>
            <Text style={styles.overlayTitle}>Analyzing…</Text>
            <View style={styles.stageList}>
              {STAGES.map((s, i) => {
                const done   = i < progress;
                const active = i === progress;
                return (
                  <View key={s} style={styles.stageRow}>
                    <PulsingBadge done={done} active={active} index={i} />
                    <Text style={[
                      styles.stageLabel,
                      { color: done || active ? Colors.foreground : Colors.mutedForeground },
                    ]}>
                      {s}
                    </Text>
                  </View>
                );
              })}
            </View>
          </GlassCard>
        </View>
      )}
    </View>
  );
}

function PulsingBadge({ done, active, index }: { done: boolean; active: boolean; index: number }) {
  const scale = useSharedValue(1);
  useEffect(() => {
    if (active) {
      scale.value = withRepeat(
        withSequence(
          withTiming(1.15, { duration: 400 }),
          withTiming(1,    { duration: 400 }),
        ),
        -1,
      );
    } else {
      scale.value = 1;
    }
  }, [active]);
  const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={aStyle}>
      {done || active ? (
        <LinearGradient
          colors={Gradients.roseGold}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={styles.badge}
        >
          {done
            ? <Check size={14} color={Colors.primaryForeground} />
            : <Text style={styles.badgeNum}>{index + 1}</Text>
          }
        </LinearGradient>
      ) : (
        <View style={[styles.badge, styles.badgeInactive]}>
          <Text style={styles.badgeNum}>{index + 1}</Text>
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: Colors.background },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },

  stepLabel: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 4,
  },
  title: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['4xl'],
    color: Colors.foreground,
    marginTop: 4,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    marginTop: 8,
    lineHeight: 20,
  },

  uploadZone: {
    marginTop: 24,
    height: 176,
    borderRadius: Radius.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.glassBorder,
    backgroundColor: Colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadIconWrap: { marginBottom: 12 },
  uploadIconGrad: {
    width: 48, height: 48,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.lg,
    color: Colors.foreground,
  },
  uploadHint: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    marginTop: 4,
  },

  sectionLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 2.5,
    marginTop: 32,
    marginBottom: 12,
  },
  cardList: { gap: 12 },
  sourceCard: { padding: 16 },
  sourceRow:  { flexDirection: 'row', alignItems: 'center', gap: 12 },
  sourceIcon: {
    width: 44, height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceText: { flex: 1 },
  sourceTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.lg,
    color: Colors.foreground,
    lineHeight: 24,
  },
  sourceHint: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    marginTop: 2,
  },
  sourceDetail: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    marginTop: 16,
    lineHeight: 20,
  },

  runBtn:      { marginTop: 32, borderRadius: Radius.pill, overflow: 'hidden', ...Shadows.glow },
  runBtnInner: { paddingVertical: 16, alignItems: 'center', borderRadius: Radius.pill },
  runBtnText:  { fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.sm, color: Colors.primaryForeground },

  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(43,25,64,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  overlayCard:  { width: '88%', maxWidth: 360, padding: 24 },
  overlayTitle: { fontFamily: FontFamily.display, fontSize: FontSize.xl, color: Colors.foreground },
  stageList:    { marginTop: 20, gap: 16 },
  stageRow:     { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
  },
  badgeInactive: { backgroundColor: Colors.glass, opacity: 0.5 },
  badgeNum: {
    fontFamily: FontFamily.sans,
    fontSize: 10,
    color: Colors.primaryForeground,
  },
  stageLabel: { fontFamily: FontFamily.sans, fontSize: FontSize.base },
});
