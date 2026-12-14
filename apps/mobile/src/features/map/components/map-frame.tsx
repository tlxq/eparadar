import { useImperativeHandle, useRef } from 'react';
import { WebView } from 'react-native-webview';

import type { MapFrameProps } from './map-frame.types';

export type { MapFrameHandle, MapFrameProps } from './map-frame.types';

export function MapFrame({ ref, html, style, onMessage }: MapFrameProps) {
  const webview = useRef<WebView<object>>(null);
  useImperativeHandle(ref, () => ({
    postMessage: (data) => webview.current?.postMessage(data),
    reload: () => webview.current?.reload(),
  }));
  return (
    <WebView
      ref={webview}
      originWhitelist={['*']}
      source={{ html }}
      style={style}
      onMessage={(event) => onMessage(event.nativeEvent.data)}
    />
  );
}
