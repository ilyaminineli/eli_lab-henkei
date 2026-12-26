import {query} from "../../shared/dom/query.js";
import {renderSceneWorkspace} from "./render-scene-workspace.js";
import {handleAddLayer} from "./handle-add-layer.js";
import {handleAddPreset} from "./handle-add-preset.js";
import {handleImportImage} from "./handle-import-image.js";
import {renderAssetOptions} from "./render-asset-options.js";
import {handleAddAsset} from "./handle-add-asset.js";
import {handleRemoveLayer} from "./handle-remove-layer.js";
import {handleReorderLayer} from "./handle-reorder-layer.js";
import {handleLayerPropertyChange} from "./handle-layer-property-change.js";
import {handlePresetChange} from "./handle-preset-change.js";
import {dragLayer} from "../transform/drag-layer.js";
import {updateLayer} from "../model/update-layer.js";
import {getActiveScene} from "./get-active-scene.js";
import {updateActiveScene} from "./update-active-scene.js";
export function bindSceneWorkspace({getProject,setProject}){
 let selectedLayerId=null,dragState=null;
 const svg=query("#scene-svg"),list=query("#layer-list"),empty=query("#layer-empty"),inspector=query("#layer-inspector");
 const selectLayer=id=>{selectedLayerId=id;render()};
 const render=()=>{const project=getProject();renderSceneWorkspace({project,svg,list,empty,inspector,selectedLayerId,onSelect:selectLayer});renderAssetOptions(query("#scene-preset"),project.assets);query("#delete-layer").disabled=!selectedLayerId};
 for(const type of ["rect","ellipse","text"])query("#add-"+type).addEventListener("click",()=>{handleAddLayer({type,project:getProject(),setProject,onSelect:selectLayer});render()});
 query("#add-preset").addEventListener("click",()=>{const presetId=query("#scene-preset").value;if(!presetId)return;const project=getProject();if(presetId.startsWith("asset:"))handleAddAsset({assetId:presetId.slice(6),project,setProject,onSelect:selectLayer});else handleAddPreset({presetId,project,setProject,onSelect:selectLayer});render()});
 query("#import-image").addEventListener("click",()=>query("#image-file").click());
 query("#image-file").addEventListener("change",async event=>{const file=event.target.files?.[0];if(!file)return;try{await handleImportImage({file,project:getProject(),setProject,onSelect:selectLayer});render()}catch(error){alert(error.message)}event.target.value=""});
 query("#delete-layer").addEventListener("click",()=>{handleRemoveLayer({project:getProject(),setProject,layerId:selectedLayerId,onSelect:selectLayer});render()});
 for(const [selector,direction] of [["#layer-up",1],["#layer-down",-1]])query(selector).addEventListener("click",()=>{handleReorderLayer({project:getProject(),setProject,layerId:selectedLayerId,direction});render()});
 for(const key of ["name","x","y","width","height","fill","rotation"]) {const input=query("#layer-"+key);if(input)input.addEventListener("change",event=>{handleLayerPropertyChange({project:getProject(),setProject,layerId:selectedLayerId,key,value:event.target.value});render()})}
 query("#preset-parameters").addEventListener("change",event=>{const input=event.target.closest("[data-preset-key]");if(!input||!selectedLayerId)return;const value=input.type==="checkbox"?input.checked:input.type==="number"?Number(input.value):input.value;try{handlePresetChange({project:getProject(),setProject,layerId:selectedLayerId,key:input.dataset.presetKey,value});input.setCustomValidity("");render()}catch(error){input.setCustomValidity(error.message);input.reportValidity()}});
 const point=event=>{const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
 svg.addEventListener("pointerdown",event=>{const target=event.target.closest("[data-layer-id]");if(!target)return;const project=getProject(),scene=getActiveScene(project),layer=scene?.layers.find(item=>item.id===target.dataset.layerId);if(!layer||layer.locked||event.button!==0)return;selectLayer(layer.id);dragState={id:layer.id,start:point(event),moved:false};svg.setPointerCapture(event.pointerId)});
 svg.addEventListener("pointerup",event=>{if(!dragState)return;const state=dragState;dragState=null;const project=getProject(),scene=getActiveScene(project),layer=scene?.layers.find(item=>item.id===state.id);if(!layer)return;const end=point(event),delta={x:end.x-state.start.x,y:end.y-state.start.y};if(Math.abs(delta.x)<0.5&&Math.abs(delta.y)<0.5)return;const matrix=svg.getScreenCTM(),screenScale=Math.max(0.0001,Math.hypot(matrix.a,matrix.b));const result=dragLayer(layer,delta,{layers:scene.layers,documentWidth:scene.width,documentHeight:scene.height,threshold:8/screenScale});setProject(updateActiveScene(project,updateLayer(scene,layer.id,{x:result.transform.x,y:result.transform.y})));render()});
 svg.addEventListener("pointercancel",()=>{dragState=null});
 svg.addEventListener("click",event=>{const target=event.target.closest("[data-layer-id]");if(target)selectLayer(target.dataset.layerId)});
 render();return Object.freeze({render,selectedLayerId:()=>selectedLayerId});
}