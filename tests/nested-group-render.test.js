import test from "node:test";
import assert from "node:assert/strict";
import { renderLayer } from "../js/scene/render/render-layer.js";

function installSvgDocument() {
  globalThis.document = {
    createElementNS(_namespace, tag) {
      return {
        tag,
        attributes: {},
        children: [],
        dataset: {},
        setAttribute(key, value) { this.attributes[key] = String(value); },
        append(child) { this.children.push(child); },
      };
    },
  };
}
const group = (overrides = {}) => ({
  id: "group-a", type: "group", name: "Group A",
  x: 100, y: 50, width: 200, height: 100, rotation: 90,
  opacity: 0.8, visible: true, isolation: "isolated",
  blendMode: "source-over", children: [], ...overrides,
});

test("recursively renders nested group children in parent-local coordinates", () => {
  installSvgDocument();
  try {
    const layer = group({
      children: [
        { id: "rect-a", type: "rect", x: 10, y: 20, width: 40, height: 30,
          fill: "#fff", opacity: 1, visible: true },
        group({
          id: "group-b", x: 5, y: 6, width: 50, height: 40, rotation: 0,
          children: [
            { id: "rect-b", type: "rect", x: 2, y: 3, width: 8, height: 9,
              fill: "#000", opacity: 1, visible: true },
          ],
        }),
      ],
    });
    const node = renderLayer(layer);
    assert.equal(node.tag, "g");
    assert.equal(node.dataset.layerId, "group-a");
    assert.equal(node.attributes.opacity, "0.8");
    assert.equal(node.children.length, 2);
    assert.equal(node.children[0].tag, "rect");
    assert.equal(node.children[0].attributes.x, "10");
    assert.equal(node.children[1].dataset.layerId, "group-b");
    assert.equal(node.children[1].children[0].attributes.x, "2");
  } finally {
    delete globalThis.document;
  }
});

test("nested selection is propagated and group selection draws its frame", () => {
  installSvgDocument();
  try {
    const layer = group({
      children: [
        { id: "child", type: "rect", x: 0, y: 0, width: 20, height: 20,
          fill: "#fff", opacity: 1, visible: true },
      ],
    });
    const selectedChild = renderLayer(layer, false, [], { selectedLayerId: "child" });
    assert.equal(selectedChild.children[0].attributes.stroke, "var(--selection)");
    assert.equal(selectedChild.children[0].dataset.layerId, "child");
    const selectedGroup = renderLayer(layer, true);
    assert.equal(selectedGroup.children.at(-1).tag, "rect");
    assert.equal(selectedGroup.children.at(-1).attributes.stroke, "var(--selection)");
  } finally {
    delete globalThis.document;
  }
});

test("invisible groups suppress their entire subtree", () => {
  installSvgDocument();
  try {
    assert.equal(renderLayer(group({ visible: false })), null);
  } finally {
    delete globalThis.document;
  }
});
