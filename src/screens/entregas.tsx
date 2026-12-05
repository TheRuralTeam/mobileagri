// app/cargas.tsx
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useRouter } from 'expo-router';
import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Animated,
    Easing,
    LayoutAnimation,
    Linking,
    Platform,
    Pressable,
    PressableProps,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    StyleProp,
    UIManager,
    View,
    ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import MapViewer, { MapViewerCoords } from '../components/MapViewer';
import RoleGuard from '../components/RoleGuard';
import ProcessingScreen from '../components/ProcessingScreen';
import { supabase } from '../lib/supabase';
import { FREIGHT_LOCATION_TASK } from '../lib/freightLocationTask';

// Mesma paleta do ProductCard
const COLORS = {
  primary: '#218B4A',
  primaryDark: '#218B4A',
  tint: '#E9F5EC',
  text: '#16231C',
  muted: '#78877D',
  faint: '#AEB8AC',
  line: '#E9EDE9',
  field: '#F7F9F7',
  background: '#FFFFFF',
  white: '#FFFFFF',
  gold: '#B9741A',
  goldSoft: '#FBEBD3',
  blue: '#2F6DB5',
  blueSoft: '#E8EFF8',
  danger: '#DD5138',
  dangerSoft: '#FBEAE6',
};

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const animateLayout = () => LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

interface FreightLoad {
  id: string;
  product_name: string;
  weight_kg: number;
  origin_label: string;
  destination_label: string;
  pickup_date: string | null;
  offered_price: number | null;
  currency: string;
  status: string;
  driver_id: string | null;
  supplier_id?: string | null;
  buyer_id?: string | null;
  notes: string | null;
  origin_lat?: number | null;
  origin_lng?: number | null;
  destination_lat?: number | null;
  destination_lng?: number | null;
}

const STATUS_LABEL: Record<string, string> = {
  open: 'Disponível',
  accepted: 'Aceite',
  in_transit: 'Em trânsito',
  delivered: 'Entregue',
  cancelled: 'Cancelada',
};

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  open: { bg: COLORS.tint, fg: COLORS.primaryDark },
  accepted: { bg: COLORS.blueSoft, fg: COLORS.blue },
  in_transit: { bg: COLORS.goldSoft, fg: COLORS.gold },
  delivered: { bg: COLORS.tint, fg: COLORS.primaryDark },
  cancelled: { bg: COLORS.dangerSoft, fg: COLORS.danger },
};

const money = (v: number | null, c: string) =>
  v == null ? '—' : `${new Intl.NumberFormat('pt-AO').format(v)} ${c || 'Kz'}`;

const toCoords = (lat?: number | null, lng?: number | null): MapViewerCoords | null => {
  if (lat == null || lng == null) return null;
  const coords = { lat: Number(lat), lng: Number(lng) };
  return Number.isFinite(coords.lat) && Number.isFinite(coords.lng) &&
    coords.lat >= -90 && coords.lat <= 90 && coords.lng >= -180 && coords.lng <= 180
    ? coords
    : null;
};

const distanceKm = (a: MapViewerCoords, b: MapViewerCoords) => {
  const radians = (value: number) => (value * Math.PI) / 180;
  const latDelta = radians(b.lat - a.lat);
  const lngDelta = radians(b.lng - a.lng);
  const arc =
    Math.sin(latDelta / 2) ** 2 +
    Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(lngDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(arc), Math.sqrt(1 - arc));
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

// Botão que encolhe suavemente ao toque.
function Tap({ style, children, ...props }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const [scale] = useState(() => new Animated.Value(1));
  const spring = (toValue: number) =>
    Animated.spring(scale, { toValue, speed: 30, bounciness: 4, useNativeDriver: true }).start();
  return (
    <AnimatedPressable
      {...props}
      onPressIn={() => spring(0.96)}
      onPressOut={() => spring(1)}
      style={[style, { transform: [{ scale }] }]}
    >
      {children}
    </AnimatedPressable>
  );
}

// Entrada suave dos cartões, um a seguir ao outro.
function FadeIn({ index, children }: { index: number; children: ReactNode }) {
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index, 5) * 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [index, progress]);
  return (
    <Animated.View
      style={{ opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}
    >
      {children}
    </Animated.View>
  );
}

function CargasScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [userId, setUserId] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<number | null>(null);
  const [loads, setLoads] = useState<FreightLoad[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [driverLocation, setDriverLocation] = useState<MapViewerCoords | null>(null);
  const [routeLoad, setRouteLoad] = useState<FreightLoad | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'loading' | 'ready' | 'denied' | 'disabled' | 'unavailable'>('idle');
  const [locationCanAskAgain, setLocationCanAskAgain] = useState(true);
  const [locationRequested, setLocationRequested] = useState(false);
  const [trackingPublishError, setTrackingPublishError] = useState<string | null>(null);
  const [backgroundTrackingEnabled, setBackgroundTrackingEnabled] = useState(false);
  const [locationAttempt, setLocationAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<'disponiveis' | 'minhas'>('disponiveis');
  const [segmentWidth, setSegmentWidth] = useState(0);
  const [slide] = useState(() => new Animated.Value(0));
  const indicatorWidth = segmentWidth / 2;

  useEffect(() => {
    Animated.spring(slide, { toValue: tab === 'minhas' ? 1 : 0, speed: 16, bounciness: 5, useNativeDriver: true }).start();
  }, [slide, tab]);
  const activeLoad = loads.find(
    (load) => load.driver_id === userId && load.status === 'in_transit',
  );
  const activeTrackingLoadIds = useMemo(
    () => loads
      .filter((load) => load.driver_id === userId && load.status === 'in_transit')
      .map((load) => load.id),
    [loads, userId],
  );

  const requireAuth = (action: string): boolean => {
    if (userId) return true;
    Alert.alert(
      'Sessão necessária',
      `Precisas de iniciar sessão para ${action}.`,
      [{ text: 'Iniciar sessão', onPress: () => router.push('/login') }]
    );
    return false;
  };

  const fetchLoads = useCallback(async (driverId?: string) => {
    try {
      let currentDriverId = driverId;
      if (!currentDriverId) {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        currentDriverId = user?.id;
      }

      if (!currentDriverId) {
        setLoads([]);
        setLoadError('A sessão expirou. Inicie sessão novamente para ver as cargas.');
        return;
      }

      const [availableResult, assignedResult] = await Promise.all([
        supabase
          .from('freight_loads')
          .select('*')
          .eq('status', 'open')
          .is('driver_id', null)
          .order('pickup_date', { ascending: true, nullsFirst: false })
          .limit(100),
        supabase
          .from('freight_loads')
          .select('*')
          .eq('driver_id', currentDriverId)
          .order('pickup_date', { ascending: false, nullsFirst: false })
          .limit(100),
      ]);
      if (availableResult.error) throw availableResult.error;
      if (assignedResult.error) throw assignedResult.error;

      const uniqueLoads = new Map<string, FreightLoad>();
      for (const load of [...(availableResult.data ?? []), ...(assignedResult.data ?? [])]) {
        uniqueLoads.set(load.id, load as FreightLoad);
      }
      animateLayout();
      setLoads([...uniqueLoads.values()]);
      setLoadError(null);
    } catch (error) {
      console.error('[Cargas] Não foi possível carregar as cargas:', error);
      setLoadError('Não foi possível carregar as cargas. Verifique a ligação e tente novamente.');
    }
  }, []);

  const publishDriverLocation = useCallback(async (coords: MapViewerCoords) => {
    if (!userId || !activeTrackingLoadIds.length) return;

    const results = await Promise.all(activeTrackingLoadIds.map((loadId) =>
      supabase.rpc('update_freight_tracking_location', {
        p_freight_load_id: loadId,
        p_latitude: coords.lat,
        p_longitude: coords.lng,
      })
    ));
    const failure = results.find((result) => result.error)?.error;
    if (failure) {
      setTrackingPublishError(failure.message);
      console.warn('Não foi possível partilhar a localização da entrega:', failure);
      return;
    }
    setTrackingPublishError(null);
  }, [activeTrackingLoadIds, userId]);

  const bootstrap = useCallback(async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setUserId(null);
        setCapacity(null);
        setLoads([]);
        setLoadError('A sessão expirou. Inicie sessão novamente para ver as cargas.');
        return;
      }

      setUserId(user.id);
      const [{ data: profile, error: profileError }, { data: userProfile, error: userProfileError }] = await Promise.all([
        supabase.from('profiles').select('load_capacity_kg').eq('id', user.id).maybeSingle(),
        supabase.from('users').select('load_capacity_kg').eq('id', user.id).maybeSingle(),
      ]);
      if (profileError) console.warn('[Cargas] Não foi possível ler a capacidade no perfil:', profileError);
      if (userProfileError) console.warn('[Cargas] Não foi possível ler a capacidade do utilizador:', userProfileError);
      const rawCapacity =
        profile?.load_capacity_kg ??
        userProfile?.load_capacity_kg ??
        user.user_metadata?.load_capacity_kg;
      const parsedCapacity = Number(rawCapacity);
      setCapacity(Number.isFinite(parsedCapacity) && parsedCapacity > 0 ? parsedCapacity : null);

      await fetchLoads(user.id);
    } catch (error) {
      console.error('[Cargas] Não foi possível preparar a Central do motorista:', error);
      setLoadError('Não foi possível verificar a sessão ou carregar as cargas. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [fetchLoads]);

  useEffect(() => {
    void Promise.resolve().then(bootstrap);
  }, [bootstrap]);

  useEffect(() => {
    let active = true;
    let subscription: Location.LocationSubscription | null = null;
    const applyLocation = (position: Location.LocationObject, publish = true) => {
      if (!active) return;
      const coords = { lat: position.coords.latitude, lng: position.coords.longitude };
      setDriverLocation(coords);
      setLocationStatus('ready');
      if (publish) void publishDriverLocation(coords);
    };

    const trackLocation = async () => {
      if (loading || !userId || !locationRequested) return;
      setLocationStatus('loading');
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!active) return;
      if (!permission.granted) {
        setLocationCanAskAgain(permission.canAskAgain);
        setLocationStatus('denied');
        return;
      }
      if (!(await Location.hasServicesEnabledAsync())) {
        setLocationStatus('disabled');
        return;
      }

      const hasActiveLoad = activeTrackingLoadIds.length > 0;
      const backgroundRegistered = await TaskManager.isTaskRegisteredAsync(FREIGHT_LOCATION_TASK);
      if (backgroundRegistered && !hasActiveLoad) {
        await Location.stopLocationUpdatesAsync(FREIGHT_LOCATION_TASK);
      }
      let shouldTrackInBackground = backgroundRegistered && hasActiveLoad;
      if (shouldTrackInBackground && !(await Location.getBackgroundPermissionsAsync()).granted) {
        await Location.stopLocationUpdatesAsync(FREIGHT_LOCATION_TASK);
        shouldTrackInBackground = false;
      }
      setBackgroundTrackingEnabled(shouldTrackInBackground);

      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown) applyLocation(lastKnown, !shouldTrackInBackground);

      try {
        applyLocation(
          await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          !shouldTrackInBackground,
        );
      } catch {
        // Keep the last known location when a fresh fix is unavailable.
      }

      if (!active || shouldTrackInBackground) return;
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.Balanced, distanceInterval: 100, timeInterval: 30000 },
        applyLocation,
      );
    };

    trackLocation().catch((error) => {
      console.warn('Não foi possível obter a localização do motorista:', error);
      if (active) setLocationStatus('unavailable');
    });
    return () => {
      active = false;
      subscription?.remove();
    };
  }, [activeTrackingLoadIds, backgroundTrackingEnabled, locationAttempt, locationRequested, publishDriverLocation, loading, userId]);

  const enableBackgroundTracking = async () => {
    try {
      const foreground = await Location.getForegroundPermissionsAsync();
      if (!foreground.granted) {
        const requested = await Location.requestForegroundPermissionsAsync();
        if (!requested.granted) {
          Alert.alert('Permissão necessária', 'Ativa a localização durante a utilização da app para iniciar o rastreio.');
          return;
        }
      }

      if (!(await Location.isBackgroundLocationAvailableAsync())) {
        Alert.alert('Rastreio em segundo plano indisponível', 'Este dispositivo não permite continuar o rastreio quando a app está minimizada.');
        return;
      }

      let background = await Location.getBackgroundPermissionsAsync();
      if (!background.granted) background = await Location.requestBackgroundPermissionsAsync();
      if (!background.granted) {
        Alert.alert(
          'Permissão de segundo plano necessária',
          'A posição continuará a ser partilhada enquanto a Central do motorista estiver aberta. Para continuar com a app minimizada, autoriza a localização em segundo plano nas definições.',
          [
            { text: 'Agora não', style: 'cancel' },
            { text: 'Abrir definições', onPress: () => { void Linking.openSettings(); } },
          ],
        );
        return;
      }

      if (!(await TaskManager.isTaskRegisteredAsync(FREIGHT_LOCATION_TASK))) {
        await Location.startLocationUpdatesAsync(FREIGHT_LOCATION_TASK, {
          accuracy: Location.Accuracy.Balanced,
          distanceInterval: 100,
          timeInterval: 30000,
          deferredUpdatesDistance: 100,
          deferredUpdatesInterval: 30000,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: 'AgriLink — entrega em curso',
            notificationBody: 'A tua posição está a ser partilhada com os participantes desta carga.',
            notificationColor: COLORS.primary,
            killServiceOnDestroy: false,
          },
        });
      }
      setBackgroundTrackingEnabled(true);
      Alert.alert('Rastreio ativo', 'A posição continuará a ser atualizada enquanto a entrega estiver em curso.');
    } catch (error) {
      console.error('[Cargas] Não foi possível ativar o rastreio em segundo plano:', error);
      Alert.alert('Erro no rastreio', error instanceof Error ? error.message : 'Não foi possível ativar o rastreio em segundo plano.');
    }
  };

  useEffect(() => {
    const channel = supabase
      .channel('driver-freight-loads')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'freight_loads' }, () => {
        fetchLoads();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchLoads]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchLoads();
    setRefreshing(false);
  };

  const handleLocationNotice = () => {
    if (locationStatus === 'denied' && !locationCanAskAgain) {
      Linking.openSettings().catch(() => {});
      return;
    }
    setLocationRequested(true);
    setLocationAttempt((attempt) => attempt + 1);
  };

  const accept = async (load: FreightLoad) => {
    if (!requireAuth('aceitar uma carga')) return;
    if (capacity == null) {
      Alert.alert('Capacidade em falta', 'O perfil não tem uma capacidade de carga válida. Atualiza os dados do motorista antes de aceitar fretes.');
      return;
    }
    if (load.weight_kg > capacity) {
      Alert.alert('Capacidade insuficiente', `Esta carga excede a sua capacidade (${capacity} kg).`);
      return;
    }

    setBusyId(load.id);
    const { data, error } = await supabase.rpc('accept_freight_load', {
      p_freight_load_id: load.id,
    });
    setBusyId(null);

    if (error || !data) {
      Alert.alert(
        'Não foi possível aceitar a carga',
        error?.message || 'A carga pode já ter sido aceite. Atualize a lista e tente outra.',
      );
      return;
    }
    Alert.alert('Carga aceite', 'Boa viagem!');
    fetchLoads();
  };

  const advance = async (load: FreightLoad) => {
    if (!requireAuth('actualizar a carga')) return;

    setBusyId(load.id);
    const { error } = await supabase.rpc('advance_freight_load', {
      p_freight_load_id: load.id,
    });
    setBusyId(null);

    if (error) {
      Alert.alert('Erro', 'Não foi possível actualizar.');
      return;
    }
    fetchLoads();
  };

  const visible = loads.filter((l) =>
    tab === 'minhas' ? l.driver_id === userId : l.status === 'open' && !l.driver_id
  );
  const visibleLoads = driverLocation
    ? [...visible].sort((a, b) => {
        const aOrigin = toCoords(a.origin_lat, a.origin_lng);
        const bOrigin = toCoords(b.origin_lat, b.origin_lng);
        const aDistance = aOrigin ? distanceKm(driverLocation, aOrigin) : Number.POSITIVE_INFINITY;
        const bDistance = bOrigin ? distanceKm(driverLocation, bOrigin) : Number.POSITIVE_INFINITY;
        return aDistance - bDistance;
      })
    : visible;

  const openCount = loads.filter(
    (l) => l.status === 'open' && !l.driver_id && capacity != null && l.weight_kg <= capacity,
  ).length;
  const availableCount = loads.filter((l) => l.status === 'open' && !l.driver_id).length;
  const mineCount = loads.filter((l) => l.driver_id && l.driver_id === userId).length;

  if (loading) return <ProcessingScreen />;

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />


      {/* Cabeçalho fixo */}
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Tap
          onPress={() => router.push('/profile')}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Icon name="arrow-left" size={19} color={COLORS.text} />
        </Tap>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle} numberOfLines={1}>Central do motorista</Text>
          <Text style={styles.headerSub}>Fretes e entregas</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 96 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        <View style={styles.body}>
          {/* Resumo */}
          <View style={styles.summary}>
            {[
              { label: 'Capacidade', value: capacity ? `${new Intl.NumberFormat('pt-AO').format(capacity)} kg` : '—' },
              { label: 'Compatíveis', value: String(openCount) },
              { label: 'Minhas', value: String(mineCount) },
            ].map((item, i) => (
              <View key={item.label} style={[styles.summaryItem, i > 0 && styles.summaryDivider]}>
                <Text style={styles.metaLabel}>{item.label}</Text>
                <Text style={styles.summaryValue} numberOfLines={1} adjustsFontSizeToFit>{item.value}</Text>
              </View>
            ))}
          </View>

          {capacity == null && availableCount > 0 && (
            <View style={styles.warnBox}>
              <Icon name="alert-circle" size={16} color={COLORS.gold} />
              <Text style={styles.warnText}>
                Há {availableCount} {availableCount === 1 ? 'carga aberta' : 'cargas abertas'}, mas falta registar a capacidade do veículo para aceitar.
              </Text>
              <Tap onPress={() => router.push('/profile')} accessibilityRole="button">
                <Text style={styles.locationNoticeAction}>Perfil</Text>
              </Tap>
            </View>
          )}

          {activeLoad && (
            <View style={styles.activeTripCard}>
              <View style={styles.activeTripHeading}>
                <View style={styles.activeTripIcon}>
                  <Icon name="navigation" size={18} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.activeTripEyebrow}>TRANSPORTE EM CURSO</Text>
                  <Text style={styles.activeTripTitle} numberOfLines={1}>{activeLoad.product_name}</Text>
                </View>
                <View style={styles.livePill}>
                  <View style={styles.liveDot} />
                  <Text style={styles.liveLabel}>
                    {trackingPublishError ? 'GPS com erro' : backgroundTrackingEnabled ? 'GPS ativo em segundo plano' : locationStatus === 'ready' ? 'GPS ativo' : locationStatus === 'loading' ? 'A ligar GPS' : 'GPS pausado'}
                  </Text>
                </View>
              </View>
              <Text style={styles.activeTripRoute} numberOfLines={2}>
                {activeLoad.origin_label} → {activeLoad.destination_label}
              </Text>
              {trackingPublishError && (
                <Text style={styles.trackingError}>
                  A localização não está a ser partilhada: {trackingPublishError}
                </Text>
              )}
              {!backgroundTrackingEnabled && (
                <Tap
                  style={styles.backgroundTrackingButton}
                  onPress={enableBackgroundTracking}
                >
                  <Icon name="pin" size={14} color={COLORS.primary} />
                  <Text style={styles.backgroundTrackingText}>Ativar rastreio com a app minimizada</Text>
                </Tap>
              )}
              <Tap
                style={styles.trackButton}
                onPress={() => router.push({ pathname: '/rastreamento/[id]', params: { id: activeLoad.id } })}
              >
                <Text style={styles.trackButtonText}>Ver acompanhamento da carga</Text>
                <Icon name="arrow-right" size={16} color={COLORS.primary} />
              </Tap>
            </View>
          )}

          {loadError && (
            <View style={styles.loadError}>
              <Icon name="alert-circle" size={18} color={COLORS.danger} />
              <View style={{ flex: 1 }}>
                <Text style={styles.loadErrorTitle}>Não foi possível atualizar as cargas</Text>
                <Text style={styles.loadErrorText}>{loadError}</Text>
              </View>
              <Tap onPress={() => void fetchLoads()} accessibilityRole="button">
                <Text style={styles.locationNoticeAction}>Tentar</Text>
              </Tap>
            </View>
          )}

          {locationStatus !== 'ready' && locationStatus !== 'loading' && (
            <View style={styles.locationNotice}>
              <Icon name="pin" size={17} color={COLORS.gold} />
              <Text style={styles.locationNoticeText}>
                {locationStatus === 'idle'
                  ? 'A localização é opcional. Ative-a para ordenar as cargas pela proximidade.'
                  : locationStatus === 'denied'
                  ? 'Ative a localização para ordenar as cargas mais próximas.'
                  : locationStatus === 'disabled'
                    ? 'A localização do dispositivo está desligada.'
                    : 'Não foi possível obter a localização para ordenar as cargas.'}
              </Text>
              <Tap onPress={handleLocationNotice} hitSlop={8}>
                <Text style={styles.locationNoticeAction}>
                  {locationStatus === 'idle'
                    ? 'Ativar localização'
                    : locationStatus === 'denied' && !locationCanAskAgain
                      ? 'Definições'
                      : 'Tentar novamente'}
                </Text>
              </Tap>
            </View>
          )}

          {/* Separadores */}
          <View style={styles.segment} onLayout={(e) => setSegmentWidth(e.nativeEvent.layout.width)}>
            {(['disponiveis', 'minhas'] as const).map((k) => {
              const active = tab === k;
              const count = k === 'disponiveis' ? availableCount : mineCount;
              return (
                <Tap
                  key={k}
                  onPress={() => setTab(k)}
                  style={styles.segmentBtn}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                    {k === 'disponiveis' ? 'Disponíveis' : 'As minhas cargas'}
                  </Text>
                  <View style={[styles.segmentCount, active && { backgroundColor: COLORS.tint }]}>
                    <Text style={[styles.segmentCountText, active && { color: COLORS.primary }]}>{count}</Text>
                  </View>
                </Tap>
              );
            })}
            {indicatorWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.segmentIndicator,
                  {
                    width: indicatorWidth,
                    transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [0, indicatorWidth] }) }],
                  },
                ]}
              />
            )}
          </View>

          {!loading && !loadError && visible.length === 0 && (
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Icon name="package" size={26} color={COLORS.faint} />
              </View>
              <Text style={styles.emptyText}>
                {tab === 'minhas'
                  ? 'Ainda não aceitaste nenhuma carga.'
                  : 'Sem cargas disponíveis de momento.'}
              </Text>
              <Text style={styles.emptySub}>Puxa para baixo para atualizar.</Text>
            </View>
          )}

          {!loading &&
            visibleLoads.map((load, index) => {
              const capacityMissing = capacity == null;
              const tooHeavy = capacity != null && load.weight_kg > capacity;
              const origin = toCoords(load.origin_lat, load.origin_lng);
              const destination = toCoords(load.destination_lat, load.destination_lng);
              const route = origin && destination ? { origin, destination } : null;
              const distanceToOrigin = driverLocation && origin ? distanceKm(driverLocation, origin) : null;
              const st = STATUS_STYLE[load.status] || STATUS_STYLE.open;
              return (
                <FadeIn key={`${tab}:${load.id}`} index={index}>
                <View style={styles.loadCard}>
                  <View style={styles.loadTop}>
                    <View style={{ flex: 1 }}>
                      <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                        <View style={[styles.statusDot, { backgroundColor: st.fg }]} />
                        <Text style={[styles.statusPillText, { color: st.fg }]}>
                          {STATUS_LABEL[load.status] || load.status}
                        </Text>
                      </View>
                      <Text style={styles.loadTitle} numberOfLines={2}>{load.product_name}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.metaLabel}>Oferta</Text>
                      <Text style={styles.loadPrice}>{money(load.offered_price, load.currency)}</Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  {/* Rota origem → destino */}
                  <View style={styles.route}>
                    <View style={styles.routeRail}>
                      <View style={styles.dotOrigin} />
                      <View style={styles.routeLine} />
                      <View style={styles.dotDest} />
                    </View>
                    <View style={{ flex: 1, gap: 14 }}>
                      <View>
                        <Text style={styles.metaLabel}>Origem</Text>
                        <Text style={styles.routeText} numberOfLines={2}>{load.origin_label}</Text>
                      </View>
                      <View>
                        <Text style={styles.metaLabel}>Destino</Text>
                        <Text style={styles.routeText} numberOfLines={2}>{load.destination_label}</Text>
                      </View>
                    </View>
                  </View>

                  {route && (
                    <Tap style={styles.mapRouteButton} onPress={() => setRouteLoad(load)} hitSlop={6}>
                      <Icon name="map" size={15} color={COLORS.primary} />
                      <Text style={styles.mapRouteText}>Ver rota no mapa</Text>
                    </Tap>
                  )}

                  {/* Detalhes em colunas */}
                  <View style={styles.metaRow}>
                    <View style={styles.metaItem}>
                      <Text style={styles.metaLabel}>Peso</Text>
                      <Text style={[styles.metaValue, tooHeavy && { color: COLORS.gold }]}>
                        {new Intl.NumberFormat('pt-AO').format(load.weight_kg)} kg
                      </Text>
                    </View>
                    <View style={[styles.metaItem, styles.metaDivider]}>
                      <Text style={styles.metaLabel}>Recolha</Text>
                      <Text style={styles.metaValue}>
                        {load.pickup_date ? new Date(load.pickup_date).toLocaleDateString('pt-AO') : '—'}
                      </Text>
                    </View>
                    <View style={[styles.metaItem, styles.metaDivider]}>
                      <Text style={styles.metaLabel}>Até à origem</Text>
                      <Text style={styles.metaValue}>
                        {distanceToOrigin != null ? `≈ ${distanceToOrigin.toFixed(1)} km` : '—'}
                      </Text>
                    </View>
                  </View>

                  {(capacityMissing || tooHeavy) && (
                    <View style={styles.warnBox}>
                      <Icon name="alert-circle" size={15} color={COLORS.gold} />
                      <Text style={styles.warnText}>
                        {capacityMissing ? 'Defina a capacidade do veículo para aceitar esta carga.' : 'Acima da sua capacidade de carga.'}
                      </Text>
                    </View>
                  )}

                  {!!load.notes && <Text style={styles.notes}>{load.notes}</Text>}

                  {tab === 'disponiveis' ? (
                    <Tap
                      disabled={busyId === load.id || tooHeavy || capacityMissing}
                      onPress={() => accept(load)}
                      style={[styles.actionBtn, (tooHeavy || capacityMissing) && styles.actionBtnDisabled]}
                    >
                      <Text style={[styles.actionText, (tooHeavy || capacityMissing) && { color: COLORS.muted }]}>
                        {capacityMissing ? 'Capacidade em falta' : tooHeavy ? 'Capacidade insuficiente' : busyId === load.id ? 'A aceitar…' : 'Aceitar carga'}
                      </Text>
                      {busyId === load.id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : !tooHeavy && !capacityMissing ? (
                        <Icon name="arrow-right" size={17} color="#FFFFFF" />
                      ) : null}
                    </Tap>
                  ) : load.status === 'accepted' || load.status === 'in_transit' ? (
                    <>
                      <Tap
                        disabled={busyId === load.id}
                        onPress={() => advance(load)}
                        style={[styles.actionBtn, styles.actionBtnOutline]}
                      >
                        {busyId === load.id ? (
                          <ActivityIndicator size="small" color={COLORS.primary} />
                        ) : (
                          <Icon
                            name={load.status === 'accepted' ? 'navigation' : 'check-circle'}
                            size={17}
                            color={COLORS.primary}
                          />
                        )}
                        <Text style={[styles.actionText, { color: COLORS.primary }]}>
                          {busyId === load.id ? 'A atualizar…' : load.status === 'accepted' ? 'Confirmar recolha e iniciar' : 'Confirmar entrega ao comprador'}
                        </Text>
                      </Tap>
                      <Tap
                        onPress={() => router.push({ pathname: '/rastreamento/[id]', params: { id: load.id } })}
                        style={styles.trackButton}
                      >
                        <Text style={styles.trackButtonText}>Acompanhamento e confirmações</Text>
                        <Icon name="arrow-right" size={16} color={COLORS.primary} />
                      </Tap>
                    </>
                  ) : null}
                </View>
                </FadeIn>
              );
            })}
        </View>
      </ScrollView>
      <MapViewer
        visible={routeLoad != null}
        coords={null}
        route={routeLoad ? {
          origin: toCoords(routeLoad.origin_lat, routeLoad.origin_lng)!,
          destination: toCoords(routeLoad.destination_lat, routeLoad.destination_lng)!,
        } : undefined}
        title={routeLoad?.product_name}
        subtitle={routeLoad ? `${routeLoad.origin_label} → ${routeLoad.destination_label}` : undefined}
        onClose={() => setRouteLoad(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  headerSub: { fontSize: 12, color: COLORS.muted, marginTop: 1 },

  body: { paddingHorizontal: 18, paddingTop: 16, gap: 16 },
  metaLabel: { fontSize: 11, fontWeight: '600', color: COLORS.muted },
  divider: { height: 1, backgroundColor: COLORS.line, marginVertical: 14 },

  summary: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingVertical: 14,
  },
  summaryItem: { flex: 1, paddingHorizontal: 14 },
  summaryDivider: { borderLeftWidth: 1, borderLeftColor: COLORS.line },
  summaryValue: { fontSize: 18, fontWeight: '800', color: COLORS.text, marginTop: 4 },

  activeTripCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  activeTripHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  activeTripIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTripEyebrow: { color: COLORS.primary, fontSize: 9.5, fontWeight: '800', letterSpacing: 0.7 },
  activeTripTitle: { color: COLORS.text, fontSize: 14, fontWeight: '800', marginTop: 2 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    maxWidth: '40%',
    backgroundColor: COLORS.tint,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.primary },
  liveLabel: { flexShrink: 1, color: COLORS.primary, fontSize: 10, fontWeight: '700' },
  trackingError: { color: COLORS.danger, fontSize: 11, lineHeight: 16, marginTop: 8 },
  backgroundTrackingButton: {
    marginTop: 10,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: COLORS.tint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  backgroundTrackingText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  activeTripRoute: { marginTop: 12, fontSize: 13, fontWeight: '600', color: COLORS.text, lineHeight: 19 },
  trackButton: {
    marginTop: 10,
    minHeight: 42,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackButtonText: { color: COLORS.primary, fontSize: 12.5, fontWeight: '700' },

  locationNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    backgroundColor: COLORS.goldSoft,
  },
  loadError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.danger,
    paddingVertical: 11,
    paddingHorizontal: 12,
    backgroundColor: COLORS.dangerSoft,
  },
  loadErrorTitle: { color: COLORS.danger, fontSize: 12, fontWeight: '800' },
  loadErrorText: { color: COLORS.text, fontSize: 11, lineHeight: 16, marginTop: 2 },
  locationNoticeText: { flex: 1, color: COLORS.text, fontSize: 12, lineHeight: 17 },
  locationNoticeAction: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '800' },

  segment: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.line },
  segmentBtn: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  segmentIndicator: { position: 'absolute', left: 0, bottom: -1, height: 2, backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13.5, fontWeight: '600', color: COLORS.muted },
  segmentTextActive: { color: COLORS.text, fontWeight: '800' },
  segmentCount: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCountText: { fontSize: 11, fontWeight: '700', color: COLORS.muted },

  emptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.line,
    padding: 32,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { marginTop: 14, fontSize: 14, fontWeight: '700', color: COLORS.text, textAlign: 'center' },
  emptySub: { marginTop: 4, fontSize: 12.5, color: COLORS.muted, textAlign: 'center' },

  loadCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 16,
  },
  loadTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  statusPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusDot: { width: 5, height: 5, borderRadius: 3 },
  statusPillText: { fontSize: 10.5, fontWeight: '700' },
  loadTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginTop: 8 },
  loadPrice: { fontSize: 17, fontWeight: '800', color: COLORS.primary, marginTop: 4 },

  route: { flexDirection: 'row', gap: 12 },
  routeRail: { alignItems: 'center', paddingTop: 3 },
  dotOrigin: {
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2.5,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
  },
  routeLine: { flex: 1, width: 1, backgroundColor: COLORS.faint, marginVertical: 4 },
  dotDest: { width: 11, height: 11, borderRadius: 6, backgroundColor: COLORS.primary },
  routeText: { fontSize: 13.5, fontWeight: '600', color: COLORS.text, marginTop: 2, lineHeight: 19 },
  mapRouteButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    marginLeft: 23,
  },
  mapRouteText: { color: COLORS.primary, fontSize: 12.5, fontWeight: '700' },

  metaRow: {
    flexDirection: 'row',
    marginTop: 14,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.line,
  },
  metaItem: { flex: 1 },
  metaDivider: { borderLeftWidth: 1, borderLeftColor: COLORS.line, paddingLeft: 12 },
  metaValue: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginTop: 3 },

  warnBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: COLORS.goldSoft,
  },
  warnText: { flex: 1, fontSize: 12, fontWeight: '600', color: COLORS.text },
  notes: { marginTop: 12, fontSize: 12.5, color: COLORS.muted, lineHeight: 18 },

  actionBtn: {
    marginTop: 14,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnDisabled: { backgroundColor: COLORS.field, borderWidth: 1, borderColor: COLORS.line },
  actionBtnOutline: { backgroundColor: COLORS.white, borderWidth: 1.5, borderColor: COLORS.primary },
  actionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
});

export default function CargasRoute() {
  return (
    <RoleGuard allow={['motorista']}>
      <CargasScreen />
    </RoleGuard>
  );
}