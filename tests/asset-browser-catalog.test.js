import test from "node:test";
import assert from "node:assert/strict";
import { filterAssetBrowserItems } from "../js/scene/ui/render-asset-options.js";

const catalog = [
  { category: "BASIC OBJECTS", value: "shape:rect", label: "RECTANGLE" },
  { category: "SCENE PLATES", value: "scene:winter-archive", label: "WINTER ARCHIVE" },
  { category: "IMPORTED", value: "asset:photo-1", label: "PHOTO 01" },
  { category: "MATERIAL / PALETTES", value: "material:palette:nonbinary", label: "NONBINARY" },
  { category: "MATERIAL / EFFECTS", value: "material:effect:scanlines", label: "SCANLINES" },
];

test("asset browser searches labels, IDs and categories", () => {
  assert.deepEqual(filterAssetBrowserItems(catalog, "winter").map((item) => item.value), ["scene:winter-archive"]);
  assert.deepEqual(filterAssetBrowserItems(catalog, "material").map((item) => item.value), ["material:palette:nonbinary", "material:effect:scanlines"]);
  assert.deepEqual(filterAssetBrowserItems(catalog, "photo").map((item) => item.value), ["asset:photo-1"]);
});

test("asset browser combines category and search without mutating source catalog", () => {
  assert.deepEqual(filterAssetBrowserItems(catalog, "scan", "MATERIAL / EFFECTS").map((item) => item.value), ["material:effect:scanlines"]);
  assert.equal(filterAssetBrowserItems(catalog, "", "MATERIAL / PALETTES").length, 1);
  assert.equal(filterAssetBrowserItems(catalog, "", "UNKNOWN").length, 0);
  assert.equal(catalog.length, 5);
});
