import {query} from "../shared/dom/query.js";
import {setAspectRatio,setDocumentSize} from "../core/project/set-document-size.js";
export function bindDocumentSettings({getProject,setProject}){
 const ratio=query("#document-ratio"),width=query("#document-width"),height=query("#document-height");
 function apply(){try{const project=getProject();setProject(ratio.value==="custom"?setDocumentSize(project,{width:Number(width.value),height:Number(height.value),aspectRatio:"custom"}):setAspectRatio(project,ratio.value));width.setCustomValidity("");height.setCustomValidity("")}catch(error){width.setCustomValidity(error.message);width.reportValidity()}}
 ratio.addEventListener("change",()=>{if(ratio.value!=="custom")apply()});width.addEventListener("change",apply);height.addEventListener("change",apply);
}