/**
 * The logo's rays answer the scrolling, as if the sun sang louder as you reach the end: they grow
 * from stubs to full length over the last stretch of the page, the middle first, and stretch
 * further if you pull past the end. The hands drift too: a few minutes behind as you come down
 * the page, settling at five past eleven when you reach the end.
 */
import { useEffect, useState } from 'react';

import { RAY_COUNT, RAY_MAX } from './logo';
import { usePageEnd } from './page-end';

const REST: number[] = Array.from({ length: RAY_COUNT }, () => 1);
const MID = (RAY_COUNT - 1) / 2;
/** 0 for the middle ray, 1 for the outermost. */
const side = (i: number) => Math.abs(i - MID) / MID;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** How far above the end the rise starts, in points. */
const RISE_FROM = 220;
/** How far past the end you pull for the rays to reach their longest. */
const PULL = 110;
/** Beyond this far from the end the logo is off screen, so there's nothing to draw. */
const FAR = 450;

function rise(fromEnd: number) {
  return REST.map((_, i) => {
    if (fromEnd <= 0) return 1 + (RAY_MAX - 1) * clamp(-fromEnd / PULL, 0, 1) * (1 - 0.5 * side(i));
    // The outer rays are a little behind the middle ones, so the song builds from the centre.
    return 1 - 0.85 * clamp((fromEnd * (1 + 0.6 * side(i))) / RISE_FROM, 0, 1);
  });
}

/** How far back the minute hand starts, in degrees (30 is five minutes). */
const DRIFT = -24;
const drift = (fromEnd: number) => DRIFT * clamp(fromEnd / FAR, 0, 1) + (fromEnd < 0 ? 6 * clamp(-fromEnd / PULL, 0, 1) : 0);

/** The ray lengths and hand drift to draw right now. Off, they stay as drawn. */
export function useRays(on: boolean) {
  const { listen } = usePageEnd();
  const [rays, setRays] = useState(REST);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!on) return;
    let frame = 0;
    let fromEnd: number | undefined;
    const draw = () => {
      frame = 0;
      if (fromEnd !== undefined) {
        setRays(rise(fromEnd));
        setTurn(drift(fromEnd));
      }
    };
    const stop = listen((s) => {
      const before = fromEnd;
      fromEnd = s.fromEnd;
      if (s.fromEnd > FAR && (before === undefined || before > FAR)) return;
      // At most one redraw a frame, however often the scrolling reports.
      if (!frame) frame = requestAnimationFrame(draw);
    });
    return () => {
      stop();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [listen, on]);

  return on ? { rays, drift: turn } : { rays: REST, drift: 0 };
}
