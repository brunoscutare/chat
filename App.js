import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { isSupabaseConfigured, supabase } from "./src/supabase";

const ROOM = "geral";

function formatTime(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function ChatApp() {
  const listRef = useRef(null);
  const [username, setUsername] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [joined, setJoined] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const addMessage = useCallback((message) => {
    setMessages((current) => {
      if (current.some((item) => item.id === message.id)) return current;
      return [...current, message].sort(
        (a, b) => new Date(a.created_at) - new Date(b.created_at),
      );
    });
  }, []);

  const loadMessages = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError("");

    const { data, error: requestError } = await supabase
      .from("messages")
      .select("id, room, username, body, created_at")
      .eq("room", ROOM)
      .order("created_at", { ascending: true })
      .limit(200);

    if (requestError) setError("Não foi possível carregar as mensagens.");
    else setMessages(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!joined || !supabase) return undefined;

    loadMessages();
    const channel = supabase
      .channel(`chat:${ROOM}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `room=eq.${ROOM}`,
        },
        ({ new: newMessage }) => addMessage(newMessage),
      )
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR") {
          setError("A conexão em tempo real foi interrompida.");
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [addMessage, joined, loadMessages]);

  useEffect(() => {
    if (messages.length > 0) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
  }, [messages]);

  const enterChat = () => {
    const cleanName = nameInput.trim();
    if (!cleanName) {
      Alert.alert("Apelido obrigatório", "Digite seu nome para entrar no chat.");
      return;
    }
    setUsername(cleanName);
    setJoined(true);
  };

  const sendMessage = async () => {
    const body = messageInput.trim();
    if (!body || !supabase || sending) return;

    setSending(true);
    setError("");
    const { data, error: requestError } = await supabase
      .from("messages")
      .insert({ room: ROOM, username, body })
      .select("id, room, username, body, created_at")
      .single();

    if (requestError) setError("Não foi possível enviar a mensagem.");
    else {
      setMessageInput("");
      addMessage(data);
    }
    setSending(false);
  };

  if (!joined) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" backgroundColor="#075e54" />
        <ScrollView
          contentContainerStyle={styles.welcome}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.logoCircle}><Text style={styles.logoText}>C</Text></View>
          <Text style={styles.welcomeTitle}>Chat ao vivo</Text>
          <Text style={styles.welcomeDescription}>
            Entre na sala geral e converse com todos em tempo real.
          </Text>
          <View style={styles.loginCard}>
            <Text style={styles.inputLabel}>Como devemos chamar você?</Text>
            <TextInput
              value={nameInput}
              onChangeText={setNameInput}
              onSubmitEditing={enterChat}
              placeholder="Digite seu apelido"
              placeholderTextColor="#8a9a96"
              maxLength={40}
              returnKeyType="done"
              style={styles.nameInput}
            />
            <TouchableOpacity
              disabled={!isSupabaseConfigured}
              onPress={enterChat}
              style={[styles.enterButton, !isSupabaseConfigured && styles.disabledButton]}
            >
              <Text style={styles.enterButtonText}>Entrar no chat</Text>
            </TouchableOpacity>
            {!isSupabaseConfigured && (
              <Text style={styles.configWarning}>
                Configure a URL e a Publishable Key do Supabase no .env.local.
              </Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const renderMessage = ({ item }) => {
    const isMine = item.username === username;
    return (
      <View style={[styles.messageRow, isMine && styles.myMessageRow]}>
        <View style={[styles.bubble, isMine ? styles.myBubble : styles.otherBubble]}>
          {!isMine && <Text style={styles.messageAuthor}>{item.username}</Text>}
          <Text style={styles.messageBody}>{item.body}</Text>
          <Text style={styles.messageTime}>{formatTime(item.created_at)}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#075e54" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.screen}
      >
        <View style={styles.header}>
          <View style={styles.roomAvatar}><Text style={styles.roomAvatarText}>G</Text></View>
          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>Sala geral</Text>
            <Text style={styles.headerSubtitle}>Você entrou como {username}</Text>
          </View>
          <TouchableOpacity onPress={() => setJoined(false)} style={styles.leaveButton}>
            <Text style={styles.leaveButtonText}>Sair</Text>
          </TouchableOpacity>
        </View>

        {error ? (
          <TouchableOpacity onPress={loadMessages} style={styles.errorBanner}>
            <Text style={styles.errorText}>{error} Toque para tentar novamente.</Text>
          </TouchableOpacity>
        ) : null}

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color="#128c7e" size="large" />
            <Text style={styles.loadingText}>Carregando conversa...</Text>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            renderItem={renderMessage}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.messageList}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>A conversa está vazia</Text>
                <Text style={styles.emptyDescription}>Envie a primeira mensagem.</Text>
              </View>
            }
          />
        )}

        <View style={styles.composer}>
          <TextInput
            value={messageInput}
            onChangeText={setMessageInput}
            placeholder="Mensagem"
            placeholderTextColor="#73817e"
            multiline
            maxLength={500}
            style={styles.messageInput}
          />
          <TouchableOpacity
            disabled={!messageInput.trim() || sending}
            onPress={sendMessage}
            style={[
              styles.sendButton,
              (!messageInput.trim() || sending) && styles.sendButtonDisabled,
            ]}
          >
            {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.sendIcon}>➤</Text>}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#075e54" },
  screen: { flex: 1, backgroundColor: "#efeae2" },
  welcome: { flexGrow: 1, alignItems: "center", justifyContent: "flex-start", paddingHorizontal: 24, paddingTop: 34, paddingBottom: 36, backgroundColor: "#0b665b" },
  logoCircle: { width: 82, height: 82, borderRadius: 41, alignItems: "center", justifyContent: "center", marginBottom: 20, backgroundColor: "#25d366" },
  logoText: { color: "#fff", fontSize: 42, fontWeight: "800" },
  welcomeTitle: { color: "#fff", fontSize: 30, fontWeight: "800" },
  welcomeDescription: { maxWidth: 360, marginTop: 10, color: "#d8ebe7", fontSize: 15, lineHeight: 22, textAlign: "center" },
  loginCard: { width: "100%", maxWidth: 420, marginTop: 18, padding: 20, borderRadius: 22, backgroundColor: "#fff" },
  inputLabel: { marginBottom: 8, color: "#23423c", fontSize: 14, fontWeight: "700" },
  nameInput: { minHeight: 52, paddingHorizontal: 16, borderWidth: 1, borderColor: "#d8e2df", borderRadius: 14, color: "#172b27", backgroundColor: "#f7faf9", fontSize: 16 },
  enterButton: { minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 14, borderRadius: 14, backgroundColor: "#128c7e" },
  disabledButton: { opacity: 0.45 },
  enterButtonText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  configWarning: { marginTop: 12, color: "#a14b3b", fontSize: 12, lineHeight: 17, textAlign: "center" },
  header: { minHeight: 68, flexDirection: "row", alignItems: "center", paddingHorizontal: 14, backgroundColor: "#075e54" },
  roomAvatar: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22, backgroundColor: "#25d366" },
  roomAvatarText: { color: "#fff", fontSize: 20, fontWeight: "800" },
  headerContent: { flex: 1, marginLeft: 12 },
  headerTitle: { color: "#fff", fontSize: 17, fontWeight: "800" },
  headerSubtitle: { marginTop: 2, color: "#c8e1dc", fontSize: 12 },
  leaveButton: { paddingHorizontal: 10, paddingVertical: 8 },
  leaveButtonText: { color: "#d8ebe7", fontWeight: "700" },
  errorBanner: { padding: 10, backgroundColor: "#ffe2dd" },
  errorText: { color: "#8b2f23", fontSize: 12, textAlign: "center" },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  loadingText: { marginTop: 10, color: "#536460" },
  messageList: { flexGrow: 1, justifyContent: "flex-end", padding: 12 },
  messageRow: { alignItems: "flex-start", marginBottom: 7 },
  myMessageRow: { alignItems: "flex-end" },
  bubble: { maxWidth: "82%", minWidth: 92, paddingHorizontal: 11, paddingTop: 8, paddingBottom: 6, borderRadius: 12, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  otherBubble: { backgroundColor: "#fff", borderTopLeftRadius: 3 },
  myBubble: { backgroundColor: "#d9fdd3", borderTopRightRadius: 3 },
  messageAuthor: { marginBottom: 3, color: "#128c7e", fontSize: 12, fontWeight: "800" },
  messageBody: { paddingRight: 32, color: "#182522", fontSize: 15, lineHeight: 20 },
  messageTime: { alignSelf: "flex-end", marginTop: 2, color: "#6d7a77", fontSize: 10 },
  emptyState: { alignItems: "center", justifyContent: "center", padding: 30 },
  emptyTitle: { color: "#42534f", fontSize: 16, fontWeight: "800" },
  emptyDescription: { marginTop: 5, color: "#71807d", fontSize: 13 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingHorizontal: 9, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "#d7d2ca", backgroundColor: "#f3f0eb" },
  messageInput: { flex: 1, maxHeight: 120, minHeight: 46, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, borderRadius: 23, color: "#172b27", backgroundColor: "#fff", fontSize: 16 },
  sendButton: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23, backgroundColor: "#128c7e" },
  sendButtonDisabled: { backgroundColor: "#9bb8b2" },
  sendIcon: { marginLeft: 2, color: "#fff", fontSize: 21, fontWeight: "800" },
});
