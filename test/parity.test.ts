import assert from "node:assert/strict";
import { test } from "node:test";
import clsx from "clsx";
import { twMerge } from "tailwind-merge";
import { cn, type ClassValue } from "../src/index.ts";
import { everyName, random, randomClass } from "./samples.ts";

test("every class conflicts with the same classes as in tailwind-merge", () => {
  const next = random(1);
  for (const name of everyName) {
    for (const other of [name, everyName[next(everyName.length)]!, randomClass(next)]) {
      for (const classes of [`${name} ${other}`, `${other} ${name}`]) assert.equal(cn(classes), twMerge(classes), classes);
    }
  }
});

test("long random lists give the same result as tailwind-merge", () => {
  const next = random(2);
  for (let i = 0; i < 40_000; i++) {
    const classes = Array.from({ length: 2 + next(25) }, () => randomClass(next)).join(next(20) ? " " : " \n\t ");
    assert.equal(cn(classes), twMerge(classes), classes);
    assert.equal(cn(...classes.split(" ")), twMerge(classes), classes);
  }
});

test("related classes give the same result as tailwind-merge", () => {
  const next = random(3);
  const families = Map.groupBy(everyName, (name) => name.split("-")[0]!);
  const lists = [...families.values()].filter((list) => list.length > 1);
  for (let i = 0; i < 40_000; i++) {
    const list = lists[next(lists.length)]!;
    const classes = Array.from({ length: 2 + next(6) }, () => list[next(list.length)]!).join(" ");
    assert.equal(cn(classes), twMerge(classes), classes);
  }
});

test("values are joined like clsx", () => {
  const values: ClassValue[][] = [[], ["a", "b"], ["a", null, undefined, false, true, 0, "", "b"], [["a", ["b", [false, "c"]]]], [{ a: true, b: 0, "c d": 1 }], [1, 2.5, NaN], ["a", { b: "x" }, [{ c: null, d: {} }]], [[]], [{}]];
  for (const value of values) assert.equal(cn(...value), clsx(...(value as Parameters<typeof clsx>)), JSON.stringify(value));
});

test("a leading ! works together with a /value", () => {
  assert.equal(cn("!leading-4 !text-lg/7"), "!text-lg/7");
  assert.equal(cn("!text-sm !text-lg/7"), "!text-lg/7");
});
