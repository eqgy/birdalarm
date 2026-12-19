/**
 * Design comparisons in the web preview: `?name=2` picks version 2 of something. On a phone, and
 * without the parameter, the real app's version is used. Delete a comparison once one is picked.
 */
import { Platform } from 'react-native';

export function previewVariant(name: string, fallback = 0): number {
  if (Platform.OS !== 'web' || typeof location === 'undefined') return fallback;
  const raw = new URLSearchParams(location.search).get(name);
  const v = Number(raw);
  return raw !== null && raw !== '' && Number.isFinite(v) ? v : fallback;
}
