import type { Ref } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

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
