/**
 * Two generations of at most `limit` entries: when the new one is full it replaces the old one,
 * so memory stays bounded no matter how many different strings come in.
 */
export function createCache<T>(limit: number, maxKeyLength: number) {
  let fresh = new Map<string, T>();
  let old = new Map<string, T>();
  return (key: string, compute: (key: string) => T): T => {
    let value = fresh.get(key);
    if (value !== undefined) return value;
    if (key.length > maxKeyLength) return compute(key);
    value = old.get(key) ?? compute(key);
    if (fresh.size >= limit) {
      old = fresh;
      fresh = new Map();
    }
    fresh.set(key, value);
    return value;
  };
}
