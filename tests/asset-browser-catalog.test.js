import test from "node:test";
import assert from "node:assert/strict";
import {
  filterAssetBrowserItems,
  renderAssetBrowser,
} from "../js/scene/ui/render-asset-options.js";

const catalog = [
  { category: "BASIC OBJECTS", value: "shape:rect", label: "RECTANGLE" },
  {
    category: "SCENE PLATES",
    value: "scene:winter-archive",
    label: "WINTER ARCHIVE",
  },
  { category: "IMPORTED", value: "asset:photo-1", label: "PHOTO 01" },
  {
    category: "MATERIAL / PALETTES",
    value: "material:palette:nonbinary",
    label: "NONBINARY",
  },
  {
    category: "MATERIAL / EFFECTS",
    value: "material:effect:scanlines",
    label: "SCANLINES",
  },
];

test("asset browser searches labels, IDs and categories", () => {
  assert.deepEqual(
    filterAssetBrowserItems(catalog, "winter").map((item) => item.value),
    ["scene:winter-archive"],
  );
  assert.deepEqual(
    filterAssetBrowserItems(catalog, "material").map((item) => item.value),
    ["material:palette:nonbinary", "material:effect:scanlines"],
  );
  assert.deepEqual(
    filterAssetBrowserItems(catalog, "photo").map((item) => item.value),
    ["asset:photo-1"],
  );
});

test("asset browser combines category and search without mutating source catalog", () => {
  assert.deepEqual(
    filterAssetBrowserItems(catalog, "scan", "MATERIAL / EFFECTS").map(
      (item) => item.value,
    ),
    ["material:effect:scanlines"],
  );
  assert.equal(
    filterAssetBrowserItems(catalog, "", "MATERIAL / PALETTES").length,
    1,
  );
  assert.equal(filterAssetBrowserItems(catalog, "", "UNKNOWN").length, 0);
  assert.equal(catalog.length, 5);
});

class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.parentElement = null;
    this._textContent = "";
  }
  set textContent(value) {
    this._textContent = value;
    if (value === "") this.replaceChildren();
  }
  get textContent() {
    return this._textContent;
  }
  append(child) {
    child.parentElement = this;
    this.children.push(child);
  }
  replaceChildren(...children) {
    this.children = [];
    for (const child of children) this.append(child);
  }
  addEventListener(type, callback) {
    this.listeners[type] = callback;
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  focus() {
    globalThis.document.activeElement = this;
  }
  contains(target) {
    return (
      this === target || this.children.some((child) => child.contains(target))
    );
  }
  querySelectorAll(selector) {
    const tag = selector.toUpperCase();
    return this.children.flatMap((child) => [
      ...(child.tagName === tag ? [child] : []),
      ...child.querySelectorAll(selector),
    ]);
  }
  click() {
    this.listeners.click?.();
  }
}

function setupBrowser() {
  globalThis.document = {
    activeElement: null,
    createElement: (tagName) => new FakeElement(tagName),
  };
  const categoryRoot = new FakeElement("nav");
  const itemRoot = new FakeElement("div");
  const select = new FakeElement("select");
  for (const category of [...new Set(catalog.map((item) => item.category))]) {
    const group = new FakeElement("optgroup");
    group.label = category;
    for (const item of catalog.filter((entry) => entry.category === category)) {
      const option = new FakeElement("option");
      option.value = item.value;
      option.textContent = item.label;
      group.append(option);
    }
    select.append(group);
  }
  let activeCategory = "ALL";
  const render = () =>
    renderAssetBrowser(categoryRoot, itemRoot, select, {
      activeCategory,
      onChoose(value, category) {
        if (category) activeCategory = category;
        render();
      },
    });
  render();
  return { categoryRoot, itemRoot, render };
}

test("category activation preserves keyboard focus after the browser rerenders", () => {
  const { categoryRoot } = setupBrowser();
  const category = categoryRoot.children.find(
    (button) => button.dataset.category === "SCENE PLATES",
  );
  category.focus();
  category.click();
  assert.equal(document.activeElement.dataset.category, "SCENE PLATES");
  assert.equal(document.activeElement.attributes["aria-pressed"], "true");
});

test("entry activation preserves keyboard focus after the browser rerenders", () => {
  const { itemRoot } = setupBrowser();
  const entry = itemRoot.children.find(
    (button) => button.dataset.assetValue === "scene:winter-archive",
  );
  entry.focus();
  entry.click();
  assert.equal(
    document.activeElement.dataset.assetValue,
    "scene:winter-archive",
  );
});
