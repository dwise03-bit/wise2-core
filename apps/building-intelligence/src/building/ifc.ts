import * as THREE from 'three';
import { IfcAPI, IFCRELASSIGNSTOGROUP, IFCRELCONTAINEDINSPATIALSTRUCTURE } from 'web-ifc';
import { classifyIfcType,classifySystem,type IfcLayer } from './ifcLayers';
import wasmUrl from 'web-ifc/web-ifc.wasm?url';
export async function readIfc(file:File):Promise<THREE.Group>{
 if(file.size>60*1024*1024)throw Error('IFC exceeds 60 MB MVP limit');
 const api=new IfcAPI();await api.Init(()=>wasmUrl,true);
 const group=new THREE.Group();let id=-1;let triangles=0;
 try{
 id=api.OpenModel(new Uint8Array(await file.arrayBuffer()),{COORDINATE_TO_ORIGIN:true});
 if(id<0)throw Error('Invalid IFC model');
 const systems=new Map<number,IfcLayer>();const floorById=new Map<number,number>();const floorNames=new Map<number,string>();
 const groupIds=api.GetLineIDsWithType(id,IFCRELASSIGNSTOGROUP);
 for(let i=0;i<Math.min(groupIds.size(),100000);i++){const relation=api.GetLine(id,groupIds.get(i));const gid=relation?.RelatingGroup?.value;if(typeof gid!=='number')continue;const system=api.GetLine(id,gid);const layer=classifySystem(String(system?.PredefinedType?.value??''));if(!layer)continue;for(const handle of relation.RelatedObjects??[]){if(typeof handle?.value==='number'){const prior=systems.get(handle.value);systems.set(handle.value,prior&&prior!==layer?'unclassified':layer);}}}
 const contains=api.GetLineIDsWithType(id,IFCRELCONTAINEDINSPATIALSTRUCTURE);
 for(let i=0;i<Math.min(contains.size(),100000);i++){const relation=api.GetLine(id,contains.get(i));const storeyId=relation?.RelatingStructure?.value;if(typeof storeyId!=='number'||api.GetNameFromTypeCode(api.GetLineType(id,storeyId)).toUpperCase()!=='IFCBUILDINGSTOREY')continue;const storey=api.GetLine(id,storeyId);floorNames.set(storeyId,String(storey?.Name?.value??('Storey '+storeyId)));for(const handle of relation.RelatedElements??[]){if(typeof handle?.value==='number')floorById.set(handle.value,storeyId);}}
 group.userData.floors=Array.from(floorNames,([value,label])=>({value,label}));
 const counts:Record<string,number>={};group.userData.counts=counts;
 api.StreamAllMeshes(id,m=>{
  for(let i=0;i<m.geometries.size();i++){
   const item=m.geometries.get(i);const geo=api.GetGeometry(id,item.geometryExpressID);
   try{
    const v=api.GetVertexArray(geo.GetVertexData(),geo.GetVertexDataSize());
    const idx=api.GetIndexArray(geo.GetIndexData(),geo.GetIndexDataSize()).slice();
    triangles+=idx.length/3;if(triangles>2_000_000)throw Error('IFC exceeds MVP geometry limit');
    const p=new Float32Array(v.length/2),n=new Float32Array(v.length/2);
    for(let j=0,k=0;j<v.length;j+=6,k+=3){p.set(v.subarray(j,j+3),k);n.set(v.subarray(j+3,j+6),k);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setIndex(new THREE.BufferAttribute(idx,1));
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:new THREE.Color(item.color.x,item.color.y,item.color.z),side:THREE.DoubleSide}));
    mesh.matrix.fromArray(item.flatTransformation);mesh.matrixAutoUpdate=false;const kind=api.GetNameFromTypeCode(api.GetLineType(id,m.expressID));const layer=systems.get(m.expressID)??classifyIfcType(kind);
    mesh.userData.name=kind+' #'+m.expressID;mesh.userData.layer=layer;mesh.userData.floor=floorById.get(m.expressID)??0;
    counts[layer]=(counts[layer]??0)+1;group.add(mesh);
   }finally{geo.delete();}
  }
 });
 if(!group.children.length)throw Error('No rendered geometry found in IFC');
 return group;
 }catch(e){group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});throw e;}
 finally{if(id>=0)api.CloseModel(id);api.Dispose();}
}
