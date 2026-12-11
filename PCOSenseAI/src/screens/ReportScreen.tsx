import React, { useState, useEffect, useRef } from 'react';
import {
  ScrollView, View, Text, TouchableOpacity,
  StyleSheet, Alert,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Share2, X, AlertTriangle } from 'lucide-react-native';
import { useAppContext } from '../store/AppContext';
import { GlassCard }    from '../components/GlassCard';
import { RadialGauge }  from '../components/RadialGauge';
import { ReportChat }   from '../components/ReportChat';
import {
  Colors, Gradients, FontFamily, FontSize,
  Radius, Spacing, Shadows,
} from '../theme';

export function ReportScreen() {
  const insets = useSafeAreaInsets();
  const { report: r, isDoctorSharingEnabled } = useAppContext();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [openMgmt, setOpenMgmt]   = useState<number | null>(0);
  
  const isFocused = useIsFocused();
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (isFocused) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    }
  }, [isFocused]);

  const shareReportAsPDF = async () => {
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>PCOSense Clinical Report - ${r.patient.name}</title>
        <style>
          body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #333; padding: 30px; line-height: 1.5; background-color: #ffffff; }
          .header-container { border-bottom: 3px solid #5B2C6F; padding-bottom: 12px; margin-bottom: 25px; }
          h1 { color: #5B2C6F; font-size: 24px; margin: 0; text-transform: uppercase; letter-spacing: 1px; }
          .report-subtitle { font-size: 12px; color: #777; margin-top: 4px; font-weight: 500; }
          h2 { color: #2B1940; font-size: 14px; margin-top: 28px; margin-bottom: 12px; text-transform: uppercase; border-bottom: 1px solid #ddd; padding-bottom: 4px; letter-spacing: 0.5px; }
          .meta-table, .hormone-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
          .meta-table td { padding: 6px 12px; font-size: 13px; vertical-align: top; }
          .meta-label { font-weight: bold; width: 25%; color: #555; }
          .hormone-table th, .hormone-table td { border: 1px solid #ddd; padding: 10px 12px; font-size: 12px; text-align: left; }
          .hormone-table th { background-color: #f8f9fa; font-weight: bold; color: #5B2C6F; }
          .badge { display: inline-block; padding: 3px 6px; border-radius: 3px; font-size: 11px; font-weight: bold; }
          .badge-elevated { background-color: #fdd; color: #c00; }
          .badge-low { background-color: #fef3d6; color: #b70; }
          .badge-normal { background-color: #dfd; color: #080; }
          .list-item { margin-bottom: 12px; font-size: 12px; }
          .list-title { font-weight: bold; color: #2B1940; }
          .list-body { color: #555; margin-top: 2px; }
          .footer { font-size: 9px; color: #888; text-align: center; margin-top: 50px; border-top: 1px solid #ddd; padding-top: 12px; line-height: 1.5; }
        </style>
      </head>
      <body>
        <div class="header-container">
          <h1>PCOSense Clinical Decision Support Report</h1>
          <div class="report-subtitle">Automated Biochemical and Symptom Analysis Profile</div>
        </div>
        
        <h2>1. Patient Demographics & Profile</h2>
        <table class="meta-table">
          <tr>
            <td class="meta-label">Patient Name:</td>
            <td>${r.patient.name}</td>
            <td class="meta-label">Age:</td>
            <td>${r.patient.age}</td>
          </tr>
          <tr>
            <td class="meta-label">Assessed Phenotype:</td>
            <td>Phenotype Type ${r.patient.phenotype} (Classic Ovarian & Metabolic Syndrome)</td>
            <td class="meta-label">Last Analyzed:</td>
            <td>${r.patient.lastReport}</td>
          </tr>
          <tr>
            <td class="meta-label">Risk Prediction Score:</td>
            <td><strong>${r.riskScore}%</strong></td>
            <td class="meta-label">Diagnostic Standard:</td>
            <td>Rotterdam Consensus Guidelines</td>
          </tr>
        </table>

        <h2>2. Rotterdam Diagnostic Criteria Status</h2>
        <table class="meta-table">
          ${r.rotterdam.map(c => `
            <tr>
              <td class="meta-label">${c.label}:</td>
              <td>${c.met === true ? "CRITERIA MET" : c.met === false ? "CRITERIA NOT MET" : "ULTRASOUND IMAGING (USG) REQUIRED TO DETERMINE"}</td>
            </tr>
          `).join('')}
        </table>

        <h2>3. Ovarian and Metabolic Laboratory Marker Panel</h2>
        <table class="hormone-table">
          <thead>
            <tr>
              <th>Biomarker Under Review</th>
              <th>Observed Lab Value</th>
              <th>Normal Reference Interval</th>
              <th>Clinical Assessment Status</th>
            </tr>
          </thead>
          <tbody>
            ${r.hormones.map(h => {
              const statusClass = h.status === 'ELEVATED' ? 'badge-elevated' : h.status === 'LOW' ? 'badge-low' : 'badge-normal';
              return `
                <tr>
                  <td><strong>${h.name}</strong></td>
                  <td>${h.value} ${h.unit}</td>
                  <td>${h.ref[0]} - ${h.ref[1]} ${h.unit}</td>
                  <td><span class="badge ${statusClass}">${h.status}</span></td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <h2>4. Differential Diagnoses Under Consideration</h2>
        <ul>
          ${r.differentials.map(d => `
            <li class="list-item">
              <span class="list-title">${d.name}</span>
              <div class="list-body">${d.note}</div>
            </li>
          `).join('')}
        </ul>

        <h2>5. Recommended Management & Pharmacological Framework</h2>
        <div>
          ${r.management.map(m => `
            <div class="list-item" style="border-bottom: 1px solid #eee; padding-bottom: 8px; margin-bottom: 8px;">
              <span class="list-title">${m.title} [Focus Area: ${m.tag}]</span>
              <div class="list-body">${m.body}</div>
            </div>
          `).join('')}
        </div>

        <div class="footer">
          NOTICE: This report is a digital decision support aid generated by AI-assisted clinical analysis of biochemical profiles. It does not constitute a primary medical diagnosis or a binding clinical evaluation. Patients are advised to submit this document to their licensed obstetrician-gynecologist (OB-GYN) or clinical endocrinologist for standard validation, verification of lab values, and formal pharmacological prescriptions.
        </div>
      </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: 'Share PCOSense Clinical Report',
          UTI: 'com.adobe.pdf',
        });
      } else {
        Alert.alert("Sharing Not Available", "Sharing is not supported on this device. The PDF was generated successfully.");
      }
    } catch (error) {
      console.error("PDF generation/sharing error:", error);
      Alert.alert("PDF Generation Failed", "An error occurred while compiling your medical report to a PDF.");
    }
  };

  const activeDiffs = r.differentials.filter(d => !dismissed.includes(d.name));

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Page header ── */}
        <Text style={styles.pageLabel}>PCOSense Analysis</Text>
        <Text style={styles.pageTitle}>Your Report</Text>

        {/* ══ Section 01 — Prediction Score ══ */}
        <GlassCard rounded="2xl" style={styles.section}>
          <SectionHeader n="01" title="Prediction Score" />
          <View style={styles.gaugeWrap}>
            <RadialGauge score={r.riskScore} />
          </View>

          <Text style={styles.subLabel}>Why this score</Text>
          <View style={styles.chips}>
            {r.contributors.map(c => (
              <View key={c.label} style={styles.chip}>
                <Text style={styles.chipLabel}>{c.label}</Text>
                <Text style={styles.chipWeight}> +{c.weight}</Text>
              </View>
            ))}
          </View>

          <Text style={styles.subLabel}>Rotterdam Criteria</Text>
          {r.rotterdam.map(c => {
            const bgColor =
              c.met === true  ? 'rgba(109,201,168,0.22)' :
              c.met === false ? 'transparent' :
              'rgba(212,170,90,0.15)';
            const statusColor =
              c.met === true  ? Colors.mint :
              c.met === false ? Colors.mutedForeground :
              Colors.amber;
            const statusText =
              c.met === true  ? 'Met' :
              c.met === false ? 'Not met' :
              'Need USG';
            return (
              <View key={c.label} style={[styles.rotterdamRow, { backgroundColor: bgColor }]}>
                <Text style={styles.rotterdamLabel}>{c.label}</Text>
                <Text style={[styles.rotterdamStatus, { color: statusColor }]}>{statusText}</Text>
              </View>
            );
          })}
        </GlassCard>

        {/* ══ Section 02 — Diagnosis Correlation ══ */}
        <GlassCard rounded="2xl" style={styles.section}>
          <SectionHeader n="02" title="Diagnosis Correlation" />

          {/* Phenotype banner */}
          <LinearGradient
            colors={Gradients.roseGold}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.phenotypeBanner}
          >
            <Text style={styles.phenotypeLabel}>Most Likely Phenotype</Text>
            <Text style={styles.phenotypeValue}>Type {r.patient.phenotype}</Text>
            <Text style={styles.phenotypeDesc}>Classic PCOS · Hyperandrogenic + Anovulatory</Text>
          </LinearGradient>

          {/* Hormone bars — static, no animation */}
          <Text style={styles.subLabel}>Hormone Panel</Text>
          {r.hormones.map(h => {
            const pct = Math.min(100, (h.value / (h.ref[1] * 1.5)) * 100);
            const barColor =
              h.status === 'NORMAL' ? Colors.mint :
              h.status === 'LOW'    ? Colors.amber :
              Colors.coral;
            return (
              <View key={h.name} style={{ marginBottom: 12 }}>
                <View style={styles.hormoneHeader}>
                  <Text style={styles.hormoneName}>{h.name}</Text>
                  <Text style={[styles.hormoneVal, { color: barColor }]}>
                    {h.value} {h.unit}
                    <Text style={styles.hormoneStatus}> · {h.status}</Text>
                  </Text>
                </View>
                <View style={styles.barTrack}>
                  <View style={{ width: `${pct}%`, height: 8, backgroundColor: barColor, borderRadius: Radius.pill }} />
                </View>
              </View>
            );
          })}

          {/* Differentials */}
          <Text style={styles.subLabel}>Differentials to rule out</Text>
          {activeDiffs.map(d => (
            <View key={d.name} style={styles.diffCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.diffName}>{d.name}</Text>
                <Text style={styles.diffNote}>{d.note}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setDismissed(s => [...s, d.name])}
                accessibilityLabel={`Dismiss ${d.name}`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <X size={16} color={Colors.mutedForeground} />
              </TouchableOpacity>
            </View>
          ))}
        </GlassCard>

        {/* ══ Section 03 — Management Plan ══ */}
        <GlassCard rounded="2xl" style={styles.section}>
          <SectionHeader n="03" title="Management Plan" />
          <Text style={styles.mgmtSubtitle}>To discuss with your gynecologist or endocrinologist.</Text>

          {r.management.map((m, i) => (
            <AccordionRow
              key={m.title}
              title={m.title}
              body={m.body}
              tag={m.tag}
              open={openMgmt === i}
              onToggle={() => setOpenMgmt(openMgmt === i ? null : i)}
            />
          ))}

          {/* Monitoring timeline */}
          <Text style={styles.subLabel}>Monitoring</Text>
          <View style={styles.timeline}>
            <View style={styles.timelineLine} />
            {['Now', '6 wk', '3 mo', '6 mo'].map((t, i) => (
              <View key={t} style={styles.timelineDot}>
                {i === 0 ? (
                  <LinearGradient colors={Gradients.roseGold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.dotActive} />
                ) : (
                  <View style={styles.dotInactive} />
                )}
                <Text style={styles.dotLabel}>{t}</Text>
              </View>
            ))}
          </View>
        </GlassCard>

        {/* ── Critical alert ── */}
        <View style={styles.alert}>
          <AlertTriangle size={20} color={Colors.amber} style={{ marginTop: 2 }} />
          <Text style={styles.alertText}>
            Free testosterone & insulin elevation suggest meaningful metabolic component. A specialist visit within 2–4 weeks is recommended.
          </Text>
        </View>

        {/* ── Share button ── */}
        {isDoctorSharingEnabled && (
          <TouchableOpacity
            activeOpacity={0.88}
            style={styles.shareBtn}
            onPress={shareReportAsPDF}
            accessibilityLabel="Share with Doctor"
          >
            <LinearGradient colors={Gradients.roseGold} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.shareBtnInner}>
              <Share2 size={16} color={Colors.primaryForeground} />
              <Text style={styles.shareBtnText}>Share with Doctor (PDF)</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* ── Disclaimer ── */}
        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerText}>
            ⚠ AI-generated decision support. Share with your gynecologist or endocrinologist for clinical validation.
          </Text>
        </View>

        <View style={{ height: 160 }} />
      </ScrollView>

      {/* ── AI Chat FAB ── */}
      <ReportChat report={r} />
    </View>
  );
}

// ── Accordion row (no animation, just show/hide) ──────────────────────────────
function AccordionRow({ title, body, tag, open, onToggle }: {
  title: string; body: string; tag: string; open: boolean; onToggle: () => void;
}) {
  return (
    <GlassCard rounded="lg" style={styles.accordionCard}>
      <TouchableOpacity style={styles.accordionHeader} onPress={onToggle} activeOpacity={0.8}>
        <View style={{ flex: 1 }}>
          <Text style={styles.accordionTitle}>{title}</Text>
          <Text style={styles.accordionTag}>{tag}</Text>
        </View>
        <ChevronDown size={16} color={Colors.mutedForeground} style={{ transform: [{ rotate: open ? '180deg' : '0deg' }] }} />
      </TouchableOpacity>
      {open && <Text style={styles.accordionBody}>{body}</Text>}
    </GlassCard>
  );
}

// ── Section header ────────────────────────────────────────────────────────────
function SectionHeader({ n, title }: { n: string; title: string }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionN}>{n}</Text>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root:    { flex: 1, backgroundColor: Colors.background },
  scroll:  { flex: 1 },
  content: { paddingHorizontal: Spacing[5], paddingTop: Spacing[4] },

  pageLabel: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 4,
  },
  pageTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['3xl'],
    color: Colors.foreground,
    marginTop: 4,
    letterSpacing: -0.5,
  },

  section: { padding: 24, marginTop: 24 },

  sectionHeader: { flexDirection: 'row', alignItems: 'baseline', gap: 12 },
  sectionN:      { fontFamily: FontFamily.display, fontSize: FontSize.xs, color: Colors.accent },
  sectionTitle:  { fontFamily: FontFamily.display, fontSize: FontSize['2xl'], color: Colors.foreground },

  gaugeWrap: { alignItems: 'center', marginTop: 16 },

  subLabel: {
    fontFamily: FontFamily.sansSemiBold,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 2.5,
    marginTop: 24,
    marginBottom: 8,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.glass,
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  chipLabel:  { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.foreground },
  chipWeight: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.accent },

  rotterdamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 8,
  },
  rotterdamLabel:  { fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.foreground },
  rotterdamStatus: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, textTransform: 'uppercase', letterSpacing: 1.5 },

  phenotypeBanner: {
    borderRadius: Radius.xl,
    padding: 20,
    alignItems: 'center',
    marginTop: 16,
  },
  phenotypeLabel: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: 'rgba(250,245,232,0.8)', textTransform: 'uppercase', letterSpacing: 2 },
  phenotypeValue: { fontFamily: FontFamily.displaySemiBold, fontSize: FontSize['4xl'], color: Colors.primaryForeground, marginTop: 4 },
  phenotypeDesc:  { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: 'rgba(250,245,232,0.9)', marginTop: 4 },

  hormoneHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  hormoneName:   { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground },
  hormoneVal:    { fontFamily: FontFamily.sansMedium, fontSize: FontSize.xs },
  hormoneStatus: { color: Colors.mutedForeground, fontSize: 10 },
  barTrack:      { height: 8, backgroundColor: Colors.glass, borderRadius: Radius.pill, overflow: 'hidden' },

  diffCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.glass,
    borderRadius: Radius.lg,
    padding: 12,
    marginBottom: 8,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.glassBorder,
  },
  diffName: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.sm, color: Colors.foreground },
  diffNote: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, marginTop: 2 },

  mgmtSubtitle: { fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, marginTop: 8, marginBottom: 16 },
  accordionCard: { marginBottom: 8 },
  accordionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 },
  accordionTitle: { fontFamily: FontFamily.sansMedium, fontSize: FontSize.base, color: Colors.foreground },
  accordionTag:   { fontFamily: FontFamily.sans, fontSize: 10, color: Colors.accent, textTransform: 'uppercase', letterSpacing: 1.5 },
  accordionBody:  { fontFamily: FontFamily.sans, fontSize: FontSize.sm, color: Colors.mutedForeground, paddingHorizontal: 16, paddingBottom: 16, lineHeight: 20 },

  timeline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', position: 'relative', marginTop: 8 },
  timelineLine: { position: 'absolute', left: 6, right: 6, top: 6, height: 1, backgroundColor: Colors.glassBorder },
  timelineDot:  { alignItems: 'center', gap: 4 },
  dotActive:    { width: 12, height: 12, borderRadius: 6 },
  dotInactive:  { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.glass, borderWidth: 1, borderColor: Colors.glassBorder },
  dotLabel: { fontFamily: FontFamily.sans, fontSize: 10, color: Colors.mutedForeground },

  alert: { flexDirection: 'row', gap: 12, marginTop: 20, borderRadius: Radius.xl, borderWidth: 1, borderColor: 'rgba(212,170,90,0.4)', backgroundColor: Colors.glass, padding: 16 },
  alertText: { flex: 1, fontFamily: FontFamily.sans, fontSize: FontSize.xs, color: Colors.mutedForeground, lineHeight: 18 },

  shareBtn:      { marginTop: 24, borderRadius: Radius.pill, overflow: 'hidden', ...Shadows.glow },
  shareBtnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 16, borderRadius: Radius.pill },
  shareBtnText:  { fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.sm, color: Colors.primaryForeground },

  disclaimer: { marginTop: 16, backgroundColor: Colors.glass, borderRadius: Radius.xl, padding: 12 },
  disclaimerText: { fontFamily: FontFamily.sans, fontSize: 11, color: Colors.mutedForeground, textAlign: 'center', lineHeight: 18 },
});
