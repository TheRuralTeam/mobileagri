import TextField from "../components/ui/TextField";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import Icon from "../components/Icon";
import ProcessingScreen from "../components/ProcessingScreen";
import { supabase } from "../lib/supabase";

type Conversation = {
  id: string;
  user_id?: string | null;
  participant_id?: string | null;
  peer_user_id?: string | null;
  title?: string | null;
  last_message?: string | null;
  last_timestamp?: string | null;
  unread_count?: number | null;
  avatar?: string | null;
};

type UserProfile = {
  id: string;
  full_name?: string | null;
  avatar_url?: string | null;
  user_type?: string | null;
};

type Filter = "all" | "unread";

// Paleta do Branding Book AgriLink. Passar para src/theme/tokens quando existir.
const COLORS = {
  primary: "#08803C", // Verde AgriLink
  primaryDark: "#06582C", // Verde Campo
  tint: "#EAF5ED",
  canvas: "#FAF8F3", // Linho
  surface: "#FFFFFF",
  text: "#1E2A24", // Tinta
  muted: "#5E6B63",
  amber: "#F2A030",
  amberSoft: "#FDF0DC",
  amberText: "#7A4A06",
  danger: "#B8341E",
  dangerSoft: "#FBE9E5",
};

const ROLE_LABEL: Record<string, string> = {
  agricultor: "Produtor",
  farmer: "Produtor",
  comprador: "Comprador",
  buyer: "Comprador",
  motorista: "Motorista",
  driver: "Motorista",
  agente: "Agente",
  agent: "Agente",
};

const roleOf = (type?: string | null) => ROLE_LABEL[String(type ?? "").trim().toLowerCase()] ?? "";

const getInitial = (name?: string | null) => (name || "?").trim().charAt(0).toUpperCase();

// Evita que % e _ escritos pelo utilizador funcionem como curingas na pesquisa.
const escapeLike = (value: string) => value.replace(/[\\%_]/g, "\\$&");

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

const formatTime = (timestamp?: string | null) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  const diffDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86400000);
  if (diffDays <= 0) {
    return date.toLocaleTimeString("pt-AO", { hour: "2-digit", minute: "2-digit" });
  }
  if (diffDays === 1) return "Ontem";
  if (diffDays < 7) return date.toLocaleDateString("pt-AO", { weekday: "short" });
  return date.toLocaleDateString("pt-AO", { day: "2-digit", month: "2-digit" });
};

function Avatar({ uri, name, size = 52 }: { uri?: string | null; name?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]}>
      {uri && !failed ? (
        <Image source={{ uri }} style={styles.avatarImage} onError={() => setFailed(true)} />
      ) : (
        <Text style={[styles.avatarText, { fontSize: size * 0.38 }]}>{getInitial(name)}</Text>
      )}
    </View>
  );
}

