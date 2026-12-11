import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { C } from '../theme';

type Props = { visible: boolean; initial?: { hex?: string; name?: string }; onClose: () => void; onSave: (hex: string, name: string) => void };

const QUICK = ['#f2efe6', '#d9cfbf', '#9fae9a', '#5f6f52', '#2f4a3e', '#93a7b5', '#2b3a55', '#5a4a6b', '#a5644a', '#3a3a3c'];

/** Lets a customer type the exact paint they want, e.g. a hex code plus the paint brand and number as its name. */
export function CustomColorSheet({ visible, initial, onClose, onSave }: Props) {
  const [hex, setHex] = useState(initial?.hex ?? '#8a9a7b');
  const [name, setName] = useState(initial?.name ?? '');
  useEffect(() => {
    if (visible) {
      setHex(initial?.hex ?? '#8a9a7b');
      setName(initial?.name ?? '');
    }
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const clean = (hex.startsWith('#') ? hex : '#' + hex).slice(0, 7);
  const valid = /^#[0-9a-f]{6}$/i.test(clean);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.back}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close" />
        <View style={styles.card}>
          <Text style={styles.h}>Custom cabinet color</Text>
          <Text style={styles.p}>Enter the color code from a paint fan deck or a paint brand's site, and the paint name so your contractor can order it.</Text>
          <View style={styles.row}>
            <View style={[styles.preview, { backgroundColor: valid ? clean : C.chip }]} />
            <TextInput value={hex} onChangeText={setHex} autoCapitalize="none" autoCorrect={false} placeholder="#8A9A7B" style={[styles.input, { flex: 1 }]} accessibilityLabel="Color code" />
          </View>
          <View style={styles.quick}>
            {QUICK.map((q) => (
              <Pressable key={q} onPress={() => setHex(q)} style={[styles.q, { backgroundColor: q }]} accessibilityLabel={q} />
            ))}
          </View>
          <TextInput value={name} onChangeText={setName} placeholder="Paint name, e.g. brand and number" style={styles.input} accessibilityLabel="Paint name" />
          <View style={styles.btns}>
            <Pressable onPress={onClose} style={styles.btn} accessibilityRole="button">
              <Text style={styles.btnT}>Cancel</Text>
            </Pressable>
            <Pressable disabled={!valid} onPress={() => onSave(clean.toLowerCase(), name.trim() || 'Custom ' + clean.toUpperCase())} style={[styles.btn, styles.pri, !valid && { opacity: 0.4 }]} accessibilityRole="button">
              <Text style={[styles.btnT, { color: '#fff' }]}>Use this color</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  back: { flex: 1, backgroundColor: 'rgba(0,0,0,.35)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: C.bg, borderRadius: 20, padding: 18, gap: 10 },
  h: { fontSize: 20, fontWeight: '800', color: C.ink },
  p: { fontSize: 13, lineHeight: 18, color: C.mute },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  preview: { width: 46, height: 46, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,.2)' },
  input: { height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, fontSize: 16, color: C.ink },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  q: { width: 28, height: 28, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,.2)' },
  btns: { flexDirection: 'row', gap: 10, marginTop: 4 },
  btn: { flex: 1, height: 46, borderRadius: 12, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  pri: { backgroundColor: C.ink, borderColor: C.ink },
  btnT: { fontSize: 15, fontWeight: '800', color: C.ink },
});
