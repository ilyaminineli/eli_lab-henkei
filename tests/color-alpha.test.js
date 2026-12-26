import test from "node:test";
import assert from "node:assert/strict";
import { withAlpha } from "../js/render/color/with-alpha.js";

test("converts short, long and alpha-bearing hex colors", () => {
  assert.equal(withAlpha("#abc", "80"), "#aabbcc80");
  assert.equal(withAlpha("#FCF434", "55"), "#FCF43455");
  assert.equal(withAlpha("#12345678", "80"), "rgba(18, 52, 86, 0.23622)");
});
test("multiplies existing rgb/rgba alpha instead of concatenating invalid suffixes", () => {
  assert.equal(
    withAlpha("rgba(20, 180, 140, 0.4)", "28"),
    "rgba(20, 180, 140, 0.06275)",
  );
  assert.equal(
    withAlpha("rgb(20 180 140 / 40%)", "80"),
    "rgba(20, 180, 140, 0.20078)",
  );
});
test("supports hsl and named colors", () => {
  assert.equal(
    withAlpha("hsl(120 100% 50% / 50%)", "80"),
    "rgba(0, 255, 0, 0.25098)",
  );
  assert.equal(withAlpha("white", "ff"), "rgba(255, 255, 255, 1)");
});
test("rejects malformed alpha suffixes", () => {
  assert.throws(() => withAlpha("#fff", "1"), /two-digit hexadecimal/);
});
