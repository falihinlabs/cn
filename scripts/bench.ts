/** Median time per call, compared with clsx + tailwind-merge. Run `npm run build` first. */
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { random, randomClass } from "../test/samples.ts";
const { cn } = (await import(new URL("../dist/index.js", import.meta.url).href)) as typeof import("../src/index.ts");

const next = random(9);
const words = Array.from({ length: 400 }, () => randomClass(next));
const list = (length: number) => Array.from({ length }, () => words[next(words.length)]!).join(" ");
const unique = Array.from({ length: 8000 }, () => list(12));
const repeated = Array.from({ length: 8000 }, (_, i) => unique[i % 200]!);
let sink = 0;

function median(call: (value: string) => string, values: string[]) {
  const times = Array.from({ length: 15 }, () => {
    const start = performance.now();
    for (const value of values) sink += call(value).length;
    return ((performance.now() - start) * 1e6) / values.length;
  });
  return Math.round(times.sort((a, b) => a - b)[7]!);
}
const theirs = (...values: Parameters<typeof clsx>) => twMerge(clsx(values));
const active = true;
const rows: [string, (value: string) => string, (value: string) => string, string[]][] = [
  ["repeated list", (v) => cn(v), (v) => theirs(v), repeated],
  ["base + condition + className, repeated", (v) => cn("flex p-2", active && "p-4", v), (v) => theirs("flex p-2", active && "p-4", v), repeated],
  ["list never seen before", (v) => cn(v), (v) => theirs(v), unique],
];
for (const [name, ours, other, values] of rows) console.log(name.padEnd(42), `cn ${median(ours, values)} ns`.padEnd(14), `clsx + tailwind-merge ${median(other, values)} ns`);
if (!sink) throw new Error("nothing measured");
