import { lastFired } from '@shared/queue';

import { birdById, birdOfDay, localDateKey } from '@/data/birds';
import { useStore } from '@/state/store';

import { paperFor } from './paper';
import { useDark } from './use-dark';

/** The paper for pages that aren't about one bird. It takes its colour from today's bird. */
export function useDayPaper() {
  const { queue, library, settings } = useStore();
  const dark = useDark();
  const bird = birdById(lastFired(queue)?.birdId) ?? birdOfDay(localDateKey(), library, settings.blocked);
  return paperFor(bird.id, dark);
}
