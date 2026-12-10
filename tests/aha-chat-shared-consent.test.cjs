const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function setup() {
  const storage = new Map();
  const source = fs.readFileSync("js/ahaChatMemoryControls.js", "utf8");
  const localStorage = {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, String(value)); },
    removeItem(key) { storage.delete(key); }
  };
  const tab = () => {
    const window = { localStorage };
    vm.runInNewContext(source, { window });
    return window.AHAChatMemoryControls.create();
  };
  return { first: tab(), second: tab(), tab };
}

const keys = ["saveNewInsights", "useExistingMemory"];
function guard(tab, key) {
  return key === keys[0] ? tab.createAhaSavingGuard() : tab.createAhaMemoryUseGuard();
}

for (const key of keys) {
  const otherKey = keys.find(other => other !== key);
  test(`${key}: revocation in a second tab cannot reauthorize in-flight work`, () => {
    const { first, second, tab } = setup();
    const running = guard(first, key);
    const independent = guard(first, otherKey);
    second.setAhaMemoryControl(key, false);
    tab().setAhaMemoryControl(key, true);
    assert.equal(running(), false);
    assert.equal(independent(), true);
    assert.equal(guard(first, key)(), true);
  });

  test(`${key}: reset does not authorize work revoked in another tab`, () => {
    const { first, second } = setup();
    const running = guard(first, key);
    second.setAhaMemoryControl(key, false);
    second.resetAhaMemoryControls();
    assert.equal(running(), false);
    assert.equal(guard(first, key)(), true);
  });

  test(`${key}: work begun while off remains off after another tab enables it`, () => {
    const { first, second } = setup();
    second.setAhaMemoryControl(key, false);
    const running = guard(first, key);
    second.setAhaMemoryControl(key, true);
    assert.equal(running(), false);
    assert.equal(guard(first, key)(), true);
  });
}
