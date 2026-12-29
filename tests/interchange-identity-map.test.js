import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createProject } from "../js/core/project/create-project.js";
import { parseNativeProject } from "../js/core/project/parse-native-project.js";
import { serializeNativeProject } from "../js/core/project/serialize-native-project.js";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const read = (relative) =>
  JSON.parse(fs.readFileSync(path.join(root, relative), "utf8"));
const cases = [
  {
    name: "SVG Composer",
    map: read("../interchange/identity-maps/svg-composer-v1.json"),
    fixture: read("../interchange/fixtures/svg-composer-vector-tree-v1.json"),
  },
  {
    name: "Video Editor",
    map: read("../interchange/identity-maps/video-editor-v1.json"),
    fixture: read(
      "../interchange/fixtures/video-editor-temporal-remap-v1.json",
    ),
  },
];

function sourceKey(source) {
  return [
    source.kind,
    source.scopeKind,
    source.scopeId,
    source.id ?? source.locator?.value,
  ].join("|");
}
function targetKey(target) {
  return [target.kind, target.scopeKind, target.scopeId, target.id].join("|");
}
function indexMap(map) {
  return new Map(map.entries.map((entry) => [entry.entryId, entry]));
}
function assertMap(map, fixture) {
  assert.equal(map.format, "ELI-LAB-SOURCE-IDENTITY-MAP");
  assert.equal(map.formatVersion, 1);
  assert.equal(map.source.revision, fixture.source.revision);
  assert.equal(
    map.source.projectId,
    fixture.payload.id ?? fixture.payload.project.id,
  );
  assert.equal(map.provenance.mappingMethod, "fixture-authored");
  assert.equal(map.provenance.sourceRevision, map.source.revision);
  assert.equal(map.provenance.sourceProjectId, map.source.projectId);
  assert.equal(map.provenance.fixtureId, fixture.fixtureId);
  assert.equal(map.target.format, "ELIHK");
  assert.equal(map.target.schemaVersion, 2);

  const entries = indexMap(map);
  assert.equal(entries.size, map.entries.length, "entry IDs must be unique");
  const sources = new Set();
  const targets = new Set();
  const targetReverse = new Map();

  for (const entry of map.entries) {
    const sk = sourceKey(entry.source);
    const tk = targetKey(entry.target);
    if (entry.identityPolicy === "preserve")
      assert.equal(
        entry.source.id,
        entry.target.id,
        "preserved identity must retain the exact ID",
      );
    assert.ok(!sources.has(sk), "duplicate source identity: " + sk);
    assert.ok(!targets.has(tk), "duplicate target identity: " + tk);
    sources.add(sk);
    targets.add(tk);
    targetReverse.set(tk, sk);

    if (entry.source.identityStrength === "stable-id") {
      assert.equal(typeof entry.source.id, "string");
      assert.ok(entry.source.id.length > 0);
    } else {
      assert.equal(entry.source.identityStrength, "structural-locator");
      assert.equal(entry.source.id, null);
      assert.ok(entry.source.locator?.value);
    }
    if (entry.ownerEntryId)
      assert.ok(
        entries.has(entry.ownerEntryId),
        "missing owner " + entry.ownerEntryId,
      );
    for (const reference of entry.references ?? [])
      assert.ok(
        entries.has(reference.targetEntryId),
        "missing reference " + reference.targetEntryId,
      );
    if (entry.cloneOf) {
      assert.equal(entry.identityPolicy, "clone");
      const original = map.entries.find(
        (candidate) =>
          candidate.source.kind === entry.cloneOf.sourceKind &&
          candidate.source.id === entry.cloneOf.sourceId &&
          candidate.source.scopeKind === entry.cloneOf.sourceScopeKind &&
          candidate.source.scopeId === entry.cloneOf.sourceScopeId,
      );
      assert.ok(original, "clone lineage source must be mapped");
      assert.notEqual(
        entry.target.id,
        original.target.id,
        "clone target identity must be distinct",
      );
    }
    for (const related of entry.target.relatedIdentities ?? []) {
      const relatedKey = [
        related.kind,
        entry.target.scopeKind,
        entry.target.scopeId,
        related.id,
      ].join("|");
      assert.ok(!targets.has(relatedKey), "related target identity collides");
      targets.add(relatedKey);
      targetReverse.set(relatedKey, sk);
    }
  }

  for (const entity of fixture.entities) {
    const match = map.entries.filter(
      (entry) =>
        entry.source.kind === entity.kind &&
        entry.source.id === entity.sourceId,
    );
    assert.equal(
      match.length,
      1,
      "fixture source entity must map exactly once: " +
        entity.kind +
        "/" +
        entity.sourceId,
    );
  }

  const roundTrip = JSON.parse(JSON.stringify(map));
  assert.deepEqual(roundTrip, map);
  const sourceToTarget = new Map(
    roundTrip.entries.map((entry) => [
      sourceKey(entry.source),
      targetKey(entry.target),
    ]),
  );
  for (const entry of roundTrip.entries) {
    assert.equal(
      sourceToTarget.get(sourceKey(entry.source)),
      targetKey(entry.target),
    );
    assert.equal(
      targetReverse.get(targetKey(entry.target)),
      sourceKey(entry.source),
    );
  }
}

