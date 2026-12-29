import test from "node:test";
import assert from "node:assert/strict";
import { formatOutputFilename } from "../js/output/output-filename.js";

test("output filenames expand profile tokens and sanitize path separators", () => {
  const name = formatOutputFilename(
    "{project}-{profile}-{scene}-f{start}-{end}",
    {
      project: { name: "Eikyotan / Station" },
      profile: {
        name: "Portrait master",
        frameRange: { startFrame: 12, endFrameExclusive: 38 },
        fps: 24,
      },
      scene: { name: "Archive:East" },
    },
    "zip",
  );
  assert.equal(
    name,
    "Eikyotan-Station-Portrait-master-Archive-East-f12-37.zip",
  );
  assert.ok(!name.includes("/") && !name.includes(".."));
});

test("output filenames replace unknown tokens without producing an unsafe empty path", () => {
  assert.equal(
    formatOutputFilename("{unknown}", {}, "webm"),
    "henkei-output.webm",
  );
});
