import test from "node:test";
import assert from "node:assert/strict";
import { createProject } from "../js/core/project/create-project.js";
import {
  relinkExternalAssetSource,
  resolveExternalAssetSource,
  resolveProjectExternalAssetSources,
} from "../js/core/assets/resolve-external-asset-source.js";

function externalAsset(overrides = {}) {
  return {
    id: "asset-external",
    name: "footage.mov",
    mimeType: "video/quicktime",
    source: {
      id: "source-external",
      kind: "external",
      availability: "unresolved",
      locator: { type: "relative-path", path: "media/footage.mov" },
      mimeType: "video/quicktime",
      provenance: { originalName: "footage.mov", revision: 2 },
    },
    ...overrides,
  };
}

test("relative path resolution uses an explicit adapter and returns an ephemeral resource", async () => {
  const file = { name: "footage.mov", type: "video/quicktime", size: 128 };
  let received;
  const result = await resolveExternalAssetSource(externalAsset(), {
    resolveFilePath: async (locator) => {
      received = locator;
      return file;
    },
  });
  assert.equal(received.path, "media/footage.mov");
  assert.equal(result.assetId, "asset-external");
  assert.equal(result.sourceId, "source-external");
  assert.equal(result.status, "available");
  assert.equal(result.availability, "available");
  assert.equal(result.resource, file);
  assert.deepEqual(result.metadata, {
    name: "footage.mov",
    mimeType: "video/quicktime",
    size: 128,
    lastModified: null,
  });
});

test("missing files, denied permissions and unsupported locators have distinct results", async () => {
  const missing = await resolveExternalAssetSource(externalAsset(), {
    resolveFilePath: async () => {
      const error = new Error("gone");
      error.name = "NotFoundError";
      throw error;
    },
  });
  assert.equal(missing.status, "missing");
  assert.equal(missing.availability, "missing");

  const denied = await resolveExternalAssetSource(externalAsset(), {
    resolveFilePath: async () => {
      const error = new Error("denied");
      error.name = "NotAllowedError";
      throw error;
    },
  });
  assert.equal(denied.status, "permission-denied");
  assert.equal(denied.availability, "unresolved");

  const unsupported = await resolveExternalAssetSource(
    externalAsset({
      source: {
        ...externalAsset().source,
        locator: { type: "device-path", path: "/dev/video0" },
      },
    }),
  );
  assert.equal(unsupported.status, "unsupported-locator");
});

test("URI resolution classifies HTTP missing, permission and successful responses", async () => {
  const asset = externalAsset({
    source: {
      ...externalAsset().source,
      locator: { type: "uri", uri: "https://media.example/clip.mov" },
    },
  });
  const missing = await resolveExternalAssetSource(asset, {
    fetchResource: async () => ({ ok: false, status: 404 }),
  });
  assert.equal(missing.status, "missing");
  const denied = await resolveExternalAssetSource(asset, {
    fetchResource: async () => ({ ok: false, status: 403 }),
  });
  assert.equal(denied.status, "permission-denied");
  const blob = { type: "video/quicktime", size: 256 };
  const available = await resolveExternalAssetSource(asset, {
    fetchResource: async () => ({ ok: true, resource: blob }),
  });
  assert.equal(available.status, "available");
  assert.equal(available.resource, blob);
});

test("unsupported schemes and path traversal are rejected before adapters run", async () => {
  let called = false;
  const badUri = await resolveExternalAssetSource(
    externalAsset({
      source: {
        ...externalAsset().source,
        locator: { type: "uri", uri: "file:///etc/passwd" },
      },
    }),
    {
      fetchResource: async () => {
        called = true;
      },
    },
  );
  assert.equal(badUri.reason, "unsupported-scheme");
  const traversal = await resolveExternalAssetSource(
    externalAsset({
      source: {
        ...externalAsset().source,
        locator: { type: "relative-path", path: "../secret.mov" },
      },
    }),
    {
      resolveFilePath: async () => {
        called = true;
      },
    },
  );
  assert.equal(traversal.reason, "path-escapes-project-root");
  assert.equal(called, false);
});

test("browser-file locator requires a fresh session resource after project reopen", async () => {
  const asset = externalAsset({
    source: {
      ...externalAsset().source,
      locator: { type: "browser-file", name: "footage.mov", size: 128 },
    },
  });
  const unavailable = await resolveExternalAssetSource(asset);
  assert.equal(unavailable.reason, "relink-required");
  const file = { name: "footage.mov", type: "video/quicktime", size: 128 };
  const available = await resolveExternalAssetSource(asset, {
    getBrowserFile: async () => file,
  });
  assert.equal(available.status, "available");
});

test("external relinking preserves asset and source IDs and never persists a File object", () => {
  const asset = externalAsset();
  const next = relinkExternalAssetSource(
    asset,
    {
      locator: {
        type: "browser-file",
        name: "new-footage.mov",
        size: 1024,
        lastModified: 1234,
      },
      name: "new-footage.mov",
      mimeType: "video/quicktime",
      size: 1024,
      lastModified: 1234,
    },
    { now: "2026-12-27T12:00:00.000Z" },
  );
  assert.equal(next.id, asset.id);
  assert.equal(next.source.id, asset.source.id);
  assert.equal(next.source.kind, "external");
  assert.equal(next.source.availability, "unresolved");
  assert.equal(next.source.provenance.revision, 3);
  assert.equal(next.source.provenance.lastRelinkedName, "new-footage.mov");
  assert.equal("data" in next, false);
  assert.equal("resource" in next.source, false);
});

test("project resolver processes only external assets and does not mutate project state", async () => {
  const project = createProject();
  const external = externalAsset();
  project.assets.push(external, {
    id: "embedded",
    name: "still.png",
    data: "data:image/png;base64,AA==",
    source: {
      id: "source-embedded",
      kind: "embedded",
      availability: "available",
      locator: { type: "embedded" },
      provenance: {},
    },
  });
  const before = structuredClone(project);
  const results = await resolveProjectExternalAssetSources(project, {
    resolveFilePath: async () => ({
      name: "footage.mov",
      type: "video/quicktime",
      size: 1,
    }),
  });
  assert.equal(results.length, 1);
  assert.equal(results[0].sourceId, "source-external");
  assert.deepEqual(project, before);
});
