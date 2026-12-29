import test from "node:test";
import assert from "node:assert/strict";
import {
  createPngSequenceArchive,
  crc32,
} from "../js/output/create-png-sequence-archive.js";
test("CRC32 matches the standard checksum vector", () => {
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});
test("PNG sequence archive contains local and central directory entries", async () => {
  const archive = await createPngSequenceArchive([
    { filename: "frame-000001.png", blob: new Blob(["one"]) },
    { filename: "frame-000002.png", blob: new Blob(["two"]) },
  ]);
  const bytes = new Uint8Array(await archive.arrayBuffer()),
    view = new DataView(bytes.buffer);
  assert.equal(archive.type, "application/zip");
  assert.equal(view.getUint32(0, true), 0x04034b50);
  const centralOffset = view.getUint32(bytes.length - 22 + 16, true);
  assert.equal(view.getUint32(centralOffset, true), 0x02014b50);
  assert.equal(view.getUint16(bytes.length - 22 + 10, true), 2);
  const names = new TextDecoder().decode(bytes);
  assert.ok(names.includes("frame-000001.png"));
  assert.ok(names.includes("frame-000002.png"));
});
test("PNG sequence archive rejects unsafe and duplicate names", async () => {
  const blob = new Blob(["frame"]);
  await assert.rejects(
    createPngSequenceArchive([
      { filename: "same.png", blob },
      { filename: "same.png", blob },
    ]),
    /unique/,
  );
  await assert.rejects(
    createPngSequenceArchive([{ filename: "../escape.png", blob }]),
    /plain file names/,
  );
});
