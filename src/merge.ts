import { createCache } from "./cache.ts";
import { CHECKS, CONFLICTS, LITERALS, ORDERED_VARIANTS, SLASH_CONFLICTS, SLASH_GROUPS } from "./tables.generated.ts";
import { validators } from "./validators.ts";

type Check = { test: (value: string) => boolean; group: number };
type Tables = { literals: Map<string, number>; checks: Map<string, Check[]>; longest: number; conflicts: Map<number, number[]>; slashConflicts: Map<number, number[]>; ordered: Set<string> };
/** Classes compete when `scope` (their variants) is equal and an earlier `group` is the same or in `overrides`. No `scope`: not a Tailwind class. */
type Token = { scope: string; group: number; overrides: readonly number[] };

const parseConflicts = (text: string) =>
  new Map(text.split(" ").map((entry) => {
    const [group, list] = entry.split(":") as [string, string];
    return [Number(group), list.split(",").map(Number)];
  }));

function buildTables(): Tables {
  const literals = new Map<string, number>();
  LITERALS.split("|").forEach((names, group) => {
    const outer: string[] = [];
    let path = "";
    for (const [, name, mark] of names.matchAll(/([^ ()=]*)(=?\(|\)*)/g) as Iterable<[string, string, string]>) {
      const opens = mark.endsWith("(");
      if (name && (!opens || mark[0] === "=")) literals.set(path + name, group);
      if (opens) {
        outer.push(path);
        path += `${name}-`;
      } else for (const _ of mark) path = outer.pop()!;
    }
  });
  const list = Object.values(validators);
  const checks = new Map<string, Check[]>();
  let longest = 0;
  let group = 0;
  for (const entry of CHECKS.split("|")) {
    const [prefix, runs] = entry.split(" ") as [string, string];
    longest = Math.max(longest, prefix.length);
    checks.set(prefix, [...runs.matchAll(/(\D+?)(\+|\d+)/g)].flatMap(([, letters, next]) => {
      group = next === "+" ? group + 1 : Number(next);
      const own = group;
      return [...letters!].map((letter) => ({ test: list[letter.charCodeAt(0) - 65]!, group: own }));
    }));
  }
  return { literals, checks, longest, conflicts: parseConflicts(CONFLICTS), slashConflicts: parseConflicts(SLASH_CONFLICTS), ordered: new Set(ORDERED_VARIANTS.split(" ")) };
}

let tables: Tables | undefined;

const NONE: readonly number[] = [];
const NOT_TAILWIND: Token = { scope: "", group: 0, overrides: NONE };

function runChecks(list: Check[] | undefined, value: string): number | undefined {
  if (list) for (const check of list) if (check.test(value)) return check.group;
  return undefined;
}

/** Class group of a name without variants: the full name first, then the longest known prefix whose check accepts the rest. */
function groupOf(name: string, { literals, checks, longest }: Tables): number | string | undefined {
  if (name[0] === "[" && name.endsWith("]")) {
    const colon = name.indexOf(":");
    return colon > 1 ? name.slice(1, colon) : undefined;
  }
  const base = name[0] === "-" ? name.slice(1) : name;
  const literal = literals.get(base);
  if (literal !== undefined) return literal;
  for (let dash = base.lastIndexOf("-", longest); dash > 0; dash = base.lastIndexOf("-", dash - 1)) {
    const group = runChecks(checks.get(base.slice(0, dash)), base.slice(dash + 1));
    if (group !== undefined) return group;
  }
  return runChecks(checks.get(""), base);
}

/** Variants in a fixed order, except the ones whose position changes the selector. */
function sortVariants(variants: string[], ordered: Set<string>): string {
  if (variants.length < 2) return variants.join("");
  const result: string[] = [];
  let run: string[] = [];
  for (const variant of variants) {
    if (variant[0] === "[" || ordered.has(variant)) {
      result.push(...run.sort(), variant);
      run = [];
    } else run.push(variant);
  }
  return result.concat(run.sort()).join(":");
}

function parseToken(token: string): Token {
  const all = (tables ??= buildTables());
  const variants: string[] = [];
  let start = 0;
  let slash = -1;
  let square = 0;
  let round = 0;
  for (let i = 0; i < token.length; i++) {
    const char = token[i];
    if (square === 0 && round === 0) {
      if (char === ":") {
        variants.push(token.slice(start, i));
        start = i + 1;
        continue;
      }
      if (char === "/") {
        slash = i;
        continue;
      }
    }
    if (char === "[") square++;
    else if (char === "]") square--;
    else if (char === "(") round++;
    else if (char === ")") round--;
    else if (char === "\\") i++;
    else if (char === '"' || char === "'") {
      // Brackets, colons and slashes inside quotes belong to the value.
      while (++i < token.length && token[i] !== char) if (token[i] === "\\") i++;
    }
  }

  let name = token.slice(start);
  const important = name.endsWith("!") || name[0] === "!";
  if (name.endsWith("!")) name = name.slice(0, -1);
  else if (important) {
    name = name.slice(1);
    start++;
  }

  let group: number | string | undefined;
  let hasSlash = false;
  if (slash > start) {
    group = groupOf(name.slice(0, slash - start), all);
    hasSlash = group !== undefined;
    if (group === undefined || (typeof group === "number" && SLASH_GROUPS.includes(group))) {
      const whole = groupOf(name, all);
      if (whole !== undefined && whole !== group) {
        group = whole;
        hasSlash = false;
      }
    }
  } else group = groupOf(name, all);
  if (group === undefined) return NOT_TAILWIND;

  // A class name has no spaces, so the space keeps the variants and a CSS property apart.
  const scope = `${sortVariants(variants, all.ordered)}${important ? "!" : ""} `;
  if (typeof group === "string") return { scope: scope + group, group: 0, overrides: NONE };
  const overrides = all.conflicts.get(group) ?? NONE;
  const more = hasSlash && all.slashConflicts.get(group);
  return { scope, group, overrides: more ? [...overrides, ...more] : overrides };
}

/** Longer lists are merged without the caches: a cached piece can keep the whole list in memory. */
export const MAX_CACHED_LENGTH = 4096;
const tokens = createCache<Token>(2000, 128);

function mergeClasses(classes: string): string {
  const names = classes.trim().split(/\s+/);
  const cacheable = classes.length <= MAX_CACHED_LENGTH;
  const scopes = new Map<string, Set<number>>();
  let result = "";
  for (let i = names.length - 1; i >= 0; i--) {
    const name = names[i]!;
    const { scope, group, overrides } = cacheable ? tokens(name, parseToken) : parseToken(name);
    if (scope) {
      let taken = scopes.get(scope);
      if (!taken) scopes.set(scope, (taken = new Set()));
      else if (taken.has(group)) continue;
      taken.add(group);
      for (const other of overrides) taken.add(other);
    }
    result = result ? `${name} ${result}` : name;
  }
  return result;
}

const merged = createCache<string>(500, MAX_CACHED_LENGTH);

/** Keeps the last of the Tailwind classes that set the same thing. Results are cached. */
export function merge(classes: string): string {
  return merged(classes, mergeClasses);
}
