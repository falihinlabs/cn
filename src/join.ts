export type ClassValue = string | number | bigint | boolean | null | undefined | ClassValue[] | { [name: string]: unknown };

/** Joins class names. Falsy values are skipped; objects add the keys whose value is truthy (own keys only). */
export function join(values: readonly ClassValue[]): string {
  let result = "";
  for (let i = 0; i < values.length; i++) {
    const value = values[i];
    if (!value) continue;
    let part = "";
    if (typeof value === "string") part = value;
    else if (typeof value === "number") part = String(value);
    else if (Array.isArray(value)) part = join(value);
    else if (typeof value === "object") for (const name of Object.keys(value)) if (value[name]) part += part ? ` ${name}` : name;
    if (part) result += result ? ` ${part}` : part;
  }
  return result;
}
