import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Alert,
  Animated,
  Easing,
  Image,
  LayoutAnimation,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  Text,
  UIManager,
  View,
  useWindowDimensions,
} from "react-native";

import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import PaymentSheet from "@/components/PaymentSheet";
import ProductCard, { Product } from "@/components/ProductCard";
import AgrilinkAdCard from "../components/AgrilinkAdCard";
import Icon, { IconName } from "../components/Icon";
import ProcessingScreen from "../components/ProcessingScreen";
import UserConnections from "../components/UserConnections";
import { COLORS, PressableScale, SHADOW } from "../components/ui";
import { useUserRole } from "../context/RoleContext";
import { AgrilinkAd, isAgrilinkAdmin, loadAgrilinkAds, rateAgrilinkAd } from "../lib/agrilinkAds";
import { supabase } from "../lib/supabase";
import { AppLanguage, changeAppLanguage, LANGUAGE_STORAGE_KEY } from "../constants/i18n";

if (Platform.OS === "android" && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const Logo = require("../assets/images/logo-transparent.png");

const COUNTRY_STORAGE_KEY = "agrilink-country";
const COUNTRIES: { code: string; flag: string; currency: string; language: AppLanguage }[] = [
  { code: "AO", flag: "🇦🇴", currency: "Kz", language: "pt-AO" },
  { code: "CD", flag: "🇨🇩", currency: "FC", language: "fr-CD" },
  { code: "ZA", flag: "🇿🇦", currency: "ZAR", language: "en-ZA" },
  { code: "NA", flag: "🇳🇦", currency: "NAD", language: "en-ZA" },
  { code: "ZM", flag: "🇿🇲", currency: "ZMW", language: "en-ZA" },
];

const CATEGORIES: { id: string; name: string; emoji: string }[] = [
  { id: "all", name: "Todos", emoji: "🧺" },
  { id: "campo", name: "Do campo", emoji: "🌾" },
  { id: "frutas", name: "Frutas", emoji: "🍌" },
  { id: "citrus", name: "Cítricos", emoji: "🍊" },
  { id: "legumes", name: "Legumes", emoji: "🍅" },
  { id: "verduras", name: "Verduras", emoji: "🥬" },
  { id: "tuberculos", name: "Tubérculos", emoji: "🍠" },
  { id: "cereais", name: "Cereais", emoji: "🌽" },
  { id: "leguminosas", name: "Feijões", emoji: "🫘" },
  { id: "frutossecos", name: "Ginguba e secos", emoji: "🥜" },
  { id: "oleos", name: "Óleos e palma", emoji: "🫙" },
  { id: "farinhas", name: "Fuba e farinhas", emoji: "🥣" },
  { id: "temperos", name: "Temperos", emoji: "🌶️" },
  { id: "pescado", name: "Peixe", emoji: "🐟" },
  { id: "mariscos", name: "Mariscos", emoji: "🦐" },
  { id: "carnes", name: "Carnes", emoji: "🥩" },
  { id: "aves", name: "Aves", emoji: "🐔" },
  { id: "ovos", name: "Ovos", emoji: "🥚" },
  { id: "lacteos", name: "Lácteos", emoji: "🧀" },
  { id: "mel", name: "Mel", emoji: "🍯" },
  { id: "cafe", name: "Café e cacau", emoji: "☕" },
  { id: "paes", name: "Pães", emoji: "🍞" },
  { id: "bebidas", name: "Bebidas", emoji: "🧃" },
  { id: "artesanais", name: "Artesanais", emoji: "🏺" },
  { id: "processados", name: "Processados", emoji: "📦" },
];

const CATEGORY_TRANSLATION_KEYS: Record<string, string> = {
  all: "home.all",
  campo: "home.farm",
  frutas: "home.fruits",
  citrus: "home.citrus",
  legumes: "home.vegetables",
  verduras: "home.greens",
  tuberculos: "home.tubers",
  cereais: "home.grains",
  leguminosas: "home.legumes",
  frutossecos: "home.nuts",
  oleos: "home.oils",
  farinhas: "home.flours",
  temperos: "home.spices",
  pescado: "home.fish",
  mariscos: "home.seafood",
  carnes: "home.meat",
  aves: "home.poultry",
  ovos: "home.eggs",
  lacteos: "home.dairy",
  mel: "home.honey",
  cafe: "home.coffee",
  paes: "home.bread",
  bebidas: "home.drinks",
  artesanais: "home.artisanal",
  processados: "home.processedFoods",
};

// Mesmas palavras-chave da web.
const CATEGORY_MAP: Record<string, string[]> = {
  tuberculos: ["mandioca", "batata", "batata-doce", "inhame"],
  leguminosas: ["feijao", "soja", "ervilha", "lentilha", "macunde"],
  frutossecos: ["ginguba", "amendoim", "caju", "castanha", "noz"],
  oleos: ["oleo", "azeite", "dendem", "palma"],
  farinhas: ["fuba", "farinha", "bombo"],
  mariscos: ["marisco", "camarao", "lagosta", "caranguejo", "lula", "polvo", "choco", "ameijoa", "mexilhao"],
  aves: ["frango", "galinha", "pato", "peru", "codorniz"],
  mel: ["mel"],
  cafe: ["cafe", "cacau"],
  artesanais: ["artesanal", "caseiro", "tradicional"],
  frutas: ["fruta", "manga", "banana", "abacate", "maçã", "maca", "ananás", "ananas", "papaia", "mamão", "mamao", "pera", "uva", "melancia", "melao", "melão"],
  citrus: ["laranja", "limão", "limao", "tangerina", "lima", "citrino"],
  legumes: ["cenoura", "batata", "beterraba", "mandioca", "inhame", "abóbora", "abobora", "tomate", "cebola", "alho"],
  verduras: ["alface", "couve", "espinafre", "folha", "rúcula", "rucula", "agrião", "agriao", "verdura"],
  cereais: ["milho", "arroz", "trigo", "feijão", "feijao", "soja", "aveia", "cereal"],
  temperos: ["pimenta", "jindungo", "gengibre", "tempero", "salsa", "coentro", "manjericão", "manjericao"],
  pescado: ["peixe", "pescado", "camarão", "camarao", "marisco", "bacalhau"],
  carnes: ["carne", "frango", "vaca", "porco", "cabrito"],
  ovos: ["ovo"],
  paes: ["pão", "pao", "padaria", "biscoito"],
  lacteos: ["leite", "queijo", "iogurte", "manteiga", "lácteo", "lacteo"],
  bebidas: ["suco", "sumo", "bebida", "café", "cafe", "chá", "cha"],
};

// "Do campo" junta tudo o que vem da produção agrícola.
CATEGORY_MAP.campo = ["frutas", "citrus", "legumes", "verduras", "tuberculos", "cereais", "leguminosas", "frutossecos"]
  .flatMap((id) => CATEGORY_MAP[id]);

const normalizeText = (value: string) =>
  value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// Compara palavras inteiras (com plural), para "mel" não apanhar "melancia".
function hasKeyword(text: string, keywords: string[]) {
  // Plurais em "ões"/"ães" passam ao singular (limões, feijões, pães).
  const singular = normalizeText(text).replace(/(oes|aes)\b/g, "ao");
  const clean = ` ${singular.replace(/[^a-z0-9]+/g, " ")} `;
  return keywords.some((keyword) => {
    const word = normalizeText(keyword).replace(/[^a-z0-9]+/g, " ");
    return clean.includes(` ${word} `) || clean.includes(` ${word}s `) || clean.includes(` ${word}es `);
  });
}

/* ---------------------------- abas de compra ---------------------------- */

type PurchaseTab = "now" | "future";

// "Comprar agora": pronto ou com colheita em menos de 5 dias (igual à web).
const IMMEDIATE_WINDOW_DAYS = 5;

function isAvailableForImmediatePurchase(harvestDate?: string | null) {
  if (!harvestDate) return true;
  const [year, month, day] = harvestDate.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return true;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const harvest = new Date(year, month - 1, day);
  const daysLeft = Math.round((harvest.getTime() - today.getTime()) / 86400000);
  return daysLeft < IMMEDIATE_WINDOW_DAYS;
}

const GOLD = "#E5A62B";

const PURCHASE_TABS: { id: PurchaseTab; titleKey: string; title: string; descriptionKey: string; description: string; icon: IconName }[] = [
  { id: "now", titleKey: "home.buyNow", title: "Comprar agora", descriptionKey: "home.buyNowDescription", description: "Pronto ou em menos de 5 dias", icon: "cart" },
  { id: "future", titleKey: "home.buyFuture", title: "Compras de futuro", descriptionKey: "home.buyFutureDescription", description: "Colheitas previstas", icon: "sprout" },
];

/* ------------------------------ categoria pill ------------------------------ */

function CategoryPill({
  category,
  label,
  selected,
  onPress,
}: {
  category: (typeof CATEGORIES)[number];
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <PressableScale
      onPress={onPress}
      scale={0.93}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={{ alignSelf: "flex-start", flexGrow: 0, flexShrink: 0 }}
    >
      {/* Sem sombra; a largura acompanha o tamanho da palavra. */}
      <View
        style={{
          alignSelf: "flex-start",
          height: 44,
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingLeft: 5,
          paddingRight: 14,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: selected ? COLORS.primary : "#E6EBE6",
          backgroundColor: selected ? COLORS.primary : COLORS.white,
        }}
      >
        <View
          style={{
            width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center",
            backgroundColor: selected ? COLORS.white : "#EAF5ED",
          }}
        >
          <Text style={{ fontSize: 17 }}>{category.emoji}</Text>
        </View>
        <Text numberOfLines={1} className="text-[13px] font-bold" style={{ color: selected ? COLORS.white : "#16231C" }}>
          {label}
        </Text>
      </View>
    </PressableScale>
  );
}

/* ================================== HOME ================================== */

type HomeFeedItem =
  | { key: string; type: "product"; product: Product }
  | { key: string; type: "ad"; ad: AgrilinkAd }
  | { key: string; type: "connections"; viewerId: string };

export default function HomeScreen() {
  const { role, loading: roleLoading } = useUserRole();
  if (!roleLoading && role === "motorista") return <Redirect href="/entregas" />;
  return <HomeFeed />;
}

function HomeFeed() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const { isGuest } = useUserRole();
  const isCompactHeader = screenWidth < 430;
  const isNarrowHeader = screenWidth < 390;

  const [products, setProducts] = useState<Product[]>([]);
  const [ads, setAds] = useState<AgrilinkAd[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [feedError, setFeedError] = useState(false);
  const [purchaseTab, setPurchaseTab] = useState<PurchaseTab>("now");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [countryModalVisible, setCountryModalVisible] = useState(false);
  const [search, setSearch] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [connectedUserIds, setConnectedUserIds] = useState<string[]>([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(COUNTRY_STORAGE_KEY)
      .then((savedCode) => {
        const savedCountry = COUNTRIES.find((country) => country.code === savedCode);
        if (mounted && savedCountry) setSelectedCountry(savedCountry);
      })
      .catch((error) => {
        console.warn("[Country] Não foi possível restaurar o país selecionado:", error);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const [paymentProduct, setPaymentProduct] = useState<Product | null>(null);
  const [paymentVisible, setPaymentVisible] = useState(false);

  // a sombra do header surge suavemente ao descer
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerShadow = scrollY.interpolate({
    inputRange: [0, 30],
    outputRange: [0, 1],
    extrapolate: "clamp",
  });

  // modal dos países: fundo esbate, folha desliza
  const sheetAnim = useRef(new Animated.Value(0)).current;
  const openCountryModal = () => {
    setCountryModalVisible(true);
    sheetAnim.setValue(0);
    Animated.spring(sheetAnim, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 4 }).start();
  };
  const closeCountryModal = () => {
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 200,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setCountryModalVisible(false));
  };

  const requireLogin = useCallback(() => {
    Alert.alert("Autenticação", "Entre na sua conta para continuar.");
    router.push("/login");
  }, [router]);

  const checkSession = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      if (!isGuest) router.replace("/login");
      return;
    }
    setCurrentUserId(session.user.id);
  };

  const loadUnreadNotifications = useCallback(async (userId: string | null) => {
    if (!userId) {
      setUnreadNotifications(0);
      return;
    }
    try {
      const { count, error } = await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false);
      if (error) throw error;
      setUnreadNotifications(count || 0);
    } catch (error) {
      console.log("Erro ao carregar notificações:", error);
    }
  }, []);

  const loadUnreadMessages = useCallback(async (userId: string | null) => {
    if (!userId) {
      setUnreadMessages(0);
      return;
    }

    const { data, error } = await supabase
      .from("conversations")
      .select("unread_count")
      .or(`user_id.eq.${userId},participant_id.eq.${userId}`);

    if (error) {
      console.warn("[Home] Não foi possível carregar mensagens por ler:", error);
      return;
    }

    setUnreadMessages(
      (data ?? []).reduce(
        (total, conversation) => total + Math.max(0, conversation.unread_count ?? 0),
        0,
      ),
    );
  }, []);

  const loadProducts = async () => {
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id || null;

      setCurrentUserId(userId);
      await Promise.all([
        loadUnreadNotifications(userId),
        loadUnreadMessages(userId),
      ]);

      const [adminAllowed, activeAds] = await Promise.all([
        userId ? isAgrilinkAdmin().catch(() => false) : Promise.resolve(false),
        loadAgrilinkAds({ activeOnly: true, userId }).catch((adsError) => {
          console.warn("Não foi possível carregar publicidade:", adsError);
          return [] as AgrilinkAd[];
        }),
      ]);
      setIsAdmin(adminAllowed);
      setAds(activeAds);
      if (userId && !isGuest) {
        const { data: connections, error: connectionsError } = await supabase
          .from("user_connections")
          .select("connected_user_id")
          .eq("viewer_id", userId);
        if (connectionsError) {
          console.warn("[Home] Não foi possível ordenar publicações pelas ligações:", connectionsError);
          setConnectedUserIds([]);
        } else {
          setConnectedUserIds((connections ?? []).map((connection) => connection.connected_user_id));
        }
      } else {
        setConnectedUserIds([]);
      }

      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("status", "active")
        .order("created_at", { ascending: false });

      if (error) {
        console.log("Erro ao carregar produtos:", error);
        setFeedError(true);
        return;
      }

      let loadedProducts: Product[] = (data || []).map((item: any) => ({
        ...item,
        photos: Array.isArray(item.photos) ? item.photos : [],
        likes_count: 0,
        is_liked: false,
        comments: [],
        commentsLoaded: false,
        user_verified: !!item.user_verified,
      }));

      setFeedError(false);
      if (loadedProducts.length === 0) {
        setProducts([]);
        return;
      }

      // Fotos de perfil dos produtores (tabela "users", coluna "avatar_url").
      // Falha em silêncio e o cartão mostra as iniciais.
      try {
        const userIds = Array.from(new Set(loadedProducts.map((p) => p.user_id).filter(Boolean)));
        if (userIds.length > 0) {
          const { data: profiles } = await supabase.from("users").select("id, avatar_url").in("id", userIds);
          if (profiles) {
            const avatarById = new Map<string, string | null>(
              profiles.map((p: any) => [p.id, p.avatar_url ?? null])
            );
            loadedProducts = loadedProducts.map((p) => ({
              ...p,
              user_avatar: p.user_avatar ?? avatarById.get(p.user_id) ?? null,
            }));
          }
        }
      } catch (avatarError) {
        console.log("Erro ao carregar fotos de perfil:", avatarError);
      }

      const productIds = loadedProducts.map((p) => p.id);
      const { data: likes } = await supabase
        .from("product_likes")
        .select("product_id, user_id")
        .in("product_id", productIds);

      if (likes) {
        const likesByProduct = new Map<string, { count: number; likedByCurrentUser: boolean }>();
        likes.forEach((like: any) => {
          const aggregate = likesByProduct.get(like.product_id) ?? { count: 0, likedByCurrentUser: false };
          aggregate.count += 1;
          aggregate.likedByCurrentUser ||= !!userId && like.user_id === userId;
          likesByProduct.set(like.product_id, aggregate);
        });
        loadedProducts = loadedProducts.map((product) => {
          const productLikes = likesByProduct.get(product.id);
          return {
            ...product,
            likes_count: productLikes?.count ?? 0,
            is_liked: productLikes?.likedByCurrentUser ?? false,
          };
        });
      }

      setProducts(loadedProducts);
    } catch (error) {
      console.log("Erro inesperado:", error);
      setFeedError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      checkSession();
      loadProducts();
    }, [isGuest])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProducts();
  };

  const handleProductUpdate = useCallback((updated: Product) => {
    setProducts((current) => current.map((p) => (p.id === updated.id ? updated : p)));
  }, []);

  const handleConnectionsChange = useCallback((userIds: string[]) => {
    setConnectedUserIds(userIds);
  }, []);

  const handleAdRating = useCallback(async (adId: string, rating: number) => {
    const result = await rateAgrilinkAd(adId, rating);
    if (!result) return;
    setAds((current) =>
      current.map((ad) =>
        ad.id === adId
          ? { ...ad, current_rating: rating, rating_average: result.rating_average, rating_count: result.rating_count }
          : ad
      )
    );
  }, []);

  const selectCategory = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setSelectedCategory(id);
  };

  const filteredProducts = useMemo(() => {
    let result = products.filter(
      (p) => isAvailableForImmediatePurchase(p.harvest_date) === (purchaseTab === "now"),
    );

    if (search.trim()) {
      const text = search.toLowerCase().trim();
      result = result.filter((p) => {
        const type = p.product_type?.toLowerCase() || "";
        const description = p.description?.toLowerCase() || "";
        const farmer = p.farmer_name?.toLowerCase() || "";
        return type.includes(text) || description.includes(text) || farmer.includes(text);
      });
    }

    if (selectedCategory !== "all") {
      result = result.filter((p) => {
        if (selectedCategory === "processados") return p.is_processed === true;
        const category = (p as any).category;
        if (category === selectedCategory || (selectedCategory === "temperos" && category === "tempero")) return true;
        // "Artesanais" também procura na descrição.
        const text = selectedCategory === "artesanais" ? `${p.product_type} ${p.description}` : p.product_type || "";
        return hasKeyword(text, CATEGORY_MAP[selectedCategory] ?? [selectedCategory]);
      });
    }

    return result;
  }, [products, search, selectedCategory, purchaseTab]);

  const prioritizedProducts = useMemo(
    () =>
      [...filteredProducts].sort(
        (first, second) =>
          Number(connectedUserIds.includes(second.user_id)) -
          Number(connectedUserIds.includes(first.user_id)),
      ),
    [connectedUserIds, filteredProducts],
  );

  const feedItems = useMemo<HomeFeedItem[]>(() => {
    const includeAds = selectedCategory === "all" && !search.trim();
    const rankedAds = includeAds
      ? [...ads].sort((a, b) => {
          const scoreA = Number(a.rating_average || 0) + Math.log2(Number(a.rating_count || 0) + 1) * 0.025;
          const scoreB = Number(b.rating_average || 0) + Math.log2(Number(b.rating_count || 0) + 1) * 0.025;
          return scoreB - scoreA || b.created_at.localeCompare(a.created_at);
        })
      : [];
    const rotation =
      rankedAds.length > 1 ? Math.floor(Date.now() / (7 * 24 * 60 * 60 * 1000)) % rankedAds.length : 0;
    const rotatedAds = rankedAds.slice(rotation).concat(rankedAds.slice(0, rotation));
    const items: HomeFeedItem[] = [];
    let adIndex = 0;
    const showConnectionSuggestions = !!currentUserId && !isGuest && selectedCategory === "all" && !search.trim();

    prioritizedProducts.forEach((product, index) => {
      items.push({ key: `product:${product.id}`, type: "product", product });
      const isSlot =
        (index + 1) % 4 === 0 || (index === prioritizedProducts.length - 1 && prioritizedProducts.length < 4);
      if (isSlot && adIndex < rotatedAds.length) {
        const ad = rotatedAds[adIndex++];
        items.push({ key: `ad:${ad.id}`, type: "ad", ad });
      }
      const connectionSlot = Math.min(7, prioritizedProducts.length - 1);
      if (showConnectionSuggestions && currentUserId && index === connectionSlot) {
        items.push({ key: "connections:suggestions", type: "connections", viewerId: currentUserId });
      }
    });

    return items;
  }, [ads, currentUserId, isGuest, prioritizedProducts, search, selectedCategory]);

  const adsCount = useMemo(() => feedItems.filter((item) => item.type === "ad").length, [feedItems]);

  const openPayment = (product: Product) => {
    if (!currentUserId) {
      requireLogin();
      return;
    }
    setPaymentProduct(product);
    setPaymentVisible(true);
  };

  const handlePaid = ({ order }: { payment: any; order: any }) => {
    if (paymentProduct) {
      setProducts((current) =>
        current.map((p) =>
          p.id === paymentProduct.id
            ? { ...p, quantity: Math.max(0, Number(p.quantity) - Number(order?.quantity ?? 0)) }
            : p
        )
      );
    }
  };

  const handleViewHistory = ({ intentId, orderId }: { intentId?: string; orderId?: string }) => {
    router.push({ pathname: "/historicopagamentos", params: { intentId, orderId } });
  };

  /* --------------------------------- loading --------------------------------- */

  if (loading) {
    return <ProcessingScreen />;
  }

  /* ---------------------------------- render ---------------------------------- */

  const headerHeight = 78 + insets.top;

  return (
    <SafeAreaView className="flex-1 bg-canvas">
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />

      <View className="flex-1 bg-canvas">
        {/* HEADER */}
        <View
          className={`z-10 flex-row items-center justify-between bg-surface ${
            isNarrowHeader ? "px-[14px]" : "px-[18px]"
          } pb-3`}
          style={{ paddingTop: insets.top + 14, height: headerHeight }}
        >
          <Image
            source={Logo}
            style={{
              width: isNarrowHeader ? 78 : isCompactHeader ? 108 : 138,
              height: isNarrowHeader ? 32 : isCompactHeader ? 40 : 48,
            }}
            resizeMode="contain"
          />

          <View
            className={`flex-row items-center ${
              isNarrowHeader ? "gap-1" : isCompactHeader ? "gap-[6px]" : "gap-[10px]"
            }`}
          >
            <PressableScale
              onPress={openCountryModal}
              className={`flex-row items-center rounded-[10px] bg-[#EAF5ED] ${
                isNarrowHeader
                  ? "gap-1 py-[6px] px-2"
                  : isCompactHeader
                  ? "gap-1 py-[6px] pl-2 pr-2"
                  : "gap-2 py-[6px] pl-[10px] pr-[12px]"
              }`}
            >
              <Text className={isCompactHeader ? "text-[18px]" : "text-[20px]"}>
                {selectedCountry.flag}
              </Text>
              <View>
                <Text className={`font-semibold text-[#78877D] ${isCompactHeader ? "text-[9px]" : "text-[10px]"}`}>
                  {t("home.country")}
                </Text>
                <Text
                  numberOfLines={1}
                  className={`font-extrabold text-[#16231C] ${isCompactHeader ? "text-[11px]" : "text-[12px]"}`}
                  style={{
                    maxWidth: isNarrowHeader ? 58 : isCompactHeader ? 78 : 130,
                  }}
                >
                  {t(`home.countries.${selectedCountry.code}`)}
                </Text>
              </View>
              <Icon name="chevron-down" size={isCompactHeader ? 14 : 15} color={COLORS.text} />
            </PressableScale>

            {!isGuest ? (
              <>
                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={
                    unreadMessages > 0
                      ? `Mensagens, ${unreadMessages} por ler`
                      : "Mensagens"
                  }
                  onPress={() => router.push("/conversations")}
                  scale={0.9}
                  className="h-10 w-10 items-center justify-center rounded-[10px] bg-[#EAF5ED]"
                >
                  <Icon name="message" size={20} color={COLORS.text} />
                  {unreadMessages > 0 ? (
                    <View className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#E0523A] px-1">
                      <Text className="text-[10px] font-extrabold text-white">
                        {unreadMessages > 99 ? "99+" : unreadMessages}
                      </Text>
                    </View>
                  ) : null}
                </PressableScale>

                <PressableScale
                  onPress={() => router.push("/notifications")}
                  accessibilityRole="button"
                  accessibilityLabel={
                    unreadNotifications > 0
                      ? `Notificações, ${unreadNotifications} por ler`
                      : "Notificações"
                  }
                  scale={0.9}
                  className="h-10 w-10 items-center justify-center rounded-[10px] bg-[#EAF5ED]"
                >
                  <Icon name="bell" size={20} color={COLORS.text} />
                  {unreadNotifications > 0 ? (
                    <View className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-[#E0523A] px-1">
                      {unreadNotifications <= 9 ? (
                        <Text className="text-[10px] font-extrabold text-white">{unreadNotifications}</Text>
                      ) : null}
                    </View>
                  ) : null}
                </PressableScale>
              </>
            ) : null}
          </View>
        </View>

        {/* sombra em degradé que desce do header ao fazer scroll */}
        <Animated.View
          pointerEvents="none"
          style={{ position: "absolute", left: 0, right: 0, top: headerHeight, height: 18, zIndex: 9, opacity: headerShadow }}
        >
          <LinearGradient colors={["rgba(22,35,28,0.09)", "rgba(22,35,28,0)"]} style={{ flex: 1 }} />
        </Animated.View>

        {/* FEED */}
        <Animated.FlatList
          data={feedItems}
          keyExtractor={(item: HomeFeedItem) => item.key}
          renderItem={({ item }: { item: HomeFeedItem }) =>
            item.type === "product" ? (
              <ProductCard
                product={item.product}
                currentUserId={currentUserId}
                onProductUpdate={handleProductUpdate}
                onOpenPreOrder={openPayment}
                onRequireLogin={requireLogin}
              />
            ) : item.type === "ad" ? (
              <AgrilinkAdCard
                ad={item.ad}
                currentUserId={currentUserId}
                onRequireLogin={requireLogin}
                onRate={handleAdRating}
              />
            ) : (
              <UserConnections viewerId={item.viewerId} onConnectionsChange={handleConnectionsChange} />
            )
          }
          contentContainerStyle={{ paddingTop: 4, paddingBottom: 120 + insets.bottom }}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          initialNumToRender={2}
          maxToRenderPerBatch={3}
          windowSize={5}
          removeClippedSubviews={Platform.OS === "android"}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: true,
          })}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
          ListHeaderComponent={
            <View>
              {/* Pesquisa */}
              <PressableScale
                onPress={() => router.push("/search")}
                accessibilityRole="search"
                className="mx-4 mb-4 mt-4 h-[54px] flex-row items-center gap-[10px] rounded-[12px] bg-white pl-[7px] pr-[7px]"
                style={SHADOW.soft}
                scale={0.98}
              >
                <View className="h-10 w-10 items-center justify-center rounded-[10px] bg-[#EAF5ED]">
                  <Icon name="search" size={18} color={COLORS.primary} />
                </View>
                <Text numberOfLines={1} className="flex-1 text-[14.5px] font-medium text-[#78877D]">
                  {t("home.search")}
                </Text>
                <View
                  style={{ width: 40, height: 40, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.primary }}
                >
                  <Icon name="arrow-right" size={17} color={COLORS.white} />
                </View>
              </PressableScale>

              {/* Abas de compra */}
              <View accessibilityRole="tablist" className="mx-4 mb-5 flex-row gap-3">
                {PURCHASE_TABS.map((tab) => {
                  const selected = purchaseTab === tab.id;
                  const accent = tab.id === "future" ? GOLD : COLORS.primary;
                  const textColor = !selected || tab.id === "future" ? "#16231C" : COLORS.white;
                  return (
                    <PressableScale
                      key={tab.id}
                      fill
                      scale={0.96}
                      accessibilityRole="tab"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                        setPurchaseTab(tab.id);
                      }}
                    >
                      <View
                        style={[
                          { flex: 1, borderRadius: 12, backgroundColor: selected ? accent : COLORS.white, padding: 14, minHeight: 104 },
                          SHADOW.soft,
                        ]}
                      >
                        <View
                          className="h-8 w-8 items-center justify-center rounded-full"
                          style={{ backgroundColor: selected ? "rgba(255,255,255,0.28)" : "#EAF5ED" }}
                        >
                          <Icon name={tab.icon} size={16} color={selected ? textColor : accent} />
                        </View>
                        <Text className="mt-2 text-[13px] font-extrabold" style={{ color: textColor }}>
                          {t(tab.titleKey, { defaultValue: tab.title })}
                        </Text>
                        <Text className="mt-0.5 text-[11px]" style={{ color: textColor, opacity: 0.8 }}>
                          {t(tab.descriptionKey, { defaultValue: tab.description })}
                        </Text>
                      </View>
                    </PressableScale>
                  );
                })}
              </View>

              {isAdmin && (
                <PressableScale
                  onPress={() => router.push("/dashboard" as any)}
                  className="mx-4 mb-5 min-h-[46px] flex-row items-center justify-between rounded-[10px] bg-white px-4"
                  style={SHADOW.tiny}
                >
                  <View className="flex-row items-center gap-2">
                    <Icon name="bar-chart" size={16} color={COLORS.primary} />
                    <Text className="text-[12.5px] font-extrabold text-[#218B4A]">{t("home.admin")}</Text>
                  </View>
                  <Icon name="arrow-right" size={15} color={COLORS.primary} />
                </PressableScale>
              )}

              {/* Categorias */}
              <View className="mb-3 flex-row items-center justify-between px-[18px]">
                <Text className="text-[18px] font-black tracking-tight text-[#16231C]">{t("home.categories")}</Text>
                <Text className="text-[11.5px] font-semibold text-[#78877D]">
                  {CATEGORIES.length - 1} {t("home.options")}
                </Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 18, gap: 10 }}
              >
                {CATEGORIES.map((category) => (
                  <CategoryPill
                    key={category.id}
                    category={category}
                    label={t(CATEGORY_TRANSLATION_KEYS[category.id], { defaultValue: category.name })}
                    selected={selectedCategory === category.id}
                    onPress={() => selectCategory(category.id)}
                  />
                ))}
              </ScrollView>

              {/* Título do feed */}
              <View className="mb-3 mt-3 flex-row items-center justify-between px-[18px]">
                <View className="shrink pr-2">
                  <Text className="text-[18px] font-black tracking-tight text-[#16231C]">
                    {t("home.availableProducts", { defaultValue: "Produtos disponíveis" })}
                  </Text>
                  <Text className="mt-0.5 text-[12px] text-[#78877D]">
                    {purchaseTab === "now"
                      ? t("home.buyNowDescription", { defaultValue: "Pronto ou em menos de 5 dias" })
                      : t("home.buyFutureDescription", { defaultValue: "Colheitas previstas" })}
                  </Text>
                </View>

                <View className="min-h-[28px] items-center justify-center rounded-[8px] bg-[#EAF5ED] px-[11px] py-1">
                  <Text className="text-[10.5px] font-extrabold text-[#218B4A]">
                    {t("home.productsAndAds", { products: filteredProducts.length, ads: adsCount })}
                  </Text>
                </View>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="items-center px-[30px] pb-10 pt-[45px]">
              <View className="h-[80px] w-[80px] items-center justify-center rounded-[16px] bg-[#EAF5ED]">
                <Icon name="sprout" size={40} color={COLORS.primary} />
              </View>
              <Text className="mt-[16px] text-center text-[17px] font-extrabold text-[#16231C]">
                {feedError
                  ? t("home.loadErrorTitle", { defaultValue: "Não foi possível carregar os produtos" })
                  : t("home.emptyTitle")}
              </Text>
              <Text className="mt-[7px] text-center text-[13px] leading-5 text-[#78877D]">
                {feedError
                  ? t("home.loadErrorDescription", { defaultValue: "Puxe para baixo para tentar novamente." })
                  : t("home.emptyDescription")}
              </Text>
              <PressableScale
                onPress={() => {
                  selectCategory("all");
                  setSearch("");
                }}
                className="mt-[18px] rounded-[10px] bg-[#EAF5ED] px-6 py-[12px]"
              >
                <Text className="text-[13px] font-extrabold text-[#218B4A]">{t("home.clearFilters")}</Text>
              </PressableScale>
            </View>
          }
          ListFooterComponent={
            filteredProducts.length > 0 ? (
              <View className="flex-row items-center justify-center gap-[7px] py-[25px]">
                <Icon name="check-circle" size={18} color={COLORS.primary} />
                <Text className="text-[11.5px] text-[#78877D]">
                  {t("home.realPosts")}
                </Text>
              </View>
            ) : null
          }
        />

      </View>

      {/* MODAL PAÍSES */}
      <Modal visible={countryModalVisible} transparent animationType="none" onRequestClose={closeCountryModal}>
        <View className="flex-1 justify-end">
          <Animated.View
            pointerEvents="none"
            style={{ ...absoluteFill, backgroundColor: "rgba(15,20,17,0.5)", opacity: sheetAnim }}
          />
          <Pressable style={{ flex: 1 }} onPress={closeCountryModal} />
          <Animated.View
            className="rounded-t-[16px] bg-white px-5 pb-[34px] pt-[12px]"
            style={{
              transform: [{ translateY: sheetAnim.interpolate({ inputRange: [0, 1], outputRange: [380, 0] }) }],
            }}
          >
            <View className="mb-5 h-[5px] w-11 self-center rounded-full bg-[#E3E8E1]" />
            <Text className="text-[21px] font-black tracking-tight text-[#16231C]">{t("home.chooseCountry")}</Text>
            <Text className="mb-5 mt-[5px] text-[13px] text-[#78877D]">{t("home.countryDescription")}</Text>

            {COUNTRIES.map((country) => {
              const selected = country.code === selectedCountry.code;
              return (
                <PressableScale
                  key={country.code}
                  scale={0.98}
                  onPress={async () => {
                    setSelectedCountry(country);
                    closeCountryModal();
                    try {
                      await AsyncStorage.setItem(COUNTRY_STORAGE_KEY, country.code);
                      await changeAppLanguage(country.language);
                      await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, country.language);
                    } catch (error) {
                      console.error("[Country] Não foi possível guardar país/idioma:", error);
                      Alert.alert(t("settings.languageSaveError"));
                    }
                  }}
                  className="mb-[10px] min-h-[66px] flex-row items-center rounded-[12px] border border-[#E6EBE6] bg-white px-3"
                  style={selected ? { backgroundColor: COLORS.tint, borderColor: COLORS.tint } : undefined}
                >
                  <View className="h-[44px] w-[44px] items-center justify-center rounded-[10px] bg-white">
                    <Text className="text-[26px]">{country.flag}</Text>
                  </View>
                  <View className="ml-3 flex-1">
                    <Text className="text-[14.5px] font-extrabold text-[#16231C]">
                      {t(`home.countries.${country.code}`)}
                    </Text>
                    <Text className="mt-[3px] text-[11.5px] text-[#78877D]">
                      {t("home.currency", { currency: country.currency })}
                    </Text>
                  </View>
                  {selected ? (
                    <View className="h-7 w-7 items-center justify-center rounded-full bg-[#218B4A]">
                      <Icon name="check" size={16} color={COLORS.white} strokeWidth={3} />
                    </View>
                  ) : null}
                </PressableScale>
              );
            })}
          </Animated.View>
        </View>
      </Modal>

      {/* PAGAMENTO */}
      <PaymentSheet
        product={paymentProduct}
        visible={paymentVisible}
        onClose={() => setPaymentVisible(false)}
        onPaid={handlePaid}
        onViewHistory={handleViewHistory}
      />
    </SafeAreaView>
  );
}

const absoluteFill = { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 } as const;