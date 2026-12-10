import { useEffect, useMemo, useRef } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { SvgXml } from 'react-native-svg';
import { CATALOG, ICONS, THUMBS } from '../catalog/catalog.generated';
import type { Option, Part, RoomId } from '../catalog/types';
import { C } from '../theme';

const CARD = 92;
const GAP = 10;
const STEP = CARD + GAP;
const UNIT = { lf: 'lin ft', sqft: 'sq ft', ea: 'each' } as const;

type Props = {
  room: RoomId;
  sel: Record<string, string>;
  partId: string;
  onPart: (id: string) => void;
  onChoose: (id: string) => void;
  onColor: (id: string) => void;
};

export function priceLabel(p: Part, o: Option) {
  if (!o.price) return 'Included';
  const n = o.price % 1 ? o.price.toFixed(2) : o.price.toLocaleString('en-US');
  return `$${n} / ${UNIT[p.unit]}`;
}

function Swatch({ o, sel }: { o: Option; sel: Record<string, string> }) {
  if (o.icon && ICONS[o.icon]) {
    return (
      <View style={[styles.sw, styles.swIcon, o.hex ? { backgroundColor: C.chip } : null]}>
        <SvgXml xml={ICONS[o.icon]} width={52} height={52} color={o.hex && o.hex !== '#1c1c1d' ? o.hex : C.ink} />
      </View>
    );
  }
  // "Match the countertop" shows the chosen countertop slab.
  const tex = o.id === 'match' ? CATALOG.kitchen.find((p) => p.id === 'counter')?.opts.find((x) => x.id === sel.counter)?.tex : o.tex;
  if (tex && THUMBS[tex]) return <Image source={THUMBS[tex]} style={styles.sw} />;
  return <View style={[styles.sw, { backgroundColor: o.hex ?? C.chip }]} />;
}

export function Dock({ room, sel, partId, onPart, onChoose, onColor }: Props) {
  const { width } = useWindowDimensions();
  const parts = CATALOG[room];
  const part = parts.find((p) => p.id === partId) ?? parts[0];
  const value = sel[part.id];
  const index = Math.max(0, part.opts.findIndex((o) => o.id === value));
  const option = part.opts[index];
  const color = part.ck && part.colors ? part.colors.find((c) => c.id === sel[part.ck!]) ?? part.colors[0] : null;
  const list = useRef<FlatList<Option>>(null);
  const settled = useRef(index);
  const pad = (width - CARD) / 2;

  // Keep the selected card centred when the part, room or selection changes from elsewhere.
  useEffect(() => {
    settled.current = index;
    list.current?.scrollToOffset({ offset: index * STEP, animated: false });
  }, [room, part.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number, scroll: boolean) => {
    const o = part.opts[Math.max(0, Math.min(part.opts.length - 1, i))];
    if (scroll) list.current?.scrollToOffset({ offset: part.opts.indexOf(o) * STEP, animated: true });
    if (o.id === value) return;
    settled.current = part.opts.indexOf(o);
    Haptics.selectionAsync();
    onChoose(o.id);
  };

  const data = useMemo(() => part.opts, [part]);

  return (
    <View style={styles.dock}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {parts.map((p) => {
          const on = p.id === part.id;
          return (
            <Pressable
              key={p.id}
              onPress={() => {
                Haptics.selectionAsync();
                onPart(p.id);
              }}
              style={[styles.chip, on && styles.chipOn]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipT, on && styles.chipTOn]}>{p.name}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.info}>
        <Text style={styles.iName} numberOfLines={1}>
          {option?.name}
          {color ? ` · ${color.name}` : ''}
        </Text>
        <Text style={styles.iPrice}>{option ? priceLabel(part, option) : ''}</Text>
      </View>

      <FlatList
        ref={list}
        key={room + part.id}
        horizontal
        data={data}
        keyExtractor={(o) => o.id}
        showsHorizontalScrollIndicator={false}
        snapToInterval={STEP}
        decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: pad }}
        ItemSeparatorComponent={() => <View style={{ width: GAP }} />}
        getItemLayout={(_, i) => ({ length: STEP, offset: STEP * i, index: i })}
        initialScrollIndex={index}
        onMomentumScrollEnd={(e) => pick(Math.round(e.nativeEvent.contentOffset.x / STEP), false)}
        renderItem={({ item, index: i }) => {
          const on = item.id === value;
          return (
            <Pressable onPress={() => pick(i, true)} style={styles.card} accessibilityRole="button" accessibilityLabel={item.name} accessibilityState={{ selected: on }}>
              <View style={[styles.swWrap, on && styles.swOn]}>
                <Swatch o={item} sel={sel} />
              </View>
              <Text style={[styles.nm, on && styles.nmOn]} numberOfLines={2}>
                {item.name}
              </Text>
            </Pressable>
          );
        }}
      />

      {part.colors && part.ck ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colors}>
          {part.colors.map((c) => {
            const on = c.id === sel[part.ck!];
            return (
              <Pressable
                key={c.id}
                onPress={() => {
                  Haptics.selectionAsync();
                  onColor(c.id);
                }}
                style={[styles.dot, on && styles.dotOn]}
                accessibilityRole="button"
                accessibilityLabel={c.name}
                accessibilityState={{ selected: on }}
              >
                {c.tex && THUMBS[c.tex] ? <Image source={THUMBS[c.tex]} style={styles.dotI} /> : <View style={[styles.dotI, { backgroundColor: c.hex }]} />}
              </Pressable>
            );
          })}
        </ScrollView>
      ) : (
        <View style={styles.colorsEmpty} />
      )}
      <Text style={styles.note}>Sample finishes and prices, for demonstration.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { backgroundColor: C.bg, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line, paddingTop: 10 },
  chips: { paddingHorizontal: 14, gap: 6 },
  chip: { height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: C.chip, justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink },
  chipT: { fontSize: 14, fontWeight: '700', color: C.ink },
  chipTOn: { color: C.bg },
  info: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, paddingHorizontal: 18, paddingTop: 10, paddingBottom: 8 },
  iName: { flex: 1, fontSize: 16, fontWeight: '800', color: C.ink, letterSpacing: -0.2 },
  iPrice: { fontSize: 14, fontWeight: '700', color: C.acc },
  card: { width: CARD, alignItems: 'center' },
  swWrap: { borderRadius: 18, padding: 3, borderWidth: 2, borderColor: 'transparent' },
  swOn: { borderColor: C.ink },
  sw: { width: CARD - 10, height: CARD - 10, borderRadius: 14, backgroundColor: C.chip, overflow: 'hidden' },
  swIcon: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.chip },
  nm: { marginTop: 5, fontSize: 12, fontWeight: '600', color: C.mute, textAlign: 'center', lineHeight: 15 },
  nmOn: { color: C.ink, fontWeight: '800' },
  colors: { paddingHorizontal: 16, paddingTop: 8, gap: 10, alignItems: 'center' },
  colorsEmpty: { height: 8 },
  dot: { width: 38, height: 38, borderRadius: 19, padding: 3, borderWidth: 2, borderColor: 'transparent' },
  dotOn: { borderColor: C.ink },
  dotI: { width: 28, height: 28, borderRadius: 14, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,.15)' },
  note: { fontSize: 11, color: C.mute, textAlign: 'center', paddingTop: 6, paddingBottom: 4 },
});
