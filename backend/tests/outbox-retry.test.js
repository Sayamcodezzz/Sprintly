import test from "node:test";
import assert from "node:assert/strict";
import { getOutboxRetryDelay } from "../src/utils/outbox-retry.js";

test("uses exponential retry delays", () => {
    assert.equal(getOutboxRetryDelay(1), 1000);
    assert.equal(getOutboxRetryDelay(2), 2000);
    assert.equal(getOutboxRetryDelay(3), 4000);
});

test("caps retry delay at sixty seconds", () => {
    assert.equal(getOutboxRetryDelay(7), 60000);
    assert.equal(getOutboxRetryDelay(10), 60000);
});

test("rejects invalid attempt numbers", () => {
    assert.throws(() => getOutboxRetryDelay(0), TypeError);
    assert.throws(() => getOutboxRetryDelay(1.5), TypeError);
});
