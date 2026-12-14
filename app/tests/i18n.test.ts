// Every studio language has every English key, with the same {placeholders}, and no empty text.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { de } from '../src/core/lang/de.ts';
import { en } from '../src/core/lang/en.ts';
import { es } from '../src/core/lang/es.ts';
import { hy } from '../src/core/lang/hy.ts';
import { it } from '../src/core/lang/it.ts';
import { ru } from '../src/core/lang/ru.ts';

const holes = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

for (const [code, texts] of Object.entries({ ru, hy, es, it, de })) {
  test(`${code} has every key with the same placeholders`, () => {
    assert.deepEqual(Object.keys(texts).sort(), Object.keys(en).sort());
    for (const [key, text] of Object.entries(en)) {
      const own = (texts as Record<string, string>)[key]!;
      assert.ok(own.trim().length > 0, `${code}.${key} is empty`);
      assert.deepEqual(holes(own), holes(text), `${code}.${key} placeholders`);
    }
  });
}