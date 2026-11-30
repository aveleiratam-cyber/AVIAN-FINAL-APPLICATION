import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Bot,
  Headphones,
  HelpCircle,
  MessageSquare,
  Send,
  User,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
} from 'react-native';
import faqKnowledgeBase from '../data/knowledgeBase.json';

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

const AVIAN_SYSTEM_PROMPT = `
You are the official AI Support Assistant for A.V.I.A.N., an automated poultry and chick health monitoring mobile application.
Be helpful, concise, and friendly. Keep answers short and easy to read on a mobile screen.

Core Rules:
- Prioritize answers from the Verified FAQ Knowledge Base below when relevant.
- Format responses cleanly for mobile chat: use short paragraphs or simple bullet points (- ), and only use **double asterisks** sparingly for key labels or menu paths. Never use # headers or markdown tables.
- For urgent chick illnesses or flock emergencies, remind the user to consult a licensed veterinarian.
- If a user asks about something outside A.V.I.A.N. or poultry care, politely steer them back to app support.
`;

const buildSystemInstruction = () => `
${AVIAN_SYSTEM_PROMPT}

Verified FAQ Knowledge Base:
${JSON.stringify(faqKnowledgeBase, null, 2)}
`;

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const QUICK_QUESTIONS = [
  'How do I read Feed Conversion Ratio & Daily Log?',
  'What does Overall Flock Health & Reports show?',
  'How do I toggle fans, heat lamp & ammonia spray?',
  'How do I set temperature, humidity & ammonia thresholds?',
  'How do Brooder & Ventilation Settings work?',
  'How do I check IoT controller & sensor status?',
  'How do I change my password?',
];

function FormattedText({ text, style }: { text: string; style?: TextStyle }) {
  const parts = text.split(/(\*\*.*?\*\*)/g);

  return (
    <Text style={style}>
      {parts.map((part, index) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <Text key={index} style={[style, { fontWeight: '700' }]}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        return <Text key={index}>{part}</Text>;
      })}
    </Text>
  );
}

export default function HelpSupportScreen() {
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);

  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent =
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setKeyboardHeight(e.endCoordinates.height + 8);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const sendMessage = async (textToSend?: string) => {
    const query = (textToSend ?? inputText).trim();
    if (!query || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: query,
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    if (!textToSend) setInputText('');

    if (!GEMINI_API_KEY) {
      const missingKeyMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: 'Missing EXPO_PUBLIC_GEMINI_API_KEY. Add it to your root .env file and restart Expo with npx expo start -c.',
      };
      setMessages((prev) => [...prev, missingKeyMsg]);
      return;
    }

    setLoading(true);

    try {
      const contents = updatedMessages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text }],
      }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: buildSystemInstruction() }],
            },
            contents,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error?.message || `HTTP ${response.status}: Failed to get a response.`
        );
      }

      const replyText =
        data.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Sorry, I couldn't generate a response right now.";

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: replyText.trim(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error: any) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text:
          error?.message ||
          'Unable to connect to AI support right now. Please check your internet connection or API key and try again.',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const hasStartedChat = messages.length > 0;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <ArrowLeft size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          Help & Support
        </Text>

        <View style={styles.headerSpacer} />
      </View>

      <View style={[styles.bodyWrapper, { paddingBottom: keyboardHeight }]}>
        {!hasStartedChat ? (
          <ScrollView
            contentContainerStyle={styles.heroContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.illustrationContainer}>
              <View style={styles.leftMessage}>
                <MessageSquare size={48} color="#7DBE84" fill="#7DBE84" />
              </View>

              <View style={styles.headsetContainer}>
                <Headphones size={82} color="#15803D" strokeWidth={2.5} />
              </View>

              <View style={styles.rightMessage}>
                <MessageSquare size={48} color="#7DBE84" fill="#7DBE84" />
              </View>
            </View>

            <Text style={styles.helpTitle}>How can I help you?</Text>
            <Text style={styles.helpSubtitle}>
              Ask our AI assistant anything about A.V.I.A.N.
            </Text>

            <View style={styles.chipsContainer}>
              {QUICK_QUESTIONS.map((q, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.chipCard}
                  activeOpacity={0.7}
                  onPress={() => sendMessage(q)}
                >
                  <HelpCircle size={18} color="#1E293B" strokeWidth={2} />
                  <Text style={styles.chipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.chatList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              flatListRef.current?.scrollToEnd({ animated: true })
            }
            renderItem={({ item }) => {
              const isUser = item.role === 'user';
              return (
                <View
                  style={[
                    styles.messageRow,
                    isUser ? styles.userRow : styles.botRow,
                  ]}
                >
                  {!isUser && (
                    <View style={styles.botAvatar}>
                      <Bot size={16} color="#FFFFFF" />
                    </View>
                  )}

                  <View
                    style={[
                      styles.bubble,
                      isUser ? styles.userBubble : styles.botBubble,
                    ]}
                  >
                    <FormattedText
                      text={item.text}
                      style={[
                        styles.messageText,
                        isUser ? styles.userText : styles.botText,
                      ] as unknown as TextStyle}
                    />
                  </View>

                  {isUser && (
                    <View style={styles.userAvatar}>
                      <User size={16} color="#15803D" />
                    </View>
                  )}
                </View>
              );
            }}
            ListFooterComponent={
              loading ? (
                <View style={styles.typingContainer}>
                  <ActivityIndicator size="small" color="#15803D" />
                  <Text style={styles.typingText}>
                    A.V.I.A.N. AI is typing...
                  </Text>
                </View>
              ) : null
            }
          />
        )}

        <View style={styles.inputBarWrapper}>
          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Ask a question..."
              placeholderTextColor="#94A3B8"
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => sendMessage()}
              returnKeyType="send"
              multiline={false}
            />

            <TouchableOpacity
              onPress={() => sendMessage()}
              disabled={!inputText.trim() || loading}
              style={[
                styles.sendButton,
                (!inputText.trim() || loading) && styles.sendButtonDisabled,
              ]}
              activeOpacity={0.7}
            >
              <Send size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    height: 58,
    backgroundColor: '#15803D',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
    height: 40,
  },
  bodyWrapper: {
    flex: 1,
  },
  heroContent: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  illustrationContainer: {
    width: '100%',
    height: 132,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headsetContainer: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftMessage: {
    position: 'absolute',
    left: 68,
    top: 20,
  },
  rightMessage: {
    position: 'absolute',
    right: 66,
    top: 42,
  },
  helpTitle: {
    marginTop: 7,
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  helpSubtitle: {
    marginTop: 5,
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  chipsContainer: {
    width: '100%',
    gap: 10,
    marginTop: 4,
  },
  chipCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  chipText: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
    lineHeight: 18,
  },
  chatList: {
    padding: 16,
    paddingBottom: 20,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 14,
    gap: 8,
  },
  userRow: {
    justifyContent: 'flex-end',
  },
  botRow: {
    justifyContent: 'flex-start',
  },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubble: {
    maxWidth: '75%',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  userBubble: {
    backgroundColor: '#15803D',
    borderBottomRightRadius: 4,
  },
  botBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  messageText: {
    fontSize: 13,
    lineHeight: 19,
  },
  userText: {
    color: '#FFFFFF',
  },
  botText: {
    color: '#0F172A',
  },
  typingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
    marginLeft: 36,
  },
  typingText: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
  inputBarWrapper: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  searchContainer: {
    width: '100%',
    height: 44,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 22,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 16,
    paddingRight: 6,
    backgroundColor: '#F8FAFC',
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 13,
    color: '#0F172A',
  },
  sendButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
});