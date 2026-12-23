import { describe, expect, it } from "vitest";

import en from "../messages/en.json";
import id from "../messages/id.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(tree)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[next] = value;
    else Object.assign(out, flatten(value, next));
  }
  return out;
}

function placeholders(message: string): string[] {
  // Captures both {name} and ICU arguments like {count, plural, ...}.
  return [...message.matchAll(/\{\s*(\w+)\s*[,}]/g)].map((match) => match[1]).sort();
}

const enFlat = flatten(en as unknown as Tree);
const idFlat = flatten(id as unknown as Tree);

describe("i18n message catalogues", () => {
  it("define exactly the same keys in English and Bahasa Indonesia", () => {
    expect(Object.keys(idFlat).sort()).toEqual(Object.keys(enFlat).sort());
  });

  it("contain no empty strings", () => {
    for (const [key, value] of Object.entries(enFlat)) expect(value.trim(), `en: ${key}`).not.toBe("");
    for (const [key, value] of Object.entries(idFlat)) expect(value.trim(), `id: ${key}`).not.toBe("");
  });

  it("keep ICU placeholders identical across locales", () => {
    for (const key of Object.keys(enFlat)) {
      expect(placeholders(idFlat[key]), key).toEqual(placeholders(enFlat[key]));
    }
  });
});
