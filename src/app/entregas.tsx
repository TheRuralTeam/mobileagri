// app/cargas.tsx
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import * as TaskManager from 'expo-task-manager';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Linking,
    Modal,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '../components/Icon';
import BottomToolbar from '../components/BottomToolbar';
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
  line: '#E8ECE6',
  field: '#F4F6F2',
  background: '#F3F6F2',
  white: '#FFFEFC',
  gold: '#B9741A',
  goldSoft: '#FBEBD3',
  blue: '#2F6DB5',
  blueSoft: '#E8EFF8',
  danger: '#DD5138',
  dangerSoft: '#FBEAE6',
};

// Sombra quase nula, igual ao cartão do feed
const SHADOW_FLAT = {
  shadowColor: '#16231C',
  shadowOpacity: 0.04,
  shadowRadius: 4,
  shadowOffset: { width: 0, height: 1 },
  elevation: 1,
};

type DriverVehicle = {
  id: string;
  capacity_kg: number;
  is_active: boolean;
  verification_status: string;
  brakes_ok: boolean;
  tires_ok: boolean;
  lights_ok: boolean;
  body_condition: string;
  maintenance_valid_until: string | null;
  inspection_valid_until: string | null;
  insurance_valid_until: string | null;
};

type DriverLicense = {
  verification_status: string;
  issued_at: string;
  expires_at: string;
};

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
  available: 'Disponível',
  open: 'Disponível',
  agendado: 'Disponível',
  accepted: 'Aceite',
  at_pickup: 'No ponto de recolha',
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

function CargasScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [userId, setUserId] = useState<string | null>(null);
  const [capacity, setCapacity] = useState<number | null>(null);
  const [driverVehicles, setDriverVehicles] = useState<DriverVehicle[]>([]);
  const [driverLicense, setDriverLicense] = useState<DriverLicense | null>(null);
  const [loads, setLoads] = useState<FreightLoad[]>([]);
  const [driverLocation, setDriverLocation] = useState<MapViewerCoords | null>(null);
  const [routeLoad, setRouteLoad] = useState<FreightLoad | null>(null);
  const [locationStatus, setLocationStatus] = useState<'loading' | 'ready' | 'denied' | 'disabled' | 'unavailable'>('loading');
  const [locationCanAskAgain, setLocationCanAskAgain] = useState(true);
  const [trackingPublishError, setTrackingPublishError] = useState<string | null>(null);
  const [backgroundTrackingEnabled, setBackgroundTrackingEnabled] = useState(false);
  const [locationAttempt, setLocationAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [evidenceLoad, setEvidenceLoad] = useState<FreightLoad | null>(null);
  const [recipientName, setRecipientName] = useState('');
  const [deliveryPhotoUri, setDeliveryPhotoUri] = useState<string | null>(null);
  const [signaturePhotoUri, setSignaturePhotoUri] = useState<string | null>(null);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [evidenceBusy, setEvidenceBusy] = useState(false);
  const [tab, setTab] = useState<'disponiveis' | 'minhas'>('disponiveis');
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

  const fetchLoads = useCallback(async (driverId?: string | null) => {
    try {
      const scopedDriverId = driverId ?? userId;
      const allLoads: FreightLoad[] = [];
      const pageSize = 500;

      for (let offset = 0; ; offset += pageSize) {
        let request = supabase.from('freight_loads').select('*');
        if (scopedDriverId) {
          request = request.or(
            `and(status.in.(available,open,agendado),driver_id.is.null),driver_id.eq.${scopedDriverId},created_by.eq.${scopedDriverId}`
          );
        }

        const { data, error } = await request
          .order('pickup_date', { ascending: true, nullsFirst: false })
          .order('created_at', { ascending: false })
          .order('id', { ascending: true })
          .range(offset, offset + pageSize - 1);
        if (error) throw error;

        const page = (data || []) as FreightLoad[];
        allLoads.push(...page);
        if (page.length < pageSize) break;
      }
      setLoads(allLoads);
    } catch (e) {
      console.warn(e);
      Alert.alert('Erro', 'Não foi possível carregar as cargas.');
    }
  }, [userId]);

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
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUserId(user?.id ?? null);

    if (user?.id) {
      const [licenseResult, vehiclesResult] = await Promise.all([
        supabase
          .from('driver_licenses')
          .select('verification_status, issued_at, expires_at')
          .eq('driver_id', user.id)
          .maybeSingle(),
        supabase
          .from('driver_vehicles')
          .select('id, capacity_kg, is_active, verification_status, brakes_ok, tires_ok, lights_ok, body_condition, maintenance_valid_until, inspection_valid_until, insurance_valid_until')
          .eq('driver_id', user.id)
          .eq('is_active', true),
      ]);

      if (licenseResult.error) console.warn('Não foi possível carregar a carta do motorista:', licenseResult.error);
      if (vehiclesResult.error) console.warn('Não foi possível carregar os veículos registados:', vehiclesResult.error);

      const vehicles = (vehiclesResult.data || []) as DriverVehicle[];
      setDriverLicense((licenseResult.data || null) as DriverLicense | null);
      setDriverVehicles(vehicles);
      const validCapacities = vehicles
        .filter((vehicle) => vehicle.verification_status !== 'rejected')
        .map((vehicle) => Number(vehicle.capacity_kg))
        .filter((value) => Number.isFinite(value) && value > 0);
      setCapacity(validCapacities.length ? Math.max(...validCapacities) : null);
    }

    await fetchLoads(user?.id ?? null);
    setLoading(false);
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
      if (loading || !userId) return;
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
  }, [activeTrackingLoadIds, backgroundTrackingEnabled, locationAttempt, publishDriverLocation, loading, userId]);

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
    setLocationAttempt((attempt) => attempt + 1);
  };

  const accept = async (load: FreightLoad) => {
    if (!requireAuth('aceitar uma carga')) return;

    const today = new Date().toISOString().slice(0, 10);
    const licenseValid = driverLicense
      && driverLicense.verification_status !== 'rejected'
      && driverLicense.issued_at <= today
      && driverLicense.expires_at >= today;
    if (!licenseValid) {
      Alert.alert(
        'Carta de condução necessária',
        'Regista uma carta válida no perfil AgriLink antes de aceitar cargas.',
      );
      return;
    }

    const vehicle = driverVehicles
      .filter((item) =>
        item.is_active
        && item.verification_status !== 'rejected'
        && Number(item.capacity_kg) >= load.weight_kg
        && item.brakes_ok
        && item.tires_ok
        && item.lights_ok
        && item.body_condition !== 'needs_attention'
        && !!item.maintenance_valid_until && item.maintenance_valid_until >= today
        && !!item.inspection_valid_until && item.inspection_valid_until >= today
        && !!item.insurance_valid_until && item.insurance_valid_until >= today
      )
      .sort((a, b) => Number(a.capacity_kg) - Number(b.capacity_kg))[0];

    if (!vehicle) {
      Alert.alert(
        'Veículo elegível não encontrado',
        'Regista um veículo ativo com capacidade suficiente, manutenção, inspeção e seguro válidos no perfil AgriLink.',
      );
      return;
    }

    Alert.alert(
      'Confirmar compromisso',
      'Ao aceitar, confirmas disponibilidade para cumprir a recolha e a entrega desta carga com o veículo selecionado.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Confirmar e aceitar',
          onPress: async () => {
            setBusyId(load.id);
            const { data, error } = await supabase.rpc('accept_freight_load', {
              p_freight_load_id: load.id,
              p_vehicle_id: vehicle.id,
              p_driver_commitment_confirmed: true,
            });
            setBusyId(null);

            if (error || !data) {
              Alert.alert(
                'Não foi possível aceitar a carga',
                error?.message || 'A carga pode já ter sido aceite. Atualiza a lista e tenta outra.',
              );
              return;
            }
            Alert.alert('Carga aceite', 'Boa viagem!');
            await fetchLoads(userId);
          },
        },
      ],
    );
  };

  const advance = async (load: FreightLoad) => {
    if (!requireAuth('actualizar a carga')) return;

    if (load.status === 'in_transit') {
      setRecipientName('');
      setDeliveryPhotoUri(null);
      setSignaturePhotoUri(null);
      setEvidenceError(null);
      setEvidenceLoad(load);
      return;
    }

    const nextStatus = load.status === 'accepted'
      ? 'at_pickup'
      : load.status === 'at_pickup'
        ? 'in_transit'
        : null;
    if (!nextStatus) return;

    setBusyId(load.id);
    const { error } = await supabase.rpc('advance_freight_load_status', {
      p_freight_load_id: load.id,
      p_status: nextStatus,
    });
    setBusyId(null);

    if (error) {
      Alert.alert('Erro', error.message || 'Não foi possível actualizar a carga.');
      return;
    }
    await fetchLoads(userId);
  };

  const captureEvidenceImage = async (kind: 'delivery' | 'signature') => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      setEvidenceError('Autoriza a câmara para fotografar os produtos e a assinatura do destinatário.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.8,
    });
    if (result.canceled || !result.assets[0]) return;

    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 8 * 1024 * 1024) {
      setEvidenceError('Cada imagem deve ter no máximo 8 MB.');
      return;
    }
    const mimeType = asset.mimeType || 'image/jpeg';
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      setEvidenceError('Utiliza uma imagem JPEG, PNG ou WebP.');
      return;
    }

    setEvidenceError(null);
    if (kind === 'delivery') setDeliveryPhotoUri(asset.uri);
    else setSignaturePhotoUri(asset.uri);
  };

  const submitDeliveryEvidence = async () => {
    if (!evidenceLoad || !userId || evidenceBusy) return;
    if (recipientName.trim().length < 2 || recipientName.trim().length > 160) {
      setEvidenceError('Indica o nome do destinatário (entre 2 e 160 caracteres).');
      return;
    }
    if (!deliveryPhotoUri || !signaturePhotoUri) {
      setEvidenceError('Fotografa os produtos entregues e a assinatura do destinatário.');
      return;
    }

    setEvidenceBusy(true);
    setEvidenceError(null);
    const uploadedPaths: string[] = [];
    let evidenceRecorded = false;

    try {
      const permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted) {
        const requested = await Location.requestForegroundPermissionsAsync();
        if (!requested.granted) throw new Error('A localização GPS é obrigatória para comprovar a entrega.');
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });

      const uploadImage = async (uri: string, kind: 'delivery-photo' | 'recipient-signature') => {
        const response = await fetch(uri);
        if (!response.ok) throw new Error('Não foi possível ler uma das imagens capturadas.');
        const contentType = response.headers.get('content-type') || 'image/jpeg';
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
          throw new Error('Utiliza uma imagem JPEG, PNG ou WebP.');
        }
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength > 8 * 1024 * 1024) throw new Error('Cada imagem deve ter no máximo 8 MB.');
        const extension = contentType === 'image/jpeg' ? 'jpg' : contentType.split('/')[1];
        const path = `${evidenceLoad.id}/${userId}/${Date.now()}-${kind}.${extension}`;
        const { error } = await supabase.storage
          .from('freight-delivery-evidence')
          .upload(path, buffer, { contentType, upsert: false });
        if (error) throw error;
        uploadedPaths.push(path);
        return path;
      };

      const photoPath = await uploadImage(deliveryPhotoUri, 'delivery-photo');
      const signaturePath = await uploadImage(signaturePhotoUri, 'recipient-signature');
      const { data, error } = await supabase.rpc('submit_freight_delivery_evidence', {
        p_freight_load_id: evidenceLoad.id,
        p_recipient_name: recipientName.trim(),
        p_photo_path: photoPath,
        p_signature_path: signaturePath,
        p_latitude: position.coords.latitude,
        p_longitude: position.coords.longitude,
        p_accuracy_m: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null,
      });
      if (error) throw error;
      if (!data) throw new Error('A prova de entrega não foi confirmada.');
      evidenceRecorded = true;
      const completedLoad = evidenceLoad;
      setEvidenceLoad(null);
      setRecipientName('');
      setDeliveryPhotoUri(null);
      setSignaturePhotoUri(null);
      Alert.alert('Entrega comprovada', 'A fotografia, assinatura e localização foram registadas.');
      await fetchLoads(userId);
    } catch (error) {
      if (!evidenceRecorded && uploadedPaths.length) {
        await supabase.storage.from('freight-delivery-evidence').remove(uploadedPaths);
      }
      setEvidenceError(error instanceof Error ? error.message : 'Não foi possível registar a prova de entrega.');
    } finally {
      setEvidenceBusy(false);
    }
  };

  const dispatchableStatuses = ['available', 'open', 'agendado'];
  const visible = loads.filter((l) =>
    tab === 'minhas'
      ? l.driver_id === userId
      : dispatchableStatuses.includes(l.status) && !l.driver_id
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
    (l) => dispatchableStatuses.includes(l.status) && !l.driver_id && capacity != null && l.weight_kg <= capacity,
  ).length;
  const mineCount = loads.filter((l) => l.driver_id && l.driver_id === userId).length;

  if (loading) return <ProcessingScreen />;

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + 96 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />
        }
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity
            onPress={() => router.push('/profile')}
            style={styles.backBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Voltar"
          >
            <Icon name="arrow-left" size={19} color={COLORS.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Central do motorista
          </Text>
        </View>

        <View style={styles.body}>
          {/* Cartão de resumo */}
          <View style={styles.heroCard}>
            <View style={styles.heroIcon}>
              <Icon name="truck" size={24} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroTitle}>
                {capacity
                  ? `${new Intl.NumberFormat('pt-AO').format(capacity)} kg de capacidade`
                  : 'Fretes disponíveis'}
              </Text>
              <Text style={styles.heroSub}>
                {openCount} {openCount === 1 ? 'carga disponível' : 'cargas disponíveis'} agora
              </Text>
            </View>
          </View>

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
                <TouchableOpacity
                  style={styles.backgroundTrackingButton}
                  onPress={enableBackgroundTracking}
                  activeOpacity={0.85}
                >
                  <Icon name="pin" size={14} color={COLORS.primary} />
                  <Text style={styles.backgroundTrackingText}>Ativar rastreio com a app minimizada</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.trackButton}
                onPress={() => router.push({ pathname: '/rastreamento/[id]', params: { id: activeLoad.id } })}
                activeOpacity={0.85}
              >
                <Text style={styles.trackButtonText}>Ver acompanhamento da carga</Text>
                <Icon name="arrow-right" size={16} color={COLORS.primary} />
              </TouchableOpacity>
            </View>
          )}

          {locationStatus !== 'ready' && locationStatus !== 'loading' && (
            <View style={styles.locationNotice}>
              <Icon name="pin" size={17} color={COLORS.gold} />
              <Text style={styles.locationNoticeText}>
                {locationStatus === 'denied'
                  ? 'Ative a localização para ordenar as cargas mais próximas.'
                  : locationStatus === 'disabled'
                    ? 'A localização do dispositivo está desligada.'
                    : 'Não foi possível obter a localização para ordenar as cargas.'}
              </Text>
              <TouchableOpacity onPress={handleLocationNotice} hitSlop={8}>
                <Text style={styles.locationNoticeAction}>
                  {locationStatus === 'denied' && !locationCanAskAgain ? 'Definições' : 'Tentar novamente'}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Separadores */}
          <View style={styles.segment}>
            {(['disponiveis', 'minhas'] as const).map((k) => {
              const active = tab === k;
              const count = k === 'disponiveis' ? openCount : mineCount;
              return (
                <TouchableOpacity
                  key={k}
                  onPress={() => setTab(k)}
                  activeOpacity={0.85}
                  style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                >
                  <Text style={[styles.segmentText, active && { color: '#FFFFFF' }]}>
                    {k === 'disponiveis' ? 'Disponíveis' : 'As minhas cargas'}
                  </Text>
                  <View style={[styles.segmentCount, active && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                    <Text style={[styles.segmentCountText, active && { color: '#FFFFFF' }]}>{count}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {!loading && visible.length === 0 && (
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
            visibleLoads.map((load) => {
              const capacityMissing = capacity == null;
              const tooHeavy = capacity != null && load.weight_kg > capacity;
              const origin = toCoords(load.origin_lat, load.origin_lng);
              const destination = toCoords(load.destination_lat, load.destination_lng);
              const route = origin && destination ? { origin, destination } : null;
              const distanceToOrigin = driverLocation && origin ? distanceKm(driverLocation, origin) : null;
              const st = STATUS_STYLE[load.status] || STATUS_STYLE.open;
              return (
                <View key={load.id} style={styles.loadCard}>
                  <View style={styles.loadTop}>
                    <View style={styles.loadIcon}>
                      <Icon name="package" size={19} color={COLORS.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.loadTitle} numberOfLines={1}>
                        {load.product_name}
                      </Text>
                      <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
                        <Text style={[styles.statusPillText, { color: st.fg }]}>
                          {STATUS_LABEL[load.status] || load.status}
                        </Text>
                      </View>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.priceLabel}>Oferta</Text>
                      <View style={styles.pricePill}>
                        <Text style={styles.loadPrice}>{money(load.offered_price, load.currency)}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Rota origem → destino */}
                  <View style={styles.route}>
                    <View style={styles.routeRail}>
                      <View style={styles.dotOrigin} />
                      <View style={styles.routeLine} />
                      <View style={styles.dotDest} />
                    </View>
                    <View style={{ flex: 1, gap: 14 }}>
                      <View>
                        <Text style={styles.routeLabel}>Origem</Text>
                        <Text style={styles.routeText} numberOfLines={2}>
                          {load.origin_label}
                        </Text>
                      </View>
                      <View>
                        <Text style={styles.routeLabel}>Destino</Text>
                        <Text style={styles.routeText} numberOfLines={2}>
                          {load.destination_label}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {route && (
                    <TouchableOpacity
                      style={styles.mapRouteButton}
                      activeOpacity={0.8}
                      onPress={() => setRouteLoad(load)}
                    >
                      <Icon name="map" size={16} color={COLORS.primary} />
                      <Text style={styles.mapRouteText}>Ver rota no mapa</Text>
                    </TouchableOpacity>
                  )}

                  {/* Detalhes */}
                  <View style={styles.chipsRow}>
                    {distanceToOrigin != null && (
                      <View style={styles.chip}>
                        <Icon name="navigation" size={14} color={COLORS.primary} />
                        <Text style={styles.chipText}>≈ {distanceToOrigin.toFixed(1)} km da origem</Text>
                      </View>
                    )}
                    <View style={[styles.chip, tooHeavy && { backgroundColor: COLORS.goldSoft }]}>
                      <Icon name="layers" size={14} color={tooHeavy ? COLORS.gold : COLORS.muted} />
                      <Text style={[styles.chipText, tooHeavy && { color: COLORS.gold }]}>
                        {new Intl.NumberFormat('pt-AO').format(load.weight_kg)} kg
                      </Text>
                    </View>
                    {load.pickup_date && (
                      <View style={styles.chip}>
                        <Icon name="clock" size={14} color={COLORS.muted} />
                        <Text style={styles.chipText}>
                          Recolha {new Date(load.pickup_date).toLocaleDateString('pt-AO')}
                        </Text>
                      </View>
                    )}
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
                    <TouchableOpacity
                      disabled={busyId === load.id || tooHeavy || capacityMissing}
                      onPress={() => accept(load)}
                      activeOpacity={0.85}
                      style={[styles.actionBtn, (tooHeavy || capacityMissing) && styles.actionBtnDisabled]}
                    >
                      <Text style={[styles.actionText, (tooHeavy || capacityMissing) && { color: COLORS.muted }]}>
                        {capacityMissing ? 'Capacidade em falta' : tooHeavy ? 'Capacidade insuficiente' : busyId === load.id ? 'A aceitar…' : 'Aceitar carga'}
                      </Text>
                      {!tooHeavy && !capacityMissing && <Icon name="arrow-right" size={17} color="#FFFFFF" />}
                    </TouchableOpacity>
                  ) : load.status === 'accepted' || load.status === 'at_pickup' || load.status === 'in_transit' ? (
                    <>
                      <TouchableOpacity
                        disabled={busyId === load.id}
                        onPress={() => advance(load)}
                        activeOpacity={0.85}
                        style={[styles.actionBtn, styles.actionBtnOutline]}
                      >
                        <Icon
                          name={load.status === 'accepted' ? 'navigation' : load.status === 'at_pickup' ? 'truck' : 'check-circle'}
                          size={17}
                          color={COLORS.primary}
                        />
                        <Text style={[styles.actionText, { color: COLORS.primary }]}>
                          {busyId === load.id
                            ? 'A atualizar…'
                            : load.status === 'accepted'
                              ? 'Confirmar chegada à recolha'
                              : load.status === 'at_pickup'
                                ? 'Confirmar saída com a carga'
                                : 'Registar comprovativo de entrega'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => router.push({ pathname: '/rastreamento/[id]', params: { id: load.id } })}
                        style={styles.trackButton}
                        activeOpacity={0.85}
                      >
                        <Text style={styles.trackButtonText}>Acompanhamento e confirmações</Text>
                        <Icon name="arrow-right" size={16} color={COLORS.primary} />
                      </TouchableOpacity>
                    </>
                  ) : null}
                </View>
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
      <Modal
        visible={evidenceLoad != null}
        transparent
        animationType="slide"
        onRequestClose={() => { if (!evidenceBusy) setEvidenceLoad(null); }}
      >
        <View style={styles.evidenceBackdrop}>
          <View style={styles.evidenceCard}>
            <Text style={styles.evidenceEyebrow}>CONFIRMAÇÃO DE ENTREGA</Text>
            <Text style={styles.evidenceTitle}>Registar prova de entrega</Text>
            <Text style={styles.evidenceDescription}>
              Indica quem recebeu, fotografa os produtos e a assinatura no documento de recepção. O GPS será capturado no momento do envio.
            </Text>
            <TextInput
              value={recipientName}
              onChangeText={setRecipientName}
              placeholder="Nome completo do destinatário"
              maxLength={160}
              editable={!evidenceBusy}
              style={styles.evidenceInput}
            />
            <TouchableOpacity
              disabled={evidenceBusy}
              onPress={() => void captureEvidenceImage('delivery')}
              style={styles.evidenceAction}
            >
              <Icon name="camera" size={17} color={COLORS.primary} />
              <Text style={styles.evidenceActionText}>
                {deliveryPhotoUri ? 'Fotografia dos produtos capturada' : 'Fotografar produtos entregues'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              disabled={evidenceBusy}
              onPress={() => void captureEvidenceImage('signature')}
              style={styles.evidenceAction}
            >
              <Icon name="file-check" size={17} color={COLORS.primary} />
              <Text style={styles.evidenceActionText}>
                {signaturePhotoUri ? 'Assinatura capturada' : 'Fotografar assinatura do destinatário'}
              </Text>
            </TouchableOpacity>
            {evidenceError ? <Text style={styles.evidenceError}>{evidenceError}</Text> : null}
            <View style={styles.evidenceFooter}>
              <TouchableOpacity
                disabled={evidenceBusy}
                onPress={() => setEvidenceLoad(null)}
                style={styles.evidenceCancel}
              >
                <Text style={styles.evidenceCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={evidenceBusy || !deliveryPhotoUri || !signaturePhotoUri || recipientName.trim().length < 2}
                onPress={() => void submitDeliveryEvidence()}
                style={[styles.evidenceSubmit, (evidenceBusy || !deliveryPhotoUri || !signaturePhotoUri || recipientName.trim().length < 2) && styles.actionBtnDisabled]}
              >
                <Text style={styles.evidenceSubmitText}>
                  {evidenceBusy ? 'A guardar prova…' : 'Guardar prova e concluir'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <BottomToolbar />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.background },
  evidenceBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
  },
  evidenceCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  evidenceEyebrow: { color: COLORS.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  evidenceTitle: { color: COLORS.text, fontSize: 19, fontWeight: '900' },
  evidenceDescription: { color: COLORS.muted, fontSize: 12, lineHeight: 18 },
  evidenceInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    color: COLORS.text,
    backgroundColor: COLORS.field,
  },
  evidenceAction: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.field,
  },
  evidenceActionText: { flex: 1, color: COLORS.text, fontSize: 12, fontWeight: '800' },
  evidenceError: { color: COLORS.danger, fontSize: 12, lineHeight: 17 },
  evidenceFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8, marginTop: 4 },
  evidenceCancel: { minHeight: 42, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: COLORS.line },
  evidenceCancelText: { color: COLORS.muted, fontWeight: '800', fontSize: 12 },
  evidenceSubmit: { minHeight: 42, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.primary },
  evidenceSubmitText: { color: '#FFFFFF', fontWeight: '900', fontSize: 12 },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingBottom: 16,
  },
  // Mesmo botão do ícone de mapa do ProductCard
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.tint,
  },
  headerTitle: { flex: 1, fontSize: 19, fontWeight: '900', color: COLORS.text },

  body: { paddingHorizontal: 18, gap: 14 },

  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
  },
  heroIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  heroSub: { fontSize: 12, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  activeTripCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.white,
    ...SHADOW_FLAT,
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
  activeTripEyebrow: { color: COLORS.primary, fontSize: 9.5, fontWeight: '900', letterSpacing: 0.7 },
  activeTripTitle: { color: COLORS.text, fontSize: 14, fontWeight: '900', marginTop: 2 },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.tint,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.primary },
  liveLabel: { color: COLORS.primary, fontSize: 10, fontWeight: '800' },
  trackingError: { color: COLORS.danger, fontSize: 11, lineHeight: 16, marginTop: 8 },
  backgroundTrackingButton: {
    marginTop: 9,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: COLORS.tint,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  backgroundTrackingText: { color: COLORS.primary, fontSize: 11.5, fontWeight: '800' },
  activeTripRoute: { marginTop: 12, fontSize: 13, fontWeight: '700', color: COLORS.text, lineHeight: 19 },
  trackButton: {
    marginTop: 10,
    minHeight: 40,
    paddingHorizontal: 11,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trackButtonText: { color: COLORS.primary, fontSize: 12.5, fontWeight: '800' },

  locationNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.goldSoft,
  },
  locationNoticeText: { flex: 1, color: COLORS.text, fontSize: 12, lineHeight: 17 },
  locationNoticeAction: { color: COLORS.primaryDark, fontSize: 12, fontWeight: '800' },

  segment: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    height: 38,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  segmentBtnActive: { backgroundColor: COLORS.primary },
  segmentText: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  segmentCount: {
    minWidth: 22,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentCountText: { fontSize: 11, fontWeight: '800', color: COLORS.muted },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 32,
    alignItems: 'center',
    ...SHADOW_FLAT,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 10,
    backgroundColor: COLORS.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: { marginTop: 14, fontSize: 14.5, fontWeight: '800', color: COLORS.text, textAlign: 'center' },
  emptySub: { marginTop: 4, fontSize: 12.5, color: COLORS.muted, textAlign: 'center' },

  // Cartão plano: igual ao ProductCard
  loadCard: {
    backgroundColor: COLORS.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.line,
    padding: 12,
    ...SHADOW_FLAT,
  },
  loadTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  loadIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.tint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  statusPill: {
    alignSelf: 'flex-start',
    marginTop: 4,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  statusPillText: { fontSize: 10.5, fontWeight: '800' },
  priceLabel: { fontSize: 10.5, fontWeight: '700', color: COLORS.muted, marginBottom: 3 },
  pricePill: {
    backgroundColor: COLORS.tint,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  loadPrice: { fontSize: 14, fontWeight: '900', color: COLORS.primaryDark },

  route: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    backgroundColor: COLORS.field,
  },
  routeRail: { alignItems: 'center', paddingTop: 4 },
  dotOrigin: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: '#FFFFFF',
  },
  routeLine: { flex: 1, width: 2, backgroundColor: COLORS.line, marginVertical: 3 },
  dotDest: { width: 12, height: 12, borderRadius: 6, backgroundColor: COLORS.primary },
  routeLabel: { fontSize: 11, fontWeight: '700', color: COLORS.faint },
  routeText: { fontSize: 13.5, fontWeight: '700', color: COLORS.text, marginTop: 1 },

  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  mapRouteButton: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: COLORS.tint,
  },
  mapRouteText: { color: COLORS.primaryDark, fontSize: 12.5, fontWeight: '800' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: COLORS.field,
  },
  chipText: { fontSize: 12.5, fontWeight: '700', color: COLORS.text },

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

  // Botão igual ao "Comprar" do ProductCard
  actionBtn: {
    marginTop: 14,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnDisabled: { backgroundColor: COLORS.line },
  actionBtnOutline: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  actionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
});

export default function CargasRoute() {
  return (
    <RoleGuard allow={['motorista']}>
      <CargasScreen />
    </RoleGuard>
  );
}