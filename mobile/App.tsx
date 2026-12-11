import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Engine, type EngineHandle, type EngineMsg, type EngineState, type Quote } from './src/engine/Engine';
import { Dock } from './src/components/Dock';
import { EstimateSheet } from './src/components/EstimateSheet';
import { CameraCapture } from './src/components/CameraCapture';
import { CustomColorSheet } from './src/components/CustomColorSheet';
import { Glyph } from './src/components/Glyph';
import { C, GLYPH, WEB_URL } from './src/theme';
import type { RoomId } from './src/catalog/types';
import { CATALOG } from './src/catalog/catalog.generated';
import { savePicture } from './src/lib/savePicture';

const ROOMS: { id: RoomId | null; name: string }[] = [
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'bath', name: 'Bathroom' },
  { id: null, name: 'Wardrobe' },
  { id: null, name: 'Garage' },
  { id: null, name: 'Flooring' },
];

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Studio />
    </SafeAreaProvider>
  );
}

function useToast() {
  const [text, setText] = useState('');
  const fade = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback(
    (t: string) => {
      setText(t);
      clearTimeout(timer.current);
      Animated.timing(fade, { toValue: 1, duration: 160, useNativeDriver: true }).start();
      timer.current = setTimeout(() => Animated.timing(fade, { toValue: 0, duration: 250, useNativeDriver: true }).start(), 2800);
    },
    [fade],
  );
  const node = (
    <Animated.View pointerEvents="none" style={[styles.toast, { opacity: fade }]}>
      <Text style={styles.toastT}>{text}</Text>
    </Animated.View>
  );
  return [show, node] as const;
}

