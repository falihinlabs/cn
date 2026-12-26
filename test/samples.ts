/** Deterministic class strings that cover every name and prefix of the tables, with values, variants, `!`, `-` and `/`. */
import { CHECKS, LITERALS } from "../src/tables.generated.ts";

const NAMES = LITERALS.split(/[| ]/).filter(Boolean);
const PREFIXES = CHECKS.split("|").map((entry) => entry.split(" ")[0]!);
const VALUES = "0 1 2.5 1/2 1.5/3 50% 50.5% sm 2xl 1.5xl red-500 full foo a--b -1 1e3 [2px] [0] [50%] [calc(1px+2px)] [calc()] [length:var(--x)] [size:1px] [bg-size:1px] [position:10%] [percentage:10%] [image:var(--x)] [url:var(--x)] [url(a.png)] [linear-gradient(red,blue)] [#fff] [rgb(1%_2%_3%)] [color:red] [number:2] [weight:300] [500] [family-name:Inter] [Inter] [shadow:var(--x)] [0_1px_2px_red] [inset_0_1px_red] [-.5px_2px] [12] [a:b] [] [x (--x) (length:--x) (color:--x) (image:--x) (url:--x) (position:--x) (percentage:--x) (size:--x) (number:--x) (weight:--x) (family-name:--x) (shadow:--x) () size/x normal/y [1px]/6 sm/6 sm/[1.5] red-500/50 red-500/[.5] [url('a:b/c]')] ['a:b'] [\"(/\"] ['x [a\\:b] [a\\'b] [2Q] [2ric] [-.5rcap] [1e3rex] [2RIC] [--spacing(4)] [-1*--spacing(4)] [--alpha(red/50%)] [RGB(1,2,3)] [contrast-color(red)] [10deg] [_.5] [inherit] [__unset_] [color:var(--y)] [foo:bar] [var(--x)] (foo:--x)".split(" ");
const VARIANTS = ["", "", "", "hover:", "dark:", "md:hover:", "hover:md:", "before:hover:", "hover:before:", "[&[title='a:b]']]:", "[&_a\\:b]:", "[&>a]:hover:", "hover:[&>a]:", "group-hover/x:", "*:p:", "data-[a:b]:", "supports-(--x):"];
const ODD = ["-", "--", "!", "!!", ":", "/", "hover:", "a:", "[", "]", "[]", "[:]", "[color:red]", "[color:blue]", "[--x:1]", "[a]", "@container", "@container/main", "@container-size/x", "@container-normal/x", "@container/", "custom", "foo-bar", "__proto__", "constructor", "toString", "hasOwnProperty", "p-constructor", "[__proto__:x]"];

export function random(seed: number) {
  return (limit: number) => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % limit;
  };
}

export const everyName = [...NAMES, ...ODD, ...PREFIXES.flatMap((prefix) => VALUES.map((value) => (prefix ? `${prefix}-${value}` : value)))];

export function randomClass(next: (limit: number) => number): string {
  const name = everyName[next(everyName.length)]!;
  const sign = next(8) === 0 ? "-" : "";
  const base = sign + name + (next(12) === 0 ? "/50" : "");
  const important = next(10);
  return VARIANTS[next(VARIANTS.length)]! + (important === 0 ? `!${base}` : important === 1 ? `${base}!` : base);
}
