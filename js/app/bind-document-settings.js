import { query } from "../shared/dom/query.js";
import { ASPECT_RATIOS } from "../core/project/aspect-ratios.js";
import {
  setAspectRatio,
  setDocumentSize,
} from "../core/project/set-document-size.js";
export function bindDocumentSettings({ getProject, setProject }) {
  const ratio = query("#document-ratio"),
    width = query("#document-width"),
    height = query("#document-height");
  function applyPreset() {
    if (ratio.value === "custom") return;
    const next = setAspectRatio(getProject(), ratio.value);
    setProject(next);
  }
  function applySize(changed) {
    try {
      const project = getProject(),
        selected = ratio.value,
        preset = ASPECT_RATIOS[selected];
      let nextWidth = Number(width.value),
        nextHeight = Number(height.value);
      if (preset && changed === "width")
        nextHeight = Math.round((nextWidth * preset.height) / preset.width);
      if (preset && changed === "height")
        nextWidth = Math.round((nextHeight * preset.width) / preset.height);
      const next = setDocumentSize(project, {
        width: nextWidth,
        height: nextHeight,
        aspectRatio: selected,
      });
      setProject(next);
      width.value = nextWidth;
      height.value = nextHeight;
      width.setCustomValidity("");
      height.setCustomValidity("");
    } catch (error) {
      width.setCustomValidity(error.message);
      width.reportValidity();
    }
  }
  ratio.addEventListener("change", applyPreset);
  width.addEventListener("change", () => applySize("width"));
  height.addEventListener("change", () => applySize("height"));
}
