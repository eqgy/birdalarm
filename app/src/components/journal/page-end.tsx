/**
 * Whether you've scrolled to the end of the page, for the logo at the bottom to drop in.
 *
 * It only counts once you've scrolled, so nothing plays when the app opens. A page too short to
 * scroll has the logo sitting there already. Leave a page partway down and it's reset, so the
 * logo drops in again next visit; leave it at the end and the logo is still there when you're back.
 */
import { useFocusEffect } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

/** How close to the bottom counts as the end, in points. */
const NEAR = 40;

export interface PageEnd {
  /** You've scrolled to the end: show the logo. */
  reached: boolean;
  /** The page doesn't scroll, so the logo is just there, without dropping in. */
  still: boolean;
  /** Hear about every scroll, for the logo's rays. Returns a way to stop listening. */
  listen: (fn: (s: ScrollSample) => void) => () => void;
}

/** One scroll event, boiled down. */
export interface ScrollSample {
  /** How far down the page is scrolled. */
  y: number;
  /** How far the bottom of the page still is below the screen; less than 0 when pulled past the end. */
  fromEnd: number;
  /** When, in milliseconds. */
  t: number;
}

// Outside a watched page (say a sheet), the logo just sits there.
const EndContext = createContext<PageEnd>({ reached: true, still: true, listen: () => () => {} });
export const PageEndProvider = EndContext.Provider;
export const usePageEnd = () => useContext(EndContext);

export function useEndWatch() {
  const [reached, setReached] = useState(false);
  const [viewH, setViewH] = useState(0);
  const [contentH, setContentH] = useState(0);
  const atEnd = useRef(false);
  const reachedRef = useRef(false);
  const [listeners] = useState(() => new Set<(s: ScrollSample) => void>());

  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    // Scrolled at all, and the bottom is on screen.
    atEnd.current = contentOffset.y > 0 && contentOffset.y + layoutMeasurement.height >= contentSize.height - NEAR;
    if (atEnd.current && !reachedRef.current) {
      reachedRef.current = true;
      setReached(true);
    }
    if (listeners.size) {
      const sample = { y: contentOffset.y, fromEnd: contentSize.height - contentOffset.y - layoutMeasurement.height, t: Date.now() };
      listeners.forEach((fn) => fn(sample));
    }
  }, [listeners]);

  const listen = useCallback(
    (fn: (s: ScrollSample) => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    [listeners],
  );

  useFocusEffect(
    useCallback(
      () => () => {
        if (!atEnd.current) {
          reachedRef.current = false;
          setReached(false);
        }
      },
      [],
    ),
  );

  const still = viewH > 0 && contentH > 0 && contentH <= viewH + 1;
  const value = useMemo(() => ({ reached: reached || still, still, listen }), [reached, still, listen]);
  return {
    value,
    onScroll,
    onLayout: (e: LayoutChangeEvent) => setViewH(e.nativeEvent.layout.height),
    onContentSizeChange: (_w: number, h: number) => setContentH(h),
  };
}
