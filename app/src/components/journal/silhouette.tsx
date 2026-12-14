/** A perched songbird in solid ink, for birds you haven't met. Fills whatever it's put in. */
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

export function Silhouette({ flip }: { flip: boolean }) {
  return (
    <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
      <Svg width="82%" height="82%" viewBox="0 0 100 100" style={{ transform: [{ scaleX: flip ? -1 : 1 }] }}>
        <Path
          d="M10 84 L33 60 C32 47 40 36 52 32 C54 22 62 16 71 18 C77 19 81 23 82 28 L94 32 L82 37 C83 52 74 65 60 69 C52 71 45 70 41 68 L20 88 Z"
          fill="#5B5144"
        />
        <Path d="M52 68 L51 82 M62 67 L65 82 M30 83 L88 83" stroke="#5B5144" strokeWidth={3.5} strokeLinecap="round" />
      </Svg>
    </View>
  );
}
