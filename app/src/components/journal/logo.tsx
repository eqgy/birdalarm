/**
 * The Warble Awake mark: a sun coming up that is also a clock. Its rays are birdsong bars and its
 * hands stand at five past eleven, turning on a point on the horizon. No hub: the hands meet there.
 * The hands are ink by day; at night they're one of three looks (?hands=1|2|3 on the web, 2 by
 * default): 1 white, 2 the night paper's cream, 3 the rays' rust, so the whole sun glows.
 *
 * The same drawing, in the brand colours, is in the Warble Awake brand folder as SVG and PNG.
 */
import Svg, { G, Line } from 'react-native-svg';

import type { Paper } from './paper';
import { previewVariant } from './preview-variant';

const NIGHT_HANDS = previewVariant('hands', 2);

/** The drawing's own size; it scales to whatever width it's given. */
export const LOGO_W = 120;
export const LOGO_H = 64;
/** The hub, on the horizon. Everything else is measured from it. */
const CX = 60;
const CY = 57;
/** Where the rays start, clear of the hands. */
const RAY_IN = 30;
/** How long each ray is, left to right: louder in the middle, like a burst of song. */
const RAYS = [7, 12, 17, 10, 21, 10, 17, 12, 7];

const rad = (deg: number) => (deg * Math.PI) / 180;
/** A point `r` out from the hub at `deg` degrees (0 is east, 90 is straight up). */
const at = (deg: number, r: number) => ({ x: CX + r * Math.cos(rad(deg)), y: CY - r * Math.sin(rad(deg)) });

export const RAY_COUNT = RAYS.length;
/** The longest a ray can be drawn, as a multiple of its usual length. */
export const RAY_MAX = 1.7;
/** Room above the drawing for the middle ray at its longest. */
export const RAY_ROOM = 12;

/**
 * The rays fan across the sky from just above the horizon on the left to just above it on the
 * right. `scale` stretches or shrinks each one from its foot, as if the song got louder or softer.
 */
const rayLine = (i: number, scale = 1) => {
  const deg = 165 - (i * 150) / (RAYS.length - 1);
  const a = at(deg, RAY_IN);
  const b = at(deg, RAY_IN + RAYS[i]! * Math.min(RAY_MAX, Math.max(0, scale)));
  return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
};
export const RAY_LINES = RAYS.map((_, i) => rayLine(i));
/** Five past eleven: the hour hand towards the eleven, the longer minute hand towards the one. */
export const HOUR = at(118, 18);
export const MINUTE = at(58, 25);
/** The hands start a little way out, so their round ends don't poke below the horizon. */
const HOUR_0 = at(118, 3);
const MINUTE_0 = at(58, 3);

export function nightHands(paper: Paper) {
  if (!paper.dark) return paper.ink;
  return NIGHT_HANDS === 1 ? '#FFFFFF' : NIGHT_HANDS === 2 ? paper.ink : paper.accent;
}
export const HORIZON = { x1: 8, x2: 112, y: CY };

/**
 * `rays` gives each ray's length as a multiple of its usual one. `room` leaves space above the
 * drawing (in its own units) for rays drawn longer than usual; the drawing stays the same size.
 * `drift` turns the hands by that many degrees (clockwise), for the hands moving as you scroll.
 */
export function Logo({ paper, width = 96, rays, room = 0, drift = 0 }: { paper: Paper; width?: number; rays?: number[]; room?: number; drift?: number }) {
  const hands = nightHands(paper);
  return (
    <Svg width={width} height={(width * (LOGO_H + room)) / LOGO_W} viewBox={`0 ${-room} ${LOGO_W} ${LOGO_H + room}`}>
      {RAYS.map((_, i) => (
        <Line key={i} {...rayLine(i, rays?.[i])} stroke={paper.accent} strokeWidth={4.5} strokeLinecap="round" />
      ))}
      {/* The minute hand drifts the full amount, the hour hand a twelfth of it, like a real clock. */}
      <G transform={`rotate(${drift / 12} ${CX} ${CY})`}>
        <Line x1={HOUR_0.x} y1={HOUR_0.y} x2={HOUR.x} y2={HOUR.y} stroke={hands} strokeWidth={5} strokeLinecap="round" />
      </G>
      <G transform={`rotate(${drift} ${CX} ${CY})`}>
        <Line x1={MINUTE_0.x} y1={MINUTE_0.y} x2={MINUTE.x} y2={MINUTE.y} stroke={hands} strokeWidth={4} strokeLinecap="round" />
      </G>
      <Line x1={HORIZON.x1} y1={CY} x2={HORIZON.x2} y2={CY} stroke={paper.ink} strokeWidth={3.5} strokeLinecap="round" />
    </Svg>
  );
}
