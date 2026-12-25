import { useEffect, useRef, type ReactNode } from 'react';
import { View } from 'react-native';

type Props = { visible: boolean; onClosed?: () => void; children: ReactNode };

export function Sheet({ visible, onClosed, children }: Props) {
  const previous = useRef({ visible });
  useEffect(() => {
    if (previous.current.visible && !visible) onClosed?.();
    previous.current = { visible };
  });
  return visible ? <View>{children}</View> : null;
}