export default function ConversationsScreen() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [others, setOthers] = useState<Record<string, UserProfile>>({});
  const [userResults, setUserResults] = useState<UserProfile[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [newSearchTerm, setNewSearchTerm] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [newConversationVisible, setNewConversationVisible] = useState(false);
  const [usersLoading, setUsersLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searching, setSearching] = useState(false);
  const [starting, setStarting] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState("");
  const reloadTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A conversa é partilhada pelos dois lados: o "outro" é sempre quem não sou eu.
  const otherIdOf = useCallback(
    (conversation: Conversation) => {
      const peer = conversation.participant_id ?? conversation.peer_user_id ?? null;
      return conversation.user_id === userId ? peer : conversation.user_id ?? null;
    },
    [userId],
  );

  const loadConversations = useCallback(async (currentUserId: string) => {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .or(`user_id.eq.${currentUserId},participant_id.eq.${currentUserId}`)
      .order("last_timestamp", { ascending: false });

    if (error) {
      console.error("Erro ao carregar conversas:", error);
      setLoadError(true);
      return;
    }
    setLoadError(false);
    const list = (data || []) as Conversation[];
    setConversations(list);

    const ids = Array.from(
      new Set(
        list
          .map((c) => (c.user_id === currentUserId ? c.participant_id ?? c.peer_user_id : c.user_id))
          .filter((id): id is string => !!id),
      ),
    );
    if (ids.length === 0) return;
    const { data: people, error: peopleError } = await supabase
      .from("users")
      .select("id, full_name, avatar_url, user_type")
      .in("id", ids);
    if (peopleError) {
      console.error("Erro ao carregar participantes:", peopleError);
      return;
    }
    setOthers((current) => {
      const next = { ...current };
      (people || []).forEach((person: any) => {
        next[person.id] = person as UserProfile;
      });
      return next;
    });
  }, []);

  useEffect(() => {
    let mounted = true;

    const start = async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) {
        router.replace("/login");
        return;
      }
      if (!mounted) return;
      setUserId(data.user.id);
      await loadConversations(data.user.id);
      if (mounted) setLoading(false);
    };

    void start();
    return () => {
      mounted = false;
    };
  }, [loadConversations, router]);

  // Tempo real só das minhas conversas, com debounce para não recarregar a cada evento.
  useEffect(() => {
    if (!userId) return;
    const schedule = () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      reloadTimer.current = setTimeout(() => void loadConversations(userId), 300);
    };
    const channel = supabase
      .channel(`conversations-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations", filter: `user_id=eq.${userId}` }, schedule)
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations", filter: `participant_id=eq.${userId}` }, schedule)
      .subscribe();

    return () => {
      if (reloadTimer.current) clearTimeout(reloadTimer.current);
      supabase.removeChannel(channel);
    };
  }, [loadConversations, userId]);

  useEffect(() => {
    const term = searchTerm.trim();
    if (!userId || !term) {
      setUserResults([]);
      setSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      const { data, error } = await supabase
        .from("users")
        .select("id, full_name, avatar_url, user_type")
        .ilike("full_name", `%${escapeLike(term)}%`)
        .neq("id", userId)
        .limit(10);

      if (!error) setUserResults((data || []) as UserProfile[]);
      setSearching(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchTerm, userId]);

  const nameOf = useCallback(
    (conversation: Conversation) => {
      const otherId = otherIdOf(conversation);
      return (otherId && others[otherId]?.full_name) || conversation.title || "Conversa";
    },
    [others, otherIdOf],
  );

  const unreadTotal = useMemo(
    () => conversations.reduce((total, c) => total + ((c.unread_count || 0) > 0 ? 1 : 0), 0),
    [conversations],
  );

  const visibleConversations = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return conversations.filter((conversation) => {
      if (filter === "unread" && !((conversation.unread_count || 0) > 0)) return false;
      if (!term) return true;
      return nameOf(conversation).toLowerCase().includes(term);
    });
  }, [conversations, filter, searchTerm, nameOf]);

  // Pessoas que ainda não têm conversa comigo.
  const newPeople = useMemo(() => {
    const existing = new Set(conversations.map((c) => otherIdOf(c)).filter(Boolean));
    return userResults.filter((person) => !existing.has(person.id));
  }, [conversations, userResults, otherIdOf]);

  const filteredUsers = useMemo(() => {
    const term = newSearchTerm.trim().toLowerCase();
    if (!term) return allUsers;
    return allUsers.filter((user) => (user.full_name || "").toLowerCase().includes(term));
  }, [allUsers, newSearchTerm]);

  const openNewConversation = async () => {
    if (!userId) return;
    setNewConversationVisible(true);
    setNewSearchTerm("");
    setUsersLoading(true);

    const { data, error } = await supabase
      .from("users")
      .select("id, full_name, avatar_url, user_type")
      .neq("id", userId)
      .order("full_name", { ascending: true })
      .limit(50);

    setUsersLoading(false);
    if (error) {
      console.error("Erro ao carregar utilizadores:", error);
      setNotice("Não foi possível carregar os utilizadores. Tenta de novo.");
      return;
    }
    setAllUsers((data || []) as UserProfile[]);
  };

  const startConversation = async (profile: UserProfile) => {
    if (!userId || starting) return;
    setStarting(true);
    setNotice("");

    try {
      const { data: existing, error: searchError } = await supabase
        .from("conversations")
        .select("id")
        .or(
          `and(user_id.eq.${userId},participant_id.eq.${profile.id}),and(user_id.eq.${profile.id},participant_id.eq.${userId})`,
        )
        .limit(1);

      if (searchError) throw searchError;

      let conversationId = existing?.[0]?.id;

      if (!conversationId) {
        const { data, error } = await supabase
          .from("conversations")
          .insert({
            user_id: userId,
            participant_id: profile.id,
            title: profile.full_name || "Conversa",
            avatar: profile.avatar_url,
            last_message: null,
            last_timestamp: new Date().toISOString(),
            unread_count: 0,
          })
          .select("id")
          .single();

        if (error) throw error;
        conversationId = data.id;
      }

      setOthers((current) => ({ ...current, [profile.id]: profile }));
      setNewConversationVisible(false);
      setSearchTerm("");
      router.push({ pathname: "/messages", params: { id: conversationId } });
    } catch (error) {
      console.error("Erro ao iniciar conversa:", error);
      setNotice("Não foi possível iniciar a conversa. Tenta de novo.");
    } finally {
      setStarting(false);
    }
  };

  const onRefresh = async () => {
    if (!userId) return;
    setRefreshing(true);
    await loadConversations(userId);
    setRefreshing(false);
  };

  if (loading) {
    return <ProcessingScreen />;
  }

  const searchingNow = searchTerm.trim() !== "";
  const subtitle =
    conversations.length === 0
      ? "Fala com compradores, produtores e motoristas"
      : unreadTotal > 0
        ? `${unreadTotal} por ler`
        : "Tudo em dia";

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Icon name="arrow-back" size={20} color={COLORS.text} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title}>Mensagens</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        <Pressable
          style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
          onPress={() => void openNewConversation()}
          accessibilityRole="button"
          accessibilityLabel="Nova conversa"
        >
          <Icon name="add" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <Icon name="search-outline" size={20} color={COLORS.muted} />
        <TextField
          style={styles.searchInput}
          value={searchTerm}
          onChangeText={setSearchTerm}
          placeholder="Pesquisar pessoas e conversas"
          placeholderTextColor={COLORS.muted}
          accessibilityLabel="Pesquisar pessoas e conversas"
        />
        {!!searchTerm && !searching && (
          <Pressable
            onPress={() => setSearchTerm("")}
            style={styles.clearButton}
            accessibilityRole="button"
            accessibilityLabel="Limpar pesquisa"
          >
            <Icon name="close-circle" size={20} color={COLORS.muted} />
          </Pressable>
        )}
      </View>

      <View style={styles.filterRow} accessibilityRole="tablist">
        {([
          { key: "all", label: "Tudo" },
          { key: "unread", label: unreadTotal > 0 ? `Por ler (${unreadTotal})` : "Por ler" },
        ] as const).map((option) => {
          const active = filter === option.key;
          return (
            <Pressable
              key={option.key}
              onPress={() => setFilter(option.key)}
              style={[styles.filterChip, active && styles.filterChipActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {notice ? (
        <View style={styles.notice} accessibilityRole="alert">
          <Icon name="close-circle" size={20} color={COLORS.danger} />
          <Text style={styles.noticeText}>{notice}</Text>
        </View>
      ) : null}

      {loadError ? (
        <Pressable style={styles.errorBanner} onPress={() => void onRefresh()} accessibilityRole="button">
          <Text style={styles.errorBannerText}>Não foi possível actualizar as conversas. Toca para tentar de novo.</Text>
        </Pressable>
      ) : null}

      <FlatList
        data={visibleConversations}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={visibleConversations.length === 0 && newPeople.length === 0 ? styles.emptyList : styles.list}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} tintColor={COLORS.primary} colors={[COLORS.primary]} />
        }
        ListHeaderComponent={
          searchingNow && newPeople.length > 0 ? (
            <View style={styles.peopleBlock}>
              <Text style={styles.sectionLabel}>Iniciar conversa com</Text>
              {newPeople.map((profile) => (
                <Pressable
                  key={profile.id}
                  style={({ pressed }) => [styles.row, pressed && styles.pressed]}
                  onPress={() => void startConversation(profile)}
                  accessibilityRole="button"
                  accessibilityLabel={`Iniciar conversa com ${profile.full_name || "utilizador"}`}
                >
                  <Avatar uri={profile.avatar_url} name={profile.full_name} />
                  <View style={styles.rowInfo}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{profile.full_name || "Utilizador"}</Text>
                    {roleOf(profile.user_type) ? <Text style={styles.rowSub}>{roleOf(profile.user_type)}</Text> : null}
                  </View>
                  <View style={styles.startPill}>
                    <Text style={styles.startPillText}>Conversar</Text>
                  </View>
                </Pressable>
              ))}
              {visibleConversations.length > 0 ? <Text style={styles.sectionLabel}>Conversas</Text> : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          searchingNow ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>{searching ? "A procurar…" : "Sem resultados"}</Text>
              {!searching ? <Text style={styles.mutedText}>Experimenta outro nome.</Text> : null}
            </View>
          ) : filter === "unread" ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Icon name="chatbubbles-outline" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>Não tens mensagens por ler</Text>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Icon name="chatbubbles-outline" size={28} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>Ainda não tens conversas</Text>
              <Text style={styles.mutedText}>Fala com produtores, compradores e motoristas para fechar negócio.</Text>
              <Pressable
                style={({ pressed }) => [styles.emptyAction, pressed && styles.pressed]}
                onPress={() => void openNewConversation()}
                accessibilityRole="button"
                accessibilityLabel="Iniciar nova conversa"
              >
                <Icon name="add" size={18} color="#FFFFFF" />
                <Text style={styles.emptyActionText}>Nova conversa</Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => {
          const otherId = otherIdOf(item);
          const person = otherId ? others[otherId] : undefined;
          const name = nameOf(item);
          const unread = item.unread_count || 0;
          const role = roleOf(person?.user_type);
          const preview = item.last_message || "Escreve a primeira mensagem";
          return (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              onPress={() => router.push({ pathname: "/messages", params: { id: item.id } })}
              accessibilityRole="button"
              accessibilityLabel={`${name}${role ? `, ${role}` : ""}. ${preview}. ${unread > 0 ? `${unread} por ler. ` : ""}${formatTime(item.last_timestamp)}`}
            >
              <Avatar uri={person?.avatar_url ?? item.avatar} name={name} />
              <View style={styles.rowInfo}>
                <View style={styles.topRow}>
                  <Text style={[styles.rowTitle, unread > 0 && styles.rowTitleUnread]} numberOfLines={1}>{name}</Text>
                  {role ? (
                    <View style={styles.rolePill}>
                      <Text style={styles.rolePillText}>{role}</Text>
                    </View>
                  ) : null}
                  <Text style={[styles.time, unread > 0 && styles.timeUnread]}>{formatTime(item.last_timestamp)}</Text>
                </View>
                <View style={styles.bottomRow}>
                  <Text style={[styles.lastMessage, unread > 0 && styles.lastMessageUnread]} numberOfLines={1}>{preview}</Text>
                  {unread > 0 ? (
                    <View style={styles.unreadBadge}>
                      <Text style={styles.unreadText}>{unread > 99 ? "99+" : unread}</Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </Pressable>
          );
        }}
      />

      <Modal
        visible={newConversationVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setNewConversationVisible(false)}
      >
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={styles.modalOverlay}>
            <Pressable style={styles.flex} onPress={() => setNewConversationVisible(false)} accessibilityLabel="Fechar" />
            <View style={styles.modalCard}>
              <View style={styles.sheetHandle} />
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Nova conversa</Text>
                <Pressable
                  onPress={() => setNewConversationVisible(false)}
                  style={styles.iconButton}
                  accessibilityRole="button"
                  accessibilityLabel="Fechar"
                >
                  <Icon name="close" size={22} color={COLORS.text} />
                </Pressable>
              </View>
              <View style={[styles.searchBox, styles.modalSearch]}>
                <Icon name="search-outline" size={20} color={COLORS.muted} />
                <TextField
                  style={styles.searchInput}
                  value={newSearchTerm}
                  onChangeText={setNewSearchTerm}
                  placeholder="Pesquisar pessoa"
                  placeholderTextColor={COLORS.muted}
                  autoFocus
                />
              </View>
              <FlatList
                data={filteredUsers}
                keyExtractor={(item) => item.id}
                style={styles.modalList}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <Text style={styles.mutedText}>{usersLoading ? "A carregar…" : "Nenhum utilizador encontrado."}</Text>
                }
                renderItem={({ item }) => (
                  <Pressable
                    style={({ pressed }) => [styles.row, styles.rowOnTint, pressed && styles.pressed]}
                    onPress={() => void startConversation(item)}
                    disabled={starting}
                    accessibilityRole="button"
                    accessibilityLabel={`Iniciar conversa com ${item.full_name || "utilizador"}`}
                  >
                    <Avatar uri={item.avatar_url} name={item.full_name} size={44} />
                    <View style={styles.rowInfo}>
                      <Text style={styles.rowTitle} numberOfLines={1}>{item.full_name || "Utilizador"}</Text>
                      {roleOf(item.user_type) ? <Text style={styles.rowSub}>{roleOf(item.user_type)}</Text> : null}
                    </View>
                  </Pressable>
                )}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// Sem bordas e sem sombras: a separação vem do preenchimento (branco sobre Linho).
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.canvas },
  flex: { flex: 1 },
  pressed: { opacity: 0.75 },

  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  iconButton: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.tint },
  headerText: { flex: 1 },
  title: { color: COLORS.text, fontSize: 24, lineHeight: 30, fontWeight: "800", letterSpacing: -0.3 },
  subtitle: { color: COLORS.muted, fontSize: 14, lineHeight: 20, marginTop: 1 },
  addButton: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary },

  searchBox: { flexDirection: "row", alignItems: "center", height: 48, marginHorizontal: 20, paddingHorizontal: 14, borderRadius: 12, backgroundColor: COLORS.surface },
  searchInput: { flex: 1, color: COLORS.text, fontSize: 16, marginLeft: 10 },
  clearButton: { width: 36, height: 36, alignItems: "center", justifyContent: "center", marginRight: -8 },

  filterRow: { flexDirection: "row", gap: 4, padding: 4, marginHorizontal: 20, marginTop: 12, marginBottom: 12, borderRadius: 14, backgroundColor: COLORS.tint },
  filterChip: { flex: 1, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  filterChipActive: { backgroundColor: COLORS.primary },
  filterChipText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: "700" },
  filterChipTextActive: { color: "#FFFFFF" },

  notice: { flexDirection: "row", alignItems: "center", gap: 10, marginHorizontal: 20, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: COLORS.dangerSoft },
  noticeText: { flex: 1, color: COLORS.danger, fontSize: 14, lineHeight: 20, fontWeight: "600" },
  errorBanner: { marginHorizontal: 20, marginBottom: 12, padding: 12, borderRadius: 12, backgroundColor: COLORS.amberSoft },
  errorBannerText: { color: COLORS.amberText, fontSize: 14, lineHeight: 20, fontWeight: "600" },

  list: { paddingHorizontal: 20, paddingBottom: 24 },
  emptyList: { flexGrow: 1, justifyContent: "center", padding: 24 },
  peopleBlock: { marginBottom: 4 },
  sectionLabel: { color: COLORS.muted, fontSize: 13, fontWeight: "700", marginTop: 4, marginBottom: 8 },

  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, marginBottom: 10, borderRadius: 12, backgroundColor: COLORS.surface },
  rowOnTint: { backgroundColor: COLORS.canvas, marginBottom: 8 },
  rowInfo: { flex: 1, minWidth: 0 },
  rowTitle: { flexShrink: 1, color: COLORS.text, fontSize: 16, lineHeight: 22, fontWeight: "700" },
  rowTitleUnread: { fontWeight: "800" },
  rowSub: { color: COLORS.muted, fontSize: 14, marginTop: 1 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  bottomRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  time: { marginLeft: "auto", color: COLORS.muted, fontSize: 13 },
  timeUnread: { color: COLORS.primary, fontWeight: "700" },
  lastMessage: { flex: 1, color: COLORS.muted, fontSize: 14, lineHeight: 20 },
  lastMessageUnread: { color: COLORS.text, fontWeight: "600" },

  rolePill: { paddingHorizontal: 8, height: 22, borderRadius: 8, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.tint },
  rolePillText: { color: COLORS.primaryDark, fontSize: 12, fontWeight: "700" },
  startPill: { paddingHorizontal: 12, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.tint },
  startPillText: { color: COLORS.primaryDark, fontSize: 14, fontWeight: "700" },

  avatar: { alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: COLORS.tint },
  avatarImage: { width: "100%", height: "100%" },
  avatarText: { color: COLORS.primaryDark, fontWeight: "800" },

  unreadBadge: { minWidth: 24, height: 24, paddingHorizontal: 6, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary },
  unreadText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },

  emptyState: { alignItems: "center", justifyContent: "center", padding: 28 },
  emptyIcon: { width: 64, height: 64, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.tint, marginBottom: 6 },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: "800", marginTop: 12, textAlign: "center" },
  mutedText: { color: COLORS.muted, fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 8 },
  emptyAction: { minHeight: 48, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 20, paddingHorizontal: 22, borderRadius: 12, backgroundColor: COLORS.primary },
  emptyActionText: { color: "#FFFFFF", fontSize: 15, fontWeight: "800" },

  modalOverlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(30,42,36,0.5)" },
  modalCard: { maxHeight: "82%", minHeight: "55%", paddingHorizontal: 20, paddingTop: 10, paddingBottom: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16, backgroundColor: COLORS.surface },
  sheetHandle: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: COLORS.tint, marginBottom: 12 },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  modalTitle: { color: COLORS.text, fontSize: 20, fontWeight: "800" },
  modalSearch: { marginHorizontal: 0, marginBottom: 12, backgroundColor: COLORS.canvas },
  modalList: { flex: 1 },
});