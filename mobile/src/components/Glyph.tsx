import { SvgXml } from 'react-native-svg';

export function Glyph({ xml, size = 18, color = '#141518' }: { xml: string; size?: number; color?: string }) {
  return <SvgXml xml={xml} width={size} height={size} color={color} />;
}
