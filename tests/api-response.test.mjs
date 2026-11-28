import test from "node:test";
import assert from "node:assert/strict";
import { readApiResponse } from "../src/care/apiResponse.ts";

test("static host HTML fallbacks and malformed API bodies cannot report a successful save", async () => {
  for (const response of [
    new Response("<!doctype html>app", {
      status: 200,
      headers: { "Content-Type": "text/html" },
    }),
    ...["null", "[]", "broken"].map(
      (body) =>
        new Response(body, { headers: { "Content-Type": "application/json" } }),
    ),
  ]) {
    await assert.rejects(readApiResponse(response), /invalid_api_response/);
  }
});
test("API JSON responses preserve revision conflicts and structured results", async () => {
  await assert.rejects(
    readApiResponse(
      Response.json({ error: "revision_conflict" }, { status: 409 }),
    ),
    /revision_conflict/,
  );
  assert.deepEqual(await readApiResponse(Response.json({ revision: 2 })), {
    revision: 2,
  });
});
