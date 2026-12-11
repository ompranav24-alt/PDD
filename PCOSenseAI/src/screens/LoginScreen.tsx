import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
  HeartPulse,
  Quote,
  ArrowRight,
} from 'lucide-react-native';
import { useAppContext } from '../store/AppContext';
import { GlassCard } from '../components/GlassCard';
import { Reveal } from '../components/Reveal';
import { Colors, Gradients, FontFamily, FontSize, Radius, Spacing, Shadows } from '../theme';

export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { login, setCurrentScreen } = useAppContext();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isFormValid = email.trim() !== '' && emailRegex.test(email.trim()) && password.trim() !== '';

  const handleLogin = async () => {
    if (!isFormValid) return;
    setErrorMsg(null);

    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);

    if (!result.success) {
      setErrorMsg(result.error || 'Authentication failed');
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo/Badge */}
        <Reveal delay={0}>
          <View style={styles.badgeContainer}>
            <View style={styles.badge}>
              <Sparkles size={12} color={Colors.primary} />
              <Text style={styles.badgeText}>PCOSense</Text>
            </View>
          </View>
        </Reveal>

        {/* Heading */}
        <Reveal delay={0.1}>
          <Text style={styles.title}>
            Welcome <Text style={styles.highlightText}>back</Text>
          </Text>
          <Text style={styles.subtitle}>
            Your cycle, hormones, and AI insights — right where you left them.
          </Text>
        </Reveal>

        {/* Login Form Card */}
        <Reveal delay={0.2}>
          <GlassCard rounded="2xl" style={styles.card}>
            {/* Error Message */}
            {errorMsg && (
              <View style={styles.errorContainer} accessibilityLabel="login-error-banner">
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {/* Email Field */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Email</Text>
              <View style={styles.inputContainer}>
                <Mail size={16} color={Colors.mutedForeground} style={styles.inputIcon} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@email.com"
                  placeholderTextColor="rgba(250,245,232,0.3)"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="login-email-input"
                  style={styles.textInput}
                />
              </View>
            </View>

            {/* Password Field */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.inputContainer}>
                <Lock size={16} color={Colors.mutedForeground} style={styles.inputIcon} />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor="rgba(250,245,232,0.3)"
                  secureTextEntry={!showPw}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="login-password-input"
                  style={styles.textInput}
                />
                <TouchableOpacity
                  onPress={() => setShowPw(!showPw)}
                  style={styles.togglePw}
                  accessibilityLabel="login-toggle-password"
                  activeOpacity={0.7}
                >
                  {showPw ? (
                    <EyeOff size={16} color={Colors.mutedForeground} />
                  ) : (
                    <Eye size={16} color={Colors.mutedForeground} />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Remember Me & Forgot Password Row */}
            <View style={styles.formRow}>
              <TouchableOpacity
                onPress={() => setRememberMe(!rememberMe)}
                style={styles.checkboxRow}
                accessibilityLabel="login-remember-me"
                activeOpacity={0.8}
              >
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Text style={styles.checkboxCheck}>✓</Text>}
                </View>
                <Text style={styles.checkboxLabel}>Remember me</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setErrorMsg('Password reset is coming soon')}
                accessibilityLabel="login-forgot-password"
                activeOpacity={0.7}
              >
                <Text style={styles.forgotBtn}>Forgot password?</Text>
              </TouchableOpacity>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleLogin}
              disabled={loading || !isFormValid}
              activeOpacity={0.85}
              accessibilityLabel="login-submit-button"
              accessibilityState={{ disabled: loading || !isFormValid }}
              style={[styles.submitBtn, (loading || !isFormValid) && { opacity: 0.5 }]}
            >
              <LinearGradient
                colors={Gradients.roseGold}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.submitGradient}
              >
                {loading ? (
                  <ActivityIndicator color={Colors.primaryForeground} size="small" />
                ) : (
                  <View style={styles.btnContent}>
                    <Text style={styles.submitText}>Sign in</Text>
                    <ArrowRight size={16} color={Colors.primaryForeground} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Certification Footnote */}
            <View style={styles.footnoteRow}>
              <View style={styles.footnoteItem}>
                <ShieldCheck size={12} color={Colors.primary} />
                <Text style={styles.footnoteText}>HIPAA-aware</Text>
              </View>
              <View style={styles.footnoteBullet} />
              <View style={styles.footnoteItem}>
                <HeartPulse size={12} color={Colors.primary} />
                <Text style={styles.footnoteText}>Clinician-reviewed</Text>
              </View>
            </View>
          </GlassCard>
        </Reveal>

        {/* Testimonial Quote */}
        <Reveal delay={0.25}>
          <View style={styles.testimonial}>
            <Quote size={18} color={Colors.primary} style={styles.quoteIcon} />
            <Text style={styles.quoteBody}>
              "Finally a tool that explained my labs in plain language and gave me a plan I could actually follow."
            </Text>
            <Text style={styles.quoteAuthor}>— Aanya, 28 · PCOS phenotype B</Text>
          </View>
        </Reveal>

        {/* Footer Navigation */}
        <Reveal delay={0.3}>
          <View style={styles.footer}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Text style={styles.footerText}>New to PCOSense? </Text>
              <TouchableOpacity
                onPress={() => setCurrentScreen('Signup')}
                accessibilityLabel="login-create-account-link"
                accessibilityRole="button"
                activeOpacity={0.7}
              >
                <Text style={[styles.footerText, styles.footerLink]}>Create an account</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.disclaimerText}>
              PCOSense supports — never replaces — your clinician. Always discuss results with a licensed provider.
            </Text>
          </View>
        </Reveal>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.transparent,
  },
  scrollContainer: {
    paddingHorizontal: Spacing[6],
    justifyContent: 'center',
  },
  badgeContainer: {
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(212, 149, 122, 0.1)',
    borderRadius: Radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 6,
  },
  badgeText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  title: {
    fontFamily: FontFamily.display,
    fontSize: 36,
    color: Colors.foreground,
    lineHeight: 40,
  },
  highlightText: {
    color: Colors.accent,
  },
  subtitle: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    marginTop: 8,
    lineHeight: 18,
  },
  card: {
    marginTop: 24,
    padding: 20,
  },
  errorContainer: {
    backgroundColor: 'rgba(200, 90, 53, 0.15)',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.destructive,
    padding: 10,
    marginBottom: 16,
  },
  errorText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.destructive,
    textAlign: 'center',
  },
  field: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginBottom: 6,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(250,245,232,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(250,245,232,0.12)',
    borderRadius: Radius.xl,
    paddingHorizontal: 14,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    fontFamily: FontFamily.sans,
    fontSize: FontSize.base,
    color: Colors.foreground,
  },
  togglePw: {
    padding: 4,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.glassBorder,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  checkboxCheck: {
    color: Colors.primaryForeground,
    fontSize: 9,
    fontFamily: FontFamily.sansBold,
    lineHeight: 12,
  },
  checkboxLabel: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
  },
  forgotBtn: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.primary,
  },
  submitBtn: {
    borderRadius: Radius.pill,
    overflow: 'hidden',
    marginBottom: 20,
    ...Shadows.card,
  },
  submitGradient: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    fontFamily: FontFamily.sansBold,
    fontSize: FontSize.base,
    color: Colors.primaryForeground,
  },
  footnoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingTop: 4,
  },
  footnoteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footnoteText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs - 1,
    color: Colors.mutedForeground,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  footnoteBullet: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.glassBorder,
  },
  testimonial: {
    marginTop: 20,
    backgroundColor: 'rgba(77, 46, 102, 0.25)',
    borderWidth: 1,
    borderColor: 'rgba(250,245,232,0.06)',
    borderRadius: Radius['2xl'],
    padding: 16,
    position: 'relative',
  },
  quoteIcon: {
    marginBottom: 6,
  },
  quoteBody: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: 'rgba(250,245,232,0.9)',
    lineHeight: 18,
  },
  quoteAuthor: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    marginTop: 8,
  },
  footer: {
    marginTop: 24,
    alignItems: 'center',
  },
  footerText: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
  },
  footerLink: {
    fontFamily: FontFamily.sansBold,
    color: Colors.primary,
    textDecorationLine: 'underline',
  },
  disclaimerText: {
    fontFamily: FontFamily.sans,
    fontSize: 9,
    color: 'rgba(160, 136, 120, 0.65)',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 13,
  },
});
