import { useState } from 'react'
import * as ImagePicker from 'expo-image-picker'
import * as Crypto from 'expo-crypto'
import * as Location from 'expo-location'
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native'
import { supabase } from '../lib/supabase'

interface FreightDeliveryEvidenceModalProps {
  freightLoadId: string
  driverId: string
  onClose: () => void
  onSuccess: () => void
}

const MAX_FILE_SIZE = 8 * 1024 * 1024
const COLORS = {
  primary: '#218B4A',
  text: '#16231C',
  muted: '#78877D',
  line: '#E8ECE6',
  background: '#F3F6F2',
  white: '#FFFEFC',
  danger: '#B42318',
}

type EvidenceAsset = ImagePicker.ImagePickerAsset

async function captureImageFromCamera(): Promise<EvidenceAsset | null> {
  const permission = await ImagePicker.requestCameraPermissionsAsync()
  if (!permission.granted) throw new Error('Autoriza a câmara para registar a prova da entrega.')
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.75,
    allowsEditing: false,
  })
  return result.canceled ? null : result.assets[0] ?? null
}

async function selectSignatureImage(): Promise<EvidenceAsset | null> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) throw new Error('Autoriza o acesso às imagens para anexar a assinatura.')
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.75,
    allowsEditing: false,
  })
  return result.canceled ? null : result.assets[0] ?? null
}

function mimeTypeFor(asset: EvidenceAsset) {
  const mimeType = asset.mimeType || 'image/jpeg'
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
    throw new Error('Utiliza uma imagem JPEG, PNG ou WebP.')
  }
  return mimeType
}

async function uploadAsset(
  freightLoadId: string,
  driverId: string,
  asset: EvidenceAsset,
  kind: 'delivery-photo' | 'recipient-signature',
) {
  const mimeType = mimeTypeFor(asset)
  const response = await fetch(asset.uri)
  if (!response.ok) throw new Error('Não foi possível ler a imagem seleccionada.')
  const blob = await response.blob()
  if (blob.size > MAX_FILE_SIZE) throw new Error('Cada imagem deve ter no máximo 8 MB.')

  const extension = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
  const path = `${freightLoadId}/${driverId}/${Crypto.randomUUID()}-${kind}.${extension}`
  const { error } = await supabase.storage
    .from('freight-delivery-evidence')
    .upload(path, blob, { contentType: mimeType, upsert: false })
  if (error) throw error
  return path
}

