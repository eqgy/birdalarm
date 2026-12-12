/** The star a bird earns once you can name it by its song. */
import Svg, { Path } from 'react-native-svg';

import type { Star } from '@shared/quiz';

const COLOUR: Record<Star, string> = { bronze: '#B8733A', silver: '#9AA5B1', gold: '#E3A81B' };

/** The paper a stamp is printed on, once its bird has earned a level. Plain cream until then. */
export const STAMP_PAPER: Record<Star, { light: string; dark: string }> = {
  bronze: { light: '#D9A06B', dark: '#C48D5B' },
  silver: { light: '#C6CDD4', dark: '#AEB6BE' },
  gold: { light: '#F0C95A', dark: '#D9B04A' },
};

export function StarMark({ star, size = 20 }: { star: Star; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityLabel={`${star} star`}>
      <Path
        d="M12 2.2 L14.9 8.4 L21.6 9.2 L16.7 13.8 L18 20.5 L12 17.2 L6 20.5 L7.3 13.8 L2.4 9.2 L9.1 8.4 Z"
        fill={COLOUR[star]}
        stroke="#3B2F1E"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
