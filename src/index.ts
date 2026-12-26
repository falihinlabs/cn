import { join, type ClassValue } from "./join.ts";
import { MAX_CACHED_LENGTH, merge } from "./merge.ts";

export type { ClassValue };

type Step = { next: Map<string, Step>; result?: string };

/** Components call `cn` with the same strings again and again: following them one by one skips building the joined string. */
const MAX_STEPS = 2000;
let first: Step = { next: new Map() };
let steps = 0;

/** Joins class names and, when Tailwind classes conflict, keeps the last one. */
export function cn(...values: ClassValue[]): string {
  let step = first;
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (!value) continue;
    if (typeof value !== "string" || value.length > MAX_CACHED_LENGTH) return merge(join(values));
    let following = step.next.get(value);
    if (!following) {
      // Starting over keeps the memory bounded; `step` stays usable for this call.
      if (++steps > MAX_STEPS) {
        first = { next: new Map() };
        steps = 0;
        return merge(join(values));
      }
      following = { next: new Map() };
      step.next.set(value, following);
    }
    step = following;
  }
  return (step.result ??= merge(join(values)));
}