export function FreightDeliveryEvidenceModal({
  freightLoadId,
  driverId,
  onClose,
  onSuccess,
}: FreightDeliveryEvidenceModalProps) {
  const [recipientName, setRecipientName] = useState('')
  const [photo, setPhoto] = useState<EvidenceAsset | null>(null)
  const [signature, setSignature] = useState<EvidenceAsset | null>(null)
  const [busy, setBusy] = useState(false)

  const handleSubmit = async () => {
    if (busy) return
    if (recipientName.trim().length < 2 || recipientName.trim().length > 160) {
      Alert.alert('Destinatário obrigatório', 'Indica o nome de quem recebeu os produtos.')
      return
    }
    if (!photo || !signature) {
      Alert.alert('Prova incompleta', 'Anexa a fotografia dos produtos e a assinatura do destinatário.')
      return
    }

    setBusy(true)
    const uploadedPaths: string[] = []
    let evidenceRecorded = false
    try {
      const permission = await Location.requestForegroundPermissionsAsync()
      if (!permission.granted) throw new Error('Autoriza a localização GPS para comprovar o local da entrega.')
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High })

      const photoPath = await uploadAsset(freightLoadId, driverId, photo, 'delivery-photo')
      uploadedPaths.push(photoPath)
      const signaturePath = await uploadAsset(freightLoadId, driverId, signature, 'recipient-signature')
      uploadedPaths.push(signaturePath)

      const { data, error } = await supabase.rpc('submit_freight_delivery_evidence', {
        p_freight_load_id: freightLoadId,
        p_recipient_name: recipientName.trim(),
        p_photo_path: photoPath,
        p_signature_path: signaturePath,
        p_latitude: position.coords.latitude,
        p_longitude: position.coords.longitude,
        p_accuracy_m: Number.isFinite(position.coords.accuracy) ? position.coords.accuracy : null,
      })
      if (error) throw error
      if (!data) throw new Error('O servidor não confirmou o registo da prova.')
      evidenceRecorded = true
      onSuccess()
    } catch (error) {
      if (!evidenceRecorded && uploadedPaths.length) {
        await supabase.storage.from('freight-delivery-evidence').remove(uploadedPaths)
      }
      Alert.alert('Não foi possível concluir a entrega', error instanceof Error ? error.message : 'Tenta novamente.')
    } finally {
      setBusy(false)
    }
  }

  const capturePhoto = async () => {
    try {
      const asset = await captureImageFromCamera()
      if (asset) setPhoto(asset)
    } catch (error) {
      Alert.alert('Câmara indisponível', error instanceof Error ? error.message : 'Não foi possível abrir a câmara.')
    }
  }

  const captureSignature = async () => {
    try {
      const asset = await selectSignatureImage()
      if (asset) setSignature(asset)
    } catch (error) {
      Alert.alert('Imagem indisponível', error instanceof Error ? error.message : 'Não foi possível seleccionar a assinatura.')
    }
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={() => !busy && onClose()}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.62)' }}>
        <View style={{ maxHeight: '92%', borderTopLeftRadius: 22, borderTopRightRadius: 22, backgroundColor: COLORS.white, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 28 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: COLORS.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1 }}>CONFIRMAÇÃO DE ENTREGA</Text>
                <Text style={{ marginTop: 5, color: COLORS.text, fontSize: 20, fontWeight: '900' }}>Registar prova de entrega</Text>
              </View>
              <TouchableOpacity disabled={busy} onPress={onClose} accessibilityRole="button" accessibilityLabel="Fechar">
                <Text style={{ color: COLORS.muted, fontSize: 28 }}>×</Text>
              </TouchableOpacity>
            </View>

            <Text style={{ color: COLORS.muted, fontSize: 12, lineHeight: 18 }}>
              A entrega só será concluída depois de registar o destinatário, a fotografia dos produtos, a assinatura e a localização GPS.
            </Text>

            <View style={{ gap: 7 }}>
              <Text style={{ color: COLORS.text, fontSize: 12, fontWeight: '800' }}>Nome do destinatário *</Text>
              <TextInput
                value={recipientName}
                onChangeText={setRecipientName}
                editable={!busy}
                maxLength={160}
                placeholder="Nome de quem recebeu os produtos"
                placeholderTextColor={COLORS.muted}
                style={{ minHeight: 46, borderWidth: 1, borderColor: COLORS.line, borderRadius: 10, paddingHorizontal: 12, color: COLORS.text }}
              />
            </View>

            <View style={{ gap: 8 }}>
              <Text style={{ color: COLORS.text, fontSize: 12, fontWeight: '800' }}>Fotografia dos produtos entregues *</Text>
              {photo && <Image source={{ uri: photo.uri }} style={{ width: '100%', height: 150, borderRadius: 10 }} resizeMode="cover" />}
              <TouchableOpacity disabled={busy} onPress={() => void capturePhoto()} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: COLORS.primary, padding: 10 }}>
                <Text style={{ color: COLORS.primary, fontWeight: '800' }}>{photo ? 'Substituir fotografia' : 'Abrir câmara e fotografar produtos'}</Text>
              </TouchableOpacity>
            </View>

            <View style={{ gap: 8 }}>
              <Text style={{ color: COLORS.text, fontSize: 12, fontWeight: '800' }}>Assinatura do destinatário *</Text>
              {signature && <Image source={{ uri: signature.uri }} style={{ width: '100%', height: 120, borderRadius: 10, backgroundColor: COLORS.background }} resizeMode="contain" />}
              <TouchableOpacity disabled={busy} onPress={() => void captureSignature()} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', borderRadius: 10, borderWidth: 1, borderColor: COLORS.primary, padding: 10 }}>
                <Text style={{ color: COLORS.primary, fontWeight: '800' }}>{signature ? 'Substituir assinatura' : 'Seleccionar imagem da assinatura'}</Text>
              </TouchableOpacity>
              <Text style={{ color: COLORS.muted, fontSize: 10 }}>A assinatura deve corresponder ao documento de recepção assinado pelo destinatário.</Text>
            </View>

            <View style={{ borderRadius: 10, backgroundColor: COLORS.background, padding: 12 }}>
              <Text style={{ color: COLORS.text, fontSize: 11, lineHeight: 17 }}>
                <Text style={{ fontWeight: '900' }}>GPS obrigatório. </Text>
                A localização precisa será capturada no momento do registo. Sem coordenadas válidas, a entrega não será concluída.
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 9 }}>
              <TouchableOpacity disabled={busy} onPress={onClose} style={{ flex: 1, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: COLORS.line }}>
                <Text style={{ color: COLORS.text, fontWeight: '800' }}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity disabled={busy} onPress={() => void handleSubmit()} style={{ flex: 1.4, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: COLORS.primary, opacity: busy ? 0.65 : 1 }}>
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={{ color: '#FFFFFF', fontWeight: '900', textAlign: 'center' }}>Guardar prova e concluir</Text>}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  )
}