function Studio() {
  const engine = useRef<EngineHandle>(null);
  const [es, setEs] = useState<EngineState | null>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [sheet, setSheet] = useState(false);
  const [camera, setCamera] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, toastNode] = useToast();
  const send = (fn: string, ...args: unknown[]) => engine.current?.send(fn, ...args);

  const onMessage = useCallback(
    (m: EngineMsg) => {
      if (m.t === 'ready' || m.t === 'state') {
        const { t: _t, ...rest } = m;
        setEs(rest);
      } else if (m.t === 'quote') setQuote(m);
      else if (m.t === 'toast') toast(m.text);
      else if (m.t === 'picture') {
        savePicture(m.data)
          .then((r) => {
            if (r === 'saved') {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              toast('Saved to Photos in high resolution.');
            } else if (r === 'failed') toast('The picture could not be saved on this phone.');
          })
          .catch(() => toast('The picture could not be saved on this phone.'))
          .finally(() => setSaving(false));
      }
      else if (m.t === 'liveFail') {
        // Live video inside the app is not available on this phone, so fall back to the native camera.
        setCamera(true);
      } else if (m.t === 'error') console.warn('engine:', m.text);
    },
    [toast],
  );

  // Refresh the estimate whenever it is open and the design changes.
  useEffect(() => {
    if (sheet) send('quote');
  }, [sheet, es?.units, es?.room]); // eslint-disable-line react-hooks/exhaustive-deps

  const room = es?.room ?? 'kitchen';
  const partId = es?.cur[room] ?? '';

  // Optimistic local update so the dock feels instant; the engine confirms with a state message.
  const patchSel = (key: string, value: string) =>
    setEs((s) => (s ? { ...s, sel: { ...s.sel, [s.room]: { ...s.sel[s.room], [key]: value } } } : s));

  const pickPhoto = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.6 });
    const a = r.canceled ? null : r.assets[0];
    if (a?.base64) send('photo', 'data:image/jpeg;base64,' + a.base64);
  };

  const openAR = () => {
    if (!es) return;
    // AR Quick Look only runs from Safari, so hand the current design to the web demo there.
    const d = encodeURIComponent(JSON.stringify({ room: es.room, sel: es.sel }));
    Linking.openURL(`${WEB_URL}#d=${d}`);
  };

  const photoMode = es?.mode === 'photo';

  const takePicture = () => {
    if (saving) return;
    setSaving(true);
    toast('Rendering a high-resolution picture…');
    send('picture');
  };

  return (
    <SafeAreaView style={styles.app} edges={['top']}>
      {full ? null : (
      <>
      <View style={styles.header}>
        <View style={styles.brand}>
          <Glyph xml={GLYPH.brand} size={30} />
          <Text style={styles.brandT}>Remodel Studio</Text>
        </View>
        <HeaderBtn xml={GLYPH.measure} label="Measure" on={es?.measureOn} onPress={() => send('measure')} />
        <HeaderBtn xml={GLYPH.open} label={es?.anyOpen ? 'Close all' : 'Open all'} on={es?.anyOpen} onPress={() => send('openAll')} />
        <HeaderBtn
          xml={GLYPH.quote}
          label="Estimate"
          primary
          onPress={() => {
            setQuote(null);
            send('quote');
            setSheet(true);
          }}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsBar} contentContainerStyle={styles.tabs}>
        {ROOMS.map((r) => {
          const on = r.id === room;
          return (
            <Pressable
              key={r.name}
              onPress={() => {
                if (!r.id) return toast(`${r.name} is next on the roadmap, built on the same engine.`);
                Haptics.selectionAsync();
                send('room', r.id);
              }}
              style={[styles.tab, on && styles.tabOn]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on, disabled: !r.id }}
            >
              <Text style={[styles.tabT, on && styles.tabTOn, !r.id && styles.tabSoon]}>{r.name}</Text>
              {!r.id ? <Text style={styles.next}>Next</Text> : null}
            </Pressable>
          );
        })}
      </ScrollView>
      </>
      )}

      <View style={styles.stage}>
        <Engine ref={engine} onMessage={onMessage} />

        <View style={styles.seg}>
          {(['3d', 'photo'] as const).map((m) => {
            const on = (es?.mode ?? '3d') === m;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  Haptics.selectionAsync();
                  send('mode', m);
                }}
                style={[styles.segB, on && styles.segOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.segT, on && styles.segTOn]}>{m === '3d' ? '3D design' : 'Camera'}</Text>
              </Pressable>
            );
          })}
        </View>

        {!photoMode ? (
          <>
            <View style={styles.sideCol}>
              <Pressable onPress={() => send('reset')} style={styles.sideB} accessibilityLabel="Reset view">
                <Glyph xml={GLYPH.reset} />
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  send('night');
                }}
                style={[styles.sideB, es?.night && styles.sideOn]}
                accessibilityLabel={es?.night ? 'Switch to daylight' : 'Switch to evening'}
              >
                <Glyph xml={es?.night ? GLYPH.sun : GLYPH.moon} color={es?.night ? '#fff' : C.ink} />
              </Pressable>
              <Pressable onPress={takePicture} style={styles.sideB} accessibilityLabel="Save a high-resolution picture">
                {saving ? <ActivityIndicator color={C.ink} /> : <Glyph xml={GLYPH.pic} />}
              </Pressable>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync();
                  setFull((f) => !f);
                }}
                style={[styles.sideB, full && styles.sideOn]}
                accessibilityLabel={full ? 'Exit full screen' : 'Full screen'}
              >
                <Glyph xml={full ? GLYPH.shrink : GLYPH.expand} color={full ? '#fff' : C.ink} />
              </Pressable>
            </View>
            <Pressable onPress={openAR} style={styles.arb} accessibilityRole="button">
              <Glyph xml={GLYPH.ar} color="#fff" size={18} />
              <Text style={styles.arbT}>View in your room</Text>
            </Pressable>
          </>
        ) : null}

        {photoMode && !es?.hasPhoto ? (
          <View style={styles.empty}>
            <View style={styles.box}>
              <Text style={styles.boxH}>Paint your own room</Text>
              <Text style={styles.boxP}>Take a photo, drag the four corners onto the floor, counter or wall, then swipe finishes.</Text>
              <BigBtn xml={GLYPH.camera} label="Take a photo" primary onPress={() => setCamera(true)} />
              <View style={{ flexDirection: 'row', gap: 6 }}>
                <BigBtn xml={GLYPH.live} label="Live" onPress={() => send('live')} flex />
                <BigBtn xml={GLYPH.photos} label="Photos" onPress={pickPhoto} flex />
                <BigBtn xml={GLYPH.room} label="Sample" onPress={() => send('sample')} flex />
              </View>
            </View>
          </View>
        ) : null}

        {photoMode && es?.hasPhoto ? (
          <View style={styles.ptools}>
            {es.live ? <ToolBtn label="Capture" primary onPress={() => send('capture')} /> : <ToolBtn label="New photo" onPress={() => setCamera(true)} />}
            <Pressable
              onPressIn={() => send('before', true)}
              onPressOut={() => send('before', false)}
              style={[styles.tool, es.before && styles.toolOn]}
              accessibilityRole="button"
              accessibilityLabel="Hold to see the room before"
            >
              <Text style={[styles.toolT, es.before && { color: C.bg }]}>Before</Text>
            </Pressable>
            <ToolBtn label="Corners" onPress={() => send('area')} />
            <ToolBtn label="−" onPress={() => send('size', 1 / 1.2)} square />
            <ToolBtn label="+" onPress={() => send('size', 1.2)} square />
            <ToolBtn label="Save" onPress={takePicture} />
          </View>
        ) : null}

        {!es ? (
          <View style={styles.loading}>
            <ActivityIndicator color={C.mute} />
            <Text style={styles.loadingT}>Building the 3D room…</Text>
          </View>
        ) : null}
        {toastNode}
      </View>

      {full ? null : es ? (
        <Dock
          room={room}
          sel={es.sel[room]}
          partId={partId}
          onPart={(id) => {
            setEs((s) => (s ? { ...s, cur: { ...s.cur, [s.room]: id } } : s));
            send('part', id);
          }}
          onChoose={(id) => {
            patchSel(partId, id);
            send('choose', id);
          }}
          onCustom={() => setCustomOpen(true)}
          onColor={(id) => {
            const ck = CATALOG[room].find((p) => p.id === partId)?.ck;
            if (ck) patchSel(ck, id);
            send('color', id);
          }}
        />
      ) : full ? null : (
        <View style={{ height: 230 }} />
      )}

      <EstimateSheet
        quote={quote}
        visible={sheet}
        units={es?.units ?? 'ft'}
        onUnits={(u) => send('units', u)}
        onClose={() => setSheet(false)}
      />
      <CustomColorSheet
        visible={customOpen}
        initial={(() => {
          const ck = CATALOG[room].find((p) => p.id === partId)?.ck;
          return ck ? es?.sel[room]?.custom?.[ck] : undefined;
        })()}
        onClose={() => setCustomOpen(false)}
        onSave={(hex, name) => {
          setCustomOpen(false);
          send('custom', hex, name);
        }}
      />
      <CameraCapture
        visible={camera}
        onClose={() => setCamera(false)}
        onPhoto={(url) => {
          setCamera(false);
          send('photo', url);
        }}
      />
    </SafeAreaView>
  );
}

