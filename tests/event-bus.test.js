import test from "node:test";
import assert from "node:assert/strict";
import { createEventBus } from "../js/core/event-bus.js";

test("delivers event details and supports unsubscribe", () => {
  const bus = createEventBus();
  const received = [];
  const off = bus.on("project:changed", (detail) => received.push(detail));
  bus.emit("project:changed", { revision: 2 });
  off();
  bus.emit("project:changed", { revision: 3 });
  assert.deepEqual(received, [{ revision: 2 }]);
});
