import test from "node:test";
import assert from "node:assert/strict";
import * as healthRoute from "../app/api/ai-core/health/route.js";
import * as inferenceRoute from "../app/api/ai-core/inference/route.js";
import * as tasksRoute from "../app/api/ai-core/tasks/route.js";

test("AI Core route handlers export the expected verbs", () => {
  assert.equal(typeof healthRoute.GET, "function");
  assert.equal(typeof inferenceRoute.POST, "function");
  assert.equal(typeof tasksRoute.POST, "function");
  assert.equal(typeof tasksRoute.GET, "function");
});

test("AI Core routes run on the Node runtime and are never cached", () => {
  for (const route of [healthRoute, inferenceRoute, tasksRoute]) {
    assert.equal(route.runtime, "nodejs");
    assert.equal(route.dynamic, "force-dynamic");
  }
});
