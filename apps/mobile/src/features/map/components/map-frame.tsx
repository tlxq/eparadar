import type { Ref } from 'react';
import { useImperativeHandle, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

export type MapFrameHandle = {
  postMessage: (data: string) => void;
  reload: () => void;
};

export type MapFrameProps = {
  ref?: Ref<MapFrameHandle>;
  html: string;
  style?: StyleProp<ViewStyle>;
  onMessage: (data: string) => void;
};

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
