import { createId } from "../../shared/id/create-id.js";
export function createScene({
  width = 1920,
  height = 1080,
  name = "Scene 01",
} = {}) {
  return { id: createId("scene"), name, width, height, layers: [] };
}
