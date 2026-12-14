import type { CSSProperties } from 'react';
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';

import { t } from '@/i18n';

import type { MapFrameProps } from './map-frame.types';

export type { MapFrameHandle, MapFrameProps } from './map-frame.types';

const BRIDGE =
  '<script>window.ReactNativeWebView={postMessage:function(d){window.parent.postMessage(d,"*")}};</script>';

export function withWebBridge(html: string): string {
  return html.replace('<head>', `<head>${BRIDGE}`);
}

export function MapFrame({ ref, html, style, onMessage }: MapFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [attempt, setAttempt] = useState(0);
  const deliver = useEffectEvent((data: string) => onMessage(data));

  useImperativeHandle(ref, () => ({
    postMessage: (data) => frame.current?.contentWindow?.postMessage(data, '*'),
    reload: () => setAttempt((n) => n + 1),
  }));

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      if (typeof event.data === 'string') deliver(event.data);
    };
    window.addEventListener('message', receive);
    return () => window.removeEventListener('message', receive);
  }, []);

  return (
    <View style={style}>
      <iframe
        key={attempt}
        ref={frame}
        title={t('tabs.map')}
        sandbox="allow-scripts"
        srcDoc={withWebBridge(html)}
        style={styles.frame}
      />
    </View>
  );
}

const styles = {
  frame: { border: 0, width: '100%', height: '100%', display: 'block' },
} satisfies Record<string, CSSProperties>;
