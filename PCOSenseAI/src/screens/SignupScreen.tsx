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
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Sparkles,
  Check,
  ArrowRight,
} from 'lucide-react-native';
import { useAppContext } from '../store/AppContext';
import { GlassCard } from '../components/GlassCard';
import { Reveal } from '../components/Reveal';
import { Colors, Gradients, FontFamily, FontSize, Radius, Spacing, Shadows } from '../theme';

const PERKS = ['AI risk scoring', 'Cycle-aware nutrition', 'Doctor-ready report'];

export function SignupScreen() {
  const insets = useSafeAreaInsets();
  const { signup, setCurrentScreen } = useAppContext();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const isFormValid = name.trim() !== '' && email.trim() !== '' && emailRegex.test(email.trim()) && password.length >= 6;

  const handleSignup = async () => {
    if (!isFormValid) return;
    setErrorMsg(null);

    setLoading(true);
    const result = await signup(name.trim(), email.trim(), password);
    setLoading(false);

    if (result.success) {
      setShowSuccessModal(true);
    } else {
      setErrorMsg(result.error || 'Registration failed');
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
              <Text style={styles.badgeText}>Get started</Text>
            </View>
          </View>
        </Reveal>

        {/* Heading */}
        <Reveal delay={0.1}>
          <Text style={styles.title}>
            Begin your <Text style={styles.highlightText}>PCOSense</Text> journey
          </Text>
          <Text style={styles.subtitle}>Clinical-grade clarity, designed for you.</Text>

          {/* Perks list */}
          <View style={styles.perksList}>
            {PERKS.map((perk) => (
              <View key={perk} style={styles.perkBadge}>
                <Check size={12} color={Colors.primary} />
                <Text style={styles.perkText}>{perk}</Text>
              </View>
            ))}
          </View>
        </Reveal>

        {/* Signup Form Card */}
        <Reveal delay={0.2}>
          <GlassCard rounded="2xl" style={styles.card}>
            {/* Error Message */}
            {errorMsg && (
              <View style={styles.errorContainer} accessibilityLabel="signup-error-banner">
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            )}

            {/* Name Field */}
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Name</Text>
              <View style={styles.inputContainer}>
                <User size={16} color={Colors.mutedForeground} style={styles.inputIcon} />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your first name"
                  placeholderTextColor="rgba(250,245,232,0.3)"
                  autoCapitalize="words"
                  autoCorrect={false}
                  accessibilityLabel="signup-name-input"
                  style={styles.textInput}
                />
              </View>
            </View>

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
                  accessibilityLabel="signup-email-input"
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
                  placeholder="At least 6 characters"
                  placeholderTextColor="rgba(250,245,232,0.3)"
                  secureTextEntry={!showPw}
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabel="signup-password-input"
                  style={styles.textInput}
                />
                <TouchableOpacity
                  onPress={() => setShowPw(!showPw)}
                  style={styles.togglePw}
                  accessibilityLabel="signup-toggle-password"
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

            {/* Submit Button */}
            <TouchableOpacity
              onPress={handleSignup}
              disabled={loading || !isFormValid}
              activeOpacity={0.85}
              accessibilityLabel="signup-submit-button"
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
                    <Text style={styles.submitText}>Create account</Text>
                    <ArrowRight size={16} color={Colors.primaryForeground} />
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <Text style={styles.termsText}>
              By continuing you agree to our care principles. PCOSense supports — never replaces — your clinician.
            </Text>
          </GlassCard>
        </Reveal>

        {/* Footer Navigation */}
        <Reveal delay={0.25}>
          <View style={styles.footer}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity
                onPress={() => setCurrentScreen('Login')}
                accessibilityLabel="signup-signin-link"
                accessibilityRole="button"
                activeOpacity={0.7}
              >
                <Text style={[styles.footerText, styles.footerLink]}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Reveal>
      </ScrollView>

      {showSuccessModal && (
        <View style={StyleSheet.absoluteFill} pointerEvents="auto">
          {/* Modal Background Dimmer */}
          <View style={styles.modalDimmer} />
          <View style={styles.modalCenter}>
            <GlassCard rounded="2xl" style={styles.modalCard}>
              <Text style={styles.modalTitle}>Account Created</Text>
              <Text style={styles.modalBody}>
                Your PCOSense account has been successfully registered. Please sign in to access your dashboard.
              </Text>
              
              <TouchableOpacity
                onPress={() => {
                  setShowSuccessModal(false);
                  setCurrentScreen('Login');
                }}
                activeOpacity={0.8}
                accessibilityLabel="signup-success-signin-button"
                style={styles.modalBtn}
              >
                <LinearGradient
                  colors={Gradients.roseGold}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.modalBtnInner}
                >
                  <Text style={styles.modalBtnText}>Sign In Now</Text>
                </LinearGradient>
              </TouchableOpacity>
            </GlassCard>
          </View>
        </View>
      )}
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
  perksList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  perkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(77, 46, 102, 0.3)',
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(250,245,232,0.06)',
  },
  perkText: {
    fontFamily: FontFamily.sansMedium,
    fontSize: FontSize.xs,
    color: Colors.foreground,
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
  submitBtn: {
    borderRadius: Radius.pill,
    overflow: 'hidden',
    marginTop: 8,
    marginBottom: 16,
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
  termsText: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs - 1,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 14,
    paddingHorizontal: 4,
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
  modalDimmer: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(27, 13, 43, 0.85)',
  },
  modalCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing[6],
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    padding: 24,
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize['2xl'],
    color: Colors.foreground,
    textAlign: 'center',
    marginBottom: 12,
  },
  modalBody: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.mutedForeground,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  modalBtn: {
    width: '100%',
    borderRadius: Radius.pill,
    overflow: 'hidden',
    ...Shadows.card,
  },
  modalBtnInner: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: {
    fontFamily: FontFamily.sansBold,
    fontSize: FontSize.base,
    color: Colors.primaryForeground,
  },
});
