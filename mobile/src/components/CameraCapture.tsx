import { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { SafeAreaView } from 'react-native-safe-area-context';
import { C, GLYPH } from '../theme';
import { Glyph } from './Glyph';

type Props = { visible: boolean; onClose: () => void; onPhoto: (dataUrl: string) => void };

/** Native full-screen camera. The shot is handed to the engine, which repaints its surfaces. */
export function CameraCapture({ visible, onClose, onPhoto }: Props) {
  const [perm, ask] = useCameraPermissions();
  const cam = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const shoot = async () => {
    if (!cam.current || busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const pic = await cam.current.takePictureAsync({ base64: true, quality: 0.6, exif: false });
      if (pic?.base64) onPhoto('data:image/jpeg;base64,' + pic.base64);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose} onShow={() => setReady(false)}>
      <View style={styles.wrap}>
        {perm?.granted ? (
          <CameraView ref={cam} style={StyleSheet.absoluteFill} facing="back" onCameraReady={() => setReady(true)} />
        ) : (
          <View style={styles.ask}>
            <Text style={styles.askH}>Camera access</Text>
            <Text style={styles.askP}>Remodel Studio uses the camera to photograph your room, then lays new floors, counters and walls over it.</Text>
            <Pressable style={styles.askB} onPress={() => (perm && !perm.canAskAgain ? Linking.openSettings() : ask())} accessibilityRole="button">
              <Text style={styles.askBT}>{perm && !perm.canAskAgain ? 'Allow in Settings' : 'Allow camera'}</Text>
            </Pressable>
          </View>
        )}
        <SafeAreaView style={styles.ui} edges={['top', 'bottom']} pointerEvents="box-none">
          <View style={styles.top}>
            <Pressable onPress={onClose} style={styles.round} accessibilityLabel="Close camera" hitSlop={8}>
              <Glyph xml={GLYPH.close} color="#fff" size={18} />
            </Pressable>
            <Text style={styles.tip}>Frame the floor, counter or wall</Text>
          </View>
          {perm?.granted ? (
            <View style={styles.bottom}>
              <Pressable onPress={shoot} disabled={!ready || busy} style={styles.shutter} accessibilityLabel="Take photo" accessibilityRole="button">
                {busy ? <ActivityIndicator color={C.ink} /> : <View style={styles.shutterIn} />}
              </Pressable>
            </View>
          ) : null}
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: '#000' },
  ui: { ...StyleSheet.absoluteFill, justifyContent: 'space-between' },
  top: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,.45)', alignItems: 'center', justifyContent: 'center' },
  tip: { color: '#fff', fontWeight: '700', fontSize: 14, backgroundColor: 'rgba(0,0,0,.45)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, overflow: 'hidden' },
  bottom: { alignItems: 'center', paddingBottom: 24 },
  shutter: { width: 78, height: 78, borderRadius: 39, borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  shutterIn: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  ask: { flex: 1, justifyContent: 'center', padding: 32, gap: 14 },
  askH: { color: '#fff', fontSize: 24, fontWeight: '800' },
  askP: { color: '#c9c9c9', fontSize: 16, lineHeight: 22 },
  askB: { backgroundColor: '#fff', height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  askBT: { color: C.ink, fontSize: 16, fontWeight: '800' },
});
