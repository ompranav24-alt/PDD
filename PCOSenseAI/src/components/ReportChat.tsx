import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCircle, X, Send, Sparkles } from 'lucide-react-native';
import { Colors, FontFamily, FontSize, Radius, Shadows } from '../theme';
import { useAppContext } from '../store/AppContext';
import { postChatMessage } from '../services/api';
import type { Report } from '../store/mockData';

type Msg = { role: 'user' | 'assistant'; content: string };

// ── Mock fallback responses ──────────────────────────────────────────────────
const MOCK: Record<string, string> = {
  default: "Great question! Based on your report, I'd recommend discussing this with your gynecologist or endocrinologist for personalized guidance. 💜",
  lh: "Your LH:FSH ratio is elevated. A higher ratio is characteristic of PCOS and indicates the pituitary is signaling the ovaries more intensely, which can disrupt normal ovulation.",
  inositol: "Inositol (Myo + D-chiro 40:1 ratio at 2–4g daily) has solid evidence for PCOS — it can improve insulin sensitivity, restore ovulation, and reduce androgen levels.",
  doctor: "Frame it as: 'I have PCOS with elevated LH, free testosterone, and insulin resistance. I'd like to discuss Metformin, Inositol therapy, and cycle regulation options.' Bring this PDF!",
  food: "Prioritize: leafy greens, avocado, eggs, wild salmon, berries, walnuts, lentils, and olive oil. Pair all carbs with protein + fat to soften glucose spikes.",
  vitamin: "Low Vitamin D worsens insulin resistance. 2000 IU daily is a safe starting dose; recheck in 3 months.",
};

function getMockReply(input: string): string {
  const l = input.toLowerCase();
  if (l.includes('lh') || l.includes('fsh') || l.includes('ratio')) return MOCK.lh;
  if (l.includes('inositol')) return MOCK.inositol;
  if (l.includes('doctor') || l.includes('talk') || l.includes('gynec')) return MOCK.doctor;
  if (l.includes('food') || l.includes('eat') || l.includes('diet')) return MOCK.food;
  if (l.includes('vitamin') || l.includes('d3')) return MOCK.vitamin;
  return MOCK.default;
}

// ── Inline markdown renderer ─────────────────────────────────────────────────
function renderInlineText(text: string, color: string, bold = false) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*.*?\*\*|\*.*?\*|`.*?`)/g;
  text.split(regex).forEach((token, i) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(<Text key={i} style={{ fontFamily: FontFamily.sansSemiBold, fontWeight: 'bold', color }}>{token.slice(2, -2)}</Text>);
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(<Text key={i} style={{ fontFamily: FontFamily.sans, fontStyle: 'italic', color }}>{token.slice(1, -1)}</Text>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(<Text key={i} style={{ fontFamily: 'System', fontSize: FontSize.xs, backgroundColor: 'rgba(250,245,232,0.1)', color }}>{token.slice(1, -1)}</Text>);
    } else {
      parts.push(<Text key={i} style={{ color, fontFamily: bold ? FontFamily.sansSemiBold : FontFamily.sans }}>{token}</Text>);
    }
  });
  return parts;
}

function MarkdownText({ content, color }: { content: string; color: string }) {
  if (!content) return null;
  const blocks: React.ReactNode[] = [];
  content.split('\n').forEach((line, i) => {
    const t = line.trim();
    if (!t) { blocks.push(<View key={`sp-${i}`} style={{ height: 6 }} />); return; }
    if (t.startsWith('# ')) {
      blocks.push(<Text key={i} style={{ fontFamily: FontFamily.displayBold, fontSize: FontSize.lg, color, marginTop: 8, marginBottom: 2 }}>{renderInlineText(t.slice(2), color, true)}</Text>);
    } else if (t.startsWith('## ')) {
      blocks.push(<Text key={i} style={{ fontFamily: FontFamily.displaySemiBold, fontSize: FontSize.md, color, marginTop: 6, marginBottom: 2 }}>{renderInlineText(t.slice(3), color, true)}</Text>);
    } else if (t.startsWith('### ')) {
      blocks.push(<Text key={i} style={{ fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.base, color, marginTop: 4 }}>{renderInlineText(t.slice(4), color, true)}</Text>);
    } else if (t.match(/^[-*•]\s+(.*)/)) {
      const m = t.match(/^[-*•]\s+(.*)/)!;
      blocks.push(
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 4, marginVertical: 1 }}>
          <Text style={{ color, marginRight: 6, lineHeight: 18 }}>•</Text>
          <Text style={{ flex: 1, fontFamily: FontFamily.sans, fontSize: FontSize.sm, color, lineHeight: 18 }}>{renderInlineText(m[1], color)}</Text>
        </View>
      );
    } else if (t.match(/^(\d+)\.\s+(.*)/)) {
      const m = t.match(/^(\d+)\.\s+(.*)/)!;
      blocks.push(
        <View key={i} style={{ flexDirection: 'row', alignItems: 'flex-start', paddingLeft: 4, marginVertical: 1 }}>
          <Text style={{ fontFamily: FontFamily.sansSemiBold, fontSize: FontSize.sm, color, marginRight: 4, lineHeight: 18 }}>{m[1]}.</Text>
          <Text style={{ flex: 1, fontFamily: FontFamily.sans, fontSize: FontSize.sm, color, lineHeight: 18 }}>{renderInlineText(m[2], color)}</Text>
        </View>
      );
    } else {
      blocks.push(<Text key={i} style={{ fontFamily: FontFamily.sans, fontSize: FontSize.sm, color, lineHeight: 18, marginVertical: 1 }}>{renderInlineText(line, color)}</Text>);
    }
  });
  return <View>{blocks}</View>;
}

