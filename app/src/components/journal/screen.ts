import { useWindowDimensions } from 'react-native';

/** The widest the app gets. On an iPad or a wide window the pages stay this wide, in the middle. */
export const MAX_WIDTH = 640;

/** The size of the area the app draws in: the window, but never wider than the column. */
export function useScreen() {
  const { width, height } = useWindowDimensions();
  return { width: Math.min(width, MAX_WIDTH), height };
}
