import test from "node:test";
import assert from "node:assert/strict";
import { createMessageDeduplicator } from "../src/utils/message-deduplicator.js";

test("accepts a message once and identifies repeated delivery", () => {
    const cache = createMessageDeduplicator();
    assert.equal(cache.hasProcessed("message-1"), false);
    assert.equal(cache.hasProcessed("message-1"), true);
});

test("allows a message again after its TTL expires", () => {
    let currentTime = 1000;
    const cache = createMessageDeduplicator({ ttlMs: 500, now: () => currentTime });
    assert.equal(cache.hasProcessed("message-1"), false);
    currentTime += 501;
    assert.equal(cache.hasProcessed("message-1"), false);
});

test("evicts oldest entries when capacity is reached", () => {
    const cache = createMessageDeduplicator({ maxEntries: 2, ttlMs: 10000 });
    assert.equal(cache.hasProcessed("one"), false);
    assert.equal(cache.hasProcessed("two"), false);
    assert.equal(cache.hasProcessed("three"), false);
    assert.equal(cache.size, 2);
    assert.equal(cache.hasProcessed("one"), false);
});

test("does not cache invalid message IDs", () => {
    const cache = createMessageDeduplicator();
    assert.equal(cache.hasProcessed(""), false);
    assert.equal(cache.hasProcessed(null), false);
});
