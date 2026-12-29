from __future__ import annotations

import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 4175
BASE_URL = f"http://127.0.0.1:{PORT}/"


def wait_for_server(process: subprocess.Popen) -> None:
    for _ in range(60):
        if process.poll() is not None:
            raise RuntimeError("Static server exited before becoming ready.")
        try:
            urllib.request.urlopen(BASE_URL, timeout=1).close()
            return
        except Exception:
            time.sleep(0.25)
    raise TimeoutError("Static server did not become ready.")


def main() -> None:
    server = subprocess.Popen(
        [sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
        cwd=ROOT,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    try:
        wait_for_server(server)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch()
            page = browser.new_page(viewport={"width": 1365, "height": 900})
            errors: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(BASE_URL, wait_until="networkidle")
            result = page.evaluate(
                """async () => {
                  const [fixture, nestedFixture, gradientFixture, clipFixture] = await Promise.all([
                    fetch("./interchange/fixtures/svg-composer-native-vector-basic-v1.json"),
                    fetch("./interchange/fixtures/svg-composer-native-vector-nested-v1.json"),
                    fetch("./interchange/fixtures/svg-composer-native-vector-gradient-v1.json"),
                    fetch("./interchange/fixtures/svg-composer-native-vector-clip-path-v1.json")
                  ]).then(async (responses) => {
                    if (responses.some((response) => !response.ok))
                      throw new Error("SVG compatibility fixture could not be loaded.");
                    return Promise.all(responses.map((response) => response.json()));
                  });
                  const [{ createProject }, { createProjectSession }, adapter,
                    { renderPresetControls }, { handleSmartObjectChange },
                    { resolveEditableDefinition }, { renderLayer },
                    { serializeNativeProject }, { parseNativeProject }] = await Promise.all([
                    import("./js/core/project/create-project.js"),
                    import("./js/app/project/create-project-session.js"),
                    import("./js/app/interchange/prepare-svg-composer-vector-import.js"),
                    import("./js/scene/ui/render-preset-controls.js"),
                    import("./js/scene/ui/handle-smart-object-change.js"),
                    import("./js/scene/model/resolve-editable-definition.js"),
                    import("./js/scene/render/render-layer.js"),
                    import("./js/core/project/serialize-native-project.js"),
                    import("./js/core/project/parse-native-project.js")
                  ]);
                  const session = createProjectSession(createProject({ name: "Browser SVG bridge acceptance" }));
                  const prepared = adapter.prepareSvgComposerVectorImport(session, fixture);
                  const imported = adapter.commitPreparedSvgComposerVectorImport(session, prepared, {
                    transactionId: "browser-svg-import-001"
                  });
                  if (imported.status !== "committed") throw new Error("Native import did not commit.");
                  const project = session.getProject();
                  const layer = project.scenes[0].layers[0];
                  const definition = project.smartObjects[0];
                  const inspector = document.createElement("div");
                  renderPresetControls(inspector, layer, {
                    project,
                    editingSmartObjectId: definition.id
                  });
                  const textarea = inspector.querySelector(
                    'textarea[data-smart-object-key="definition.elements"]'
                  );
                  if (!textarea) throw new Error("Original-source inspector did not expose native vector elements.");
                  const elements = JSON.parse(textarea.value);
                  elements[0].children[0].x = 52;
                  textarea.value = JSON.stringify(elements);
                  const nextProject = (() => {
                    let value = null;
                    handleSmartObjectChange({
                      project,
                      setProject: (next) => { value = next; },
                      smartObjectId: definition.id,
                      key: textarea.dataset.smartObjectKey,
                      value: textarea.value
                    });
                    return value;
                  })();
                  const edit = session.beginTransaction({
                    id: "browser-svg-source-edit-001",
                    expectedRevision: session.getRevision()
                  });
                  const preview = edit.preview(nextProject);
                  if (!preview.valid) throw new Error("Edited native vector source did not validate.");
                  const committedEdit = edit.commit();
                  if (committedEdit.status !== "committed") throw new Error("Native source edit did not commit.");
                  const saved = serializeNativeProject(session.getProject());
                  const reopened = parseNativeProject(saved);
                  const reopenedLayer = reopened.scenes[0].layers[0];
                  const resolved = resolveEditableDefinition(reopened, reopenedLayer);
                  if (resolved?.status !== "resolved") throw new Error("Reopened SVG source definition did not resolve.");
                  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  svg.append(renderLayer(reopenedLayer, false, [], { project: reopened }));
                  const shapes = Array.from(svg.querySelectorAll("rect,ellipse,path"));
                  if (shapes.length !== 3) throw new Error("Canonical renderer did not render all three imported primitives.");
                  if (shapes[0].getAttribute("x") !== "52") throw new Error("Source edit did not reach the canonical renderer.");

                  const nestedSession = createProjectSession(createProject({ name: "Browser nested SVG bridge acceptance" }));
                  const nestedPrepared = adapter.prepareSvgComposerVectorImport(nestedSession, nestedFixture);
                  const nestedImport = adapter.commitPreparedSvgComposerVectorImport(nestedSession, nestedPrepared, {
                    transactionId: "browser-svg-nested-import-001"
                  });
                  if (nestedImport.status !== "committed") throw new Error("Nested SVG import did not commit.");
                  const nestedProject = nestedSession.getProject();
                  const nestedLayer = nestedProject.scenes[0].layers[0];
                  const nestedSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  const nestedFrame = renderLayer(nestedLayer, false, [], { project: nestedProject });
                  nestedSvg.append(nestedFrame);
                  const rootGroup = nestedFrame.children[0].children[0];
                  const outerGroup = rootGroup.children[0];
                  const innerGroup = outerGroup.children[0];
                  const nestedTransforms = [
                    rootGroup.getAttribute("transform"),
                    outerGroup.getAttribute("transform"),
                    innerGroup.getAttribute("transform")
                  ];
                  if (nestedTransforms.join("|") !== "translate(12 8)|rotate(4 320 180)|scale(1.1 0.9)")
                    throw new Error("Nested SVG group transforms were not preserved by the canonical renderer.");
                  const nestedPrimitiveCount = nestedSvg.querySelectorAll("rect,path,circle").length;
                  if (nestedPrimitiveCount !== 3) throw new Error("Nested native vector primitives did not render.");

                  const gradientSession = createProjectSession(createProject({ name: "Browser SVG gradient bridge acceptance" }));
                  const gradientPrepared = adapter.prepareSvgComposerVectorImport(gradientSession, gradientFixture);
                  const gradientImport = adapter.commitPreparedSvgComposerVectorImport(gradientSession, gradientPrepared, {
                    transactionId: "browser-svg-gradient-import-001"
                  });
                  if (gradientImport.status !== "committed") throw new Error("Gradient SVG import did not commit.");
                  const gradientProject = gradientSession.getProject();
                  const firstGradientLayer = gradientProject.scenes[0].layers[0];
                  const secondGradientLayer = {
                    ...firstGradientLayer,
                    id: "browser-gradient-instance-2",
                    name: "Gradient Vector Instance 2"
                  };
                  const duplicatedGradientProject = structuredClone(gradientProject);
                  duplicatedGradientProject.scenes[0].layers.push(secondGradientLayer);
                  gradientSession.commitProject(duplicatedGradientProject);
                  const gradientInstancesProject = gradientSession.getProject();
                  const firstGradientSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  const secondGradientSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  firstGradientSvg.append(renderLayer(gradientInstancesProject.scenes[0].layers[0], false, [], {
                    project: gradientInstancesProject
                  }));
                  secondGradientSvg.append(renderLayer(gradientInstancesProject.scenes[0].layers[1], false, [], {
                    project: gradientInstancesProject
                  }));
                  const firstGradient = firstGradientSvg.querySelector("linearGradient");
                  const secondGradient = secondGradientSvg.querySelector("linearGradient");
                  const firstGradientPath = firstGradientSvg.querySelector("path");
                  const secondGradientPath = secondGradientSvg.querySelector("path");
                  if (!firstGradient || !secondGradient || firstGradient.id === secondGradient.id)
                    throw new Error("Gradient definition IDs were not namespaced per instance.");
                  if (firstGradientPath.getAttribute("stroke") !== "url(#" + firstGradient.id + ")" ||
                      secondGradientPath.getAttribute("stroke") !== "url(#" + secondGradient.id + ")")
                    throw new Error("Local gradient references were not rewritten to their instance definitions.");
                  const gradientReopened = parseNativeProject(serializeNativeProject(gradientInstancesProject));
                  if (gradientReopened.smartObjects[0].defaults.definitions.length !== 1)
                    throw new Error("Gradient definition did not survive ELIHK save/reopen.");

                  const clipSession = createProjectSession(createProject({ name: "Browser SVG clipPath bridge acceptance" }));
                  const clipPrepared = adapter.prepareSvgComposerVectorImport(clipSession, clipFixture);
                  const clipImport = adapter.commitPreparedSvgComposerVectorImport(clipSession, clipPrepared, {
                    transactionId: "browser-svg-clip-import-001"
                  });
                  if (clipImport.status !== "committed") throw new Error("clipPath SVG import did not commit.");
                  const clipProject = clipSession.getProject();
                  const firstClipLayer = clipProject.scenes[0].layers[0];
                  const secondClipLayer = {
                    ...firstClipLayer,
                    id: "browser-clip-instance-2",
                    name: "Clip Vector Instance 2"
                  };
                  const duplicatedClipProject = structuredClone(clipProject);
                  duplicatedClipProject.scenes[0].layers.push(secondClipLayer);
                  clipSession.commitProject(duplicatedClipProject);
                  const clipInstancesProject = clipSession.getProject();
                  const firstClipSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  const secondClipSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                  firstClipSvg.append(renderLayer(clipInstancesProject.scenes[0].layers[0], false, [], {
                    project: clipInstancesProject
                  }));
                  secondClipSvg.append(renderLayer(clipInstancesProject.scenes[0].layers[1], false, [], {
                    project: clipInstancesProject
                  }));
                  const firstClip = firstClipSvg.querySelector("clipPath");
                  const secondClip = secondClipSvg.querySelector("clipPath");
                  const firstClippedPath = firstClipSvg.querySelector("path");
                  const secondClippedPath = secondClipSvg.querySelector("path");
                  if (!firstClip || !secondClip || firstClip.id === secondClip.id)
                    throw new Error("clipPath definition IDs were not namespaced per instance.");
                  if (firstClippedPath.getAttribute("clip-path") !== "url(#" + firstClip.id + ")" ||
                      secondClippedPath.getAttribute("clip-path") !== "url(#" + secondClip.id + ")")
                    throw new Error("Local clipPath references were not rewritten to their instance definitions.");
                  if (firstClip.querySelectorAll("circle").length !== 1)
                    throw new Error("clipPath child geometry did not render.");
                  const clipReopened = parseNativeProject(serializeNativeProject(clipInstancesProject));
                  if (clipReopened.smartObjects[0].defaults.definitions[0].type !== "clipPath")
                    throw new Error("clipPath definition did not survive ELIHK save/reopen.");
                  session.undo();
                  const undoRestored = session.getProject().smartObjects[0].defaults.elements[0].children[0].x === 40;
                  session.redo();
                  const redoRestored = session.getProject().smartObjects[0].defaults.elements[0].children[0].x === 52;
                  return {
                    importStatus: imported.status,
                    sourceInspector: Boolean(textarea),
                    elementCount: shapes.length,
                    editedX: shapes[0].getAttribute("x"),
                    identityEntries: reopened.extensions["org.eli-lab.interchange.identity.v1"].maps[0].entries.length,
                    undoRestored,
                    redoRestored,
                    nestedPrimitiveCount,
                    nestedTransforms,
                    nestedIdentityEntries: nestedProject.extensions["org.eli-lab.interchange.identity.v1"].maps[0].entries.length,
                    gradientIdsAreUnique: firstGradient.id !== secondGradient.id,
                    gradientReferencesResolve: firstGradientPath.getAttribute("stroke") === "url(#" + firstGradient.id + ")" &&
                      secondGradientPath.getAttribute("stroke") === "url(#" + secondGradient.id + ")",
                    gradientIdentityEntries: gradientInstancesProject.extensions["org.eli-lab.interchange.identity.v1"].maps[0].entries.length,
                    clipIdsAreUnique: firstClip.id !== secondClip.id,
                    clipReferencesResolve: firstClippedPath.getAttribute("clip-path") === "url(#" + firstClip.id + ")" &&
                      secondClippedPath.getAttribute("clip-path") === "url(#" + secondClip.id + ")",
                    clipIdentityEntries: clipInstancesProject.extensions["org.eli-lab.interchange.identity.v1"].maps[0].entries.length
                  };
                }"""
            )
            assert result["importStatus"] == "committed"
            assert result["sourceInspector"] is True
            assert result["elementCount"] == 3
            assert result["editedX"] == "52"
            assert result["identityEntries"] == 6
            assert result["undoRestored"] is True
            assert result["redoRestored"] is True
            assert result["nestedPrimitiveCount"] == 3
            assert result["nestedTransforms"] == ["translate(12 8)", "rotate(4 320 180)", "scale(1.1 0.9)"]
            assert result["nestedIdentityEntries"] == 8
            assert result["gradientIdsAreUnique"] is True
            assert result["gradientReferencesResolve"] is True
            assert result["gradientIdentityEntries"] == 5
            assert result["clipIdsAreUnique"] is True
            assert result["clipReferencesResolve"] is True
            assert result["clipIdentityEntries"] == 6
            assert not errors, "Browser page errors: " + " | ".join(errors)
            print("SVG Composer native VECTOR browser acceptance passed:", result)
            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()


if __name__ == "__main__":
    main()
