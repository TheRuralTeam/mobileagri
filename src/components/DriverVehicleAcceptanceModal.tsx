import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

export type DriverVehicleOption = {
  id: string;
  vehicle_type: string;
  make: string;
  model: string;
  plate_number: string;
  color: string;
  capacity_kg: number;
  is_active: boolean;
  verification_status: 'pending_review' | 'approved' | 'rejected' | string;
  brakes_ok: boolean;
  tires_ok: boolean;
  lights_ok: boolean;
  body_condition: 'good' | 'fair' | 'needs_attention' | string;
  maintenance_valid_until: string | null;
  inspection_valid_until: string | null;
  insurance_valid_until: string | null;
};

type Props = {
  visible: boolean;
  loadWeightKg: number;
  activeCommitments: number;
  licenseReady: boolean;
  vehicles: DriverVehicleOption[];
  selectedVehicleId: string;
  commitmentAccepted: boolean;
  submitting: boolean;
  onSelectVehicle: (id: string) => void;
  onCommitmentChange: (accepted: boolean) => void;
  onConfirm: () => void;
  onOpenWeb: () => void;
  onClose: () => void;
};

const COLORS = {
  primary: '#218B4A',
  ink: '#16231C',
  muted: '#78877D',
  line: '#E8ECE6',
  background: '#F3F6F2',
  white: '#FFFEFC',
  warning: '#8A5A12',
  warningBg: '#FFF4DF',
  danger: '#A63828',
  dangerBg: '#FBEAE6',
};

export function databaseToday() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'UTC',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getVehicleIssue(vehicle: DriverVehicleOption, loadWeightKg: number, today: string) {
  if (!vehicle.is_active) return 'Veículo inactivo';
  if (vehicle.verification_status === 'rejected') return 'Registo do veículo rejeitado';
  if (!Number.isFinite(Number(vehicle.capacity_kg)) || Number(vehicle.capacity_kg) <= 0) return 'Capacidade inválida';
  if (Number(vehicle.capacity_kg) < loadWeightKg) return 'Capacidade inferior ao peso da carga';
  if (!vehicle.brakes_ok || !vehicle.tires_ok || !vehicle.lights_ok || vehicle.body_condition === 'needs_attention') {
    return 'Requer revisão de segurança';
  }
  if (!vehicle.maintenance_valid_until || vehicle.maintenance_valid_until < today) return 'Manutenção fora da validade';
  if (!vehicle.inspection_valid_until || vehicle.inspection_valid_until < today) return 'Inspecção fora da validade';
  if (!vehicle.insurance_valid_until || vehicle.insurance_valid_until < today) return 'Seguro fora da validade';
  return null;
}

