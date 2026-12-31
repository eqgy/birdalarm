/**
 * A bird photo cropped to fill its frame with the bird's head in view: the head lands a bit above
 * the middle (HEAD_AT), as near as the photo allows. Use it wherever a photo is cropped.
 */
import { Image, type ImageProps } from 'expo-image';
import { useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';

import { cropPosition, type Focus, focusOf, shapeOfSource } from '@/data/birds';

type Props = Omit<ImageProps, 'source' | 'contentFit' | 'contentPosition'> & { source: number; focus?: Focus };

export function FocusImage({ source, focus, onLayout, onLoad, ...rest }: Props) {
  const [frame, setFrame] = useState<number>();
  // Library photos know their shape up front; anything else learns it when it loads.
  const [loaded, setLoaded] = useState<number>();
  const shape = shapeOfSource(source) ?? loaded;
  return (
    <Image
      {...rest}
      source={source}
      contentFit="cover"
      contentPosition={frame && shape ? cropPosition(focus, shape, frame) : focusOf(focus)}
      onLayout={(e: LayoutChangeEvent) => {
        const { width, height } = e.nativeEvent.layout;
        if (width > 0) setFrame(height / width);
        onLayout?.(e);
      }}
      onLoad={(e) => {
        if (e.source.width > 0) setLoaded(e.source.height / e.source.width);
        onLoad?.(e);
      }}
    />
  );
}
