import { forwardRef, useImperativeHandle, useRef, type ComponentType, type Ref } from 'react';
import { StyleSheet } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import html from './engineHtml';
import { C } from '../theme';
import type { RoomId } from '../catalog/types';

/** What the 3D engine reports after every change. */
export type EngineState = {
  room: RoomId;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  sel: Record<RoomId, Record<string, any>>;
  cur: Record<RoomId, string>;
  mode: '3d' | 'photo';
  measureOn: boolean;
  anyOpen: boolean;
  units: 'ft' | 'm';
  hasPhoto: boolean;
  live: boolean;
  before: boolean;
  night: boolean;
};

export type Quote = {
  title: string;
  sub: string;
  total: string;
  rows: { item: string; sub: string; qty: string; price: string; total: string }[];
  /** The builder's order list: one row per cabinet code. */
  cabinets: { style: string; rows: { code: string; desc: string; qty: number; finish: string }[] };
};

export type EngineMsg =
  | ({ t: 'ready' } & EngineState)
  | ({ t: 'state' } & EngineState)
  | ({ t: 'quote' } & Quote)
  | { t: 'toast'; text: string }
  | { t: 'error'; text: string }
  | { t: 'picture'; data: string }
  | { t: 'liveFail' };

export type EngineHandle = { send: (fn: string, ...args: unknown[]) => void };

// react-native-webview 14's platform prop types intersect to `never` under TS 6; the runtime props are fine.
const WebViewC = WebView as unknown as ComponentType<Record<string, unknown> & { ref?: Ref<WebView> }>;

type Props = { onMessage: (m: EngineMsg) => void };

/**
 * The 3D room runs in a WebView with the same Three.js engine as the web demo
 * (inlined, so it works offline). Native UI drives it with small JSON commands.
 */
export const Engine = forwardRef<EngineHandle, Props>(function Engine({ onMessage }, ref) {
  const web = useRef<WebView>(null);
  useImperativeHandle(ref, () => ({
    send: (fn, ...args) => web.current?.postMessage(JSON.stringify({ fn, args })),
  }));
  const handle = (e: WebViewMessageEvent) => {
    try {
      onMessage(JSON.parse(e.nativeEvent.data) as EngineMsg);
    } catch {
      /* ignore anything that is not ours */
    }
  };
  return (
    <WebViewC
      ref={web}
      style={styles.web}
      containerStyle={styles.web}
      originWhitelist={['*']}
      // An https base URL gives the page a secure origin, which live camera (getUserMedia) and storage need.
      source={{ html, baseUrl: 'https://remodel-studio.app/' }}
      onMessage={handle}
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      mediaCapturePermissionGrantType="grant"
      javaScriptEnabled
      domStorageEnabled
      allowsLinkPreview={false}
      textInteractionEnabled={false}
      webviewDebuggingEnabled={__DEV__}
    />
  );
});

const styles = StyleSheet.create({ web: { flex: 1, backgroundColor: C.stage } });