test("SVG Composer identity map preserves nested tree, definitions and reusable instance references", () => {
  const { map, fixture } = cases[0];
  assertMap(map, fixture);
  const entries = indexMap(map);
  assert.equal(entries.get("svg-node-path").ownerEntryId, "svg-node-root");
  assert.equal(entries.get("svg-node-use").ownerEntryId, "svg-node-root");
  assert.deepEqual(entries.get("svg-node-use").references, [
    { relation: "href-fragment", targetEntryId: "svg-def-symbol" },
  ]);
  assert.deepEqual(entries.get("svg-node-path").references, [
    { relation: "svg-url-fragment:stroke", targetEntryId: "svg-def-gradient" },
  ]);
  assert.equal(
    entries.get("svg-gradient-stop-0").source.identityStrength,
    "structural-locator",
  );
  assert.equal(entries.get("svg-gradient-stop-0").disposition, "extension");
  assert.equal(
    fixture.payload.layers[0].tree.children[1].nodeId,
    "svg-node-use",
  );
  assert.equal(
    fixture.payload.layers[0].tree.children[1].attrs.href,
    "#svg-def-symbol",
  );
});

test("Video Editor identity map shares assets and separates cloned realisation identities", () => {
  const { map, fixture } = cases[1];
  assertMap(map, fixture);
  const entries = indexMap(map);
  const asset = entries.get("ve-asset");
  assert.equal(asset.identityPolicy, "shared");
  assert.equal(asset.sharedGroupId, "ve-project-assets");
  assert.equal(asset.target.relatedIdentities[0].kind, "asset-source");

  for (const pair of fixture.expected.realisationClone.pairs) {
    const kind =
      { automationLane: "automation-lane", motionPath: "motion-path" }[
        pair.kind
      ] ?? pair.kind.toLowerCase();
    const original = map.entries.find(
      (entry) =>
        entry.source.kind === kind && entry.source.id === pair.sourceId,
    );
    const clone = map.entries.find(
      (entry) => entry.source.kind === kind && entry.source.id === pair.cloneId,
    );
    assert.ok(original, "missing original " + pair.sourceId);
    assert.ok(clone, "missing clone " + pair.cloneId);
    assert.notEqual(original.target.id, clone.target.id);
    assert.equal(clone.identityPolicy, "clone");
  }

  assert.equal(
    entries.get("ve-clip-main").references[0].targetEntryId,
    "ve-asset",
  );
  assert.equal(
    entries.get("ve-clip-alt").references[0].targetEntryId,
    "ve-asset",
  );
  assert.equal(entries.get("ve-automation-main").disposition, "deferred");
  assert.equal(entries.get("ve-motion-main").disposition, "deferred");
  assert.equal(entries.get("ve-remap-point-main").disposition, "deferred");
});

test("identity maps persist inside the canonical ELIHK extension without regenerating IDs", () => {
  for (const { map } of cases) {
    const project = createProject({
      id: map.target.projectId,
      name: "Identity Map Round Trip",
    });
    project.extensions[map.target.extensionNamespace] = {
      format: "ELI-LAB-IDENTITY-REGISTRY",
      version: 1,
      maps: [map],
    };
    const serialized = serializeNativeProject(project);
    const restored = parseNativeProject(serialized);
    const restoredMap =
      restored.extensions[map.target.extensionNamespace].maps[0];
    assert.deepEqual(restoredMap, map);
    assert.equal(restoredMap.entries[0].target.id, map.entries[0].target.id);
  }
});
