import assert from "node:assert/strict";
import { test } from "node:test";
import { createCache } from "../src/cache.ts";
import { cn } from "../src/index.ts";

test("names of built-in object properties are ordinary classes", () => {
  for (const name of ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"]) {
    assert.equal(cn(name, `p-1 p-${name}`), `${name} p-1 p-${name}`);
    assert.equal(cn(`${name}:p-1 ${name}:p-2`), `${name}:p-2`);
  }
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
});

test("a polluted Object.prototype adds no classes", () => {
  Object.defineProperty(Object.prototype, "injected", { value: true, enumerable: true, configurable: true });
  try {
    assert.equal(cn({ a: true }, ["b"]), "a b");
  } finally {
    delete (Object.prototype as Record<string, unknown>).injected;
  }
});

test("the cache never holds more than two generations and skips long keys", () => {
  let computed = 0;
  const cache = createCache<string>(10, 5);
  const compute = (key: string) => (computed++, key);
  for (let i = 0; i < 100; i++) cache(String(i), compute);
  computed = 0;
  for (let i = 0; i < 100; i++) cache(String(i), compute);
  assert.ok(computed >= 80, `${computed} recomputed`);
  computed = 0;
  cache("too long", compute);
  cache("too long", compute);
  assert.equal(computed, 2);
});

test("results stay right after the caches have been filled many times", () => {
  for (let round = 0; round < 3; round++) {
    for (let i = 0; i < 5000; i++) assert.equal(cn("p-1", `m-${i}`, i % 2 === 0 && "p-2"), i % 2 === 0 ? `m-${i} p-2` : `p-1 m-${i}`);
  }
});

test("hostile input is handled in linear time", () => {
  const size = 200_000;
  const inputs = {
    digits: `text-[${"1".repeat(size)}]`,
    math: `text-[${"calc(".repeat(size / 5)}]`,
    shadow: `shadow-[${"1".repeat(size)}]`,
    "shadow offsets": `shadow-[1px_${"1".repeat(size)}]`,
    dashes: "-".repeat(size),
    "prefix dashes": `text-${"-".repeat(size)}`,
    words: `[${"a".repeat(size)}]`,
    label: `p-[${"a-".repeat(size / 2)}]`,
    variants: `${"a:".repeat(size / 2)}p-1`,
    quotes: `p-[${"'".repeat(size - 1)}`,
    escapes: "\\".repeat(size),
    "font length": `text-[${"1".repeat(size)}ri]`,
    mask: `mask-linear-from-[${"_".repeat(size)}]`,
    spacing: `text-[${"--spacing(".repeat(size / 10)}]`,
    brackets: "[".repeat(size),
    slashes: `p-${"/".repeat(size)}`,
    "many classes": Array.from({ length: size / 10 }, (_, i) => `[a${i}:b]`).join(" "),
    spaces: `a${" ".repeat(size)}b`,
  };
  for (const [name, input] of Object.entries(inputs)) {
    const start = performance.now();
    cn(input);
    const time = performance.now() - start;
    assert.ok(time < 500, `${name}: ${time.toFixed(0)} ms`);
  }
});
