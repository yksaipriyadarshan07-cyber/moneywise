import assert from 'node:assert/strict';
import { inspect } from 'node:util';

function show(value) {
  return inspect(value, { depth: 5, breakLength: 100 });
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function matchesSubset(actual, expected, path = 'value') {
  if (Array.isArray(expected)) {
    assert.ok(Array.isArray(actual), `${path}: expected an array, received ${show(actual)}`);
    assert.equal(actual.length, expected.length, `${path}: array length differs`);
    expected.forEach((item, index) => matchesSubset(actual[index], item, `${path}[${index}]`));
    return;
  }

  if (isPlainObject(expected)) {
    assert.ok(isPlainObject(actual), `${path}: expected an object, received ${show(actual)}`);
    for (const key of Object.keys(expected)) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(actual, key),
        `${path}: missing property "${key}"`,
      );
      matchesSubset(actual[key], expected[key], `${path}.${key}`);
    }
    return;
  }

  assert.deepStrictEqual(actual, expected, `${path}: values differ`);
}

/**
 * Small zero-dependency assertion helper for node:test so the utility tests
 * can run with plain Node (no test framework or native binaries required).
 */
export function expect(actual) {
  const matchers = {
    toBe(expected) {
      assert.ok(Object.is(actual, expected), `Expected ${show(actual)} to be ${show(expected)}`);
    },
    toEqual(expected) {
      assert.deepStrictEqual(actual, expected);
    },
    toBeNull() {
      assert.strictEqual(actual, null, `Expected ${show(actual)} to be null`);
    },
    toBeUndefined() {
      assert.strictEqual(actual, undefined, `Expected ${show(actual)} to be undefined`);
    },
    toBeCloseTo(expected, digits = 2) {
      const tolerance = 10 ** -digits / 2;
      assert.ok(
        typeof actual === 'number' && Math.abs(actual - expected) < tolerance,
        `Expected ${show(actual)} to be close to ${expected} (precision ${digits})`,
      );
    },
    toMatch(pattern) {
      if (pattern instanceof RegExp) {
        assert.match(String(actual), pattern);
      } else {
        assert.ok(String(actual).includes(String(pattern)), `Expected ${show(actual)} to include ${show(pattern)}`);
      }
    },
    toMatchObject(expected) {
      matchesSubset(actual, expected);
    },
    toHaveProperty(key) {
      assert.ok(
        actual !== null && actual !== undefined && Object.prototype.hasOwnProperty.call(actual, key),
        `Expected value to have property ${show(key)}`,
      );
    },
  };

  const negated = {
    toBe(expected) {
      assert.ok(!Object.is(actual, expected), `Expected ${show(actual)} not to be ${show(expected)}`);
    },
    toEqual(expected) {
      assert.notDeepStrictEqual(actual, expected);
    },
    toBeNull() {
      assert.notStrictEqual(actual, null, 'Expected value not to be null');
    },
    toBeUndefined() {
      assert.notStrictEqual(actual, undefined, 'Expected value not to be undefined');
    },
    toMatch(pattern) {
      if (pattern instanceof RegExp) {
        assert.doesNotMatch(String(actual), pattern);
      } else {
        assert.ok(!String(actual).includes(String(pattern)), `Expected value not to include ${show(pattern)}`);
      }
    },
    toHaveProperty(key) {
      assert.ok(
        actual === null || actual === undefined || !Object.prototype.hasOwnProperty.call(actual, key),
        `Expected value not to have property ${show(key)}`,
      );
    },
  };

  return { ...matchers, not: negated };
}
