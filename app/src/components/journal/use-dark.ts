import { useColorScheme } from 'react-native';

/** Whether to use the dark paper. The app follows the phone's light or dark setting. */
export function useDark() {
  return useColorScheme() === 'dark';
}
