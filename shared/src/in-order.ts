/**
 * Makes calls to an async function run one at a time, in the order they were made.
 *
 * The native replaceAll() cancels every alarm and then sets the new list one by one. Two of
 * them overlapping (two quick taps on the hour) can leave an alarm from the older list on the
 * phone, so each waits for the one before it.
 */
export function inOrder<A extends unknown[], R>(fn: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  let last: Promise<unknown> = Promise.resolve();
  return (...args) => {
    const next = last.then(() => fn(...args));
    last = next.catch(() => {});
    return next;
  };
}
