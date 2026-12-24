import type { ReactNode } from 'react';
import Svg from 'react-native-svg';

/**
 * Shows a drawing filling its box, cropped like a photo. Drawings are 360 x 300;
 * `square` crops to the middle, which is how the round and square frames show them.
 */
export function Art({
  children,
  square,
  viewBox,
}: {
  children: ReactNode;
  square?: boolean;
  viewBox?: string;
}) {
  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={viewBox ?? (square ? '30 0 300 300' : '0 0 360 300')}
      preserveAspectRatio="xMidYMid slice"
    >
      {children}
    </Svg>
  );
}
