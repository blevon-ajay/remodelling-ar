import { useEffect, useMemo, useRef, useState } from 'react';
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

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Sel = Record<string, any>;

type Props = {
  room: RoomId;
  sel: Sel;
  partId: string;
  onPart: (id: string) => void;
  onChoose: (id: string) => void;
  onColor: (id: string) => void;
  onCustom: () => void;
};

export function priceLabel(p: Part, o: Option) {
  if (!o.price) return 'Included';
  const n = o.price % 1 ? o.price.toFixed(2) : o.price.toLocaleString('en-US');
  return `$${n} / ${UNIT[p.unit]}`;
}

const finish = (id?: string) => CATALOG.kitchen.find((p) => p.id === 'cab')?.colors?.find((c) => c.id === id);

/** A starter look reads as a mini sample board: cabinet color, accent color and countertop. */
function LookSwatch({ preset }: { preset: Record<string, string> }) {
  const main = finish(preset.cabColor);
  const acc = preset.tone && preset.tone !== 'none' ? finish(preset.accColor) : main;
  const top = CATALOG.kitchen.find((p) => p.id === 'counter')?.opts.find((x) => x.id === preset.counter)?.tex;
  const chip = (f?: Option) =>
    f?.tex && THUMBS[f.tex] ? <Image source={THUMBS[f.tex]} style={StyleSheet.absoluteFill} /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: f?.hex ?? C.chip }]} />;
  return (
    <View style={[styles.sw, { flexDirection: 'row' }]}>
      <View style={{ flex: 3 }}>
        <View style={{ flex: 1 }}>{chip(acc)}</View>
        <View style={{ height: 8 }}>{top && THUMBS[top] ? <Image source={THUMBS[top]} style={StyleSheet.absoluteFill} /> : null}</View>
        <View style={{ flex: 1.3 }}>{chip(main)}</View>
      </View>
    </View>
  );
}

function Swatch({ o, sel }: { o: Option; sel: Sel }) {
  if (o.preset) return <LookSwatch preset={o.preset} />;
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

export function Dock({ room, sel, partId, onPart, onChoose, onColor, onCustom }: Props) {
  const { width } = useWindowDimensions();
  const parts = CATALOG[room];
  const part = parts.find((p) => p.id === partId) ?? parts[0];
  const value = sel[part.id];
  const [optGroup, setOptGroup] = useState<string | null>(null);
  const [colGroup, setColGroup] = useState<string | null>(null);
  useEffect(() => {
    setOptGroup(null);
    setColGroup(null);
  }, [room, part.id]);
  const optGroups = useMemo(() => [...new Set(part.opts.map((o) => o.group).filter(Boolean))] as string[], [part]);
  const colGroups = useMemo(() => [...new Set((part.colors ?? []).map((o) => o.group).filter(Boolean))] as string[], [part]);
  const opts = useMemo(() => (optGroup ? part.opts.filter((o) => o.group === optGroup) : part.opts), [part, optGroup]);
  const index = Math.max(0, opts.findIndex((o) => o.id === value));
  const option = part.opts.find((o) => o.id === value) ?? part.opts[0];
  const custom = part.ck ? sel.custom?.[part.ck] : undefined;
  const color0 = part.ck && part.colors ? part.colors.find((c) => c.id === sel[part.ck!]) ?? part.colors[0] : null;
  const color = color0?.custom && custom ? { ...color0, name: custom.name, hex: custom.hex } : color0;
  const list = useRef<FlatList<Option>>(null);
  const settled = useRef(index);
  const pad = (width - CARD) / 2;

  // Keep the selected card centred when the part, room or selection changes from elsewhere.
  useEffect(() => {
    settled.current = index;
    list.current?.scrollToOffset({ offset: index * STEP, animated: false });
  }, [room, part.id, optGroup]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (i: number, scroll: boolean) => {
    const o = opts[Math.max(0, Math.min(opts.length - 1, i))];
    if (!o) return;
    if (scroll) list.current?.scrollToOffset({ offset: opts.indexOf(o) * STEP, animated: true });
    if (o.id === value && part.id !== 'look') return;
    settled.current = opts.indexOf(o);
    Haptics.selectionAsync();
    onChoose(o.id);
  };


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

      {optGroups.length > 1 ? (
        <Pills groups={optGroups} value={optGroup} onChange={setOptGroup} style={styles.optPills} />
      ) : null}

      <FlatList
        ref={list}
        key={room + part.id + (optGroup ?? '')}
        horizontal
        data={opts}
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
          {colGroups.length > 1 ? <Pills groups={colGroups} value={colGroup} onChange={setColGroup} /> : null}
          {part.colors.filter((c) => !colGroup || c.group === colGroup).map((c) => {
            const on = c.id === sel[part.ck!];
            if (c.custom) {
              return (
                <Pressable key={c.id} onPress={onCustom} style={[styles.dot, on && styles.dotOn]} accessibilityRole="button" accessibilityLabel="Custom color">
                  <View style={[styles.dotI, styles.customDot, { backgroundColor: custom?.hex ?? C.chip }]}>
                    <Text style={[styles.plus, custom?.hex ? { color: '#fff' } : null]}>{custom?.hex ? '✎' : '+'}</Text>
                  </View>
                </Pressable>
              );
            }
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

function Pills({ groups, value, onChange, style }: { groups: string[]; value: string | null; onChange: (g: string | null) => void; style?: object }) {
  const all = [null, ...groups];
  return (
    <View style={[styles.pills, style]}>
      {all.map((g) => {
        const on = g === value;
        return (
          <Pressable
            key={g ?? 'all'}
            onPress={() => {
              Haptics.selectionAsync();
              onChange(g);
            }}
            style={[styles.pill, on && styles.pillOn]}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
          >
            <Text style={[styles.pillT, on && styles.pillTOn]}>{g ?? 'All'}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pills: { flexDirection: 'row', gap: 4, alignItems: 'center', marginRight: 6 },
  optPills: { paddingHorizontal: 16, paddingBottom: 6 },
  pill: { height: 26, paddingHorizontal: 10, borderRadius: 13, borderWidth: 1, borderColor: C.line, justifyContent: 'center' },
  pillOn: { backgroundColor: C.acc, borderColor: C.acc },
  pillT: { fontSize: 12, fontWeight: '700', color: C.mute },
  pillTOn: { color: '#fff' },
  customDot: { alignItems: 'center', justifyContent: 'center' },
  plus: { fontSize: 15, fontWeight: '800', color: C.ink, lineHeight: 18 },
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
