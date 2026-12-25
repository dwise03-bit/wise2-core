import * as THREE from 'three';
import { IfcAPI } from 'web-ifc';
import wasmUrl from 'web-ifc/web-ifc.wasm?url';
export async function readIfc(file:File):Promise<THREE.Group>{
 if(file.size>60*1024*1024)throw Error('IFC exceeds 60 MB MVP limit');
 const api=new IfcAPI();await api.Init(()=>wasmUrl,true);
 const group=new THREE.Group();let id=-1;let triangles=0;
 try{
 id=api.OpenModel(new Uint8Array(await file.arrayBuffer()),{COORDINATE_TO_ORIGIN:true});
 if(id<0)throw Error('Invalid IFC model');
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
    mesh.matrix.fromArray(item.flatTransformation);mesh.matrixAutoUpdate=false;mesh.userData.name=api.GetNameFromTypeCode(api.GetLineType(id,m.expressID))+' #'+m.expressID;group.add(mesh);
   }finally{geo.delete();}
  }
 });
 if(!group.children.length)throw Error('No rendered geometry found in IFC');
 return group;
 }catch(e){group.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose();}});throw e;}
 finally{if(id>=0)api.CloseModel(id);api.Dispose();}
}
