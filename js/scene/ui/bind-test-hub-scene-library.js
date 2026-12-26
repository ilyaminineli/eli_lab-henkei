import {
  testHubScenePresets,
  testHubSceneGroups,
} from "../scenes/test-hub-scene-presets.js";
import { query } from "../../shared/dom/query.js";
import { handleAddScenePlate } from "./handle-add-scene-plate.js";
const groupLabels = Object.fromEntries(
  testHubSceneGroups.map((group) => [group.id, group.label]),
);
export function bindTestHubSceneLibrary({ getProject, setProject, onSelect }) {
  if (typeof getProject !== "function" || typeof setProject !== "function") {
    throw new TypeError(
      "The SCENES library requires the shared project session",
    );
  }
  const select = query("#test-hub-scene-select"),
    label = query("#test-hub-scene-label"),
    meta = query("#test-hub-scene-meta"),
    swatch = query("#test-hub-scene-swatch");
  if (!select) return;
  select.replaceChildren();
  for (const group of testHubSceneGroups) {
    const optgroup = document.createElement("optgroup");
    optgroup.label = group.label;
    for (const scene of testHubScenePresets.filter(
      (item) => item.category === group.id,
    )) {
      const option = document.createElement("option");
      option.value = scene.id;
      option.textContent = scene.label;
      optgroup.append(option);
    }
    select.append(optgroup);
  }
  const render = () => {
    const scene =
      testHubScenePresets.find((item) => item.id === select.value) ??
      testHubScenePresets[0];
    label.textContent = scene.label;
    meta.textContent =
      groupLabels[scene.category] + " · " + scene.kind.toUpperCase();
    swatch.style.background =
      "radial-gradient(ellipse at 50% 44%," +
      scene.accent +
      " 0%," +
      scene.sky +
      " 42%," +
      scene.sky +
      " 100%)";
    swatch.style.setProperty("--scene-accent", scene.accent);
  };
  select.addEventListener("change", render);
  const insertSelected = () =>
    handleAddScenePlate({
      sceneId: select.value,
      project: getProject(),
      setProject,
      onSelect,
    });
  query("#insert-test-hub-scene")?.addEventListener("click", () => {
    try {
      insertSelected();
    } catch (error) {
      alert(error.message);
    }
  });
  select.value = testHubScenePresets[0].id;
  render();
  return Object.freeze({
    list: () => testHubScenePresets,
    selected: () => select.value,
    insert: insertSelected,
  });
}
