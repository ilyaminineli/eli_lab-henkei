from __future__ import annotations

import base64
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PORT = 4173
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
            dialogs: list[str] = []
            page.on(
                "dialog",
                lambda dialog: (
                    dialogs.append(dialog.message),
                    dialog.accept()
                    if dialog.message.startswith("Load the Paths Crossing / Station sample?")
                    else dialog.dismiss(),
                ),
            )
            console_messages: list[str] = []
            failed_requests: list[str] = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on(
                "console",
                lambda message: console_messages.append(f"{message.type}: {message.text}"),
            )
            page.on("requestfailed", lambda request: failed_requests.append(
                f"{request.url}: {request.failure}"
            ))
            page.goto(BASE_URL, wait_until="networkidle")
            page.locator("#asset-browser").wait_for()

            details = page.locator("#asset-browser")
            summary = details.locator("summary")
            if details.evaluate("(node) => node.open"):
                summary.click()
            assert not details.evaluate("(node) => node.open")
            summary.click()
            assert details.evaluate("(node) => node.open")

            categories = page.locator("#asset-browser-categories button")
            try:
                page.wait_for_function(
                    "() => document.querySelector('#asset-browser-categories')?.children.length > 0",
                    timeout=10000,
                )
            except Exception:
                print("Browser initialization errors:", errors)
                print("Browser console:", console_messages)
                print("Failed requests:", failed_requests)
                print("App module response:", page.evaluate(
                    "fetch('./js/app.js').then(async (r) => ({status:r.status,type:r.headers.get('content-type'),body:(await r.text()).slice(0,120)}))"
                ))
                print("Document ready state:", page.evaluate("document.readyState"))
                print(
                    "Category container:",
                    page.locator("#asset-browser-categories").inner_html(),
                )
                print("Save status:", page.locator("#save-status").inner_text())
                raise
            assert categories.count() > 0
            for category_name in (
                "BASIC OBJECTS",
                "SCENE PLATES",
                "MATERIAL / PALETTES",
                "MATERIAL / EFFECTS",
            ):
                assert page.locator(
                    f'#asset-browser-categories button[data-category="{category_name}"]'
                ).count() == 1, f"Missing browser category: {category_name}"
            scene_category = page.locator(
                '#asset-browser-categories button[data-category="SCENE PLATES"]'
            )
            scene_category.focus()
            page.keyboard.press("Enter")
            assert page.evaluate(
                "() => document.activeElement?.dataset.category"
            ) == "SCENE PLATES"
            assert scene_category.get_attribute("aria-pressed") == "true"

            search = page.locator("#asset-browser-search")
            search.fill("winter")
            entries = page.locator("#asset-browser-items button")
            winter_entry = page.locator(
                '#asset-browser-items button[data-asset-value="scene:winter-archive"]'
            )
            assert entries.count() >= 1
            assert winter_entry.count() == 1
            assert winter_entry.inner_text() == "WINTER ARCHIVE / OPENING"
            winter_entry.focus()
            page.keyboard.press("Enter")
            assert page.evaluate(
                "() => document.activeElement?.dataset.assetValue"
            ) == "scene:winter-archive"
            assert page.locator("#layer-list .layer-row").count() == 1

            palette_category = page.locator(
                '#asset-browser-categories button[data-category="MATERIAL / PALETTES"]'
            )
            palette_category.click()
            search.fill("nonbinary")
            palette_entry = page.locator(
                '#asset-browser-items button[data-asset-value="material:palette:nonbinary"]'
            )
            assert palette_entry.count() == 1
            palette_entry.click()
            palette_control = page.locator(
                '#preset-parameters [data-scene-plate-key="paletteId"]'
            )
            assert palette_control.input_value() == "nonbinary"

            # Open the linked Test Hub source, edit a shared color/pass, then
            # return to the placed instance and author an instance-only color.
            page.locator(
                '#preset-parameters [data-smart-object-action="open"]'
            ).click()
            source_color = page.locator(
                '#preset-parameters input[data-smart-object-key="paletteOverrides.accent"].scene-color-text'
            )
            assert source_color.count() == 1
            source_color.fill("rgba(20, 180, 140, 0.4)")
            source_pass = page.locator(
                '#preset-parameters [data-smart-object-action="toggle-pass"][data-pass-id="architecture"]'
            )
            assert source_pass.count() == 1
            assert source_pass.inner_text() == "VISIBLE"
            assert source_pass.get_attribute("aria-pressed") == "true"
            assert source_pass.get_attribute("data-action-handler") == "handleSmartObjectAction"
            click_debug = source_pass.evaluate(
                """node => {
                  let received = false;
                  node.addEventListener("click", () => { received = true; }, { once: true });
                  node.click();
                  return {
                    received,
                    marker: document.documentElement.getAttribute("data-last-smart-object-action"),
                    oldPressed: node.getAttribute("aria-pressed"),
                  };
                }"""
            )
            assert click_debug["received"], click_debug
            assert click_debug["marker"] == "toggle-pass", click_debug
            source_pass = page.locator(
                '#preset-parameters [data-smart-object-action="toggle-pass"][data-pass-id="architecture"]'
            )
            assert not dialogs, f"Unexpected browser dialog: {dialogs}"
            assert page.locator("html").get_attribute("data-last-smart-object-action") == "toggle-pass"
            assert source_pass.get_attribute("aria-pressed") == "false"
            assert source_pass.inner_text() == "HIDDEN", (
                f"Pass toggle did not persist: text={source_pass.inner_text()!r}, "
                f"pressed={source_pass.get_attribute('aria-pressed')!r}"
            )
            back_button = page.locator(
                '#preset-parameters [data-smart-object-action="back"]'
            )
            assert back_button.count() == 1
            assert back_button.get_attribute("data-action-handler") == "handleSmartObjectAction"
            back_button.evaluate("node => node.click()")
            assert page.locator("html").get_attribute("data-last-smart-object-action") == "back"
            assert page.locator("html").get_attribute("data-smart-object-last-callback") == "back"
            assert page.locator("html").get_attribute("data-smart-object-editor-mode") == "instance"
            instance_color = page.locator(
                '#preset-parameters input[data-scene-plate-key="paletteOverrides.accent"].scene-color-text'
            )
            assert instance_color.count() == 1, (
                "Instance controls did not return: "
                + page.locator("#preset-parameters").inner_text()
                + " | mode="
                + str(page.locator("html").get_attribute("data-smart-object-editor-mode"))
                + " | render="
                + str(page.locator("html").get_attribute("data-scene-render-source-id"))
                + " | workspace="
                + str(page.locator("html").get_attribute("data-scene-workspace-source-id"))
                + " | inspector="
                + str(page.locator("html").get_attribute("data-scene-inspector-layer-type"))
                + " | inspectorSource="
                + str(page.locator("html").get_attribute("data-scene-inspector-source-id"))
                + " | controlsSource="
                + str(page.locator("html").get_attribute("data-scene-plate-controls-source-id"))
                + " | controls="
                + str(page.locator("html").get_attribute("data-scene-plate-controls-mode"))
                + " | layer="
                + str(page.locator("html").get_attribute("data-scene-plate-controls-layer"))
                + " | frameStatus="
                + str(page.locator("html").get_attribute("data-scene-workspace-frame-status"))
                + " | frameError="
                + str(page.locator("html").get_attribute("data-scene-workspace-frame-error"))
                + " | pageErrors="
                + repr(errors)
                + " | console="
                + repr(console_messages)
            )
            instance_color.fill("#aabbcc")
            assert instance_color.input_value() == "#aabbcc"

            # Verify vector-preset OPEN ORIGINAL / BACK TO INSTANCE in a real browser.
            all_category = page.locator(
                '#asset-browser-categories button[data-category="ALL"]'
            )
            all_category.evaluate("node => node.click()")
            assert all_category.get_attribute("aria-pressed") == "true", (
                "ALL category did not become active; "
                + repr(page.locator("#asset-browser-categories button").evaluate_all("(nodes) => nodes.map(node => ({name:node.dataset.category,pressed:node.getAttribute('aria-pressed')}))"))
            )
            search.fill("")
            vector_entry = page.locator(
                '#asset-browser-items button[data-asset-value="registration-frame"]'
            )
            assert vector_entry.count() == 1, (
                "Vector preset missing from shared object catalog; "
                + repr(page.locator("#asset-browser-items button").all_text_contents())
                + " | categories="
                + repr(page.locator("#asset-browser-categories button").all_text_contents())
                + " | options="
                + repr(page.locator("#scene-preset option").evaluate_all("(nodes) => nodes.map(node => ({value:node.value,label:node.textContent,hidden:node.hidden,group:node.parentElement.label}))"))
            )
            vector_entry.click()
            assert page.locator("#layer-list .layer-row").count() == 2
            vector_instance_width = page.locator(
                '#preset-parameters input[data-preset-key="parameter:width"]'
            )
            assert vector_instance_width.count() == 1
            original_width = int(float(vector_instance_width.input_value()))

            page.locator(
                '#preset-parameters [data-smart-object-action="open"]'
            ).click()
            assert page.locator("html").get_attribute("data-smart-object-editor-mode") == "source"
            vector_source_width = page.locator(
                '#preset-parameters input[data-smart-object-key="definition.defaults.width"]'
            )
            assert vector_source_width.count() == 1
            updated_width = original_width + 1
            vector_source_width.fill(str(updated_width))
            assert int(float(vector_source_width.input_value())) == updated_width
            page.locator(
                '#preset-parameters [data-smart-object-action="back"]'
            ).click()
            assert page.locator("html").get_attribute("data-smart-object-editor-mode") == "instance"
            vector_instance_width = page.locator(
                '#preset-parameters input[data-preset-key="parameter:width"]'
            )
            assert vector_instance_width.count() == 1
            assert int(float(vector_instance_width.input_value())) == updated_width

            # Verify native composition OPEN ORIGINAL / BACK TO INSTANCE and
            # that a source-level timing edit propagates to the placed instance.
            all_category = page.locator(
                '#asset-browser-categories button[data-category="ALL"]'
            )
            all_category.evaluate("node => node.click()")
            assert all_category.get_attribute("aria-pressed") == "true"
            search.fill("")
            logo_entry = page.locator(
                '#asset-browser-items button[data-asset-value="composition:logo"]'
            )
            assert logo_entry.count() == 1, (
                "Native composition missing from shared object catalog; "
                + repr(page.locator("#asset-browser-items button").all_text_contents())
            )
            logo_entry.click()
            assert page.locator("#layer-list .layer-row").count() == 3

            page.locator(
                '#preset-parameters [data-smart-object-action="open"]'
            ).click()
            assert page.locator("html").get_attribute("data-smart-object-editor-mode") == "source"
            source_duration = page.locator(
                '#preset-parameters input[data-smart-object-key="parameters.durationSeconds"]'
            )
            assert source_duration.count() == 1
            source_duration.fill("12")
            assert float(source_duration.input_value()) == 12
            page.locator(
                '#preset-parameters [data-smart-object-action="back"]'
            ).click()
            assert page.locator("html").get_attribute("data-smart-object-editor-mode") == "instance"
            instance_duration = page.locator(
                '#preset-parameters input[data-composition-key="parameters.durationSeconds"]'
            )
            assert instance_duration.count() == 1
            assert float(instance_duration.input_value()) == 12

            # Import through the real hidden file input; the library must derive
            # its imported entry from the canonical project asset collection.
            png = base64.b64decode(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGNgYAAAAAMAASsJTYQAAAAASUVORK5CYII="
            )
            page.locator("#image-file").set_input_files(
                {
                    "name": "browser-smoke.png",
                    "mimeType": "image/png",
                    "buffer": png,
                }
            )
            imported_category = page.locator(
                '#asset-browser-categories button[data-category="IMPORTED"]'
            )
            imported_category.click()
            search.fill("browser-smoke")
            imported_entry = page.locator(
                '#asset-browser-items button[data-asset-value^="asset:"]'
            )
            imported_entry.wait_for()
            assert imported_entry.inner_text() == "BROWSER-SMOKE.PNG"
            assert page.locator("#layer-list .layer-row").count() == 4
            imported_entry.click()
            assert page.locator("#layer-list .layer-row").count() == 5

            # Import the same payload again to exercise exact duplicate
            # detection, then relink one source without changing its ID or uses.
            page.locator("#image-file").set_input_files(
                {
                    "name": "browser-smoke-copy.png",
                    "mimeType": "image/png",
                    "buffer": png,
                }
            )
            page.wait_for_function(
                "document.querySelectorAll('#layer-list .layer-row').length === 6"
            )
            assert page.locator("#layer-list .layer-row").count() == 6
            page.locator("#manage-assets").click()
            asset_dialog = page.locator("#asset-management-dialog")
            assert asset_dialog.evaluate("(node) => node.open")
            asset_rows = page.locator("#asset-report-list .asset-report-row")
            assert asset_rows.count() == 2
            assert "DUPLICATE CONTENT" in page.locator("#asset-report-issues").inner_text()
            first_asset_row = asset_rows.nth(0)
            first_asset_id = first_asset_row.get_attribute("data-asset-id")
            assert first_asset_id
            assert "2 PLACEMENTS" in first_asset_row.locator(".asset-report-main p").first.inner_text()
            first_asset_row.locator("[data-recover-asset-id]").click()
            page.locator("#asset-recovery-file").set_input_files(
                {
                    "name": "browser-smoke-recovered.png",
                    "mimeType": "image/png",
                    "buffer": png,
                }
            )
            page.wait_for_function(
                "() => document.querySelector('#asset-management-status').textContent.startsWith('SOURCE RELINKED')",
                timeout=10000,
            )
            recovered_row = page.locator(
                f'#asset-report-list .asset-report-row[data-asset-id="{first_asset_id}"]'
            )
            assert recovered_row.count() == 1
            assert "2 PLACEMENTS" in recovered_row.locator(".asset-report-main p").first.inner_text()
            page.locator("#asset-management-close").click()
            assert not asset_dialog.evaluate("(node) => node.open")

            # Verify nested SVG transforms against the canonical parent matrix
            # using the browser's real SVG getCTM() implementation.
            nested_geometry = page.evaluate(
                """async () => {
                  const [{ renderLayer }, geometry, transforms] = await Promise.all([
                    import("/js/scene/render/render-layer.js"),
                    import("/js/scene/transform/resolve-layer-bounds.js"),
                    import("/js/scene/transform/compose-layer-transform.js"),
                  ]);
                  const leaf = {
                    id: "browser-nested-leaf", type: "rect", name: "Leaf",
                    x: 5, y: 7, width: 20, height: 10, rotation: 0,
                    fill: "#fff", opacity: 1, visible: true,
                  };
                  const inner = {
                    id: "browser-nested-inner", type: "group", name: "Inner",
                    x: 10, y: 20, width: 80, height: 60, rotation: -15,
                    opacity: 1, visible: true, locked: false,
                    groupVersion: 1, blendMode: "source-over",
                    isolation: "isolated", children: [leaf],
                  };
                  const outer = {
                    id: "browser-nested-outer", type: "group", name: "Outer",
                    x: 100, y: 50, width: 200, height: 100, rotation: 90,
                    opacity: 0.8, visible: true, locked: false,
                    groupVersion: 1, blendMode: "source-over",
                    isolation: "isolated", children: [inner],
                  };
                  const scene = { layers: [outer] };
                  const context = transforms.resolveLayerContext(
                    scene, "browser-nested-leaf"
                  );
                  const bounds = geometry.resolveLayerBounds(leaf, {
                    parentTransform: context.parentTransform,
                  });
                  const svg = document.createElementNS(
                    "http://www.w3.org/2000/svg", "svg"
                  );
                  svg.setAttribute("viewBox", "0 0 800 600");
                  svg.setAttribute("width", "800");
                  svg.setAttribute("height", "600");
                  svg.style.position = "absolute";
                  svg.style.left = "-10000px";
                  document.body.append(svg);
                  svg.append(renderLayer(outer));
                  const renderedLeaf = svg.querySelector(
                    '[data-layer-id="browser-nested-leaf"]'
                  );
                  // SVG rect x/y are geometry coordinates, whereas the
                  // canonical layer matrix maps frame-local coordinates.
                  const rendered = new DOMPoint(leaf.x + 10, leaf.y + 5).matrixTransform(
                    renderedLeaf.getCTM()
                  );
                  const calculated = transforms.transformPoint(
                    bounds.documentTransform, { x: 10, y: 5 }
                  );
                  const result = {
                    rendered: { x: rendered.x, y: rendered.y },
                    calculated,
                    difference: {
                      x: Math.abs(rendered.x - calculated.x),
                      y: Math.abs(rendered.y - calculated.y),
                    },
                    hierarchyDepth: context.ancestors.length,
                    localFrame: bounds.frame,
                    documentFrame: bounds.document.frame,
                  };
                  svg.remove();
                  return result;
                }"""
            )
            assert nested_geometry["hierarchyDepth"] == 2, nested_geometry
            assert nested_geometry["difference"]["x"] < 1e-7, nested_geometry
            assert nested_geometry["difference"]["y"] < 1e-7, nested_geometry
            assert nested_geometry["localFrame"] == {
                "x": 5, "y": 7, "width": 20, "height": 10
            }, nested_geometry

            # Load the native-only Paths Crossing / Station sample. It must
            # render as a nested editable group tree, not a flattened image.
            page.locator("#load-sample").click()
            assert page.locator("#project-name").input_value() == (
                "PATHS CROSSING / STATION — Eikyotan Study"
            )
            master = page.locator(
                '#scene-svg > g[data-layer-id="master-paths-crossing-station"]'
            )
            assert master.count() == 1
            # Blend/isolation and bounds clipping apply to the station group.
            page.locator('#layer-list .layer-tree-row[data-layer-id="group-station"]').click()
            page.locator('#preset-parameters [data-group-property="blendMode"]').select_option("multiply")
            page.locator('#preset-parameters [data-group-property="isolation"]').select_option("pass-through")
            page.locator('#preset-parameters [data-group-property="clipToBounds"]').check()
            station_group = page.locator('#scene-svg [data-layer-id="group-station"]')
            station_compositing = station_group.locator(":scope > g")
            station_style = station_compositing.get_attribute("style") or ""
            assert "mix-blend-mode: multiply" in station_style, station_style
            assert "isolation: auto" in station_style, station_style
            assert station_compositing.get_attribute("clip-path") is not None
            # A smaller nested group exercises vector luminance mask and SVG effect boundary.
            page.locator('#layer-list .layer-tree-row[data-layer-id="group-waiting-figure"]').click()
            page.locator('#preset-parameters [data-group-property="maskShape"]').select_option("ellipse")
            page.locator('#preset-parameters [data-group-property="maskMode"]').select_option("luminance")
            page.locator('#preset-parameters [data-group-property="effectPreset"]').select_option("drop-shadow")
            figure_group = page.locator('#scene-svg [data-layer-id="group-waiting-figure"]')
            figure_compositing = figure_group.locator(":scope > g")
            assert figure_compositing.get_attribute("mask") is not None
            assert figure_compositing.get_attribute("filter") is not None
            assert page.locator("#scene-svg defs clipPath").count() >= 1
            assert page.locator("#scene-svg defs mask").count() >= 1
            assert page.locator("#scene-svg defs filter feDropShadow").count() >= 1
            for group_id in (
                "group-paper",
                "group-station",
                "group-railway",
                "group-signals",
                "group-waiting-figure",
                "group-typography",
            ):
                assert master.locator(
                    f'[data-layer-id="{group_id}"]'
                ).count() == 1, group_id
            for object_id in (
                "paper-grain",
                "station-building",
                "rail-sleepers",
                "rails",
                "train-car",
                "signal-pole",
                "waiting-person",
                "title-type",
            ):
                assert master.locator(
                    f'[data-layer-id="{object_id}"]'
                ).count() == 1, object_id
            assert page.locator("#scene-svg circle").count() >= 190

            # The root is now a real, versioned Master Layer with high-level
            # properties and deterministic, independently lockable variation slots.
            page.locator(
                '#layer-list .layer-row[data-layer-id="master-paths-crossing-station"]'
            ).click()
            master_properties = page.locator(
                '#preset-parameters [data-master-layer-properties="master-paths-crossing-station"]'
            )
            assert master_properties.count() == 1
            seed_input = page.locator(
                '#preset-parameters [data-master-variation-seed="true"]'
            )
            assert seed_input.input_value() == "240713"
            paper_grain = page.locator(
                '#scene-svg [data-layer-id="paper-grain"] circle'
            )
            paper_first_before = paper_grain.first.get_attribute("cx")
            page.locator(
                '#preset-parameters [data-master-action="reroll"]'
            ).click()
            assert seed_input.input_value() == "240714"
            paper_first_after = page.locator(
                '#scene-svg [data-layer-id="paper-grain"] circle'
            ).first.get_attribute("cx")
            assert paper_first_after != paper_first_before
            paper_lock = page.locator(
                '#preset-parameters [data-master-variation-lock="paper-speckle"]'
            )
            paper_lock.check()
            locked_paper_x = page.locator(
                '#scene-svg [data-layer-id="paper-grain"] circle'
            ).first.get_attribute("cx")
            sleeper_before = page.locator(
                '#scene-svg [data-layer-id="rail-sleepers"] line'
            ).first.get_attribute("x1")
            page.locator(
                '#preset-parameters [data-master-action="reroll"]'
            ).click()
            assert seed_input.input_value() == "240715"
            assert page.locator(
                '#scene-svg [data-layer-id="paper-grain"] circle'
            ).first.get_attribute("cx") == locked_paper_x
            assert page.locator(
                '#scene-svg [data-layer-id="rail-sleepers"] line'
            ).first.get_attribute("x1") != sleeper_before

            assert page.locator(
                '#layer-list .layer-row[data-layer-id="waiting-person"]'
            ).count() == 1
            assert page.locator(
                '#layer-list .layer-tree-row[data-layer-id="waiting-person"]'
            ).get_attribute("data-layer-depth") == "2"
            assert not errors, "Sample render browser errors: " + "; ".join(errors)

            # Select and edit a child several levels down. Its property values
            # are parent-local, and selection must not select the ancestor.
            figure_row = page.locator(
                '#layer-list .layer-row[data-layer-id="waiting-person"]'
            )
            figure_row.click()
            assert page.locator("html").get_attribute(
                "data-scene-inspector-layer-type"
            ) == "vector"
            assert page.locator("#layer-x").input_value() == "920"
            page.locator("#layer-x").fill("930")
            page.locator("#layer-x").press("Tab")
            assert page.locator("#layer-x").input_value() == "930"

            # Drag the nested figure on the canvas itself. The figure's
            # document transform must change while the station architecture
            # remains stationary.
            figure_node = page.locator(
                '#scene-svg [data-layer-id="waiting-person"]'
            )
            station_node = page.locator(
                '#scene-svg [data-layer-id="station-building"]'
            )
            figure_before_drag = figure_node.evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            station_before_drag = station_node.evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            figure_box = figure_node.bounding_box()
            assert figure_box is not None
            drag_x = figure_box["x"] + figure_box["width"] * 0.5
            drag_y = figure_box["y"] + figure_box["height"] * 0.42
            page.mouse.move(drag_x, drag_y)
            page.mouse.down()
            page.mouse.move(drag_x + 28, drag_y + 16, steps=6)
            page.mouse.up()
            figure_after_drag = page.locator(
                '#scene-svg [data-layer-id="waiting-person"]'
            ).evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            station_after_drag = page.locator(
                '#scene-svg [data-layer-id="station-building"]'
            ).evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            assert abs(figure_after_drag[4] - figure_before_drag[4]) > 1, {
                "before": figure_before_drag,
                "after": figure_after_drag,
            }
            for before, after in zip(station_before_drag, station_after_drag):
                assert abs(before - after) < 1e-6, {
                    "before": station_before_drag,
                    "after": station_after_drag,
                }

            # Reparent the station sign into the station assembly. Its real
            # document-space SVG matrix must remain unchanged.
            sign_node = page.locator(
                '#scene-svg [data-layer-id="station-sign"]'
            )
            before_matrix = sign_node.evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            sign_row = page.locator(
                '#layer-list .layer-tree-row[data-layer-id="station-sign"]'
            )
            station_row = page.locator(
                '#layer-list .layer-tree-row[data-layer-id="group-station"]'
            )
            sign_row.drag_to(station_row)
            moved_sign_row = page.locator(
                '#layer-list .layer-tree-row[data-layer-id="station-sign"]'
            )
            assert moved_sign_row.get_attribute("data-layer-depth") == "2"
            after_matrix = page.locator(
                '#scene-svg [data-layer-id="station-sign"]'
            ).evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            for before, after in zip(before_matrix, after_matrix):
                assert abs(before - after) < 1e-6, {
                    "before": before_matrix,
                    "after": after_matrix,
                }

            # Group and ungroup two station siblings. The operations preserve
            # the hierarchy and expose normal undo/redo history snapshots.
            page.locator(
                '#layer-list .layer-row[data-layer-id="distant-houses"]'
            ).click()
            page.locator(
                '#layer-list .layer-row[data-layer-id="station-building"]'
            ).click(modifiers=["Control"])
            assert not page.locator("#group-layers").is_disabled()
            page.locator("#group-layers").click()
            created_group_id = page.locator(
                "#layer-list .layer-row.is-selected"
            ).get_attribute("data-layer-id")
            assert created_group_id
            assert page.locator(
                f'#layer-list .layer-tree-row[data-layer-id="{created_group_id}"]'
            ).count() == 1
            assert page.locator("#ungroup-layer").is_enabled()
            page.locator("#ungroup-layer").click()
            assert page.locator(
                f'#layer-list .layer-tree-row[data-layer-id="{created_group_id}"]'
            ).count() == 0
            page.locator("#undo-button").click()
            assert page.locator(
                f'#layer-list .layer-tree-row[data-layer-id="{created_group_id}"]'
            ).count() == 1
            page.locator("#redo-button").click()
            assert page.locator(
                f'#layer-list .layer-tree-row[data-layer-id="{created_group_id}"]'
            ).count() == 0

            # OUT moves the station sign one parent level upward without
            # changing its world-space placement.
            before_out = page.locator(
                '#scene-svg [data-layer-id="station-sign"]'
            ).evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            page.locator(
                '#layer-list .layer-row[data-layer-id="station-sign"]'
            ).click()
            assert page.locator("#layer-out").is_enabled()
            page.locator("#layer-out").click()
            assert page.locator(
                '#layer-list .layer-tree-row[data-layer-id="station-sign"]'
            ).get_attribute("data-layer-depth") == "1"
            after_out = page.locator(
                '#scene-svg [data-layer-id="station-sign"]'
            ).evaluate(
                """node => {
                  const m = node.getCTM();
                  return [m.a, m.b, m.c, m.d, m.e, m.f];
                }"""
            )
            for before, after in zip(before_out, after_out):
                assert abs(before - after) < 1e-6

            # Save and reload the nested document through the existing
            # persistent project store.
            page.locator("#save-project").click()
            page.locator("#save-status").wait_for()
            page.wait_for_function(
                "() => document.querySelector('#save-status').textContent === 'SAVED'",
                timeout=15000,
            )
            page.reload()
            page.wait_for_function(
                "() => document.querySelector('#project-name').value === 'PATHS CROSSING / STATION — Eikyotan Study'",
                timeout=15000,
            )
            assert page.locator(
                '#layer-list .layer-row[data-layer-id="waiting-person"]'
            ).count() == 1
            assert page.locator(
                '#layer-list .layer-tree-row[data-layer-id="station-sign"]'
            ).get_attribute("data-layer-depth") == "1"

            # SVG remains the editable vector export. PNG rasterizes the same
            # canonical output frame and is delivered as a still image.
            page.locator('[data-workspace="output"]').click()
            with page.expect_download(timeout=30000) as svg_download_info:
                page.locator("#output-export-svg").click()
            svg_download = svg_download_info.value
            assert svg_download.suggested_filename.endswith(".svg")
            with page.expect_download(timeout=30000) as png_download_info:
                page.locator("#output-export-png").click()
            png_download = png_download_info.value
            assert png_download.suggested_filename.endswith(".png")
            with open(png_download.path(), "rb") as png_file:
                assert png_file.read(8) == b"\x89PNG\r\n\x1a\n"
            assert "EXPORTED" in page.locator("#output-status").inner_text()

            page.locator('[data-workspace="scene"]').click()
            if not details.evaluate("(node) => node.open"):
                summary.click()

            # Preferences are application-local, do not enter ELIHK, and remain
            # accessible from the compact top bar.
            page.locator("#open-preferences").click()
            preferences = page.locator("#preferences-dialog")
            assert preferences.evaluate("(node) => node.open")
            page.locator("#preference-theme").select_option("light")
            assert page.locator("html").get_attribute("data-theme") == "light"
            page.locator("#preference-startup-workspace").select_option("motion")
            page.locator("#preference-project-width").fill("1080")
            page.locator("#preference-project-height").fill("1920")
            page.locator("#preference-project-fps").fill("24")
            page.locator("#preference-project-duration").fill("8")
            page.locator("#preference-confirm-replace").uncheck()
            stored_preferences = page.evaluate(
                "() => JSON.parse(localStorage.getItem('henkei:preferences:v1'))"
            )
            assert stored_preferences["theme"] == "light"
            assert stored_preferences["startupWorkspace"] == "motion"
            assert stored_preferences["newProject"] == {
                "width": 1080, "height": 1920, "fps": 24, "durationSeconds": 8
            }
            assert stored_preferences["confirmBeforeReplace"] is False
            page.locator("#preferences-reset").click()
            assert page.locator("html").get_attribute("data-theme") == "dark"
            assert page.locator("#preference-confirm-replace").is_checked()
            page.locator("#preferences-close").click()
            assert not preferences.evaluate("(node) => node.open")

            # MOTION drives explicit canonical frames and persists a half-open
            # work range; playback state itself remains transient.
            page.locator('[data-workspace="motion"]').click()
            page.locator("#motion-step-forward").click()
            assert page.locator("#motion-frame").input_value() == "1"
            page.locator("#motion-scrubber").evaluate(
                """node => {
                  node.value = "8";
                  node.dispatchEvent(new Event("input", { bubbles: true }));
                }"""
            )
            assert page.locator("#motion-frame").input_value() == "8"
            page.locator("#motion-set-in").click()
            page.locator("#motion-frame").fill("14")
            page.locator("#motion-frame").dispatch_event("change")
            page.locator("#motion-set-out").click()
            assert page.locator("#motion-range-start").input_value() == "8"
            assert page.locator("#motion-range-end").input_value() == "15"
            page.locator("#motion-apply-range").click()
            page.locator("#motion-play").click()
            page.wait_for_timeout(180)
            page.locator("#motion-pause").click()
            current_frame = int(page.locator("#motion-frame").input_value())
            assert 8 <= current_frame < 15
            assert "PAUSED" in page.locator("#motion-status").inner_text()

            # H2: animate a nested native object's X property and inspect
            # canonical SVG output at an interpolated project frame.
            page.locator("#motion-full-range").click()
            page.locator("#motion-frame").fill("0")
            page.locator("#motion-frame").dispatch_event("change")
            page.locator("#motion-layer-select").select_option("train-car")
            page.locator("#motion-property-select").select_option("x")
            train = page.locator('#scene-svg [data-layer-id="train-car"]')
            train.wait_for(state="attached")
            source_transform = train.get_attribute("transform")
            source_x = float(source_transform.split("(")[1].split()[0])
            page.locator("#motion-add-keyframe").click()
            assert page.locator(".motion-keyframe-item").count() == 1
            page.locator("#motion-frame").fill("30")
            page.locator("#motion-frame").dispatch_event("change")
            page.locator("#motion-add-keyframe").click()
            assert page.locator(".motion-keyframe-item").count() == 2
            target_x = source_x + 300
            page.locator("#motion-keyframe-value").fill(str(target_x))
            page.locator("#motion-keyframe-interpolation").select_option("linear")
            page.locator("#motion-update-keyframe").click()
            page.locator("#motion-frame").fill("15")
            page.locator("#motion-frame").dispatch_event("change")
            interpolated_transform = train.get_attribute("transform")
            interpolated_x = float(interpolated_transform.split("(")[1].split()[0])
            assert abs(interpolated_x - (source_x + 150)) < 0.01, {
                "source": source_x, "target": target_x, "actual": interpolated_x,
            }
            assert page.locator(".motion-keyframe-item").count() == 2
            page.locator('[data-workspace="scene"]').click()

            # EDIT uses a monitor/inspector work row and a full-width timeline row.
            page.locator('[data-workspace="edit"]').click()
            page.wait_for_function(
                "() => !document.querySelector('[data-workspace-panel=\"edit\"]').hidden"
            )
            desktop_edit_layout = page.evaluate(
                """() => {
                  const bounds = selector => {
                    const r = document.querySelector(selector).getBoundingClientRect();
                    return {left:r.left, right:r.right, top:r.top, bottom:r.bottom, width:r.width};
                  };
                  return {
                    workspace: bounds(".edit-workspace-grid"),
                    monitor: bounds(".edit-preview-panel"),
                    inspector: bounds(".edit-clip-inspector"),
                    timeline: bounds(".edit-timeline-panel"),
                  };
                }"""
            )
            assert abs(desktop_edit_layout["monitor"]["top"] - desktop_edit_layout["inspector"]["top"]) < 3, desktop_edit_layout
            assert desktop_edit_layout["timeline"]["top"] >= max(
                desktop_edit_layout["monitor"]["bottom"],
                desktop_edit_layout["inspector"]["bottom"],
            ), desktop_edit_layout
            assert desktop_edit_layout["timeline"]["width"] >= desktop_edit_layout["workspace"]["width"] * 0.98, desktop_edit_layout

            # The responsive editor stacks the same three panels without overflow.
            page.set_viewport_size({"width": 390, "height": 844})
            page.wait_for_timeout(80)
            mobile_edit_layout = page.evaluate(
                """() => {
                  const bounds = selector => {
                    const r = document.querySelector(selector).getBoundingClientRect();
                    return {left:r.left, right:r.right, top:r.top, bottom:r.bottom};
                  };
                  return {
                    workspace: bounds(".edit-workspace-grid"),
                    monitor: bounds(".edit-preview-panel"),
                    timeline: bounds(".edit-timeline-panel"),
                    inspector: bounds(".edit-clip-inspector"),
                    viewportWidth: document.documentElement.clientWidth,
                  };
                }"""
            )
            assert mobile_edit_layout["monitor"]["top"] < mobile_edit_layout["timeline"]["top"] < mobile_edit_layout["inspector"]["top"], mobile_edit_layout
            for panel in ("monitor", "timeline", "inspector"):
                assert mobile_edit_layout[panel]["left"] >= -1, mobile_edit_layout
                assert mobile_edit_layout[panel]["right"] <= mobile_edit_layout["viewportWidth"] + 1, mobile_edit_layout
            page.locator('[data-workspace="scene"]').click()

            # Verify the compact/mobile layout stays within the viewport.
            page.set_viewport_size({"width": 390, "height": 844})
            search.fill("")
            page.evaluate("window.scrollTo(0, 0)")
            bounds = page.locator(
                "#asset-browser-search, #asset-browser-categories, #asset-browser-items"
            ).evaluate_all(
                "(nodes) => nodes.map((node) => { const r = node.getBoundingClientRect(); return {left:r.left,right:r.right,width:r.width}; })"
            )
            for rect in bounds:
                assert rect["left"] >= -1, rect
                assert rect["right"] <= 391, rect
            assert page.locator("#asset-browser-items").evaluate(
                "(node) => getComputedStyle(node).gridTemplateColumns.split(' ').length"
            ) == 2

            summary.click()
            assert not details.evaluate("(node) => node.open")
            assert not errors, "Browser console errors: " + "; ".join(errors)
            browser.close()
    finally:
        server.terminate()
        try:
            server.wait(timeout=5)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=5)


if __name__ == "__main__":
    main()
