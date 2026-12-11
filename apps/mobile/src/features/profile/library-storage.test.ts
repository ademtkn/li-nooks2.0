import assert from "node:assert/strict";
import test from "node:test";
import { type KeyValueStorage, createLibraryStorage, libraryScopeKey } from "./library-storage";
const parentA = "00000000-0000-4000-8000-000000000001";
const parentB = "00000000-0000-4000-8000-000000000002";
function harness() {
  const data = new Map<string, string>();
  const storage: KeyValueStorage = {
    getItem: async (key) => data.get(key) ?? null,
    setItem: async (key, value) => {
      data.set(key, value);
    },
  };
  return { data, storage, library: createLibraryStorage(storage) };
}
test("favorites persist only IDs and remain isolated by both authenticated parent and child", async () => {
  const { data, library } = harness();
  const scope = { userId: parentA, kidId: 1 };
  await library.toggle(scope, 42);
  assert.deepEqual(await library.load(scope), [42]);
  assert.deepEqual(await library.load({ userId: parentA, kidId: 2 }), []);
  assert.deepEqual(await library.load({ userId: parentB, kidId: 1 }), []);
  assert.equal(data.get(libraryScopeKey(scope)), JSON.stringify({ version: 1, ids: [42] }));
  assert.doesNotMatch([...data.values()].join(""), /https:|token|password|signature/);
  assert.deepEqual(await library.toggle(scope, 42), []);
});
test("concurrent favorite changes serialize without losing another selection", async () => {
  const { library } = harness();
  const scope = { userId: parentA, kidId: 1 };
  await Promise.all([
    library.toggle(scope, 10),
    library.toggle(scope, 11),
    library.toggle(scope, 12),
  ]);
  assert.deepEqual(await library.load(scope), [12, 11, 10]);
  await Promise.all([library.toggle(scope, 12), library.toggle(scope, 12)]);
  assert.deepEqual(await library.load(scope), [12, 11, 10]);
});
test("a failed device write cannot produce a successful favorite state or poison the next retry", async () => {
  const { storage, data } = harness();
  let fail = true;
  const library = createLibraryStorage({
    ...storage,
    setItem: async (key, value) => {
      if (fail) throw new Error("Synthetic storage failure");
      data.set(key, value);
    },
  });
  const scope = { userId: parentA, kidId: 1 };
  await assert.rejects(library.toggle(scope, 10));
  assert.deepEqual(await library.load(scope), []);
  fail = false;
  assert.deepEqual(await library.toggle(scope, 10), [10]);
  assert.throws(() => library.toggle(scope, -1));
  data.set(libraryScopeKey(scope), "not JSON");
  await assert.rejects(library.load(scope));
});