export default function DriverVehicleAcceptanceModal({
  visible,
  loadWeightKg,
  activeCommitments,
  licenseReady,
  vehicles,
  selectedVehicleId,
  commitmentAccepted,
  submitting,
  onSelectVehicle,
  onCommitmentChange,
  onConfirm,
  onOpenWeb,
  onClose,
}: Props) {
  const today = useMemo(() => databaseToday(), []);
  const hasEligibleVehicle = vehicles.some((vehicle) => !getVehicleIssue(vehicle, loadWeightKg, today));
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? null;
  const selectedIssue = selectedVehicle ? getVehicleIssue(selectedVehicle, loadWeightKg, today) : 'Seleccione um veículo';
  const canConfirm = licenseReady && Boolean(selectedVehicle) && !selectedIssue && commitmentAccepted && !submitting;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={styles.eyebrow}>ACEITAÇÃO RESPONSÁVEL</Text>
              <Text style={styles.title}>Escolha o veículo</Text>
              <Text style={styles.subtitle}>
                Carga de {new Intl.NumberFormat('pt-AO').format(loadWeightKg)} kg. O servidor confirma a validade dos documentos e as condições de segurança.
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={onClose} style={styles.close}>
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          {(!licenseReady || vehicles.length === 0 || !hasEligibleVehicle) && (
            <Pressable accessibilityRole="link" onPress={onOpenWeb} style={styles.webProfileButton}>
              <Text style={styles.webProfileButtonText}>Completar perfil na versão web</Text>
            </Pressable>
          )}

          {!licenseReady && (
            <View style={[styles.notice, styles.noticeDanger]}>
              <Text style={styles.noticeTitle}>Carta de condução por validar</Text>
              <Text style={styles.noticeText}>
                Registe ou actualize os dados da carta de condução no seu perfil AgriLink antes de aceitar cargas.
              </Text>
            </View>
          )}

          {activeCommitments > 0 && (
            <View style={[styles.notice, styles.noticeWarning]}>
              <Text style={styles.noticeTitle}>{activeCommitments} {activeCommitments === 1 ? 'entrega activa' : 'entregas activas'}</Text>
              <Text style={styles.noticeText}>
                Pode aceitar várias cargas, mas assume o compromisso de concluir todas as entregas aceites e manter o veículo em condições seguras.
              </Text>
            </View>
          )}

          <ScrollView style={styles.vehicleList} contentContainerStyle={styles.vehicleListContent}>
            {vehicles.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyTitle}>Nenhum veículo activo</Text>
                <Text style={styles.emptyText}>Registe um veículo com matrícula, capacidade, manutenção, inspecção e seguro válidos no seu perfil AgriLink.</Text>
              </View>
            ) : vehicles.map((vehicle) => {
              const issue = getVehicleIssue(vehicle, loadWeightKg, today);
              const selected = vehicle.id === selectedVehicleId;
              return (
                <Pressable
                  key={vehicle.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected, disabled: Boolean(issue) }}
                  disabled={Boolean(issue)}
                  onPress={() => onSelectVehicle(vehicle.id)}
                  style={[styles.vehicleCard, selected && styles.vehicleCardSelected, Boolean(issue) && styles.vehicleCardDisabled]}
                >
                  <View style={styles.vehicleTop}>
                    <View style={styles.radioOuter}>{selected && <View style={styles.radioInner} />}</View>
                    <View style={styles.vehicleCopy}>
                      <Text style={styles.vehicleName}>{vehicle.vehicle_type} · {vehicle.make} {vehicle.model}</Text>
                      <Text style={styles.vehicleMeta}>{vehicle.plate_number} · {vehicle.color} · {new Intl.NumberFormat('pt-AO').format(Number(vehicle.capacity_kg))} kg</Text>
                    </View>
                    <Text style={[styles.vehicleStatus, issue ? styles.vehicleStatusBad : styles.vehicleStatusGood]}>
                      {issue ? 'Indisponível' : vehicle.verification_status === 'pending_review' ? 'Em análise' : 'Apto'}
                    </Text>
                  </View>
                  {issue ? <Text style={styles.vehicleIssue}>{issue}</Text> : null}
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: commitmentAccepted }}
            onPress={() => onCommitmentChange(!commitmentAccepted)}
            style={styles.commitmentRow}
          >
            <View style={[styles.checkbox, commitmentAccepted && styles.checkboxChecked]}>
              {commitmentAccepted ? <Text style={styles.checkboxTick}>✓</Text> : null}
            </View>
            <Text style={styles.commitmentText}>
              Confirmo que tenho disponibilidade para cumprir esta carga e todas as outras que aceitei, com o veículo em condições de segurança e documentação válida.
            </Text>
          </Pressable>

          <View style={styles.footer}>
            <Pressable onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              disabled={!canConfirm}
              onPress={onConfirm}
              style={[styles.confirmButton, !canConfirm && styles.confirmButtonDisabled]}
            >
              <Text style={styles.confirmText}>{submitting ? 'A aceitar…' : 'Confirmar e aceitar'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(10, 20, 14, 0.55)' },
  sheet: { maxHeight: '92%', backgroundColor: COLORS.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 24 },
  handle: { alignSelf: 'center', width: 42, height: 4, borderRadius: 4, backgroundColor: '#D7DED6', marginBottom: 16 },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 14 },
  headerCopy: { flex: 1 },
  eyebrow: { color: COLORS.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  title: { color: COLORS.ink, fontSize: 20, fontWeight: '900', marginTop: 3 },
  subtitle: { color: COLORS.muted, fontSize: 11, lineHeight: 16, marginTop: 5 },
  close: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: COLORS.muted, fontSize: 23, lineHeight: 25 },
  webProfileButton: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 11, borderRadius: 9, backgroundColor: '#EAF4EC', marginBottom: 10 },
  webProfileButtonText: { color: COLORS.primary, fontSize: 10.5, fontWeight: '900' },
  notice: { padding: 11, borderRadius: 12, marginBottom: 10 },
  noticeDanger: { backgroundColor: COLORS.dangerBg },
  noticeWarning: { backgroundColor: COLORS.warningBg },
  noticeTitle: { color: COLORS.ink, fontSize: 11, fontWeight: '900' },
  noticeText: { color: COLORS.muted, fontSize: 10.5, lineHeight: 15, marginTop: 3 },
  vehicleList: { flexGrow: 0, maxHeight: 260 },
  vehicleListContent: { gap: 8, paddingBottom: 8 },
  vehicleCard: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 13, padding: 11, backgroundColor: COLORS.white },
  vehicleCardSelected: { borderColor: COLORS.primary, backgroundColor: '#F0F8F1' },
  vehicleCardDisabled: { opacity: 0.62 },
  vehicleTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  radioOuter: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  radioInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: COLORS.primary },
  vehicleCopy: { flex: 1 },
  vehicleName: { color: COLORS.ink, fontSize: 11.5, fontWeight: '800' },
  vehicleMeta: { color: COLORS.muted, fontSize: 9.5, marginTop: 3 },
  vehicleStatus: { fontSize: 8.5, fontWeight: '900', textTransform: 'uppercase' },
  vehicleStatusGood: { color: COLORS.primary },
  vehicleStatusBad: { color: COLORS.danger },
  vehicleIssue: { color: COLORS.danger, fontSize: 9.5, marginTop: 7, marginLeft: 27 },
  empty: { padding: 18, borderRadius: 12, backgroundColor: COLORS.background, alignItems: 'center' },
  emptyTitle: { color: COLORS.ink, fontSize: 12, fontWeight: '900' },
  emptyText: { color: COLORS.muted, fontSize: 10.5, lineHeight: 15, textAlign: 'center', marginTop: 5 },
  commitmentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9, paddingVertical: 13 },
  checkbox: { width: 19, height: 19, borderRadius: 5, borderWidth: 1.5, borderColor: '#AAB5AA', alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  checkboxChecked: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  checkboxTick: { color: COLORS.white, fontSize: 13, fontWeight: '900', lineHeight: 15 },
  commitmentText: { flex: 1, color: COLORS.ink, fontSize: 10.5, lineHeight: 15 },
  footer: { flexDirection: 'row', gap: 9, paddingTop: 8, borderTopWidth: 1, borderTopColor: COLORS.line },
  cancelButton: { flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.background },
  cancelText: { color: COLORS.ink, fontSize: 11, fontWeight: '800' },
  confirmButton: { flex: 1.4, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary },
  confirmButtonDisabled: { opacity: 0.45 },
  confirmText: { color: COLORS.white, fontSize: 11, fontWeight: '900' },
});
