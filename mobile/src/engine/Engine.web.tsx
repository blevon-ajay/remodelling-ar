import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import html from './engineHtml';
import type { EngineHandle, EngineMsg } from './Engine';
export type { EngineHandle, EngineMsg, EngineState, Quote } from './Engine';

// Browser preview only (npx expo start --web): the same engine in an iframe instead of a WebView.
const doc = html.replace('<head>', '<head><script>window.ReactNativeWebView={postMessage:function(s){parent.postMessage(s,"*")}}</script>');

export const Engine = forwardRef<EngineHandle, { onMessage: (m: EngineMsg) => void }>(function Engine({ onMessage }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);
  useImperativeHandle(ref, () => ({
    send: (fn, ...args) => frame.current?.contentWindow?.postMessage(JSON.stringify({ fn, args }), '*'),
  }));
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return;
      try {
        onMessage(JSON.parse(e.data) as EngineMsg);
      } catch {
        /* not ours */
      }
    };
    window.addEventListener('message', on);
    return () => window.removeEventListener('message', on);
  }, [onMessage]);
  return <iframe ref={frame} srcDoc={doc} style={{ border: 0, width: '100%', height: '100%', display: 'block', background: '#ece8e2' }} title="3D room" />;
});
