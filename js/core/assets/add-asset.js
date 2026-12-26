export function addAsset(project, asset) {
  if (project.assets.some((item) => item.id === asset.id))
    throw new Error("Asset already exists: " + asset.id);
  return { ...project, assets: [...project.assets, structuredClone(asset)] };
}
