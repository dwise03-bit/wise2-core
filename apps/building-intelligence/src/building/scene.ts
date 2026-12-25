import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export const layers = [
  {id:'structure',label:'Structure',color:'#91a9bd'},
  {id:'hvac',label:'HVAC / air',color:'#00d4ff'},
  {id:'electrical',label:'Electrical',color:'#ffb039'},
  {id:'controls',label:'Controls',color:'#bc83ff'},
  {id:'plumbing',label:'Plumbing',color:'#37e3a0'},
  {id:'fire',label:'Fire protection',color:'#ff6370'},
  {id:'unclassified',label:'Unclassified IFC',color:'#ddcdb4'},
] as const;
export type Layer = typeof layers[number]['id'];
export type Mode = 'solid'|'xray'|'wire'|'systems';
export interface View {mode:Mode; enabled:Layer[]; floor:number; opacity:number; exploded:number}
type Part = {mesh:THREE.Mesh; edge:THREE.LineSegments; material:THREE.MeshStandardMaterial; layer:Layer; floor:number; name:string; baseY:number};
export function createBuilding(host:HTMLElement,onPick:(name:string)=>void) {
 const renderer = new THREE.WebGLRenderer({antialias:true,alpha:false});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.65)); renderer.setClearColor(0x07111c); renderer.outputColorSpace=THREE.SRGBColorSpace;
 renderer.domElement.setAttribute('aria-label','Interactive 3D building model'); host.append(renderer.domElement);
 const scene=new THREE.Scene(); const camera=new THREE.PerspectiveCamera(43,1,.1,500);
 const controls=new OrbitControls(camera,renderer.domElement); controls.enableDamping=true; controls.target.set(0,5,0);
 let resetTarget={eye:new THREE.Vector3(21,15,23),target:new THREE.Vector3(0,5,0)};const reset=()=>{camera.position.copy(resetTarget.eye);controls.target.copy(resetTarget.target);controls.update();};reset();
 scene.add(new THREE.HemisphereLight(0xdbefff,0x263146,2.1));const light=new THREE.DirectionalLight(0xe1f3ff,3);light.position.set(15,24,12);scene.add(light);
 const grid=new THREE.GridHelper(50,50,0x17394b,0x102331);scene.add(grid);
 const model=new THREE.Group();scene.add(model);const parts:Part[]=[];
 function add(geom:THREE.BufferGeometry,layer:Layer,floor:number,name:string,pos:THREE.Vector3) {
   const color=layers.find(l=>l.id===layer)!.color;
   const mat=new THREE.MeshStandardMaterial({color,roughness:.65,metalness:.18,emissive:color,emissiveIntensity:layer==='structure'?.025:.23});
   const mesh=new THREE.Mesh(geom,mat);mesh.position.copy(pos);mesh.userData.name=name;
   const edge=new THREE.LineSegments(new THREE.EdgesGeometry(geom,25),new THREE.LineBasicMaterial({color,transparent:true,opacity:.85}));
   mesh.add(edge);model.add(mesh);parts.push({mesh,edge,material:mat,layer,floor,name,baseY:pos.y});return mesh;
 }
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,l:Layer,f:number,n:string)=>add(new THREE.BoxGeometry(w,h,d),l,f,n,new THREE.Vector3(x,y,z));
 const route=(points:number[][],r:number,l:Layer,f:number,n:string)=>{
   const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p as [number,number,number])),false,'centripetal');
   return add(new THREE.TubeGeometry(curve,Math.max(10,points.length*5),r,8,false),l,f,n,new THREE.Vector3());
 };
 for(let f=0;f<3;f++){
   const y=3.15*f+.18;const fl=f+1;
   box(14,.22,10,0,y,0,'structure',fl,'Level '+fl+' slab');
   for(const x of [-6.7,0,6.7])for(const z of [-4.7,4.7])box(.26,3.1,.26,x,y+1.5,z,'structure',fl,'Level '+fl+' column');
   for(const z of [-4.9,4.9])box(14,2.85,.12,0,y+1.55,z,'structure',fl,'Facade '+fl);
   for(const x of [-6.95,6.95])box(.12,2.85,10,x,y+1.55,0,'structure',fl,'Side wall '+fl);
   box(13.2,.35,.52,0,y+2.62,-1.6,'hvac',fl,'Supply air trunk L'+fl);
   box(13.2,.26,.4,0,y+2.2,1.65,'hvac',fl,'Return air trunk L'+fl);
   for(const x of [-4.6,0,4.6]){box(.42,.28,5.6,x,y+2.61,.8,'hvac',fl,'Branch duct L'+fl);box(.78,.07,.58,x,y+2.4,3.7,'hvac',fl,'Diffuser L'+fl);}
   box(1.35,1.1,.72,-5.8,y+.8,-3.4,'electrical',fl,'Panel LP-'+fl);
   route([[-5.8,y+1.3,-3.4],[-5.8,y+2.48,-3.4],[5.8,y+2.48,-3.4]],.075,'electrical',fl,'Branch circuit L'+fl);
   route([[-6,y+.48,3.9],[5.8,y+.48,3.9],[5.8,y+1.6,2.6]],.12,'plumbing',fl,'Water distribution L'+fl);
   route([[-6,y+2.85,.1],[6,y+2.85,.1]],.065,'fire',fl,'Sprinkler main L'+fl);
   for(const x of [-4,0,4]){route([[x,y+2.85,.1],[x,y+2.85,3.5],[x,y+2.65,3.5]],.045,'fire',fl,'Sprinkler branch L'+fl);box(.14,.14,.14,x,y+2.64,3.5,'fire',fl,'Sprinkler head L'+fl);}
   route([[-5,y+1.45,4],[-5,y+2,2],[5,y+2,2],[5,y+1.5,4]],.045,'controls',fl,'Control bus L'+fl);
   for(const x of [-5,5])box(.28,.25,.1,x,y+1.45,4,'controls',fl,'Room sensor L'+fl);
 }
 box(14,.22,10,0,9.65,0,'structure',4,'Roof slab');
 box(2.5,1.1,1.45,-3.8,10.25,-2,'hvac',4,'RTU-01');
 box(2.5,1.1,1.45,3.8,10.25,-2,'hvac',4,'RTU-02');
 for(const x of [-3.8,3.8])route([[x,10,-2],[x,9.3,-2],[x,6.4,-2],[x,3.3,-2],[x,.65,-2]],.26,'hvac',0,'Vertical air riser');
 for(const [l,x,z] of [['electrical',-6,-3.4],['plumbing',6,3.9],['controls',-5,4],['fire',6,0.1]] as [Layer,number,number][])route([[x,.2,z],[x,9.6,z]],.1,l,0,l+' riser');
 let imported:THREE.Group|null=null;
 let current:View={mode:'xray',enabled:layers.map(l=>l.id),floor:0,opacity:.12,exploded:0};
 function apply(v:View){current=v;
  model.visible=!imported;
  if(imported){imported.traverse(o=>{if(o instanceof THREE.Mesh){const m=o.material as THREE.MeshStandardMaterial;const layer=(o.userData.layer??'unclassified') as Layer;const shell=layer==='structure';o.visible=v.enabled.includes(layer)&&(v.floor===0||o.userData.floor===v.floor)&&!(v.mode==='systems'&&shell);m.color.set(layers.find(l=>l.id===layer)?.color??'#ddcdb4');m.wireframe=v.mode==='wire';m.transparent=v.mode==='xray'&&shell;m.opacity=m.transparent?v.opacity:1;m.depthWrite=!m.transparent;m.needsUpdate=true;}});return;}
  for(const p of parts){const s=p.layer==='structure';p.mesh.visible=v.enabled.includes(p.layer)&&(v.floor===0||p.floor===0||p.floor===v.floor)&&!(v.mode==='systems'&&s);
   p.mesh.position.y=p.baseY+(p.floor>0?(p.floor-1)*v.exploded:0);
   p.material.transparent=s&&v.mode==='xray';p.material.opacity=s&&v.mode==='xray'?v.opacity:1;
   p.material.depthWrite=!(s&&v.mode==='xray');p.material.wireframe=v.mode==='wire';p.material.visible=!(s&&v.mode==='wire');p.material.needsUpdate=true;
   p.edge.visible=v.mode==='wire'||v.mode==='xray';}
 }
 apply(current);
 function releaseTree(root:THREE.Object3D){root.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments){o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>m.dispose());}});}
 function setImported(group:THREE.Group|null){if(imported){scene.remove(imported);releaseTree(imported);}imported=group;if(group){scene.add(group);const bounds=new THREE.Box3().setFromObject(group);const center=bounds.getCenter(new THREE.Vector3());const size=bounds.getSize(new THREE.Vector3()).length();if(size>0){group.position.sub(center);resetTarget={eye:new THREE.Vector3(size*.85,size*.62,size*.85),target:new THREE.Vector3()};reset();camera.far=Math.max(500,size*6);camera.updateProjectionMatrix();}}else{resetTarget={eye:new THREE.Vector3(21,15,23),target:new THREE.Vector3(0,5,0)};reset();}apply(current);}
 const resize=()=>{const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
 const ro=new ResizeObserver(resize);ro.observe(host);resize();
 const ray=new THREE.Raycaster();let start:[number,number]=[0,0];const down=(e:PointerEvent)=>{start=[e.clientX,e.clientY];};const up=(e:PointerEvent)=>{if(Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const targets=imported?imported.children.filter(o=>o.visible):parts.filter(p=>p.mesh.visible&&p.layer!=='structure').map(p=>p.mesh);const hit=ray.intersectObjects(targets,true).find(h=>h.object instanceof THREE.Mesh);if(hit)onPick(hit.object.userData.name||'IFC component');};
 renderer.domElement.addEventListener('pointerdown',down);renderer.domElement.addEventListener('pointerup',up);
 renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
 return {apply,reset,setImported,dispose(){renderer.setAnimationLoop(null);ro.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',down);renderer.domElement.removeEventListener('pointerup',up);releaseTree(scene);renderer.dispose();renderer.domElement.remove();}};
}
export type BuildingScene=ReturnType<typeof createBuilding>;
