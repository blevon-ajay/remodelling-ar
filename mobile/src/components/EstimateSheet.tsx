import { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Quote } from '../engine/Engine';
import { C, GLYPH } from '../theme';
import { Glyph } from './Glyph';

type Props = {
  quote: Quote | null;
  visible: boolean;
  units: 'ft' | 'm';
  onUnits: (u: 'ft' | 'm') => void;
  onClose: () => void;
};

export function EstimateSheet({ quote, visible, units, onUnits, onClose }: Props) {
  const [tab, setTab] = useState<'materials' | 'cabinets'>('materials');
  const share = () => {
    if (!quote) return;
    const lines = [
      quote.title,
      quote.sub,
      '',
      ...quote.rows.map((r) => `${r.item}: ${r.sub}, ${r.qty}${r.price ? ' at ' + r.price : ''} = ${r.total}`),
      '',
      `Materials total: ${quote.total} (sample prices)`,
      '',
      `CABINET LIST (${quote.cabinets.style})`,
      'Code, Description, Qty, Finish',
      ...quote.cabinets.rows.map((r) => `${r.code}, ${r.desc}, ${r.qty}, ${r.finish}`),
    ];
    Share.share({ message: lines.join('\n') });
  };
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.wrap} edges={['bottom']}>
        <View style={styles.grab} />
        <View style={styles.hdr}>
          <Text style={styles.h}>{quote?.title ?? 'Estimate'}</Text>
          <View style={styles.seg}>
            {(['ft', 'm'] as const).map((u) => (
              <Pressable key={u} onPress={() => onUnits(u)} style={[styles.segB, units === u && styles.segOn]} accessibilityRole="button" accessibilityState={{ selected: units === u }}>
                <Text style={[styles.segT, units === u && styles.segTOn]}>{u}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={onClose} style={styles.x} accessibilityLabel="Close" hitSlop={8}>
            <Glyph xml={GLYPH.close} size={16} />
          </Pressable>
        </View>
        <View style={styles.tabs}>
          {(['materials', 'cabinets'] as const).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)} style={[styles.tabB, tab === t && styles.tabOn]} accessibilityRole="tab" accessibilityState={{ selected: tab === t }}>
              <Text style={[styles.tabT, tab === t && styles.tabTOn]}>{t === 'materials' ? 'Estimate' : 'Cabinet list'}</Text>
            </Pressable>
          ))}
        </View>
        {tab === 'cabinets' ? (
          <ScrollView contentContainerStyle={styles.body}>
            <Text style={styles.sub}>Order list for your contractor. Door style: {quote?.cabinets.style}. Sizes are standard 3 in steps; the installer confirms them on site.</Text>
            <View style={[styles.crow, styles.chead]}>
              <Text style={[styles.cc, styles.ch, { width: 84 }]}>Code</Text>
              <Text style={[styles.cc, styles.ch, { flex: 1 }]}>Item</Text>
              <Text style={[styles.cc, styles.ch, { width: 36, textAlign: 'right' }]}>Qty</Text>
            </View>
            {quote?.cabinets.rows.map((r) => (
              <View key={r.code + r.finish} style={styles.crow}>
                <Text style={[styles.cc, styles.code, { width: 84 }]}>{r.code}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cc}>{r.desc}</Text>
                  {r.finish ? <Text style={styles.small}>{r.finish}</Text> : null}
                </View>
                <Text style={[styles.cc, { width: 36, textAlign: 'right', fontWeight: '800' }]}>{r.qty}</Text>
              </View>
            ))}
          </ScrollView>
        ) : (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={styles.sub}>{quote?.sub}</Text>
          {quote?.rows.map((r) => (
            <View key={r.item} style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.item}>{r.item}</Text>
                <Text style={styles.small}>{r.sub}</Text>
                <Text style={styles.small}>
                  {r.qty}
                  {r.price ? `  ·  ${r.price}` : ''}
                </Text>
              </View>
              <Text style={styles.tot}>{r.total}</Text>
            </View>
          ))}
          <View style={[styles.row, styles.sum]}>
            <Text style={styles.sumT}>Materials total</Text>
            <Text style={styles.sumT}>{quote?.total}</Text>
          </View>
          <Text style={styles.fine}>Sample prices for materials only. Tile and flooring include 10% extra for cuts. Installation is quoted separately.</Text>
        </ScrollView>
        )}
        <View style={styles.btns}>
          <Pressable onPress={share} style={[styles.big, styles.pri]} accessibilityRole="button">
            <Text style={[styles.bigT, { color: C.bg }]}>Share summary</Text>
          </Pressable>
          <Pressable onPress={onClose} style={styles.big} accessibilityRole="button">
            <Text style={styles.bigT}>Keep designing</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.bg },
  grab: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, backgroundColor: C.line, marginTop: 8 },
  hdr: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingTop: 14 },
  h: { flex: 1, fontSize: 24, fontWeight: '800', color: C.ink, letterSpacing: -0.5 },
  seg: { flexDirection: 'row', backgroundColor: C.chip, borderRadius: 10, padding: 3 },
  segB: { paddingHorizontal: 12, height: 30, borderRadius: 8, justifyContent: 'center' },
  segOn: { backgroundColor: C.ink },
  segT: { fontWeight: '700', color: C.mute },
  segTOn: { color: C.bg },
  x: { width: 34, height: 34, borderRadius: 17, backgroundColor: C.chip, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', marginHorizontal: 20, marginTop: 12, backgroundColor: C.chip, borderRadius: 10, padding: 3 },
  tabB: { flex: 1, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  tabOn: { backgroundColor: C.bg },
  tabT: { fontWeight: '700', color: C.mute },
  tabTOn: { color: C.ink },
  crow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  chead: { paddingVertical: 6 },
  cc: { fontSize: 14, color: C.ink },
  ch: { fontSize: 12, fontWeight: '800', color: C.mute },
  code: { fontWeight: '800', fontVariant: ['tabular-nums'] },
  body: { paddingHorizontal: 20, paddingBottom: 20 },
  sub: { color: C.mute, fontSize: 14, lineHeight: 20, marginTop: 6, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  item: { fontSize: 15, fontWeight: '800', color: C.ink },
  small: { fontSize: 13, color: C.mute, marginTop: 2 },
  tot: { fontSize: 15, fontWeight: '700', color: C.ink, fontVariant: ['tabular-nums'] },
  sum: { borderBottomWidth: 0, alignItems: 'center' },
  sumT: { flex: 1, fontSize: 18, fontWeight: '800', color: C.ink, fontVariant: ['tabular-nums'], textAlign: 'left' },
  fine: { fontSize: 12, color: C.mute, lineHeight: 17, marginTop: 4 },
  btns: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  big: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  pri: { backgroundColor: C.ink, borderColor: C.ink },
  bigT: { fontSize: 16, fontWeight: '800', color: C.ink },
});