// ── Typing dots ──────────────────────────────────────────────────────────────
function TypingDots() {
  const [dots, setDots] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setDots(d => (d + 1) % 3), 400);
    return () => clearInterval(t);
  }, []);
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {[0, 1, 2].map(i => (
        <View key={i} style={{ width: 7, height: 7, borderRadius: 3.5, backgroundColor: Colors.mutedForeground, opacity: dots === i ? 1 : 0.3 }} />
      ))}
    </View>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
interface ReportChatProps { report: Report; }

export function ReportChat({ report }: ReportChatProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([{
    role: 'assistant',
    content: `Hi ${report.patient.name} — I'm PCOSense AI. Ask me anything about your report: what a result means, next steps, foods, or how to talk to your doctor. 💜`,
  }]);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: false }), 80);
    }
  }, [open]);

  const suggestions = [
    'Explain my LH:FSH ratio',
    'What foods help most?',
    'Should I start Inositol?',
    'How do I talk to my doctor?',
  ];

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    Keyboard.dismiss();
    const userMsg: Msg = { role: 'user', content: text };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    try {
      const reply = await postChatMessage(text, messages, report);
      setMessages([...nextHistory, reply]);
    } catch {
      setMessages([...nextHistory, { role: 'assistant', content: getMockReply(text) }]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <>
      {/* Floating sparkle trigger */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setOpen(true)}
        accessibilityLabel="Ask PCOSense AI"
      >
        <Sparkles color={Colors.primaryForeground} size={22} fill={Colors.primaryForeground} />
      </TouchableOpacity>

      {/* Full-screen Modal — handles keyboard natively on both platforms */}
      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <SafeAreaView style={styles.modalRoot}>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          >
            {/* Header */}
            <View style={styles.header}>
              <View>
                <Text style={styles.headerLabel}>PCOSENSE AI</Text>
                <Text style={styles.headerTitle}>Ask about your report</Text>
              </View>
              <TouchableOpacity onPress={() => setOpen(false)} style={styles.closeBtn} accessibilityLabel="Close">
                <X color={Colors.foreground} size={20} />
              </TouchableOpacity>
            </View>

            {/* Messages */}
            <ScrollView
              ref={scrollRef}
              style={{ flex: 1 }}
              contentContainerStyle={styles.msgList}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
            >
              {messages.map((m, i) => (
                <View key={i} style={{ alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
                  <View style={[styles.bubble, m.role === 'user' ? styles.userBubble : styles.aiBubble]}>
                    <MarkdownText
                      content={m.content}
                      color={m.role === 'user' ? Colors.primaryForeground : Colors.foreground}
                    />
                  </View>
                </View>
              ))}

              {loading && (
                <View style={{ alignItems: 'flex-start', marginBottom: 10 }}>
                  <View style={[styles.bubble, styles.aiBubble]}>
                    <TypingDots />
                  </View>
                </View>
              )}

              {/* Suggestions — only shown before first user message */}
              {messages.length <= 1 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.suggestions} style={{ marginTop: 4 }}>
                  {suggestions.map(s => (
                    <TouchableOpacity key={s} style={styles.chip} onPress={() => setInput(s)} accessibilityLabel={`chat-suggestion-${s}`}>
                      <Text style={styles.chipText}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </ScrollView>

            {/* Input row */}
            <View style={styles.inputRow}>
              <TextInput
                value={input}
                onChangeText={setInput}
                onSubmitEditing={send}
                placeholder="Ask about your results…"
                placeholderTextColor={Colors.mutedForeground}
                style={styles.textInput}
                editable={!loading}
                returnKeyType="send"
                multiline={false}
                accessibilityLabel="chat-input"
              />
              <TouchableOpacity
                onPress={send}
                disabled={loading || !input.trim()}
                style={[styles.sendBtn, { opacity: loading || !input.trim() ? 0.4 : 1 }]}
                accessibilityLabel="Send"
                accessibilityState={{ disabled: loading || !input.trim() }}
              >
                <Send color={Colors.primaryForeground} size={16} />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 40,
    ...Shadows.card,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: Colors.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerLabel: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
    letterSpacing: 2.5,
    textTransform: 'uppercase',
  },
  headerTitle: {
    fontFamily: FontFamily.display,
    fontSize: FontSize.xl,
    color: Colors.foreground,
  },
  closeBtn: {
    padding: 8,
    borderRadius: Radius.pill,
    backgroundColor: Colors.muted,
  },
  msgList: {
    padding: 16,
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  userBubble: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  aiBubble: {
    backgroundColor: Colors.muted,
    borderBottomLeftRadius: 4,
  },
  suggestions: {
    gap: 8,
    paddingVertical: 4,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.pill,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  chipText: {
    fontFamily: FontFamily.sans,
    fontSize: FontSize.xs,
    color: Colors.mutedForeground,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  textInput: {
    flex: 1,
    height: 44,
    backgroundColor: Colors.muted,
    borderRadius: Radius.pill,
    paddingHorizontal: 16,
    fontFamily: FontFamily.sans,
    fontSize: FontSize.sm,
    color: Colors.foreground,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
