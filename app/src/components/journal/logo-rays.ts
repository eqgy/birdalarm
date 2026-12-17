/**
 * The logo's rays answer the scrolling, as if the sun sang louder or softer. Three ways to try:
 *
 * - rise: the rays grow from stubs to full length over the last stretch of the page, the middle
 *   first, and stretch further if you pull past the end.
 * - speed: a level meter. The faster you scroll, the longer they jump, then they settle.
 * - wave: each ray bobs on its own beat as you scroll, like an equalizer, and settles when you stop.
 */
import { useEffect, useState } from 'react';

import { RAY_COUNT, RAY_MAX } from './logo';
import { usePageEnd, type ScrollSample } from './page-end';

export type RayMode = 'rise' | 'speed' | 'wave';
export const RAY_MODES: RayMode[] = ['rise', 'speed', 'wave'];

const REST: number[] = Array.from({ length: RAY_COUNT }, () => 1);
const MID = (RAY_COUNT - 1) / 2;
/** 0 for the middle ray, 1 for the outermost. */
const side = (i: number) => Math.abs(i - MID) / MID;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** How far above the end the rise starts, in points. */
const RISE_FROM = 220;
/** How far past the end you pull for the rays to reach their longest. */
const PULL = 110;
/** How much of the scroll speed is left after each frame, once you stop. */
const SETTLE = 0.86;
/** Beyond this far from the end the logo is off screen, so there's nothing to draw. */
const FAR = 450;

function rise(fromEnd: number) {
  return REST.map((_, i) => {
    if (fromEnd <= 0) return 1 + (RAY_MAX - 1) * clamp(-fromEnd / PULL, 0, 1) * (1 - 0.5 * side(i));
    // The outer rays are a little behind the middle ones, so the song builds from the centre.
    return 1 - 0.85 * clamp((fromEnd * (1 + 0.6 * side(i))) / RISE_FROM, 0, 1);
  });
}

/** Each ray's length, given the latest scroll and how lively it is (0 still, 1 flat out). */
function shape(mode: RayMode, s: ScrollSample, energy: number, jitter: number[]) {
  if (mode === 'rise') return rise(s.fromEnd);
  if (mode === 'speed') return REST.map((_, i) => 1 + (RAY_MAX - 1) * energy * (1 - 0.5 * side(i)) * jitter[i]!);
  return REST.map((_, i) => 1 + 0.55 * energy * Math.sin(s.y / 26 + i * 0.9));
}

/** The ray lengths to draw right now. Off, they stay as drawn. */
export function useRays(mode: RayMode, on: boolean) {
  const { listen } = usePageEnd();
  const [rays, setRays] = useState(REST);

  useEffect(() => {
    if (!on) return;
    let frame = 0;
    let last: ScrollSample | undefined;
    let energy = 0;
    let jitter = REST;
    let jitterAt = 0;

    const draw = () => {
      frame = 0;
      if (!last) return;
      setRays(shape(mode, last, energy, jitter));
      if (mode === 'rise') return;
      // Keep easing back to rest after the scrolling stops.
      energy *= SETTLE;
      if (energy > 0.01) frame = requestAnimationFrame(draw);
      else setRays(REST);
    };

    const stop = listen((s) => {
      const before = last;
      last = s;
      if (s.fromEnd > FAR && (!before || before.fromEnd > FAR)) return;
      if (before) {
        const speed = Math.abs(s.y - before.y) / Math.max(1, s.t - before.t);
        energy = Math.max(energy, clamp(speed * 0.4, 0, 1));
      }
      // A meter's bars don't all move together; reshuffle them now and then, not every frame.
      if (mode === 'speed' && s.t - jitterAt > 90) {
        jitter = REST.map(() => 0.7 + Math.random() * 0.3);
        jitterAt = s.t;
      }
      if (!frame) frame = requestAnimationFrame(draw);
    });
    return () => {
      stop();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [listen, mode, on]);

  return on ? rays : REST;
}