function HeaderBtn({ xml, label, on, primary, onPress }: { xml: string; label: string; on?: boolean; primary?: boolean; onPress: () => void }) {
  const dark = on || primary;
  return (
    <Pressable onPress={onPress} style={[styles.hb, dark && styles.hbOn]} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }}>
      <Glyph xml={xml} color={dark ? C.bg : C.ink} size={18} />
      {primary ? <Text style={styles.hbT}>{label}</Text> : null}
    </Pressable>
  );
}

function BigBtn({ xml, label, primary, flex, onPress }: { xml: string; label: string; primary?: boolean; flex?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.big, primary && styles.bigPri, flex && { flex: 1 }]} accessibilityRole="button">
      <Glyph xml={xml} color={primary ? C.bg : C.ink} size={18} />
      <Text style={[styles.bigT, primary && { color: C.bg }]}>{label}</Text>
    </Pressable>
  );
}

function ToolBtn({ label, primary, square, onPress }: { label: string; primary?: boolean; square?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[styles.tool, primary && styles.toolOn, square && styles.toolSq]} accessibilityRole="button">
      <Text style={[styles.toolT, primary && { color: C.bg }, square && { fontSize: 20 }]}>{label}</Text>
    </Pressable>
  );
}

const glass = { backgroundColor: 'rgba(255,255,255,.92)', borderWidth: StyleSheet.hairlineWidth, borderColor: C.line };

const styles = StyleSheet.create({
  app: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 6 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8, marginRight: 'auto' },
  brandT: { fontSize: 18, fontWeight: '800', color: C.ink, letterSpacing: -0.4 },
  hb: { height: 38, minWidth: 42, paddingHorizontal: 11, borderRadius: 12, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  hbOn: { backgroundColor: C.ink, borderColor: C.ink },
  hbT: { color: C.bg, fontWeight: '700', fontSize: 14 },
  tabsBar: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  tabs: { flexDirection: 'row', gap: 2, paddingHorizontal: 12, paddingBottom: 8 },
  tab: { height: 36, paddingHorizontal: 12, borderRadius: 18, flexDirection: 'row', alignItems: 'center', gap: 4 },
  tabOn: { backgroundColor: C.ink },
  tabT: { fontSize: 15, fontWeight: '700', color: C.mute },
  tabTOn: { color: C.bg },
  tabSoon: { fontSize: 13 },
  next: { fontSize: 9, fontWeight: '800', color: C.mute, backgroundColor: C.chip, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 5, overflow: 'hidden' },
  stage: { flex: 1, backgroundColor: C.stage, overflow: 'hidden' },
  seg: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', padding: 3, borderRadius: 14, ...glass },
  segB: { height: 36, paddingHorizontal: 12, borderRadius: 11, justifyContent: 'center' },
  segOn: { backgroundColor: C.ink },
  segT: { fontSize: 13, fontWeight: '700', color: C.mute },
  segTOn: { color: C.bg },
  sideCol: { position: 'absolute', top: 10, right: 10, gap: 8 },
  sideB: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', ...glass },
  sideOn: { backgroundColor: C.ink, borderColor: C.ink },
  arb: { position: 'absolute', right: 10, bottom: 12, height: 42, paddingHorizontal: 14, borderRadius: 21, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 7 },
  arbT: { color: '#fff', fontWeight: '800', fontSize: 14 },
  empty: { ...StyleSheet.absoluteFill, justifyContent: 'center', paddingHorizontal: 14, paddingTop: 54, paddingBottom: 8 },
  box: { backgroundColor: C.bg, borderRadius: 18, padding: 14, gap: 7, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  boxH: { fontSize: 18, fontWeight: '800', color: C.ink },
  boxP: { fontSize: 13, color: C.mute, lineHeight: 18, marginBottom: 2 },
  big: { height: 44, borderRadius: 14, borderWidth: 1, borderColor: C.line, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  bigPri: { backgroundColor: C.ink, borderColor: C.ink },
  bigT: { fontSize: 14, fontWeight: '800', color: C.ink },
  ptools: { position: 'absolute', left: 8, right: 8, bottom: 10, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  tool: { height: 40, paddingHorizontal: 11, borderRadius: 12, alignItems: 'center', justifyContent: 'center', ...glass },
  toolOn: { backgroundColor: C.ink, borderColor: C.ink },
  toolSq: { width: 40, paddingHorizontal: 0 },
  toolT: { fontWeight: '700', fontSize: 13, color: C.ink },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 10, backgroundColor: C.stage },
  loadingT: { color: C.mute, fontWeight: '600' },
  toast: { position: 'absolute', left: 16, right: 16, top: 60, alignItems: 'center' },
  toastT: { backgroundColor: 'rgba(17,18,20,.9)', color: '#fff', fontSize: 14, fontWeight: '600', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, overflow: 'hidden', textAlign: 'center' },
});
