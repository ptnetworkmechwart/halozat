import {wallScene} from './wall3d.js'
import {sheetsAt,inHand} from './paper.js'
import {installed,betaWall,runKey} from './wall.js'
import {riserDefs,riserOffset} from './wallPath.js'
import {accessPoints,present,rackLabel} from './physical.js'
import {footprint,inside,overlaps,placementRoom} from './placement.js'
import {CableTube,floorRoute,upper as FL2} from './cablepath.js'
import {selectTarget} from './proximity.js'
import {peerTrack} from './motion.js'
import {nodes,edges,measure,occupancy,recalc} from './trays.js'
import {labNow} from './labClock.js'
import {bootSeconds,bootText} from './live.js'
import {outletScene} from './outlets3d.js'
import {powered,supplied,portable,fieldLaptop,miniPorts,miniSwitches,mobilePlace} from './physical.js'
import {six} from './ipv6.js'
import {clients,allClients,floor2Clients,schoolClients,isSchool,isSite2,laptops,names,consoleDevice,client,wire,state,wallMeta,adminForWall,wallForAdmin} from './physical.js'
import {network,diagnostics,serverConf,serverDiag,wirelessConf,wirelessPos,cabinetState,sandboxConf,linkReady,effectivePeer,printerConf} from './sim.js'
import {hardware} from './hardware.js'
import {drawTopology} from './topology.js'
import {detailScene} from './detail.js'
import {film} from './film.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function world(canvas){
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.06,64),PI=Math.PI,V=T.Vector3
const graphics=film(canvas,scene),{renderer,render}=graphics
scene.background=new T.Color(0xdbe6f2)
scene.fog=new T.FogExp2(0xe4ecf4,.014)
let seed=344,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function texture(w,h,draw){
 let c=document.createElement('canvas');c.width=w;c.height=h
 let g=c.getContext('2d');draw(g,w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function txt(g,c,s,x,y,n,font='Arial',weight='bold'){g.fillStyle=c;g.font=weight+' '+n+'px '+font;g.fillText(s,x,y)}
function grad(g,w,h,...cols){let a=g.createLinearGradient(0,0,0,h);cols.forEach((c,i)=>a.addColorStop(i/(cols.length-1),c));rect(g,a,0,0,w,h)}
function noise(g,w,h,amount=15){
 let img=g.getImageData(0,0,w,h),a=img.data;for(let i=0;i<a.length;i+=4){let n=(rand()-.5)*amount;for(let j=0;j<3;j++)a[i+j]+=n}g.putImageData(img,0,0)
}
let mats=new Map(),sets=new Map(),tubes=new Map(),cube=new T.BoxGeometry(),quad=new T.PlaneGeometry()
function mat(c){
 if(c.isMaterial)return c
 if(!mats.has(c))mats.set(c,c.isTexture?new T.MeshBasicMaterial({map:c}):typeof c==='string'&&c[0]==='!'?new T.MeshBasicMaterial({color:'#'+c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.48,metalness:.27}))
 return mats.get(c)
}
function obj(parent,x,y,z,rx=0,ry=0,rz=0,o=new T.Group()){
 o.position.set(x,y,z);o.rotation.set(rx,ry,rz);parent.add(o);return o
}
function box(p,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){
 // Keep movable workstations together, including all instanced parts.
 let base=p
 while(base&&!base.userData.mobile)base=base.parent
 if(base){
  let m=mat(c),sets=base.userData.mobile
  if(!sets.has(m))sets.set(m,[])
  p.updateWorldMatrix(true,false)
  let a=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(w,h,d))
  sets.get(m).push(a.premultiply(p.matrixWorld).premultiply(base.matrixWorld.clone().invert()))
  return
 }
 let m=mat(c);if(!sets.has(m))sets.set(m,[])
 p.updateWorldMatrix(true,false)
 let a=new T.Matrix4().compose(new V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new V(w,h,d))
 sets.get(m).push(a.premultiply(p.matrixWorld))
}
function plane(p,x,y,z,w,h,c,rx=0,ry=0,rz=0){
 let o=obj(p,x,y,z,rx,ry,rz,new T.Mesh(quad,mat(c)));o.scale.set(w,h,1);return o
}
function tube(p,points,r,c){
 let path=new T.CatmullRomCurve3(points.map(v=>new V(...v)))
 let geo=new T.TubeGeometry(path,points.length*4,r,7,false);p.updateWorldMatrix(true,false);geo.applyMatrix4(p.matrixWorld)
 let m=mat(c);if(!tubes.has(m))tubes.set(m,[]);tubes.get(m).push(geo)
}
function cyl(p,x,y,z,r,h,c,rx=0,rz=0,r2=r){return obj(p,x,y,z,rx,0,rz,new T.Mesh(new T.CylinderGeometry(r,r2,h,24),mat(c)))}
function light(p,x,y,z,c,i,dist){return obj(p,x,y,z,0,0,0,new T.PointLight(c,i,dist,1.65))}
function label(str,bg,fg,ratio=5,size=.61){
 return texture(Math.round(128*ratio),128,(g,w,h)=>{
  rect(g,bg,0,0,w,h);g.textAlign='center';g.textBaseline='middle'
  let px=h*size
  g.font='900 '+px+'px Arial'
  let mw=g.measureText(str).width
  if(mw>w*.86)px=Math.max(18,px*(w*.86)/mw)
  txt(g,fg,str,w/2,h/2+4,px,'Arial',900);noise(g,w,h,7)
 })
}
const bloom=texture(128,128,g=>{let a=g.createRadialGradient(64,64,0,64,64,64);[1,.49,.21,.075,.02,0].forEach((v,i)=>a.addColorStop([0,.09,.21,.44,.74,1][i],'rgba(255,255,255,'+v+')'));rect(g,a,0,0,128,128)})
function glow(p,x,y,z,c,w,h,opacity=.4){
 let s=new T.Sprite(new T.SpriteMaterial({map:bloom,color:c,depthWrite:false,opacity,transparent:true,blending:T.AdditiveBlending}))
 s.scale.set(w,h,1);s.position.set(x,y,z);p.add(s);return s
}
const ao=new T.MeshBasicMaterial({map:texture(256,256,g=>{for(let i=0;i<60;i++)rect(g,'#00000006',i,i,256-i*2,256-i*2)}),transparent:true,depthWrite:false})
function shadow(p,x,y,z,w,d){plane(p,x,y+.002,z,w,d,ao,-PI/2)}
let steel=0x6b7785,dark=0x2c3643,black=0x1b222c,silver=0xb7c2cc,navy=0x1b3a6b,trimBlue=0x264b82,ochre=0xc98a1d,wallLight=0xe6ebf1,deskTop=0xd5c4aa,white='!f9fbfd',mint='!28a863',amberLed='!d98a1a'
scene.add(new T.HemisphereLight(0xf8fbff,0xc8d0da,1.55))
let key=obj(scene,-3,6,-4,0,0,0,new T.DirectionalLight(0xfff9ee,1.18))
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
let lampTop=obj(scene,-.61,3.55,2.28,0,0,0,new T.SpotLight(0xfffaf0,4.2,9,1.15,.62,1.4))
lampTop.target=obj(scene,-1.55,0,.93)
lampTop.castShadow=true;lampTop.shadow.mapSize.set(1024,1024);lampTop.shadow.bias=-.00015;lampTop.shadow.normalBias=.002
lampTop.shadow.camera.near=.6;lampTop.shadow.camera.far=8
light(scene,-1.7,3.1,1.6,0xfffdf8,2.6,7.5)
light(scene,2.1,3.1,1.8,0xf4f8ff,2.4,7.5)
light(scene,0,3.1,4.6,0xfffaf2,2.0,6.5)
// Clean school lab tiled linoleum floor
let tile=texture(512,512,(g,w,h)=>{
 rect(g,'#cdd4dc',0,0,w,h);noise(g,w,h,12)
 for(let i=0;i<500;i++)rect(g,'#94a3b822',rand()*w,rand()*h,rand()*14,2)
 for(let i of [0,1]){g.rotate(PI/2*i);if(i)g.translate(0,-512)
 rect(g,'#a8b3bf',0,0,512,3);rect(g,'#e2e8f0',0,3,512,1);rect(g,'#b4bec9',0,511,512,1)}
});tile.wrapS=tile.wrapT=T.RepeatWrapping
let floorTile=tile.clone();floorTile.needsUpdate=true;floorTile.repeat.set(32,16)
let floor=new T.Mesh(new T.PlaneGeometry(24,12),new T.MeshStandardMaterial({map:floorTile,roughness:.36,metalness:.08}))
floor.rotation.x=-PI/2;floor.position.x=6;floor.receiveShadow=true;scene.add(floor)
let woodFloor
let city=texture(4096,1024,(g,w,h)=>{
 grad(g,w,h,'#6ea5dc','#9fc7ea','#d6e8f7','#eef4f9')
 // Soft daytime clouds
 for(let i=0;i<42;i++){
  let cx=rand()*w,cy=60+rand()*260,cw=120+rand()*260,ch=26+rand()*42
  g.fillStyle='rgba(255,255,255,0.62)';g.beginPath();g.ellipse(cx,cy,cw,ch,0,0,PI*2);g.fill()
 }
 // Distant Debrecen academic / historic brick & plaster buildings
 for(let j=0;j<2;j++)for(let x=-10;x<w;){
  let bw=140+rand()*220,bh=j?260+rand()*120:320+rand()*150,y=h-bh-120
  let pal=j?['#d9c5a8','#c98c6b','#d5cec2','#cbb49a']:['#b8c6d4','#c4ccd4','#c6c0b6']
  let col=pal[Math.floor(rand()*pal.length)]
  rect(g,col,x,y,bw,bh+140)
  // Pitched terracotta/slate roof
  rect(g,j?'#8c4a38':'#6e7d8c',x-6,y-22,bw+12,24)
  for(let xx=x+16;xx<x+bw-22;xx+=28)for(let yy=y+22;yy<h-140;yy+=40){
   rect(g,j?'#556a82':'#899eb2',xx,yy,16,24)
   rect(g,'#eef5fc88',xx+2,yy+2,5,9)
  }
  x+=bw+24+rand()*55
 }
 // School courtyard trees & green foliage
 for(let x=0;x<w;x+=48){
  let r=48+rand()*52,ty=h-125+rand()*40
  g.fillStyle=['#4c7d48','#5c8f52','#3f6e3d','#699b5b'][Math.floor(rand()*4)]
  g.beginPath();g.arc(x,ty,r,0,PI*2);g.fill()
 }
 rect(g,'#597a4b',0,h-70,w,70)
 noise(g,w,h,5)
})
let vent=texture(512,128,(g,w,h)=>{grad(g,w,h,'#cfd6de','#b5c0cb','#9aa7b5');for(let y=10;y<122;y+=12)for(let x=8;x<500;x+=36)rect(g,'#5f6b78',x,y,30,7)})
const southSeal=obj(scene,0,0,0);southSeal.userData.mobile=new Map()
for(let i=0;i<3;i++){
 let p=obj(scene,0,0,0,0,PI/2*i)
 box(p,0,3.64,-5.95,12,.92,.18,wallLight)
 if(i!==2)box(p,0,.26,-5.95,12,.52,.18,0xcbd5e1)
 if(i===0||i===1){
 plane(p,0,1.86,-5.91,12,2.73,city)
 for(let x=-6;x<=6;x+=1.5){
 box(p,x,1.85,-5.83,.08,2.9,.13,0xdce2e8);box(p,x+.038,1.85,-5.755,.008,2.9,.008,silver)}
 box(p,0,.56,-5.77,12,.07,.29,0xd5dce3);box(p,0,.44,-5.74,12,.026,.04,navy)
 }else{
 // The double doors on the south wall open only on the two-site map.
 for(let [x,w] of [[-4.9,2.2],[2.1,7.8]]){
  box(p,x,1.6,-5.95,w,3.2,.18,wallLight)
  box(p,x,.13,-5.76,w,.18,.22,0x64748b)
 }
 box(p,-2.8,2.94,-5.95,2,.56,.18,wallLight)
 for(let x of [-3.84,-1.76])box(p,x,1.33,-5.78,.09,2.66,.25,dark)
 box(p,-2.8,2.69,-5.78,2.17,.12,.25,dark)
 for(let n of [-1,1]){
  box(southSeal,2.8+.49*n,1.34,5.75,.98,2.68,.09,0xd5dce4)
  box(southSeal,2.8+.49*n,1.73,5.69,.6,.35,.04,0x475569)
 }
 }
 if(i!==2)box(p,0,.13,-5.76,12,.18,.22,0x64748b)
 if(i!==2)box(p,0,3.18,-5.77,12,.15,.25,0xd5dce3)
 else box(p,-3.2,3.18,-5.77,5.6,.15,.25,0xd5dce3)
}
// East wall (x = 5.95) in world coordinates:
// - North doorway at z = -2.55 (z in [-3.55, -1.55]) leading to Gépterem 2
// - South-east doorway at z = 3.50 (z in [2.55, 4.45]) sealed in 'lab' mode, OPEN in 'school' mode straight into Titkárság!
box(scene,5.95,1.94,.50,.21,3.88,4.10,wallLight)
box(scene,5.83,.13,.50,.04,.18,4.10,0x64748b);box(scene,5.82,.24,.50,.03,.02,4.10,navy)
box(scene,5.95,1.94,5.225,.21,3.88,1.55,wallLight)
box(scene,5.83,.13,5.225,.04,.18,1.55,0x64748b);box(scene,5.82,.24,5.225,.03,.02,1.55,navy)
box(scene,5.95,3.295,3.50,.24,1.29,1.94,wallLight)
box(scene,5.95,1.94,-4.775,.21,3.88,2.45,wallLight)
box(scene,5.83,.13,-4.775,.04,.18,2.45,0x64748b);box(scene,6.07,.13,-4.775,.04,.18,2.45,0x64748b)
box(scene,5.95,3.295,-2.55,.24,1.29,2.16,wallLight)
box(scene,5.95,1.325,-1.52,.26,2.65,.10,0x334155)
box(scene,5.95,1.325,-3.58,.26,2.65,.10,0x334155)
box(scene,5.95,2.66,-2.55,.26,.10,2.16,0x334155)
// Room 2 (Gépterem 2): x in [6, 18], z in [-6, -0.68]
{
 let r2=obj(scene,12,0,0)
 // North window wall (z = -5.95)
 box(r2,0,3.64,-5.95,12,.92,.18,wallLight);box(r2,0,.26,-5.95,12,.52,.18,0xcbd5e1)
 plane(r2,0,1.86,-5.91,12,2.73,city)
 for(let x=-6;x<=6;x+=1.5){box(r2,x,1.85,-5.83,.08,2.9,.13,0xdce2e8);box(r2,x+.038,1.85,-5.755,.008,2.9,.008,silver)}
 box(r2,0,.56,-5.77,12,.07,.29,0xd5dce3);box(r2,0,.44,-5.74,12,.026,.04,navy)
 box(r2,0,.13,-5.76,12,.18,.22,0x64748b);box(r2,0,3.18,-5.77,12,.15,.25,0xd5dce3)
 // East window wall (x = +5.95 relative to 12 => world x = 17.95, z in [-6, -0.68])
 let ew2=obj(r2,5.95,0,-3.34,0,-PI/2)
 box(ew2,0,3.64,0,5.4,.92,.18,wallLight);box(ew2,0,.26,0,5.4,.52,.18,0xcbd5e1)
 plane(ew2,0,1.86,.04,5.4,2.73,city)
 for(let x=-2.7;x<=2.7;x+=1.35)box(ew2,x,1.85,.12,.08,2.9,.13,0xdce2e8)
 box(ew2,0,.56,.18,5.4,.07,.29,0xd5dce3);box(ew2,0,.44,.21,5.4,.026,.04,navy)
 // South wall of Gépterem 2 (z = -0.68, x in [6, 18]) — doorway gap at world x in [8.75, 10.85] sealed in lab mode, open in school mode!
 // Left segment: world x in [6.0, 8.75] (local x = -4.625, w = 2.75); Right segment: world x in [10.85, 18.0] (local x = +2.425, w = 7.15)
 box(r2,-4.625,1.94,-.68,2.75,3.88,.21,0xe4e9f0)
 box(r2,2.425,1.94,-.68,7.15,3.88,.21,0xe4e9f0)
 box(r2,-2.2,3.295,-.68,2.16,1.29,.22,0xe4e9f0)
 box(r2,-4.625,.09,-.82,2.75,.17,.09,0x64748b);box(r2,-4.625,.18,-.84,2.75,.018,.024,navy)
 box(r2,2.425,.09,-.82,7.15,.17,.09,0x64748b);box(r2,2.425,.18,-.84,7.15,.018,.024,navy)
 // Ceiling & lights for Gépterem 2
 box(r2,0,3.94,-3.34,12,.1,5.4,0xeef2f6)
 for(let z=-5.4;z<-1.0;z+=1.5){
  box(r2,0,3.76,z,12,.1,.08,0xcbd5e1)
  for(let x of [-4.2,0,4.2]){box(r2,x,3.66,z+.65,.32,.09,1.29,0x94a3b8);box(r2,x,3.61,z+.65,.24,.02,1.2,white)}
 }
 light(r2,-2.6,3.1,-3.9,0xfffbf2,3.4,7.5)
 light(r2,2.6,3.1,-3.9,0xf5f9ff,3.4,7.5)
}
// Ground-floor ceiling split cleanly around stairwell cutout (x in [-6, -0.45], z in [4.32, 6])
box(scene,0,3.94,-.84,12,.1,10.32,0xeef2f6)
box(scene,2.775,3.94,5.16,6.45,.1,1.68,0xeef2f6)
// Stairwell cutout architectural fascia closing gap between ground ceiling (y=3.89) and 2nd floor (y=4.10) — zero overlap!
box(scene,-2.655,3.994,4.32,4.49,.20,.08,0xe2e8f0)
box(scene,-.45,3.994,5.155,.08,.20,1.59,0xe2e8f0)
for(let x=-6;x<=6;x+=.6){
 if(x<-.45)box(scene,x,3.82,-.84,.022,.08,10.32,0xcbd5e1)
 else box(scene,x,3.82,0,.022,.08,12,0xcbd5e1)
}
for(let z=-5.95;z<6;z+=1.5){
 if(z<4.30){
  box(scene,0,3.76,z,12,.1,.08,0xcbd5e1)
  for(let x of [-4.7,-.38,4.6]){
   if(x<-.35&&z+1.32>4.25)continue
   box(scene,x,3.66,z+.65,.32,.09,1.29,0x94a3b8);box(scene,x,3.61,z+.65,.24,.02,1.2,white)
  }
 }else{
  box(scene,2.775,3.76,z,6.45,.1,.08,0xcbd5e1)
  box(scene,4.6,3.66,z+.65,.32,.09,1.29,0x94a3b8);box(scene,4.6,3.61,z+.65,.24,.02,1.2,white)
 }
}
for(let x of [-3.35,1.6,3.3]){
 let maxZ=x<0?4.05:6,len=maxZ+6,cz=(maxZ-6)/2
 for(let s of [-.32,.32])box(scene,x+s,3.21,cz,.04,.17,len,0x94a3b8)
 for(let z=-6;z<=maxZ;z+=.23)box(scene,x,3.14,z,.68,.04,.035,0x94a3b8)
 for(let j=0;j<7;j++)cyl(scene,x-.262+j*.083,3.24,cz,.035,len,[0x334155,0x2563eb,0x64748b][j%3],PI/2)
 for(let z=-5;z<=maxZ-.25;z+=1.65)for(let s of [-1,1])box(scene,x+s*.33,3.51,z,.022,.75,.025,silver)
}
let server=texture(1024,2048,(g,w,h)=>{
 rect(g,'#080c12',0,0,w,h)
 for(let row=0;row<12;row++){
 g.save();g.translate(0,row*170)
 rect(g,'#283344',2,3,1020,163);rect(g,'#516278',3,4,1018,2)
 rect(g,'#060c12',63,13,824,142)
 for(let x=69;x<872;x+=102){
 rect(g,'#1c2531',x,18,96,132)
 for(let y=24;y<122;y+=9)for(let k=4;k<90;k+=12)rect(g,'#060a10',x+k,y,9,7)
 rect(g,'#445166',x+5,126,82,16);rect(g,rand()<.8?'#63ffc8':'#162128',x+10,131,12,5)}
 for(let x of [18,982])for(let y of [24,128]){rect(g,'#000',x,y,18,14);rect(g,'#607284',x+3,y+1,9,6)}
 txt(g,'#9babb7','U'+(24-row*2),904,48,25)
 rect(g,rand()<.75?'#60ffe8':'#ffb13b',918,79,18,16)
 g.restore()}
 noise(g,w,h,10)
})
let patch=texture(1024,192,(g,w,h)=>{
 grad(g,w,h,'#677f90','#35576a','#162c40')
 for(let x=50;x<900;x+=69)for(let y of [32,109]){
 rect(g,'#a5bac1',x,y,63,54);rect(g,'#06101b',x+4,y+4,55,46)
 for(let i=0;i<8;i++)rect(g,'#bd9866',x+9+i*6,y+5,2,12)
 rect(g,'#60ffb7',x,y-11,13,6)}
 txt(g,'#fff','Cisco',892,112,38)
 for(let i=0;i<9;i++)rect(g,'#fff',899+i*11,64,5,-[14,20,36,19,12,19,36,20,14][i])
})
let face=texture(1024,214,(g,w,h)=>{
 grad(g,w,h,'#6a8a9c','#426778','#213c52')
 for(let x=28;x<520;x+=12)for(let y=25;y<195;y+=12)rect(g,'#0e2230',x,y,8,7)
 for(let x=566;x<870;x+=74){rect(g,'#abb4b9',x,79,65,58);rect(g,'#0c1826',x+4,83,57,50);rect(g,'#65ff9a',x+5,62,15,7)}
 txt(g,'#ecffff','Cisco',894,123,36)
})
let barcode=texture(256,96,g=>{rect(g,'#e2e8f0',0,0,256,96);for(let i=12;i<244;i+=4)rect(g,'#1e293b',i,6,rand()*4,47);txt(g,'#0f172a','DEB • MECHWART',10,85,26,'monospace')})
const outlets=outletScene(scene,label('230 V','#152d52','#ffca52',3.3,.77))
const annexRacks=new Map(),annexStations=[],rackHousings=[]
const detailed=()=>graphics.mode==='detail'
let hw,hw2,upstairsHw,activeHw,r2Group,marks=[],blocks=[],blinks=[]
function obstacle(x,z,w,d,a=0){blocks.push({x,z,w,d,a})}
let cableColors=[0x0878e8,0x1e9bbc,0xffb019,0x075ccb,0xe75012]
function rack(x,z,a,id,active=false){
 let p=obj(scene,x,0,z,0,a);obstacle(x,z,.85,1.08,a)
 rackHousings.push({parent:p,id:+id})
 outlets.rack(p,+id)
 shadow(p,0,.002,0,1.75,2.1)
 box(p,0,1.24,0,.824,2.39,.97,black)
 for(let s of [-1,1]){
 box(p,s*.409,1.25,0,.038,2.46,1.06,steel)
 box(p,s*.431,1.25,0,.008,2.31,.91,dark)
 box(p,s*.381,1.27,.53,.056,2.43,.083,0x223041)
 box(p,s*.35,1.27,.54,.017,2.26,.04,silver)
 for(let j=0;j<42;j++)box(p,s*.35,.185+.052*j,.562,.01,.021,.005,black)
 box(p,s*.412,1.33,.551,.009,2.22,.014,active?navy:dark)
 box(p,s*.34,.068,0,.1,.132,.79,black)
 }
 box(p,0,2.46,0,.86,.112,1.11,steel)
 box(p,0,2.35,.539,.703,.158,.073,dark)
 plane(p,0,2.353,.578,.48,.127,label('RACK   /   '+id,active?'#1b3a6b':'#334155','#ffffff',4,.53))
 box(p,0,2.48,.564,.78,.018,.02,active?ochre:steel)
 plane(p,0,1.2,.505,.68,2.12,server)
 plane(p,0,1.19,-.49,.68,2.1,server,0,PI)
 for(let j=0;j<12;j++){
 let y=.224+j*.176
 if(active&&j>=5&&j<=10)continue
 box(p,0,y-.084,.519,.684,.012,.033,black)
 for(let s of [-1,1])box(p,s*.313,y,.544,.022,.126,.06,dark)
 let c=0x172135
 box(p,.274,y,.511,.014,.013,.012,c)
 }
 if(id==='01'){
 hw=hardware(p,texture,noise,bloom,detailed);activeHw=hw
 for(let s of [-1,1]){
 for(let j=0;j<4;j++){
 let q=s*.38
 tube(p,[[q,2.77,.16],[q+s*j*.009,2.57,.54],[q+s*j*.009,2.32,.62],[q+s*j*.009,1.91,.612],[q+s*j*.009,1.35,.612],[q+s*j*.009,.92,.6],[q*.65,.784,.57]],.005,j%3===0?0x2563eb:black)
 }
 for(let i=0;i<7;i++)box(p,s*.392,2.24-i*.22,.615,.054,.024,.026,black)
 }
 for(let j of [-1,1]){
 box(p,0,1.53+j*.435,.53,.675,.19,.043,dark)
 plane(p,0,1.53+j*.435,.558,.647,.16,vent)
 for(let i=0;i<3;i++)box(p,-.257+i*.036,1.53+j*.435,.573,.018,.012,.013,0x172135)
 plane(p,.201,1.53+j*.435,.584,.13,.048,barcode).userData.legacyRack=true
 }
 }else if(active){
  const n=Number(id)
  annexRacks.set(n,{base:p})
  annexStations.push({id:'rack'+n,name:rackLabel(n).toUpperCase(),room:0,x:x+.66*Math.sin(a),z:z+.66*Math.cos(a),y:1.55})
 }
 for(let j=0;j<6;j++)tube(p,[[.13-j*.042,2.48,0],[.13-j*.042,2.82,-.05],[.21-j*.046,3.04,-.24],[.24-j*.045,3.26,-.53]],.019,j%3?black:0x145383)
 for(let j=0;j<4;j++){
 let b=plane(p,-.24+j*.065,.241+.176*j,.512,.018,.011,j===3?amberLed:mint);b.userData.rack=Number(id);blinks.push(b)
 }
}
rack(2.48,1.42,-.82,'01',true)
rack(3.21,2.22,-.82,'03',true)
rack(3.94,3.02,-.82,'04',true)
for(let i=0;i<2;i++)rack(-4.83,1.73+i*.92,PI/2,''+(10+i),true)
const wallZ=-.68
obstacle(5.95,.50,.24,4.10)
obstacle(5.95,5.225,.24,1.55)
obstacle(5.95,-4.775,.24,2.45)
obstacle(7.375,-.68,2.75,.24)
obstacle(14.425,-.68,7.15,.24)
for(let [x,w] of [[-3.18,5.64],[3.82,4.36]]){
 obstacle(x,wallZ,w,.22)
 box(scene,x,1.94,wallZ,w,3.88,.21,0xd5dce4)
 for(let side of [-1,1]){
 let g=obj(scene,x,0,wallZ,0,side===1?0:PI)
 let n=5
 for(let j=0;j<n;j++){
 let q=(j+.5-n/2)*w/n
 box(g,q,1.75,.116,w/n-.018,3.4,.04,side===1?0xe4e9f0:0xe9edf3)
 box(g,q,.61,.143,w/n-.02,.022,.017,0xc5ced8)
 box(g,q,2.77,.143,w/n-.02,.022,.017,0xc5ced8)
 if(j%2===0)plane(g,q,.416,.145,.61,.19,vent)
 }
 box(g,0,.089,.147,w,.167,.089,0x64748b)
 box(g,0,.18,.17,w,.018,.024,navy)
 box(g,0,3.12,.148,w,.156,.096,0xcbd5e1)
 }
}
box(scene,.64,3.30,wallZ,2.16,1.28,.24,wallLight)
box(scene,.64-1.03,1.325,wallZ,.12,2.65,.26,0x334155)
box(scene,.64+1.03,1.325,wallZ,.12,2.65,.26,0x334155)
box(scene,.64,2.66,wallZ,2.18,.10,.26,0x334155)
// Smooth automatic double swing doors for both interior doorways
const doors=[]
const glassMat=new T.MeshStandardMaterial({color:0xb8d4eb,transparent:true,opacity:.32,roughness:.15,metalness:.1})
const doorLeafMat=new T.MeshStandardMaterial({color:0xd8dee6,roughness:.5,metalness:.08})
const doorFrameMat=new T.MeshStandardMaterial({color:0x334155,roughness:.45,metalness:.25})
const handleMat=new T.MeshStandardMaterial({color:0x94a3b8,roughness:.25,metalness:.7})
function makeDoor(x,z,ry){
 let root=obj(scene,x,0,z,0,ry)
 let makeLeaf=side=>{
  let pivot=obj(root,side*.96,0,0)
  let s=-side
  // Door lower solid panel, stiles, top rail, glass pane, handles
  let addMesh=(mx,my,mz,w,h,d,m)=>{let o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(mx,my,mz);pivot.add(o);return o}
  addMesh(s*.47,.52,0,.92,1.02,.045,doorLeafMat)
  addMesh(s*.08,1.76,0,.14,1.50,.045,doorLeafMat)
  addMesh(s*.86,1.76,0,.14,1.50,.045,doorLeafMat)
  addMesh(s*.47,2.44,0,.92,.22,.045,doorLeafMat)
  addMesh(s*.47,1.69,0,.64,1.30,.018,glassMat)
  addMesh(s*.47,1.05,0,.92,.04,.052,doorFrameMat)
  addMesh(s*.82,1.08,.045,.03,.32,.03,handleMat)
  addMesh(s*.82,1.08,-.045,.03,.32,.03,handleMat)
  return pivot
 }
 let left=makeLeaf(-1),right=makeLeaf(1)
 doors.push({x,z,ry,left,right,open:0,dir:1})
 return root
}
const southDoor=makeDoor(2.8,5.86,0)
makeDoor(.64,wallZ,0)
makeDoor(5.95,-2.55,-PI/2)
let door=obj(scene,-.645,1.37,-.493)
box(door,0,0,0,.189,.291,.071,dark)
box(door,0,.045,.045,.12,.07,.017,mint)
for(let i=0;i<9;i++)box(door,(i%3-1)*.04,-.015-Math.floor(i/3)*.035,.04,.027,.02,.012,silver)
light(scene,.67,2.85,-.14,0xfffdf8,2.0,5)
light(scene,2.43,3.1,-3.9,0xfffbf2,3.4,7.5)
light(scene,-2.6,3.1,-3.94,0xf5f9ff,3.4,7.5)
const stations=[...annexStations],monitors=[],notebooks=[],animCables=new Map(),anchors={},pcGroups=[],chairs=[]
const powerLeds=[]
function monitor(id,lt=false){
 let tex=texture(768,440,()=>{})
 monitors.push({tex,id,lt,key:null})
 return tex
}
const pulseGeo=new T.SphereGeometry(.019,10,8)
function cableColor(type){
 return type==='ser'?0xdc2626:type==='con'?0x0d9488:type==='cross'?0xea580c:0x2563eb
}
function lead(a){return [a.jack,...(a.mid?[a.mid]:[])]}
function floorCable(w,a,b,lane){
 const points=[...lead(a),...floorRoute(a.drop,b.drop,site2Mode,schoolMode,lane),...lead(b).reverse()]
 const path=new CableTube(points.length*6).shape(points,w.type==='ser'?.014:.011,site2Mode)
 const mesh=new T.Mesh(path,mat(cableColor(w.type)))
 const pulses=[0,1].map(()=>new T.Mesh(pulseGeo,mat(w.type==='con'?'!14b8a6':'!22c55e')))
 scene.add(mesh,...pulses)
 const progress=firstSync||reduceMotion.matches?1:0
 mesh.visible=!!progress
 for(const pulse of pulses)pulse.visible=false
 return {mesh,path,pulses,lane,progress,target:1,total:path.total,speed:Math.min(.6,2.1/path.lengths[path.count-1]),phase:(lane+7)*.17}
}
function buildPC(i,x,y0,z,roomIdx,hasWall=false){
 let g=obj(scene,x,y0,z),id=allClients[i]
 pcGroups[i]=g;g.userData.mobile=new Map()

 stations.push({name:names[id],id,room:roomIdx,x,z:z+.14,y:y0+1.30,pcIdx:i})
 shadow(g,0,.003,0,3.03,1.79)
 obj(g,0,.787,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(2.18,.076,1,3,.016),mat(deskTop)))
 for(let j of [-1,1]){
 box(g,j*.938,.401,0,.073,.761,.778,0x475569)
 box(g,j*.937,.036,0,.134,.066,.829,dark)
 }
 box(g,0,.741,.452,2.09,.025,.048,0x475569)
 box(g,0,1.012,-.188,.093,.379,.071,black)
 box(g,0,.839,-.176,.415,.029,.271,dark)
 obj(g,0,1.291,-.136,0,0,0,new T.Mesh(new RoundedBoxGeometry(1.038,.625,.055,3,.017),mat(black)))
 plane(g,0,1.299,-.106,1.001,.574,monitor(id))
 plane(g,0,.996,-.105,.171,.029,label('MECHWART','#1e293b','#cbd5e1'))
 box(g,.778,1.121,-.111,.303,.59,.489,dark)
 plane(g,.778,1.168,.135,.257,.346,vent)
 plane(g,.778,.924,.136,.214,.071,label(names[id],'#1b3a6b','#ffffff',3))
 outlets.add(id,g,-.78,.961,-.301,[[.715,.955,-.356],[.62,.858,-.427],[-.47,.85,-.423],[-.545,.853,-.17]],-.5,1,1,{desk:true})
 powerLeds.push([id,dynBox(g,.778,1.38,.139,.03,.01,.011,mint),mint])
 box(g,.767,1.32,-.369,.04,.032,.039,black)
 let dropX=x+.767,dropZ=z-.37
 anchors['PP:'+String(i+1).padStart(2,'0')]={jack:[dropX,y0+1.32,dropZ],mid:[dropX,y0+.95,dropZ-.21],drop:[dropX,y0,dropZ-.22]}
 box(g,.077,.835,.268,1.102,.015,.4,0x334155)
 box(g,-.079,.854,.27,.68,.029,.241,dark)
 for(let k=0;k<6;k++)for(let j=0;j<19;j++)box(g,-.39+j*.034,.877,.183+.034*k,.03,.021,.027,black)
 let mouse=obj(g,.447,.86,.265,0,0,0,new T.Mesh(new T.SphereGeometry(.052,18,16),mat(black)));mouse.scale.set(.76,.71,1.38)
 box(g,-.758,.845,-.21,.334,.036,.373,navy,0,-.17)
 let chair=obj(g,-.298,0,1.02,0,.27)
 chairs.push(chair)

 shadow(chair,0,.004,0,1.27,1.19)
 for(let j=0;j<5;j++){let u=obj(chair,0,0,0,0,2*PI*j/5);box(u,0,.092,.146,.055,.048,.29,steel);cyl(u,0,.047,.271,.039,.043,black,0,PI/2)}
 cyl(chair,0,.255,0,.048,.36,steel)
 obj(chair,0,.452,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.583,.112,.518,3,.05),mat(0x283a54)))
 obj(chair,0,.763,.24,.12,0,0,new T.Mesh(new RoundedBoxGeometry(.54,.65,.105,3,.05),mat(0x2d415e)))
 for(let j=0;j<13;j++)box(chair,0,.594+.031*j,.279+.0038*j,.383,.012,.014,dark)
 box(chair,0,.623,.345,.098,.456,.047,dark,.097)
 plane(chair,0,.961,.335,.203,.065,label(names[id],'#1b3a6b','#ffffff',3.1))
}
for(let i=0;i<4;i++)buildPC(i,-3.60+2.40*i,0,-4.78,1,false)
for(let i=4;i<8;i++)buildPC(i,8.40+2.40*(i-4),0,-4.78,2,false)
// ============ 2ND FLOOR (EMELET, y = 4.10m) + WALKABLE STAIRCASE ============
// Walkable Staircase in SW corner of Szerverlabor: z in [4.46, 5.82], x from -0.60 (y=0) up to -4.90 (y=FL2), plus flat top landing x in [-5.95, -4.90]
{
 let steps=18,run=4.30,dx=run/steps,dy=FL2/steps
 for(let k=0;k<steps;k++){
  let sx=-.60-(k+.5)*dx,top=(k+1)*dy,riserH=top-.03
  box(scene,sx,riserH/2,5.14,dx,riserH,1.36,0x94a3b8)
  box(scene,sx+.008,top-.015,5.14,dx+.016,.03,1.38,0xd5dce4)
  box(scene,sx+dx*.38,top+.003,5.14,.032,.006,1.34,0x475569)
 }
 // Clean sloped stair handrail on north side (z = 4.44)
 for(let k=0;k<=6;k++){
  let px=-.60-k*(run/6),py=k*(FL2/6)
  box(scene,px,py+.48,4.44,.04,.96,.04,0x475569)
 }
 tube(scene,[[-.60,.96,4.44],[-4.90,FL2+.96,4.44]],.026,0x334155)
 tube(scene,[[-.60,.52,4.44],[-4.90,FL2+.52,4.44]],.014,0x64748b)
}
// 2nd Floor Slab (leaving stairwell cutout x in [-4.90, -0.45], z in [4.32, 6] completely open!)
{
 let f2Mat=new T.MeshStandardMaterial({map:tile,roughness:.72,metalness:.06})
 let addSlab=(cx,cz,w,d)=>{let m=new T.Mesh(new T.PlaneGeometry(w,d),f2Mat);m.rotation.x=-PI/2;m.position.set(cx,FL2,cz);scene.add(m)}
 addSlab(3,-0.84,18,10.32) // Main 2nd floor: z in [-6, 4.32], x in [-6, 12]
 addSlab(5.775,5.16,12.45,1.68) // South-East 2nd floor: z in [4.32, 6], x in [-0.45, 12]
 addSlab(-5.45,5.16,1.10,1.68) // Flat top-of-stairs landing: z in [4.32, 6], x in [-6, -4.90]
 box(scene,-5.45,FL2-.116,5.16,1.10,.208,1.68,0xd5dce4) // Solid structural underside of top landing (strictly below FL2 = 4.10!)
 // Safety railing ONLY around the open stairwell drop (top landing x < -4.90 is 100% open!)
 box(scene,-2.675,FL2+.96,4.34,4.49,.048,.048,0x334155)
 box(scene,-2.675,FL2+.52,4.34,4.49,.025,.025,0x64748b)
 box(scene,-.45,FL2+.96,5.102,.048,.048,1.476,0x334155)
 box(scene,-.45,FL2+.52,5.102,.025,.025,1.476,0x64748b)
 for(let k=0;k<=6;k++)box(scene,-4.90+k*(4.45/6),FL2+.48,4.34,.034,.96,.034,0x475569)
 for(let z of [5.14,5.82])box(scene,-.45,FL2+.48,z,.034,.96,.034,0x475569)
 // 2nd Floor Walls (clean, no wall signs!)
 let f2=obj(scene,0,FL2,0)
 // North window wall (z = -5.95, x in [-6, 12])
 box(f2,3,3.68,-5.95,18,1,.18,wallLight);box(f2,3,.26,-5.95,18,.52,.18,0xcbd5e1)
 plane(f2,3,1.86,-5.91,18,2.73,city)
 for(let x=-6;x<=12;x+=1.8)box(f2,x,1.85,-5.83,.08,2.9,.13,0xdce2e8)
 box(f2,3,.56,-5.77,18,.07,.29,0xd5dce3);box(f2,3,.44,-5.74,18,.026,.04,navy)
 // West window wall (x = -5.95, z in [-5.85, 5.85] — clean non-overlapping corners)
 let w2=obj(f2,-5.95,0,0,0,PI/2)
 box(w2,0,3.68,0,11.70,1,.18,wallLight);box(w2,0,.26,0,11.70,.52,.18,0xcbd5e1)
 plane(w2,0,1.86,.04,11.70,2.73,city)
 for(let x=-4.5;x<=4.5;x+=1.5)box(w2,x,1.85,.12,.08,2.9,.13,0xdce2e8)
 // East solid wall (x = 11.95, z in [-6, 6]) & South solid wall (z = 5.95, x in [-6, 12])
 box(f2,11.95,1.94,0,.21,3.88,12,wallLight);box(f2,11.83,.13,-.02,.04,.18,11.66,0x64748b);box(f2,11.82,.24,-.02,.03,.02,11.66,navy)
 box(f2,3,1.94,5.95,18,3.88,.21,wallLight)
 box(f2,-5.375,.13,5.83,.95,.18,.04,0x64748b);box(f2,-5.375,.24,5.82,.95,.02,.03,navy)
 box(f2,5.68,.13,5.83,12.26,.18,.04,0x64748b);box(f2,5.68,.24,5.82,12.26,.02,.03,navy)
 // Ceiling & daylight LED fixtures on 2nd floor
 box(f2,3,3.88,0,18,.1,12,0xeef2f6)
 for(let z=-4.5;z<=4.5;z+=3)for(let x of [-3,3,9]){box(f2,x,3.78,z,.35,.08,1.4,0x94a3b8);box(f2,x,3.73,z,.26,.02,1.3,white)}
 light(f2,-1,3.2,-2,0xfffdf8,3.2,10)
 light(f2,6,3.2,-2,0xf5f9ff,3.2,10)
 light(f2,4,3.2,3.5,0xfffbf2,2.8,9)
 // Upstairs Rack 02 (contains SW3 + EM 01-04 patch panel + vertical riser conduit to Rack 01!)
 r2Group=obj(scene,9.85,FL2,-1.2,0,-PI/2);r2Group.userData.mobile=new Map()
 rackHousings.push({parent:r2Group,id:2,upper:true})
 outlets.rack(r2Group,'upper')
 upstairsHw=hardware(r2Group,texture,noise,bloom,detailed)
 shadow(r2Group,0,.002,0,1.6,1.8)
 box(r2Group,0,1.24,0,.84,2.42,.98,black)
 for(let s of [-1,1])box(r2Group,s*.41,1.25,0,.04,2.46,1.04,steel)
 box(r2Group,0,2.46,0,.86,.11,1.08,steel)
 for(let n of [2,5]){
  let sign=plane(r2Group,0,2.35,.54,.48,.13,label(rackLabel(n)+' · EM','#1b3a6b','#ffffff',4,.50))
  sign.name='upstairs'+n
 }
 box(r2Group,0,2.48,.56,.78,.018,.02,ochre)
 plane(r2Group,0,1.2,.50,.68,2.12,server)
 // Vertical riser conduit pipe connecting Rack 02 straight down through floor to Földszint
 cyl(r2Group,-.6,-.1,0,.055,1.2,0x475569)
 anchors['RACK2']={jack:[9.42,FL2+1.28,-1.2],mid:[9.36,FL2+.65,-1.2],drop:[9.24,FL2+.026,-1.2]}
 stations.push({name:'RACK 05 (EMELET)',id:'rack5',room:3,x:9.25,y:FL2+1.68,z:-1.2})
 stations.push({name:'RACK 02 (EMELET)',id:'rack2',room:3,x:9.25,y:FL2+1.68,z:-1.2})
}
// 4 Upstairs PCs (PC-09..PC-12) — direct LAN cabling straight into Rack 02 (no wall outlets)
for(let i=8;i<12;i++)buildPC(i,-2.2+2.65*(i-8),FL2,-4.78,3,false)
// 4 School-variant PCs: Ground Floor Titkárság & Igazgatóság (TITK-01, IGAZG-01) + 2nd Floor Tanári szoba (TANAR-01, TANAR-02)
buildPC(12,8.8,0,2.1,4,false)
buildPC(13,15.0,0,2.1,4,false)
buildPC(14,9.55,FL2,-4.55,3,false)
buildPC(15,9.55,FL2,3.55,3,false)
for(let i=16;i<20;i++)buildPC(i,-2.2+2.65*(i-16),FL2,-1.28,3,false)
// Dynamic Lab-only wall seals (North seals 102->East-South in lab & site2; East seals Szerverlabor door ONLY in lab)
const labSealNorth=obj(scene,0,0,0);labSealNorth.userData.mobile=new Map()
box(labSealNorth,9.8,1.325,-.68,2.14,2.65,.21,0xe4e9f0)
box(labSealNorth,9.8,.09,-.82,2.14,.17,.09,0x64748b)
box(labSealNorth,9.8,.18,-.84,2.14,.018,.024,navy)
const labSealEast=obj(scene,0,0,0);labSealEast.userData.mobile=new Map()
box(labSealEast,5.95,1.325,3.50,.21,2.65,1.94,wallLight)
box(labSealEast,5.83,.13,3.50,.04,.18,1.94,0x64748b)
box(labSealEast,5.82,.24,3.50,.03,.02,1.94,navy)

// Dynamic Site-2 (Mechwart ↔ Burgundia): Covered hallway under 2nd floor -> Open-air courtyard -> Standalone warm brick/oak Burgundia building!
const site2Group=obj(scene,0,0,0);site2Group.userData.mobile=new Map();site2Group.visible=false
const site2Blocks=[]
let site2Obstacle=(x,z,w,d)=>{site2Blocks.push({x,z,w,d})}
{
 let woodTex=texture(512,512,(g,w,h)=>{
  rect(g,'#cda97e',0,0,w,h)
  for(let y=0;y<h;y+=32){
   rect(g,y%64?'#c49d70':'#d3b187',0,y,w,31)
   rect(g,'#9a7449',0,y+31,w,1.5)
   let off=(y/32%3)*170
   for(let x=off;x<w;x+=256)rect(g,'#9a7449',x,y,1.5,31)
  }
  noise(g,w,h,10)
 })
 woodTex.wrapS=woodTex.wrapT=T.RepeatWrapping;woodTex.repeat.set(3.4,2.6)
 let brickTex=texture(512,256,(g,w,h)=>{
  rect(g,'#b4653f',0,0,w,h)
  for(let y=0;y<h;y+=24){
   let off=(y/24)%2?32:0
   rect(g,'#d6c7b7',0,y,w,3)
   for(let x=-32+off;x<w;x+=64){
    rect(g,(x+y)%128?'#a85a36':'#bf6f48',x+2,y+3,60,21)
    rect(g,'#d6c7b7',x,y+3,2,21)
   }
  }
  noise(g,w,h,12)
 })
 brickTex.wrapS=brickTex.wrapT=T.RepeatWrapping;brickTex.repeat.set(2.2,1.6)
 let warmWall=0xf5ede0,terra=0x9a3412,amberTrim=0xd97706,timber=0x78350f

 // --- 1. COVERED MECHWART HALLWAY (x in [6.055, 11.95], z in [-0.57, 5.95] — sits cleanly under Mechwart 2nd floor with a 100% solid ceiling!) ---
 // Uses global floor directly at y=0 (zero Z-fighting!). Solid ceiling hides 2nd floor slab completely.
 box(site2Group,9.02,3.94,2.69,5.98,.14,6.56,0xeef2f6)
 // Exterior horizontal fascia closing gap between hallway ceiling (3.88) and 2nd floor east wall (4.10)
 box(site2Group,11.95,4.01,2.69,.22,.26,6.64,wallLight)
 for(let lx of [7.8,10.3])for(let lz of [1.2,3.8]){
  box(site2Group,lx,3.83,lz,.34,.06,1.26,0x94a3b8)
  box(site2Group,lx,3.79,lz,.26,.018,1.18,white)
 }
 light(site2Group,9.0,3.2,2.8,0xf6f9ff,2.6,9)
 // North hallway baseboard (strictly south of Gépterem 2 wall face z = -0.575)
 box(site2Group,9.00,.11,-.54,5.84,.18,.04,0x64748b);box(site2Group,9.00,.22,-.53,5.84,.02,.025,navy)
 // Return passage from the photographed south doors, around the sealed east wall.
 for(let [x,w] of [[7.04,2],[10.96,2]])box(site2Group,x,1.94,5.95,w,3.88,.18,wallLight)
 box(site2Group,9,3.27,5.95,2,1.22,.18,wallLight)
 box(site2Group,5.9,-.08,7.43,8.48,.16,2.86,0xcbd5e1)
 box(site2Group,5.9,3.12,7.43,8.48,.16,2.94,0xf1f5f9)
 for(let x of [1.68,10.12])box(site2Group,x,1.55,7.43,.16,3.1,2.92,wallLight)
 box(site2Group,5.9,1.55,8.84,8.58,3.1,.16,wallLight)
 box(site2Group,5.9,.95,8.74,8.38,.11,.04,navy)
 box(site2Group,5.9,.005,7.45,6.35,.01,.10,ochre)
 for(let x of [2.8,9]){
  box(site2Group,x,.005,6.74,.10,.01,1.5,ochre)
  box(site2Group,x,3,7.4,1.5,.04,.32,white)
 }
 plane(site2Group,2.8,2.95,5.65,2.05,.31,label('BURGUNDIA  →','#9a3412','#fff7ed',6),0,PI)
 plane(site2Group,2.8,1.68,8.73,1.9,.36,label('←  BURGUNDIA','#9a3412','#fff7ed',5))
 plane(site2Group,9,1.68,8.73,1.9,.36,label('ADMIN  →','#1b3a6b','#ffffff',5))
 plane(site2Group,9,2.91,5.82,1.9,.36,label('ADMIN','#1b3a6b','#ffffff',5),0,PI)
 plane(site2Group,9,1.7,-.54,1.9,.36,label('BURGUNDIA  →','#9a3412','#fff7ed',5))
 // East exterior wall of Mechwart Hallway (x = 11.95, non-overlapping segments around z in [2.54, 4.46])
 box(site2Group,11.95,1.935,.985,.21,3.87,3.11,wallLight)
 box(site2Group,11.95,1.935,5.16,.21,3.87,1.40,wallLight)
 box(site2Group,11.95,3.26,3.50,.21,1.22,1.92,wallLight)
 box(site2Group,11.95,1.325,2.54,.26,2.65,.10,0x334155);box(site2Group,11.95,1.325,4.46,.26,2.65,.10,0x334155)
 box(site2Group,11.95,2.68,3.50,.26,.10,2.02,0x334155)
 plane(site2Group,11.81,2.95,3.50,2.10,.30,label('UDVAR → BURGUNDIA','#9a3412','#fef3c7',7.2,.56),0,-PI/2)
 // Bold exterior MECHWART sign on courtyard side of Mechwart building (clear of wall face x = 12.055!)
 box(site2Group,12.11,3.30,3.50,.08,.52,2.80,navy)
 plane(site2Group,12.16,3.30,3.50,2.68,.44,label('MECHWART','#1b3a6b','#ffffff',6.2,.62),0,PI/2)

 // --- 2. OPEN-AIR SUNNY COURTYARD (x in [12.06, 18.40], z in [-0.57, 5.95] — 6.34m wide, 100% OPEN SKY OVERHEAD!) ---
 // Solid lawn slab (top y = 0.030, strictly above global floor y = 0.000 — zero Z-fighting!)
 box(site2Group,15.23,.015,2.69,6.34,.030,6.52,0x5d9b49)
 // Paved stone walkway (top y = 0.045, strictly proud of lawn y = 0.030)
 box(site2Group,15.23,.030,3.50,6.34,.030,2.00,0xcbd5e1)
 for(let sz of [2.44,4.56])box(site2Group,15.23,.050,sz,6.34,.070,.12,0x64748b)
 // Clean exterior roof trim on Gépterem 2's south wall facing courtyard
 box(site2Group,15.05,3.96,-.56,5.96,.12,.14,0x94a3b8)
 // South courtyard fence + posts (z = 5.92)
 box(site2Group,15.23,.55,5.92,6.28,.055,.055,0x334155);box(site2Group,15.23,1.05,5.92,6.28,.055,.055,0x334155)
 for(let fx of [12.4,13.8,15.2,16.6,18.0])box(site2Group,fx,.56,5.92,.06,1.12,.06,0x334155)
 // Neat green hedges along north and south edges of courtyard
 for(let hx of [13.2,15.2,17.2]){
  box(site2Group,hx,.34,.55,1.20,.64,.70,0x3f7d32)
  box(site2Group,hx,.34,5.25,1.20,.64,.55,0x3f7d32)
 }
 // Double-sided Courtyard Directional Signpost (front/back separated by solid backing board — zero Z-fighting!)
 box(site2Group,15.20,.96,1.68,.08,1.92,.08,0x334155);site2Obstacle(15.20,1.68,.40,.40)
 box(site2Group,15.20,1.74,1.68,2.45,.34,.06,0x1e293b)
 plane(site2Group,15.20,1.74,1.725,2.38,.29,label('← MECHWART  |  BURGUNDIA →','#1e293b','#fde68a',8.2,.56))
 plane(site2Group,15.20,1.74,1.635,2.38,.29,label('← BURGUNDIA  |  MECHWART →','#1e293b','#fde68a',8.2,.56),0,PI)

 // --- 3. STANDALONE BURGUNDIA BUILDING (x in [18.40, 27.30], z in [-0.58, 5.95] — 2 warm-toned brick & oak rooms!) ---
 // Structural subfloor + textured oak surface (y = 0.034, completely east of global floor x = 18.0!)
 box(site2Group,22.85,.015,2.685,8.90,.030,6.53,0x8c6239)
 let flB=new T.Mesh(new T.PlaneGeometry(8.76,6.40),new T.MeshStandardMaterial({map:woodTex,roughness:.58,metalness:.04}))
 woodFloor=flB.material
 flB.rotation.x=-PI/2;flB.position.set(22.85,.034,2.685);site2Group.add(flB)
 // Solid ceiling + timber beams + warm LED panels (non-overlapping Y layers!)
 box(site2Group,22.85,3.96,2.685,9.02,.16,6.68,0xf3ece1)
 for(let bx of [19.4,21.3,23.8,26.0])box(site2Group,bx,3.80,2.685,.14,.14,6.44,timber)
 for(let lx of [20.4,24.9])for(let lz of [1.4,4.0]){
  box(site2Group,lx,3.83,lz,.36,.06,1.20,0x92400e)
  box(site2Group,lx,3.79,lz,.28,.018,1.12,0xfffbeb)
 }
 // Exterior West terracotta brick wall (x = 18.40, thickness 0.18 -> x in [18.31, 18.49], non-overlapping doorway segments)
 box(site2Group,18.40,1.94,.98,.18,3.88,3.12,brickTex)
 box(site2Group,18.40,1.94,5.205,.18,3.88,1.49,brickTex)
 box(site2Group,18.40,3.265,3.50,.18,1.23,1.92,brickTex)
 // Separate interior warm plaster lining (x = 18.515, w = 0.04 -> x in [18.495, 18.535], zero overlap with brick!)
 box(site2Group,18.515,1.94,.98,.04,3.88,3.04,warmWall)
 box(site2Group,18.515,1.94,5.205,.04,3.88,1.41,warmWall)
 box(site2Group,18.515,3.265,3.50,.04,1.23,1.92,warmWall)
 // Timber entrance doorframe cleanly wrapping both brick & lining
 box(site2Group,18.43,1.325,2.54,.28,2.65,.10,timber);box(site2Group,18.43,1.325,4.46,.28,2.65,.10,timber)
 box(site2Group,18.43,2.68,3.50,.28,.10,2.04,timber)
 // Bold exterior BURGUNDIA banner over entrance (strictly west of brick x = 18.31!)
 box(site2Group,18.25,3.30,3.50,.08,.54,3.10,terra)
 plane(site2Group,18.195,3.30,3.50,2.94,.44,label('BURGUNDIA','#7c2d12','#fef3c7',6.8,.62),0,-PI/2)
 // North solid warm wall (z = -0.58, stops cleanly inside West & East walls so corners never overlap!)
 box(site2Group,22.85,1.94,-.58,8.70,3.88,.20,warmWall)
 box(site2Group,22.85,.14,-.455,8.66,.20,.04,terra);box(site2Group,22.85,.26,-.44,8.66,.024,.025,amberTrim)
 // South wall with sunlit window (z = 5.95)
 box(site2Group,22.85,3.52,5.95,8.70,.72,.20,warmWall);box(site2Group,22.85,.30,5.95,8.70,.60,.20,warmWall)
 box(site2Group,22.85,.63,5.82,8.66,.06,.22,0xd6c7b2);box(site2Group,22.85,.14,5.83,8.66,.20,.04,terra)
 plane(site2Group,22.85,1.88,5.90,8.66,2.56,city,0,PI)
 for(let wx of [19.5,21.2,24.0,25.9])box(site2Group,wx,1.88,5.81,.08,2.56,.08,timber)
 // East wall with sunlit window (x = 27.30)
 box(site2Group,27.30,3.52,2.685,.20,.72,6.53,warmWall);box(site2Group,27.30,.30,2.685,.20,.60,6.53,warmWall)
 box(site2Group,27.17,.63,2.685,.22,.06,6.36,0xd6c7b2)
 plane(site2Group,27.25,1.88,2.685,6.46,2.56,city,0,-PI/2)
 for(let wz of [.5,2.0,3.5,5.0])box(site2Group,27.14,1.88,wz,.08,2.56,.08,timber)
 // Interior partition wall between Burgundia Room 1 (Hálózati szoba) & Room 2 (Iroda) at x = 22.60
 box(site2Group,22.60,1.94,1.015,.14,3.88,2.97,warmWall)
 box(site2Group,22.60,1.94,5.17,.14,3.88,1.34,warmWall)
 box(site2Group,22.60,3.26,3.50,.14,1.24,2.00,warmWall)
 box(site2Group,22.60,1.32,2.50,.18,2.64,.10,timber);box(site2Group,22.60,1.32,4.50,.18,2.64,.10,timber)
 box(site2Group,22.60,2.67,3.50,.18,.10,2.10,timber)
 plane(site2Group,22.50,2.96,3.50,1.95,.28,label('BURGUNDIA · IRODA','#9a3412','#fef3c7',7.2,.56),0,-PI/2)
 plane(site2Group,22.70,2.96,3.50,1.95,.28,label('BURGUNDIA · RACK 02','#9a3412','#fef3c7',7.2,.56),0,PI/2)

 // Dedicated REAL 3D RACK 02 · BURGUNDIA inside Room 1 at (x=20.05, y=0.034, z=0.35, ry=0) with live Cisco R2, R3, SW3 hardware!
 let rb=obj(site2Group,20.05,.034,.35,0,0)
 site2Obstacle(20.05,.35,.94,1.10)
 shadow(rb,0,.003,0,1.65,1.85)
 box(rb,0,1.24,0,.824,2.39,.97,black)
 for(let s of [-1,1]){
  box(rb,s*.409,1.25,0,.038,2.46,1.06,timber)
  box(rb,s*.431,1.25,0,.008,2.31,.91,terra)
  box(rb,s*.381,1.27,.53,.056,2.43,.083,0x223041)
  box(rb,s*.35,1.27,.54,.017,2.26,.04,silver)
  box(rb,s*.412,1.33,.551,.009,2.22,.014,amberTrim)
  box(rb,s*.34,.068,0,.1,.132,.79,black)
 }
 box(rb,0,2.46,0,.86,.112,1.11,timber)
 box(rb,0,2.35,.539,.703,.158,.073,dark)
 plane(rb,0,2.353,.578,.64,.130,label('RACK 02 · BURGUNDIA','#9a3412','#fef3c7',4.9,.50))
 box(rb,0,2.48,.564,.78,.018,.02,amberTrim)
 // Lower server bay below hardware + clean top/bottom vent panels flanking the live 3D hardware bay (zero overlap!)
 plane(rb,0,.52,.502,.68,.92,server)
 for(let j of [-1,1]){
  box(rb,0,1.53+j*.435,.53,.675,.19,.043,dark)
  plane(rb,0,1.53+j*.435,.558,.647,.16,vent)
  for(let i=0;i<3;i++)box(rb,-.257+i*.036,1.53+j*.435,.573,.018,.012,.013,0x172135)
 }
 rackHousings.push({parent:rb,id:2,branch:true})
 outlets.rack(rb,2)
 hw2=hardware(rb,texture,noise,bloom,detailed)

 // Burgundia furniture obstacles (LT-04, PRT-02, boxB)
 site2Obstacle(21.55,.55,1.06,.66) // LT-04 console desk
 site2Obstacle(24.90,4.95,.82,.66) // PRT-02 laser printer stand
 site2Obstacle(19.45,5.10,.82,.56) // Burgundia Cable Box
 // Warm lights inside Burgundia
 light(site2Group,20.5,3.2,2.6,0xfff7ed,3.4,11)
 light(site2Group,24.7,3.2,2.6,0xfff7ed,3.4,11)
}
// Dynamic School-only architectural wing: Titkárság & Igazgatóság (Ground Floor East-South) + Tanári szoba & Könyvtár (2nd Floor)
const schoolGroup=obj(scene,0,0,0);schoolGroup.userData.mobile=new Map();schoolGroup.visible=false
const schoolBlocks=[]
let schoolObstacle=(x,z,w,d,floor=0)=>{schoolBlocks.push({x,z,w,d,floor})}
{
 // --- GROUND FLOOR: Titkárság & Igazgatóság wing (x in [6, 18], z in [-0.68, 6]) ---
 let flOff=new T.Mesh(new T.PlaneGeometry(12,6.7),new T.MeshStandardMaterial({map:tile,roughness:.62,metalness:.06}))
 flOff.rotation.x=-PI/2;flOff.position.set(12,.002,2.66);schoolGroup.add(flOff)
 // Ceiling & LED panels
 box(schoolGroup,12,3.94,2.66,12,.1,6.7,0xeef2f6)
 for(let z of [.6,2.8,4.8]){
  box(schoolGroup,12,3.76,z,12,.1,.08,0xcbd5e1)
  for(let x of [8.2,12.0,15.6]){box(schoolGroup,x,3.66,z,.32,.09,1.25,0x94a3b8);box(schoolGroup,x,3.61,z,.24,.02,1.16,white)}
 }
 // Doorframes leading into Titkárság (from 102-es at x=9.8, z=-0.68 AND directly from Szerverterem at x=5.95, z=3.50!)
 box(schoolGroup,8.77,1.325,-.68,.12,2.65,.26,0x334155)
 box(schoolGroup,10.83,1.325,-.68,.12,2.65,.26,0x334155)
 box(schoolGroup,9.8,2.66,-.68,2.18,.10,.26,0x334155)
 box(schoolGroup,5.95,1.325,2.54,.26,2.65,.12,0x334155)
 box(schoolGroup,5.95,1.325,4.46,.26,2.65,.12,0x334155)
 box(schoolGroup,5.95,2.66,3.50,.26,.10,2.04,0x334155)
 // South window wall (z = 5.95, x in [6, 18])
 box(schoolGroup,12,3.68,5.95,12,1,.18,wallLight);box(schoolGroup,12,.26,5.95,12,.52,.18,0xcbd5e1)
 plane(schoolGroup,12,1.86,5.91,12,2.73,city,0,PI)
 for(let x=6.2;x<=17.8;x+=1.6)box(schoolGroup,x,1.85,5.83,.08,2.9,.13,0xdce2e8)
 box(schoolGroup,12,.56,5.77,12,.07,.29,0xd5dce3);box(schoolGroup,12,.44,5.74,12,.026,.04,navy)
 // East window wall (x = 17.95, z in [-0.68, 6])
 box(schoolGroup,17.95,3.64,2.66,.18,.92,6.7,wallLight);box(schoolGroup,17.95,.26,2.66,.18,.52,6.7,0xcbd5e1)
 plane(schoolGroup,17.91,1.86,2.66,6.7,2.73,city,0,-PI/2)
 for(let z=-.4;z<=5.6;z+=1.5)box(schoolGroup,17.83,1.85,z,.13,2.9,.08,0xdce2e8)
 // Office filing cabinets along West wall (x = 6.38, north of the z=3.50 doorway)
 for(let z of [.35,1.40]){
  box(schoolGroup,6.38,.92,z,.52,1.84,.88,0xdbe2ea)
  for(let dy of [.28,.72,1.16,1.58])box(schoolGroup,6.65,dy,z,.02,.36,.78,0xcbd5e1)
  schoolObstacle(6.38,z,.54,.90,0)
 }
 // Multifunction school printer / copier (x = 11.8, z = 4.95)
 box(schoolGroup,11.8,.52,4.95,.82,1.04,.68,0xe2e8f0)
 box(schoolGroup,11.8,1.08,4.95,.76,.12,.60,0x334155)
 box(schoolGroup,11.8,.84,4.59,.52,.10,.06,0x1e293b)
 schoolObstacle(11.8,4.95,.86,.74,0)
 // Waiting sofa + low table (x = 7.6, z = 5.05)
 box(schoolGroup,7.6,.24,5.15,1.8,.42,.74,0x1e3a5f)
 box(schoolGroup,7.6,.62,5.44,1.8,.44,.16,0x1e3a5f)
 schoolObstacle(7.6,5.15,1.85,.78,0)
 // Director bookshelf (x = 16.9, z = 4.95)
 box(schoolGroup,16.8,.95,5.35,1.4,1.9,.42,0x926840)
 for(let sy of [.35,.8,1.25,1.65])box(schoolGroup,16.8,sy,5.32,1.26,.04,.36,0x785230)
 schoolObstacle(16.8,5.35,1.45,.46,0)
 // Potted plants in Titkárság (well clear of both doorways)
 for(let [px,pz] of [[11.4,-.05],[17.1,.2]]){
  box(schoolGroup,px,.24,pz,.34,.48,.34,0x7c5338)
  box(schoolGroup,px,.78,pz,.48,.68,.48,0x2e7d32)
  schoolObstacle(px,pz,.44,.44,0)
 }

 // --- 2ND FLOOR: Tanári szoba partition (x = 7.05, completely clear of PC-12 right edge at x=6.84!) + Könyvtár ---
 // Partition wall separating 201-es Gépterem/Könyvtár from Tanári szoba, with wide open doorway at z in [-0.80, 1.40]!
 box(schoolGroup,7.05,FL2+1.94,-3.40,.12,3.88,5.20,0xd5dce4)
 box(schoolGroup,7.05,FL2+1.94,3.70,.12,3.88,4.60,0xd5dce4)
 box(schoolGroup,7.05,FL2+3.28,.30,.14,1.28,2.24,0xd5dce4)
 // Framing posts for doorway (z = -0.80 and z = 1.40)
 box(schoolGroup,7.05,FL2+1.32,-.80,.16,2.64,.10,0x334155)
 box(schoolGroup,7.05,FL2+1.32,1.40,.16,2.64,.10,0x334155)
 box(schoolGroup,7.05,FL2+2.64,.30,.16,.10,2.24,0x334155)
 // Tanári szoba cabinet & coffee counter (well clear of TANAR-01, TANAR-02, E4, E6)
 box(schoolGroup,8.8,FL2+.96,5.52,1.3,1.92,.44,0xdbe2ea)
 schoolObstacle(8.8,5.52,1.35,.50,FL2)
 box(schoolGroup,11.35,FL2+.45,4.2,.85,.90,1.4,0x8c6239)
 box(schoolGroup,11.35,FL2+1.06,4.0,.28,.32,.26,0x1f2937) // coffee maker
 schoolObstacle(11.35,4.2,.90,1.45,FL2)
 // Könyvtár bookshelves along south wall (keeping E2 at x=3.2 and E5 at x=0.4 clear!)
 const bookCols=[0x1d4ed8,0xb91c1c,0x15803d,0xb45309,0x6d28d9,0x0f766e]
 for(let bx of [1.45,4.55]){
  box(schoolGroup,bx,FL2+1.0,5.56,1.28,2.0,.38,0x785230)
  for(let r=0;r<4;r++){
   let sy=FL2+.32+r*.46
   box(schoolGroup,bx,sy,5.52,1.20,.035,.34,0x5c3d22)
   for(let b=0;b<9;b++){
    box(schoolGroup,bx-.50+b*.125,sy+.16,5.50,.095,.26+(b%3)*.03,.22,bookCols[(b+r*3)%bookCols.length])
   }
  }
  schoolObstacle(bx,5.56,1.32,.44,FL2)
 }
 // Library reading table (x = 2.6, z = 3.2)
 box(schoolGroup,2.6,FL2+.74,3.2,2.1,.06,1.0,deskTop)
 for(let sx of [-.88,.88])for(let sz of [-.38,.38])box(schoolGroup,2.6+sx,FL2+.37,3.2+sz,.06,.74,.06,0x475569)
 schoolObstacle(2.6,3.2,2.14,1.04,FL2)
 // School-only doorway room signs mounted cleanly on top lintels
 plane(schoolGroup,.64,2.48,-.54,1.65,.26,label('101 · INFÓ TEREM','#1b3a6b','#f5c259',7.2))
 plane(schoolGroup,5.80,2.48,-2.55,1.65,.26,label('102 · INFÓ TEREM','#1b3a6b','#f5c259',7.2),0,-PI/2)
 plane(schoolGroup,5.80,2.48,3.50,1.80,.26,label('TITKÁRSÁG','#1b3a6b','#f5c259',7.0),0,-PI/2)
 plane(schoolGroup,6.10,2.48,3.50,1.65,.26,label('SZERVERTEREM','#1b3a6b','#f5c259',7.2),0,PI/2)
 plane(schoolGroup,9.80,2.48,-.82,1.95,.26,label('TITKÁRSÁG & IGAZG.','#1b3a6b','#f5c259',8.8),0,PI)
 plane(schoolGroup,9.80,2.48,-.54,1.70,.26,label('102 · INFÓ TEREM','#1b3a6b','#f5c259',7.2))
 plane(schoolGroup,6.96,FL2+2.48,.30,1.70,.26,label('TANÁRI SZOBA','#1b3a6b','#f5c259',7.2),0,-PI/2)
 plane(schoolGroup,7.14,FL2+2.48,.30,1.95,.26,label('201 · KÖNYVTÁR','#1b3a6b','#f5c259',7.8),0,PI/2)
}
// Helper to build movable dynamic meshes (not baked into static InstancedMesh!)
function dynBox(p,x,y,z,w,h,d,c,rx=0,ry=0,rz=0){return obj(p,x,y,z,rx,ry,rz,new T.Mesh(new T.BoxGeometry(w,h,d),mat(c)))}
// Physical Wall Outlets (Fali portok) on BOTH Ground Floor (F1..F8 <-> Admin A1..A8) and 2nd Floor (E1..E8 <-> Admin A9..A16)
const wallOutletDefs=[
 {id:'F1',name:'F1 · FALI PORT (↔ A1)',room:0,x:5.82,y:.68,z:1.85,ry:-PI/2},
 {id:'F2',name:'F2 · FALI PORT (↔ A2)',room:1,x:-5.69,y:.68,z:-2.40,ry:PI/2},
 {id:'F3',name:'F3 · FALI PORT (↔ A3)',room:2,x:12.00,y:.68,z:-.82,ry:PI},
 {id:'F4',name:'F4 · FALI PORT (↔ A4)',room:1,x:-1.80,y:.68,z:-.82,ry:PI},
 {id:'F5',name:'F5 · FALI PORT (↔ A5)',room:0,x:.85,y:.68,z:5.82,ry:PI},
 {id:'F6',name:'F6 · FALI PORT (↔ A6)',room:1,x:3.20,y:.68,z:-.82,ry:PI},
 {id:'F7',name:'F7 · FALI PORT (↔ A7)',room:2,x:8.20,y:.68,z:-.82,ry:PI},
 {id:'F8',name:'F8 · FALI PORT (↔ A8)',room:2,x:15.60,y:.68,z:-.82,ry:PI},
 {id:'E1',name:'E1 · FALI PORT (↔ A9)',room:3,x:-5.69,y:FL2+.34,z:-2.20,ry:PI/2},
 {id:'E2',name:'E2 · FALI PORT (↔ A10)',room:3,x:3.20,y:FL2+.68,z:5.82,ry:PI},
 {id:'E3',name:'E3 · FALI PORT (↔ A11)',room:3,x:11.82,y:FL2+.68,z:2.40,ry:-PI/2},
 {id:'E4',name:'E4 · FALI PORT (↔ A12)',room:3,x:7.40,y:FL2+.68,z:5.82,ry:PI},
 {id:'E5',name:'E5 · FALI PORT (↔ A13)',room:3,x:.40,y:FL2+.68,z:5.82,ry:PI},
 {id:'E6',name:'E6 · FALI PORT (↔ A14)',room:3,x:10.40,y:FL2+.68,z:5.82,ry:PI},
 {id:'E7',name:'E7 · FALI PORT (↔ A15)',room:3,x:11.82,y:FL2+.68,z:-2.60,ry:-PI/2},
 {id:'E8',name:'E8 · FALI PORT (↔ A16)',room:3,x:11.82,y:FL2+.68,z:-4.50,ry:-PI/2}
]
// Masonry behind the upper route across the west windows and along the
// stairwell. Only the small lab has a player-built link on this wall.
const backing=obj(scene,0,0,0)
dynBox(backing,-5.80,6.78,1.80,.24,.31,7.86,wallLight)
dynBox(backing,-5.80,2.95,-1.43,.24,.31,1.38,wallLight)
dynBox(backing,-2.8,4,5.905,5.4,.45,.16,wallLight)
const wallOutletLeds={},wallCovers={}
for(let wo of wallOutletDefs){
 let g=obj(scene,wo.x,wo.y,wo.z,0,wo.ry)
 // A solid service bay breaks up the glazed west facade at F2 and E1.
 if(wo.id==='F2'||wo.id==='E1'){
  const middle=wo.room===3?FL2:0
  box(scene,-5.815,middle+1.68,wo.z,.208,3.35,1.58,0xdbe2ea)
  for(const z of [-.79,.79])box(scene,-5.71,middle+1.68,wo.z+z,.046,3.35,.04,0x899eb2)
 }
 let code=wallMeta[wo.id].code,adm=wallMeta[wo.id].admin
 dynBox(g,0,0,0,.28,.23,.05,0xe2e8f0)
 dynBox(g,0,.02,.03,.19,.10,.02,0xffffff)
 dynBox(g,0,.02,.042,.048,.044,.012,black)
 plane(g,0,-.070,.032,.24,.062,label(code+' ↔ '+adm,'#1b3a6b','#ffffff',3.9))
 let led=dynBox(g,.068,.05,.042,.020,.013,.01,0x334155)
 wallOutletLeds[wo.id]=led
 const cap=dynBox(g,0,.02,.055,.194,.104,.013,0xeca532)
 const station={name:wo.name,id:'WO:'+wo.id}
 stations.push(station)
 wallCovers[wo.id]={cap,move(o){
  g.position.set(o.x,o.y,o.z);g.rotation.y=o.ry
  g.updateWorldMatrix(true,false)
  const jack=g.localToWorld(new V(0,.02,.06)),drop=g.localToWorld(new V(0,-o.y+(o.room===3?FL2:0)+.026,.14))
  anchors[station.id]={jack:jack.toArray(),drop:drop.toArray()}
  Object.assign(station,{room:o.room,x:jack.x,y:jack.y,z:jack.z})
 }}
 wallCovers[wo.id].move(wo)
}
// Admin Room (Szerverlabor) Wall Patch Panels: A1..A8 (<-> F1..F8) and A9..A16 (<-> E1..E8) cleanly on North wall beside GERINC G1/G2!
const adminWallDefs=[
 {id:'ADMIN_F',name:'ADMIN FALI PANEL · A1–A8 (↔ F1–F8)',room:0,x:4.36,y:1.32,z:-.52,ry:0,ports:['A1','A2','A3','A4','A5','A6','A7','A8'],title:'ADMIN · A1–A8 (↔ F1–F8)',accent:0x1b3a6b},
 {id:'ADMIN_E',name:'ADMIN FALI PANEL · A9–A16 (↔ E1–E8)',room:0,x:5.36,y:1.32,z:-.52,ry:0,ports:['A9','A10','A11','A12','A13','A14','A15','A16'],title:'ADMIN · A9–A16 (↔ E1–E8)',accent:0x0f766e}
]
const adminWallLeds={}
for(let ap of adminWallDefs){
 let g=obj(scene,ap.x,ap.y,ap.z,0,ap.ry)
 box(g,0,0,0,.92,.52,.055,ap.accent)
 box(g,0,-.01,.014,.87,.46,.045,0xe2e8f0)
 plane(g,0,.185,.040,.82,.078,label(ap.title,'#1b3a6b','#f5c259',10.5))
 for(let i=0;i<ap.ports.length;i++){
  let aid=ap.ports[i],wk=wallForAdmin(aid)
  let col=i%4,row=Math.floor(i/4)
  let px=-.30+col*.20,py=.045-row*.185
  box(g,px,py,.038,.170,.145,.018,0xffffff)
  box(g,px,py+.015,.049,.048,.044,.012,black)
  let led=dynBox(g,px+.054,py+.042,.049,.018,.012,.01,0x334155)
  adminWallLeds[aid]=led
  plane(g,px,py-.046,.049,.155,.042,label(aid+'↔'+wk,'#1e293b','#ffffff',3.8))
  g.updateWorldMatrix(true,false)
  let jw=g.localToWorld(new V(px,py+.015,.064)),dw=g.localToWorld(new V(px,-ap.y+.024,.15))
  anchors['WA:'+aid]={jack:[jw.x,jw.y,jw.z],drop:[dw.x,dw.y,dw.z]}
 }
 g.updateWorldMatrix(true,false)
 let sw=g.localToWorld(new V(0,.34,.12))
 stations.push({name:ap.name,id:ap.id,room:ap.room,x:sw.x,y:ap.y,z:sw.z})
}
// Physical 2-port Golden Wall Riser Plates (GERINC G1 / G2 · FSZ↔EM) beside Rack 01 and Rack 02
const riserLeds={},riserCovers={},riserPipes=[]
for(let rd of riserDefs){
 let g=obj(scene,rd.x,rd.y,rd.z,0,rd.ry)
 box(g,0,0,0,.46,.30,.055,0xd97706) // distinct golden/amber riser border!
 box(g,0,0,.01,.41,.25,.05,0xe2e8f0)
 box(g,0,.02,.038,.35,.12,.02,0xffffff)
 for(let [idx,port] of rd.ports.entries()){
  const px=riserOffset(idx)
  riserCovers[port]=dynBox(g,px,.02,.061,.092,.078,.012,0xf5ae36)
  plane(riserCovers[port],0,0,.007,.084,.067,label(runKey(port),'#fab647','#142a49',1.25))
  box(g,px,.02,.052,.05,.046,.012,black)
  let led=dynBox(g,px+.04,.055,.052,.020,.013,.01,0x334155)
  riserLeds[rd.ports[idx]]=led
  g.updateWorldMatrix(true,false)
  let jw=g.localToWorld(new V(px,.02,.068)),dw=g.localToWorld(new V(px,-rd.y+(rd.room===3?FL2:0)+.026,.16))
  anchors[rd.ports[idx]]={jack:[jw.x,jw.y,jw.z],drop:[dw.x,dw.y,dw.z]}
 }
 plane(g,0,-.082,.042,.38,.066,label('GERINC G1·G2 · FSZ↔EM','#1b3a6b','#f5c259',5.5))
 riserPipes.push(cyl(scene,rd.x+rd.pipeOff[0],rd.pipeY,rd.z+rd.pipeOff[1],.032,rd.pipeH,0x475569))
 g.updateWorldMatrix(true,false)
 let sw=g.localToWorld(new V(0,.36,.12))
 stations.push({name:rd.name,id:rd.id,room:rd.room,x:sw.x,y:rd.y,z:sw.z})
}
// Movable Wireless Router (WR1 on a compact table — placeable anywhere in ANY room!)
let wrGroup=obj(scene,6.4,FL2,2.4,0,-PI/3)
{
 obj(wrGroup,0,.74,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.74,.05,.48,3,.012),mat(deskTop)))
 for(let s of [-1,1])dynBox(wrGroup,s*.31,.37,0,.05,.72,.38,0x475569)
 dynBox(wrGroup,0,.80,0,.34,.06,.22,0x1f2937)
 for(let a of [-.12,0,.12])cyl(wrGroup,a,.95,-.09,.009,.28,0x111827,-.18)
 plane(wrGroup,0,.80,.114,.18,.045,label('WR1','#1b3a6b','#ffffff',3.5))
 let wrLed=plane(wrGroup,.11,.80,.114,.02,.015,mint);powerLeds.push(['WR1',wrLed,mint])
 outlets.add('WR1',wrGroup,.272,.847,-.11,[[.146,.799,-.09],[.171,.785,.04],[.258,.782,.068]],-.5,-1,.78)
}
const wrStation={name:'WR1 WIRELESS ROUTER',id:'WR1',room:3,x:6.4,y:FL2+1.26,z:2.4}
stations.push(wrStation)
// Dedicated 3D Wall-Mount Bracket Plates (AP csak ezekre a kihelyezett fali tartókra szerelhető fel!)
const apMountPoints=[
 {id:'M_F1',room:0,x:5.82,y:2.25,z:1.85,ry:-PI/2,label:'AP TARTÓ · F1'},
 {id:'M_F4',room:1,x:-1.80,y:2.25,z:-.84,ry:PI,label:'AP TARTÓ · F4'},
 {id:'M_F3',room:2,x:12.00,y:2.25,z:-.84,ry:PI,label:'AP TARTÓ · F3'},
 {id:'M_E1',room:3,x:-5.69,y:FL2+2.25,z:-2.25,ry:PI/2,label:'AP TARTÓ · E1'},
 {id:'M_E2',room:3,x:3.20,y:FL2+2.25,z:5.82,ry:PI,label:'AP TARTÓ · E2'},
 {id:'M_B',room:5,x:22.51,y:2.28,z:1.88,ry:-PI/2,label:'AP TARTÓ · BURGUNDIA'},
 {id:'M_E3',room:3,x:11.82,y:FL2+2.25,z:2.40,ry:-PI/2,label:'AP TARTÓ · E3'}
]
for(let mp of apMountPoints){
 let g=obj(mp.room===5?site2Group:scene,mp.x,mp.y,mp.z,0,mp.ry)
 box(g,0,0,.008,.40,.40,.018,0xdce2e8)
 box(g,0,0,.019,.34,.34,.008,0xf8fafc)
 cyl(g,0,0,.024,.12,.008,0x94a3b8,PI/2)
 for(let sx of [-.15,.15])for(let sy of [-.15,.15])box(g,sx,sy,.024,.018,.018,.008,0x475569)
 plane(g,0,-.155,.025,.28,.048,label(mp.label,'#334155','#f8fafc',5.4))
}
// Wall-Mounted Access Points (mountable ONLY on the dedicated wall mount plates!)
const apGroups=[],apStations=[]
function buildWallAP(id,x,y,z,ry,roomIdx){
 let g=obj(scene,x,y,z,0,ry)
 cyl(g,0,0,.035,.17,.05,0xf8fafc,PI/2)
 powerLeds.push([id,cyl(g,0,0,.065,.10,.012,0x2563eb,PI/2),'!3686ff'])
 outlets.add(id,g,.325,0,.03,[[.11,-.1,.05],[.16,-.26,.058],[.29,-.23,.096]],0,1)
 plane(g,0,-.22,.025,.18,.052,label(id,'#1b3a6b','#ffffff',3.4))
 apGroups.push(g)
 let st={name:id+' ACCESS POINT',id,room:roomIdx,x,y:y+.18,z}
 apStations.push(st);stations.push(st)
}
buildWallAP('AP1',-1.80,2.25,-.84,PI,1)
buildWallAP('AP2',3.20,FL2+2.25,5.82,PI,3)
for(const id of accessPoints.slice(2))buildWallAP(id,0,0,0,0,0)
// Physical 3D iOS Smartphones (TEL-01 on Ground Floor, TEL-02 on 2nd Floor)
const phoneScreenTex=texture(256,512,(g,w,h)=>{
 grad(g,w,h,'#1e3a8a','#2563eb','#38bdf8')
 rect(g,'#0f172a',86,16,84,18) // Dynamic Island
 txt(g,'#ffffff','09:25',128,88,46)
 const cols=['#64748b','#0284c7','#16a34a','#f59e0b','#7c3aed','#ef4444']
 for(let r=0;r<2;r++)for(let c=0;c<3;c++){
  rect(g,cols[r*3+c],26+c*74,146+r*84,56,56)
 }
 rect(g,'#ffffff55',20,420,216,66)
})
// Movable 3D iOS Smartphones (TEL-01, TEL-02 — taken from Eszközszekrény, carried anywhere, or placed on a stand in any room!)
const phoneGroups={},phoneStations={}
function buildPhone(id,name,x,y0,z,ry,roomIdx){
 let g=obj(scene,x,y0,z,0,ry)
 obj(g,0,.74,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.52,.04,.40,2,.01),mat(deskTop)))
 for(let s of [-1,1])dynBox(g,s*.21,.37,0,.04,.72,.32,0x475569)
 let ph=obj(g,0,.89,0,-.34,0,0)
 dynBox(ph,0,0,0,.115,.225,.014,0x1e293b)
 plane(ph,0,0,.009,.104,.212,phoneScreenTex)
 plane(g,0,.78,.205,.24,.062,label(name,'#1b3a6b','#ffffff',3.8))
 phoneGroups[id]=g
 let st={name:name+' · Telefon',id,room:roomIdx,x,y:y0+1.18,z}
 phoneStations[id]=st;stations.push(st)
}
buildPhone('PH1','TEL-01',.48,0,2.55,-.35,0)
buildPhone('PH2','TEL-02',2.8,FL2,2.15,.25,3)
// Physical 3D Equipment Cabinet (ESZKÖZSZEKRÉNY) in Szerverlabor — holds WR1, TEL-01, TEL-02, access points
const cabShelf={},shipment=new T.Group()
let readyAt=0
{
 let cab=obj(scene,4.95,0,4.65,0,-PI/2)
 obstacle(4.95,4.65,.54,.98)
 shadow(cab,0,.003,0,1.3,1.0)
 // Outer metal cabinet shell (open front with glass door)
 box(cab,0,1.0,-.23,.96,2.0,.05,0x334155) // back
 for(let s of [-1,1])box(cab,s*.46,1.0,0,.05,2.0,.50,0x475569) // sides
 box(cab,0,1.98,0,.98,.06,.52,0x334155) // top
 box(cab,0,.04,0,.98,.08,.52,0x334155) // base
 // Shelves
 for(let sy of [.55,1.05,1.50])box(cab,0,sy,0,.88,.035,.44,0xcbd5e1)
 // Header plaque
 plane(cab,0,1.87,.268,.78,.15,label('ESZKÖZSZEKRÉNY','#1b3a6b','#f5c259',4.8,.48))
 // Subtle glass door pane
 let glass=new T.Mesh(new T.BoxGeometry(.86,1.62,.015),glassMat)
 glass.position.set(0,.95,.25);cab.add(glass)
 box(cab,.36,1.02,.27,.025,.24,.03,0x94a3b8) // door handle
 // Shelf item: TEL-01 & TEL-02 (top shelf y=1.52)
 const makeShelfPhone=(id,px)=>{
  let g=obj(cab,px,1.62,.02,-.28,0,0)
  dynBox(g,0,0,0,.11,.21,.014,0x1e293b)
  plane(g,0,0,.009,.098,.195,phoneScreenTex)
  cabShelf[id]=g
  outlets.add(id,cab,px,.832,.29,[[px,1.53,.1],[px,1.485,.309],[px+.07,1.095,.338],[px+.07,.75,.344]],-.1,1,.92,{phone:true})
 }
 makeShelfPhone('PH1',-.18)
 makeShelfPhone('PH2',.18)
 // Shelf item: WR1 Wireless Router (middle shelf y=1.08)
 {
  let g=obj(cab,0,1.11,.02)
  dynBox(g,0,0,0,.34,.06,.22,0x1f2937)
  for(let a of [-.12,0,.12])cyl(g,a,.15,-.08,.009,.26,0x111827,-.18)
  plane(g,0,0,.115,.18,.045,label('WR1','#1b3a6b','#ffffff',3.5))
  cabShelf.WR1=g
 }
 // Shelf items: access points (lower shelf y=0.58)
 for(let [i,id] of accessPoints.entries()){
  let g=obj(cab,i%2?.2:-.2,i<2?.59:.66,.02)
  cyl(g,0,0,0,.14,.04,0xf8fafc)
  cyl(g,0,.025,0,.08,.01,0x2563eb)
  cabShelf[id]=g
 }
 // The parcel fits on the bottom shelf, clear of the cabinet controls.
 cab.add(shipment);shipment.position.set(0,.27,.11);shipment.visible=false
 dynBox(shipment,0,0,0,.7,.36,.35,0xb87b3d)
 dynBox(shipment,0,.002,0,.087,.363,.354,0xe6b46a)
 dynBox(shipment,0,.182,0,.695,.004,.008,0x71431f)
 plane(shipment,-.171,.015,.178,.265,.123,label('NETSHIFT','#f8f2de','#29374c',2.2,.46))
 plane(shipment,.184,0,.179,.172,.095,label('↑ ↑','#f2ca8b','#513a29',1.8,.72))
 stations.push({name:'CSOMAG · ÁTVÉTEL',id:'shipment',room:0,x:4.61,y:.27,z:4.65})
 stations.push({name:'ESZKÖZSZEKRÉNY',id:'cabinet',room:0,x:4.52,y:1.45,z:4.65})
}
// First-person held iPhone in left hand when carrying TEL-01 / TEL-02!
let phoneHand=new T.Group();phoneHand.position.set(-.29,-.24,-.50);phoneHand.rotation.set(-.18,.26,.08);phoneHand.visible=false
{
 dynBox(phoneHand,0,0,0,.115,.225,.014,0x1e293b)
 plane(phoneHand,0,0,.009,.104,.212,phoneScreenTex)
}
camera.add(phoneHand)
function setCarryPhone(id){if(id&&!phoneHand.visible)phoneLift=reduceMotion.matches?1:0;phoneHand.visible=!!id}
// Dynamic cables group for WR1 and APs <-> Wall Outlets / Racks
const dynamicWiresGroup=new T.Group()
scene.add(dynamicWiresGroup)
let lastDynWireSig=''
{
 let p=obj(scene,-5.65,0,-3.45,0,PI/2)
 for(let j of [-1,1]){box(p,j*1.89,1.68,0,.14,3.26,.11,0xd5dce4);box(p,j*1.89,1.68,.06,.024,3.1,.02,navy)}
}
let desk=obj(scene,-1.45,0,1.531,0,.19)
obstacle(-1.45,1.531,2.99,1.04,.19)
shadow(desk,0,.003,0,4.23,2.07)
obj(desk,0,.786,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(2.99,.093,1.04,4,.016),mat(deskTop)))
box(desk,0,.74,.514,2.948,.04,.02,0x475569)
for(let side of [-1,1]){
 box(desk,side*1.331,.378,0,.099,.722,.825,0x475569)
 box(desk,side*1.331,.041,0,.197,.082,.941,dark)
 shadow(desk,side*1.331,.005,0,.52,1.31)
}
for(let i=0;i<3;i++){
 let x=(i-1)*.889,g=obj(desk,x,.838,i===1?-.056:.025,0,(1-i)*.179)
 let id=laptops[i]
 shadow(g,0,.002,0,1.12,.97)
 obj(g,0,.029,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.803,.05,.548,3,.017),mat(0x64748b)))
 box(g,0,.057,-.054,.729,.009,.265,black)
 const caps=obj(g,0,0,0);caps.userData.mobile=new Map()
 for(let j=0;j<17;j++)for(let k=0;k<6;k++){
 box(caps,-.333+j*.0415,.065,-.16+k*.042,.038,.012,.036,j===0&&k===0?0xb45309:dark)
 }
 box(g,0,.055,.177,.275,.005,.151,steel)
 plane(g,-.279,.057,.184,.146,.054,label(names[id],'#1b3a6b','#ffffff',3),-PI/2)
 cyl(g,0,.063,-.243,.032,.697,black,0,PI/2)
 let lid=obj(g,0,.302,-.281,-.149)
 obj(lid,0,0,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.811,.509,.031,4,.014),mat(black)))
 plane(lid,0,.003,.017,.779,.458,monitor(id,true))
 plane(lid,0,-.239,.017,.099,.017,label('MECHWART','#1e293b','#94a3b8',5))
 notebooks.push({base:g,lid,caps,model:0})
 circleDot(lid)
 let pos=g.localToWorld(new V(0,.29,-.246))
 stations.push({name:names[id],id,room:0,x:pos.x,y:pos.y,z:pos.z})
 box(g,.393,.029,-.124,.033,.02,.048,black)
 // Console cable running from laptop COM port down to floor and cleanly across the floor into Rack 01
 g.updateWorldMatrix(true,false)
 let wpt=(lx,ly,lz)=>{let v=g.localToWorld(new V(lx,ly,lz));return [v.x,v.y,v.z]}
 // Bend over the rear edge of the desk, independent of the laptop rotation.
 const edge=(x,y,z)=>desk.localToWorld(new V(x,y,z)).toArray()
 anchors[id+':COM']={jack:wpt(.402,.028,-.124),mid:edge(x+.43,.87,-.605),drop:edge(x+.43,0,-.615)}
 outlets.add(id,g,-.3,.114,.345,[[-.38,.027,-.17],[-.417,.035,-.09],[-.41,.039,.275],[-.33,.038,.44]],-.65,1,.78)
}
function circleDot(lid){cyl(lid,0,.243,.016,.005,.003,steel,PI/2)}
stations.push({name:'RACK 01',id:'rack',room:0,x:1.99,z:1.88,y:1.68})
// Dedicated SRV-01 Server Workstation (Tower + KVM Monitor) beside Rack 01
let srvDesk=obj(scene,1.98,0,.02,0,-.12)
srvDesk.userData.mobile=new Map()
shadow(srvDesk,0,.003,0,1.3,1.0)
obj(srvDesk,0,.786,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.86,.065,.58,3,.014),mat(deskTop)))
for(let s of [-1,1]){
 box(srvDesk,s*.37,.39,0,.06,.74,.48,0x475569)
 box(srvDesk,s*.37,.035,0,.1,.06,.52,dark)
}
// Server tower chassis
box(srvDesk,.24,1.11,0,.26,.58,.46,0x1f2937)
plane(srvDesk,.24,1.18,.232,.21,.26,vent)
plane(srvDesk,.24,.94,.232,.2,.085,label('SRV-01','#1b3a6b','#ffffff',2.8))
box(srvDesk,.24,1.35,.233,.18,.014,.01,ochre)
let srvLed=plane(srvDesk,.31,1.02,.233,.024,.014,mint)
// Server KVM monitor showing live DHCP / DNS / HTTP status
box(srvDesk,-.16,.95,-.06,.07,.24,.06,black)
box(srvDesk,-.16,.83,-.04,.26,.025,.2,dark)
obj(srvDesk,-.16,1.17,-.02,0,0,0,new T.Mesh(new RoundedBoxGeometry(.60,.40,.045,3,.014),mat(black)))
plane(srvDesk,-.16,1.175,.005,.56,.35,monitor('SRV',false))
box(srvDesk,-.16,.84,.17,.40,.02,.14,dark)
outlets.add('SRV',srvDesk,-.31,.696,.28,[[.25,.98,-.207],[.23,.82,-.32],[-.19,.535,-.28],[-.28,.51,.168],[-.31,.526,.338]],-.18,1)
srvDesk.updateWorldMatrix(true,false)
let sp=(lx,ly,lz)=>{let v=srvDesk.localToWorld(new V(lx,ly,lz));return [v.x,v.y,v.z]}
anchors['SRV:LAN']={jack:sp(.24,1.05,-.23),mid:sp(.30,.98,-.34),drop:[sp(.34,0,-.26)[0],.022,sp(.34,0,-.26)[2]]}
anchors['RACK']={jack:[2.02,1.32,1.70],mid:[1.98,.65,1.66],drop:[1.90,.022,1.58]}
// Low-profile floor cable guards at doorways
box(scene,1.36,.012,wallZ,.34,.024,.30,0x334155)
box(scene,5.95,.012,-1.83,.30,.024,.34,0x334155)
stations.push({name:'SRV-01 SZERVER',id:'SRV',room:0,x:1.86,y:1.52,z:.02})
// 3D Network Laser Printers (PRT-01 in Gépterem 1, PRT-02 in Telephely B) + Telephely B Console Laptop (LT-04)
const prtGroups={},prtLeds={},prtSheets={}
function buildPrinter3D(id,x,y0,z,ry,roomIdx){
 let g=obj(scene,x,y0,z,0,ry);g.userData.mobile=new Map()
 if(y0===0)obstacle(x,z,.76,.62,ry)
 shadow(g,0,.003,0,1.05,.92)
 // Printer cabinet stand (strictly grounded at y = 0.000, non-overlapping layers)
 obj(g,0,.72,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.74,.045,.58,3,.010),mat(deskTop)))
 box(g,0,.348,0,.64,.696,.50,0x334155)
 box(g,0,.35,.258,.58,.60,.012,0x475569)
 // Laser printer body sitting flush on tabletop (y in [0.745, 1.085], z in [-0.23, 0.23])
 obj(g,0,.915,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.56,.34,.46,3,.016),mat(0xe2e8f0)))
 box(g,0,.81,.04,.46,.10,.42,0x1e293b) // paper input tray
 box(g,0,1.086,.01,.44,.022,.24,0x334155) // top output tray (strictly proud of body top 1.085 — zero Z-fighting!)
 box(g,0,1.098,-.17,.46,.036,.10,0xcbd5e1) // scanner lid (clear of output tray)
 // Animated printed sheet sliding out of output bin (strictly above tray & body)
 let sheet=makePage(g,0,1.115,.10)
 sheet.rotation.x=-PI/2+.1
 // Front LCD control panel + badge + link LED (clean Z separation — zero Z-fighting!)
 box(g,.11,1.00,.234,.22,.08,.014,0x0f172a)
 plane(g,.11,1.00,.245,.20,.066,label(names[id],'#0f766e','#ffffff',3,.46))
 let led=new T.Mesh(new T.BoxGeometry(.024,.024,.016),mat(amberLed))
 led.position.set(-.18,1.00,.234);g.add(led)
 g.updateWorldMatrix(true,false)
 let lp=(lx,ly,lz)=>g.localToWorld(new V(lx,ly,lz)).toArray()
 anchors[id+':LAN']={jack:lp(0,.88,-.24),mid:lp(0,.42,-.30),drop:[lp(0,0,-.26)[0],y0+(y0>0?.026:.022),lp(0,0,-.26)[2]]}
 stations.push({name:names[id]+' NYOMTATÓ',id,room:roomIdx,x,y:y0+1.06,z})
 outlets.add(id,g,-.186,.554,.277,[[-.242,.91,-.153],[-.36,.74,-.155],[-.346,.421,.279],[-.22,.39,.357]],0,1)
 prtGroups[id]=g;prtLeds[id]=led;prtSheets[id]=sheet
}
// Reuse a single canvas per desk or tray instead of allocating a texture per job.
function makePage(parent,x,y,z){
 const page=plane(parent,x,y,z,.21,.297,white,-PI/2)
 page.visible=false
 return page
}
function drawPage(page,sheet){
 page.visible=!!sheet
 if(!sheet){page.userData.key='';return}
 if(page.userData.key===sheet.id)return
 page.userData.key=sheet.id
 const tex=page.userData.tex??=texture(384,544,()=>{})
 const ctx=tex.image.getContext('2d')
 rect(ctx,'#fffefa',0,0,384,544)
 rect(ctx,'#1b3a6b',16,16,352,5)
 ctx.fillStyle='#19416a';ctx.font='bold 14px sans-serif'
 ctx.fillText('NETSHIFT    /    '+sheet.from,22,47,334)
 ctx.font='bold 20px sans-serif';ctx.fillText(sheet.title,22,85,338)
 ctx.font='15px monospace';ctx.fillStyle='#273343'
 const lines=String(sheet.body).split('\n').flatMap(line=>line.match(/.{1,36}/g)||[''])
 lines.slice(0,20).forEach((line,i)=>ctx.fillText(line,22,122+i*19,338))
 tex.needsUpdate=true
 page.material=mat(tex)
}
const handPage=makePage(camera,.18,-.127,-.49)
handPage.rotation.set(-.36,-.30,-.10)
const deskPages=pcGroups.map(g=>makePage(g,-.78,.837,.214))
function updatePages(s,owner){
 drawPage(handPage,inHand(s,owner))
 for(const [i,page] of deskPages.entries())drawPage(page,sheetsAt(s,allClients[i]).at(-1))
 for(const [id,tray] of Object.entries(prtSheets)){
  const top=sheetsAt(s,id).at(-1)
  if(top&&top.id!==tray.userData.key)tray.userData.start=performance.now()
  drawPage(tray,top)
  const mode=prtGroups[id].userData
  mode.remaining=printerConf(s,id).paper
  mode.lcd=!powered(s,id)?'off':top?'paper':!mode.remaining?'empty':linkReady(s,id+':LAN')?'ready':'offline'
 }
}
const bins=[
 [-3.45,0,3.55,0],[-4.83,0,-1.34,1],[16.9,0,-1.7,2],
 [5.66,FL2,5.02,3],[25.98,.034,4.90,5]
]
for(const [x,y,z,room] of bins){
 const bin=obj(room===5?site2Group:scene,x,y,z)
 // A blue, open-topped paper recycling bin.
 cyl(bin,0,.32,0,.236,.64,0x1265a9,0,0,.18)
 cyl(bin,0,.646,0,.245,.034,0x3190c1)
 cyl(bin,0,.665,0,.213,.008,0x0b243f)
 for(const a of [0,PI,PI/2,-PI/2]){
  const face=obj(bin,0,0,0,0,a)
  plane(face,0,.38,.225,.25,.115,label('PAPÍR','#eef6ff','#134c82',2.2))
 }
 stations.push({id:'bin'+room,name:'PAPÍRGYŰJTŐ',room,x,y:y+.55,z})
}
buildPrinter3D('PRT1',-4.86,0,-2.36,PI/2,1)
buildPrinter3D('PRT2',24.90,.034,4.95,PI,5)
prtGroups['PRT2'].visible=false

// Burgundia dedicated console laptop (LT-04) right beside Rack 02 — mobile group so ALL legs, chassis & lid move cleanly!
let lt4Group=obj(scene,21.55,.034,.55,0,0);lt4Group.userData.mobile=new Map()
{
 shadow(lt4Group,0,.003,0,1.2,.88)
 obj(lt4Group,0,.76,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(1.04,.05,.62,3,.012),mat(deskTop)))
 for(let s of [-1,1]){
  box(lt4Group,s*.45,.37,0,.055,.74,.48,0x475569)
  box(lt4Group,s*.45,.03,0,.10,.06,.52,dark)
 }
 // Laptop base, keyboard, trackpad, hinge & angled display lid
 obj(lt4Group,0,.81,.04,0,0,0,new T.Mesh(new RoundedBoxGeometry(.52,.034,.36,3,.010),mat(0x64748b)))
 box(lt4Group,0,.83,.01,.45,.008,.18,black)
 box(lt4Group,0,.83,.14,.16,.006,.09,steel)
 plane(lt4Group,-.17,.831,.15,.11,.042,label('LT-04','#9a3412','#fef3c7',2.8,.50),-PI/2)
 cyl(lt4Group,0,.835,-.12,.018,.44,black,0,PI/2)
 let lid4=obj(lt4Group,0,.995,-.155,-.18)
 obj(lid4,0,0,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.52,.33,.022,3,.008),mat(black)))
 notebooks.push({base:lt4Group,lid:lid4,model:1})
 plane(lid4,0,.002,.014,.49,.295,monitor('LT4',true))
 box(lt4Group,.255,.81,-.04,.024,.016,.038,black)
 outlets.add('LT4',lt4Group,-.401,.892,.002,[[-.25,.81,-.03],[-.29,.819,-.022],[-.30,.816,.15],[-.413,.809,.173]],-.5,1,.82)
 lt4Group.updateWorldMatrix(true,false)
 let p4=(lx,ly,lz)=>lt4Group.localToWorld(new V(lx,ly,lz)).toArray()
 anchors['LT4:COM']={jack:p4(.265,.81,-.04),mid:p4(.30,.42,-.12),drop:[p4(.30,0,-.12)[0],.056,p4(.30,0,-.12)[2]]}
 stations.push({name:'LT-04 · BURGUNDIA KONZOL',id:'LT4',room:5,x:21.55,y:1.12,z:.55})
 lt4Group.visible=false
}
// Live 2D Network Topology Whiteboard mounted cleanly on Ground Floor partition wall (Szerverlabor)
const topoCanvas=document.createElement('canvas');topoCanvas.width=1800;topoCanvas.height=1080
const topoTex=new T.CanvasTexture(topoCanvas);topoTex.colorSpace=T.SRGBColorSpace;topoTex.anisotropy=8
let lastTopoKey=''
{
 let wb=obj(scene,-2.95,1.84,-.51)
 // Brushed aluminum frame & clean marker tray
 box(wb,0,0,-.022,3.18,1.92,.038,0x94a3b8)
 box(wb,0,-.96,.045,3.16,.038,.09,0x64748b)
 box(wb,.35,-.925,.05,.14,.032,.048,0x1e293b)
 // Live 2D topology canvas plane
 let matWb=new T.MeshBasicMaterial({map:topoTex})
 let pl=new T.Mesh(new T.PlaneGeometry(3.08,1.84),matWb)
 pl.position.set(0,0,.002);wb.add(pl)
 stations.push({name:'TOPOLÓGIA TÁBLA (2D)',id:'board',room:0,x:-2.95,y:1.84,z:-.35})
}
// Physical Cable Boxes (UTP + Cross + Console + Red Serial WAN coils inside every box!)
function cableBox(x,y0,z,a,roomIdx,id,parent=scene,warm=false){
 let g=obj(parent,x,y0,z,0,a)
 if(parent===scene&&y0===0)obstacle(x,z,.78,.52,a)
 shadow(g,0,.003,0,1.15,.9)
 obj(g,0,.72,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.78,.05,.52,3,.012),mat(deskTop)))
 let legCol=warm?0x78350f:0x475569,wallCol=warm?0x9a3412:navy,baseCol=warm?0x5c240c:0x132a4f
 for(let s of [-1,1]){box(g,s*.33,.36,0,.05,.70,.42,legCol);box(g,s*.33,.03,0,.09,.06,.46,dark)}
 box(g,0,.77,0,.64,.03,.40,baseCol)
 for(let s of [-1,1]){box(g,0,.89,s*.19,.64,.24,.03,wallCol);box(g,s*.31,.89,0,.03,.24,.40,wallCol)}
 let coils=[[-.21,0x2563eb],[-.07,0xea580c],[.07,0x0d9488],[.21,0xdc2626]]
 for(let [cx,col] of coils){
  for(let k=0;k<3;k++){
   let ring=new T.Mesh(new T.TorusGeometry(.060,.012,10,20),mat(col))
   ring.position.set(cx,.84+k*.046,0);ring.rotation.x=PI/2+.22;g.add(ring)
  }
 }
 plane(g,0,.89,.209,.56,.18,label('KÁBELDOBOZ',warm?'#7c2d12':'#1b3a6b',warm?'#fef3c7':'#f5c259',3.2,.42))
 stations.push({name:warm?'KÁBELDOBOZ (BURGUNDIA)':'KÁBELDOBOZ',id,room:roomIdx,x,y:y0+.97,z})
}
cableBox(-.86,0,3.25,.28,0,'box0')
cableBox(-3.52,0,-1.34,PI,1,'box1')
cableBox(16.95,0,-2.25,-PI/2,2,'box2')
cableBox(9.4,FL2,2.2,-PI/2,3,'box3')
cableBox(19.45,.034,5.10,PI,5,'boxB',site2Group,true)
// Dynamic Sandbox 3D Placement Group + Live Translucent Placement Ghost
const sandboxGroup=new T.Group(),ghostGroup=new T.Group()
scene.add(sandboxGroup,ghostGroup)
let placeKind='',placeRot=0,ghostPos=null,lastPlacedSig=''
const ghostMat=new T.MeshStandardMaterial({color:0x2563eb,transparent:true,opacity:.48,depthWrite:false,roughness:.3})
// Mobile kit is a separate set of stations. Its Ethernet, COM and mains
// endpoints move with the stand, including across floors and campuses.
const fieldUnits=new Map()
function fieldUnit(id){
 const laptop=id===fieldLaptop,g=obj(scene,0,0,0)
 const st={name:laptop?'LT-05 · Hordozható laptop':id+' · Mini switch',id,room:-1,x:0,y:0,z:0}
 stations.push(st)
 const leds=[],ports={}
 const part=(...args)=>dynBox(g,...args)
 part(0,.757,0,.82,.046,.56,0xb7c5d6)
 part(0,.727,.26,.81,.018,.02,navy)
 for(const x of [-.35,.35]){
  part(x,.38,-.045,.043,.71,.043,0x354663)
  part(x,.028,0,.055,.056,.49,0x263954)
 }
 part(0,.34,-.045,.7,.038,.03,0x41516a)
 const lamp=part(-.313,.832,.186,.018,.011,.006,0x243249)
 if(laptop){
  part(0,.799,0,.68,.038,.442,0x64748b)
  const lid=obj(g,0,1.015,-.228,-.14)
  dynBox(lid,0,0,0,.68,.413,.023,black)
  notebooks.push({base:g,lid,model:2})
  plane(lid,0,0,.013,.644,.37,monitor(id,true))
  plane(g,0,.82,-.056,.578,.205,texture(600,200,c=>{
   rect(c,'#516078',0,0,600,200)
   for(let j=0;j<6;j++)for(let i=0;i<16;i++)rect(c,i||j?'#142133':'#ce7619',i*37+4,j*33+2,33,29)
   rect(c,'#142133',151,167,292,29)
  }),-PI/2)
  part(0,.819,.136,.224,.003,.121,0x35465a)
  plane(g,.234,.821,.14,.133,.046,label('LT-05','#19345b','#f8fafc',3),-PI/2)
  part(.339,.801,-.095,.006,.026,.057,0x0d9488)
  ports.COM=[.343,.803,-.095]
  lamp.position.set(-.292,.819,.181)
 }else{
  part(0,.846,0,.73,.13,.36,0x1c3455)
  part(0,.913,0,.73,.008,.36,0x304c70)
  plane(g,-.133,.919,.007,.38,.095,label('NETSHIFT   /   '+id,'#19345b','#ffca52',4),-PI/2)
  for(let i=0;i<6;i++)part(.15+i*.029,.918,-.022,.013,.004,.176,0x16283f)
  const panel=texture(1460,260,c=>{
   rect(c,'#192a41',0,0,1460,260)
   ;[...miniPorts,'CON'].forEach((port,i)=>{
    const x=171+i*111+(i>=8?26:0)+(i===10?22:0)
    const col=i===10?'#5eead4':i>=8?'#ffbf43':'#cbd5e1'
    rect(c,col,x-49,94,98,96);rect(c,'#070d14',x-42,101,84,66)
    rect(c,'#070d14',x-21,163,42,19)
    for(let n=0;n<8;n++)rect(c,'#e1ac55',x-34+n*9,103,5,21)
    c.textAlign='center';txt(c,col,i===10?'CON':i>=8?'G'+(i-7):String(i+1),x,234,32)
    ports[port]=[x/2000-.365,.843,.184]
    leds.push(part(x/2000-.365,.882,.184,.023,.009,.006,0x344055))
   })
   txt(c,'#dbeafe','PWR',53,94,26)
  })
  plane(g,0,.846,.181,.73,.13,panel)
  const front=new T.Group();front.userData.switchFront=true;g.add(front)
 }
 if(laptop)outlets.add(id,g,-.365,.84,.034,[[-.321,.805,-.14],[-.38,.817,-.12],[-.375,.813,-.048]],-.46,1,.76)
 else outlets.add(id,g,-.375,.95,.03,[[-.344,.849,-.176],[-.395,.921,-.181],[-.37,.952,-.082]],-.46,1,.76)
 const unit={g,st,ports,lamp,leds}
 graphics.register(g)
 fieldUnits.set(id,unit)
 return unit
}
function syncField(s){
 for(const id of [...miniSwitches,fieldLaptop]){
  const item=mobilePlace(s,id)
  let u=fieldUnits.get(id)
  if(!item&&!u)continue
  u??=fieldUnit(id)
  const {g,st,ports,lamp,leds}=u
  if(graphics.mode==='detail'&&(g.visible!==!!item||item&&(
   g.position.x!==item.x||g.position.y!==item.y||g.position.z!==item.z||g.rotation.y!==item.ry
  )))renderer.shadowMap.needsUpdate=true
  g.visible=!!item
  for(const port in ports)delete anchors[id+':'+port]
  if(!item){st.room=-1;continue}
  g.position.set(item.x,item.y,item.z);g.rotation.y=item.ry
  g.updateWorldMatrix(true,false)
  Object.assign(st,{x:item.x,y:item.y+(id===fieldLaptop?1:.86),z:item.z,room:item.room})
  const point=(...p)=>g.localToWorld(new V(...p)).toArray()
  for(const [port,p] of Object.entries(ports)){
   const x=port==='COM' ? .435 : p[0],z=port==='COM'?p[2]:.305
   anchors[id+':'+port]={jack:point(...p),mid:point(x,.803,z),drop:point(x,.032,z)}
  }
  lamp.material=mat(!supplied(s,id)?0x172135:powered(s,id)?mint:amberLed)
  leds.forEach((led,i)=>{
   const key=id+':'+(miniPorts[i]||'CON')
   const lit=i===10?state(s,wire(s,key))==='COM':linkReady(s,key)
   led.material=mat(!powered(s,id)||!wire(s,key)?0x344055:lit?mint:amberLed)
  })
 }
}
function makeMiniModel(kind,m=null){
 let g=new T.Group(),useM=c=>m||mat(c)
 if(kind==='strip'){
  dynBox(g,0,.055,0,.98,.11,.21,m)
  for(let i=0;i<4;i++)cyl(g,-.155+i*.17,.12,0,.068,.018,m)
  dynBox(g,-.33,.12,0,.11,.04,.12,m)
 }else if(kind==='mini'||kind==='notebook'){
  dynBox(g,0,.75,0,.82,.05,.56,m)
  for(const x of [-.35,.35])dynBox(g,x,.38,0,.045,.74,.05,m)
  dynBox(g,0,.823,0,.71,kind==='mini' ? .125 : .04,.4,m)
  if(kind==='notebook')dynBox(g,0,1.015,-.225,.68,.413,.024,m,-.14)
  else for(let j=0;j<11;j++)dynBox(g,(j-5)*.056,.845,.21,.04,.04,.026,m)
 }else if(kind==='pc'){
  const part=(x,y,z,w,h,d,c)=>{
   let mesh=new T.Mesh(new T.BoxGeometry(w,h,d),useM(c));mesh.position.set(x,y,z);g.add(mesh)
  }
  part(0,.787,0,2.18,.076,1,deskTop)
  for(let side of [-1,1])part(side*.938,.4,0,.074,.76,.78,0x475569)
  part(0,1.29,-.136,1.04,.625,.055,black)
  part(.778,1.121,-.111,.303,.59,.489,dark)
  part(-.298,.45,1.02,.58,.11,.52,dark)
  part(-.298,.76,1.30,.54,.65,.1,dark)
 }else if(kind==='router'||kind==='switch'){
  let st=new T.Mesh(new T.BoxGeometry(.68,.75,.52),useM(0x475569));st.position.y=.375;g.add(st)
  let u=new T.Mesh(new T.BoxGeometry(.62,.14,.46),useM(kind==='router'?navy:0x334155));u.position.y=.83;g.add(u)
 }else if(kind==='srv'){
  for(let [x,y,w,h,d] of [[0,.78,.86,.065,.58],[.24,1.11,.26,.58,.46],[-.16,1.17,.60,.4,.045],[-.37,.39,.06,.74,.48],[.37,.39,.06,.74,.48]]){
   let part=new T.Mesh(new T.BoxGeometry(w,h,d),useM(0x1f2937));part.position.set(x,y,0);g.add(part)
  }
 }else if(kind==='wr'){
  let b=new T.Mesh(new T.BoxGeometry(.36,.07,.24),useM(0x1f2937));b.position.y=.80;g.add(b)
  let top=new T.Mesh(new T.BoxGeometry(.74,.05,.48),useM(deskTop));top.position.y=.74;g.add(top)
  for(let s of [-1,1]){let l=new T.Mesh(new T.BoxGeometry(.05,.72,.38),useM(0x475569));l.position.set(s*.31,.37,0);g.add(l)}
  for(let a of [-.12,0,.12]){let ant=new T.Mesh(new T.CylinderGeometry(.009,.009,.28,8),useM(black));ant.position.set(a,.95,-.09);g.add(ant)}
 }else if(kind.startsWith('ap')){
  let d=new T.Mesh(new T.CylinderGeometry(.17,.17,.05,20),useM(0xf8fafc));d.rotation.x=PI/2;d.position.z=.03;g.add(d)
  let ring=new T.Mesh(new T.CylinderGeometry(.10,.10,.012,20),useM(0x2563eb));ring.rotation.x=PI/2;ring.position.z=.06;g.add(ring)
 }else if(kind==='ph1'||kind==='ph2'){
  let top=new T.Mesh(new T.BoxGeometry(.52,.04,.40),useM(deskTop));top.position.y=.74;g.add(top)
  for(let s of [-1,1]){let l=new T.Mesh(new T.BoxGeometry(.04,.72,.32),useM(0x475569));l.position.set(s*.21,.37,0);g.add(l)}
  let ph=new T.Mesh(new T.BoxGeometry(.115,.225,.014),useM(0x1e293b));ph.position.y=.89;ph.rotation.x=-.34;g.add(ph)
 }
 return g
}
function snapToWall(tx,tz,fy,rIdx){
 // AP can ONLY be mounted on the dedicated wall-mount bracket plates in this room!
 let candidates=apMountPoints.filter(mp=>mp.room===rIdx)
 let best=null,bestD=1e9
 for(let mp of candidates){
  let d=Math.hypot(mp.x-tx,mp.z-tz)
  if(d<bestD){bestD=d;best={x:mp.x,y:mp.y,z:mp.z,ry:mp.ry,room:mp.room,mountId:mp.id}}
 }
 return bestD<4.8?best:null
}
let placingId='',placementError=''
function setPlaceGhost(kind,rot=0,id=''){
 ghostPos=null;placeRot=rot;placementError=''
 if(kind&&kind===placeKind)return
 placingId=id||({wr:'WR1',srv:'SRV',ph1:'PH1',ph2:'PH2',ap1:'AP1',ap2:'AP2',ap3:'AP3',ap4:'AP4'})[kind]||''
 placeKind=kind;ghostMat.color.set(0x2563eb)
 ghostGroup.traverse(o=>{if(o.isMesh)o.geometry.dispose()});ghostGroup.clear()
 if(kind){ghostGroup.add(makeMiniModel(kind,ghostMat));ghostGroup.visible=true}
 else{ghostGroup.visible=false;ghostPos=null}
}
let dynamicStations=[]
let physicalGroups=[...pcGroups,srvDesk].map((g,j)=>{
 let id=allClients[j]||'SRV',key=id==='SRV'?'SRV:LAN':'PP:'+String(j+1).padStart(2,'0')
 let st=stations.find(t=>t.id===id)
 g.updateWorldMatrix(true,false)
 let points=Object.entries(anchors[key]).map(([k,p])=>[k,g.worldToLocal(new V(...p))])
 return {g,id,st,original:{...st},pos:g.position.clone(),rot:g.rotation.y,points,key}
})
let furniture=[],stripFootprints=[]
const upstairsBlocks=[{x:9.85,z:-1.2,w:1.10,d:.88,rack2Only:false},{x:9.65,z:.45,w:.66,d:1.06,rack2Only:true},{x:9.4,z:2.2,w:.52,d:.78}]
const stairZone={x:-3,z:5.12,w:6.48,d:1.99}
function refreshFurniture(placed){
 furniture=[]
 function add(g,id,kind){
  if(g.visible)for(const part of footprint(kind,g.position.x,g.position.z,g.rotation.y))
   furniture.push({...part,id,y:g.position.y})
 }
 for(let {g,id} of physicalGroups)add(g,id,id==='SRV'?'srv':'pc')
 add(wrGroup,'WR1','wr')
 for(let [id,g] of Object.entries(phoneGroups))add(g,id,id.toLowerCase())
 for(let it of placed)if(['router','switch','mini','notebook'].includes(it.kind)){
  furniture.push({...footprint(it.kind,it.x,it.z,it.ry)[0],id:it.targetId,y:it.y})
 }
}
function touchesStation(x,z,y){
 return bins.some(([bx,by,bz,r])=>(r!==5||site2Mode)&&Math.abs(by-y)<1&&Math.hypot(bx-x,bz-z)<.44)||
        furniture.some(b=>Math.abs(b.y-y)<1&&inside(b,x,z))||
        y>3&&upstairsBlocks.some(b=>(!b.rack2Only||!site2Mode)&&inside(b,x,z))
}
function currentRoom(){
 return floorY>=FL2/2?3:pos.z>=wallZ?(site2Mode&&pos.x>=18.20?5:schoolMode&&pos.x>=5.95?4:0):pos.x>=5.95?2:1
}
function placement(gx,gz){
 const x=+gx.toFixed(2),z=+gz.toFixed(2),parts=footprint(placeKind,x,z,placeRot)
 const room=placementRoom(parts,floorY,site2Mode,schoolMode)
 if(['strip','mini','notebook'].includes(placeKind)&&(room!==currentRoom()||
    room===3&&schoolMode&&(x>7.05)!==(pos.x>7.05)||
    room===5&&(x>22.6)!==(pos.x>22.6)))return null
 const fixed=room===3?upstairsBlocks.filter(o=>!o.rack2Only||!site2Mode):blocks
 if(room<0||parts.some(b=>inside(b,pos.x,pos.z,.26)||overlaps(b,stairZone)||
   fixed.some(o=>overlaps(o,b))||
   stripFootprints.some(o=>o.id!==placingId&&Math.abs(o.y-floorY)<1&&overlaps(o,b))||
   furniture.some(o=>o.id!==placingId&&Math.abs(o.y-floorY)<1&&overlaps(o,b))||
   schoolMode&&schoolBlocks.some(o=>Math.abs(o.floor-floorY)<1&&overlaps(o,b))||
   site2Mode&&room===5&&site2Blocks.some(o=>overlaps(o,b))||
   room!==3&&doors.some(o=>overlaps(b,{x:o.x,z:o.z,w:2.06,d:2.06}))))return null
 return {x,z,y:room===5?.034:floorY,room,ry:placeRot}
}

let placedAnchors={}
function cabinet(n){
 if(n===1)return hw
 if(n===2)return site2Mode?hw2:upstairsHw
 if(n===5)return upstairsHw
 const slot=annexRacks.get(n)
 return slot.unit??=hardware(slot.base,texture,noise,bloom,detailed)
}
function eachRack(fn){
 fn(hw,1);fn(upstairsHw,site2Mode?5:2)
 if(site2Mode)fn(hw2,2)
 for(let [n,slot] of annexRacks)if(slot.unit)fn(slot.unit,n)
}
function endpoint(key){
 let id=key.split(':')[0],a=anchors[key]||placedAnchors[id]
 if(a)return a
 let rack=deviceRack.get(id)||(/^(WP:E|WAN:B)/.test(key)?2:1)
 let outlet=cabinet(rack).outlet(key)
 return outlet?{...outlet,rack}:null
}
function anchor(s,key){
 const live=endpoint(key);if(live)return live.jack
 let id=key.split(':')[0],upper=s.rackSlots?.[2]?.includes(id)||/^(WP:E|WAN:B)/.test(key)
 let p=anchors[key]?.jack||placedAnchors[id]?.jack
 if(p)return p
 let [x,y,z]=anchors[upper?'RACK2':'RACK'].jack
 let slot=s.rackSlots?.[upper?2:1]?.indexOf(id)
 return [x,y-(slot>=0?slot*.095:0),z+(Number(key.split('/')[1])||0)*.016]
}
let schoolMode=false,site2Mode=false
const rack2Station=stations.find(q=>q.id==='rack2')
const lt4Station=stations.find(q=>q.id==='LT4')
const prt2Station=stations.find(q=>q.id==='PRT2')
function syncSandbox3D(s){
 site2Mode=isSite2(s)
 schoolMode=isSchool(s)
 backing.visible=betaWall(s)
 schoolGroup.visible=schoolMode
 site2Group.visible=site2Mode
 labSealNorth.visible=!schoolMode
 labSealEast.visible=!schoolMode
 southSeal.visible=!site2Mode;southDoor.visible=site2Mode
 let sb=s.kind==='sandbox'?sandboxConf(s):null,cab=cabinetState(s)
 prtGroups['PRT1'].visible=!sb||sb.hasPrt!==false
 prtGroups['PRT2'].visible=site2Mode
 lt4Group.visible=true
 r2Group.getObjectByName('upstairs2').visible=!site2Mode
 r2Group.getObjectByName('upstairs5').visible=site2Mode
 // Position Rack 02, LT-04, PRT-02 dynamically: Burgundia in site2Mode, 2nd Floor beside Rack 02 otherwise!
 if(site2Mode){
  anchors['RACK2']={jack:[20.05,1.35,.90],mid:[20.05,.68,.98],drop:[20.05,.058,1.04]}
  if(rack2Station)Object.assign(rack2Station,{name:'RACK 02 (BURGUNDIA)',x:20.05,y:1.72,z:.95,room:5})
  lt4Group.position.set(21.55,.034,.55);lt4Group.rotation.y=0;lt4Group.updateWorldMatrix(true,false)
  let p4=(lx,ly,lz)=>lt4Group.localToWorld(new V(lx,ly,lz)).toArray()
  anchors['LT4:COM']={jack:p4(.265,.81,-.04),mid:p4(.30,.42,-.12),drop:[p4(.30,0,-.12)[0],.056,p4(.30,0,-.12)[2]]}
  if(lt4Station)Object.assign(lt4Station,{name:'LT-04 · BURGUNDIA KONZOL',x:21.55,y:1.12,z:.55,room:5})
  prtGroups['PRT2'].position.set(24.90,.034,4.95);prtGroups['PRT2'].rotation.y=PI;prtGroups['PRT2'].updateWorldMatrix(true,false)
  let pp2=(lx,ly,lz)=>prtGroups['PRT2'].localToWorld(new V(lx,ly,lz)).toArray()
  anchors['PRT2:LAN']={jack:pp2(0,.88,-.24),mid:pp2(0,.42,-.30),drop:[pp2(0,0,-.26)[0],.056,pp2(0,0,-.26)[2]]}
  if(prt2Station)Object.assign(prt2Station,{x:24.90,y:1.09,z:4.95,room:5})
 }else{
  anchors['RACK2']={jack:[9.42,FL2+1.28,-1.2],mid:[9.36,FL2+.65,-1.2],drop:[9.24,FL2+.026,-1.2]}
  if(rack2Station)Object.assign(rack2Station,{name:'RACK 02 (EMELET)',x:9.25,y:FL2+1.68,z:-1.2,room:3})
  lt4Group.position.set(9.65,FL2,.45);lt4Group.rotation.y=-PI/2;lt4Group.updateWorldMatrix(true,false)
  let p4=(lx,ly,lz)=>lt4Group.localToWorld(new V(lx,ly,lz)).toArray()
  anchors['LT4:COM']={jack:p4(.265,.81,-.04),mid:p4(.30,.42,-.12),drop:[p4(.30,0,-.12)[0],FL2+.026,p4(.30,0,-.12)[2]]}
  if(lt4Station)Object.assign(lt4Station,{name:'LT-04 · EMELETI KONZOL',x:9.35,y:FL2+1.12,z:.45,room:3})
 }
 syncField(s)
 const customAnchors={}
 const site2PcPos={PC13:{x:23.78,y:.034,z:1.25,ry:0,room:5},PC14:{x:26.08,y:.034,z:1.25,ry:0,room:5}}
 for(let {g,id,st,original,pos,rot,points,key} of physicalGroups){
  let it=sb?.placed?.find(q=>q.targetId===id)
  let visible=present(s,id)
  let s2p=site2Mode&&!it?site2PcPos[id]:null
  let next=it?new V(it.x,it.y,it.z):s2p?new V(s2p.x,s2p.y,s2p.z):pos
  let nextRot=it?it.ry:s2p?s2p.ry:rot
  if(visible!==g.visible||!next.equals(g.position)||g.rotation.y!==nextRot)renderer.shadowMap.needsUpdate=true
  g.visible=visible;g.position.copy(next);g.rotation.y=nextRot;g.updateWorldMatrix(true,false)
  if(it){Object.assign(st,{x:it.x,z:it.z,room:it.room,y:it.y+1.30})}
  else if(s2p){Object.assign(st,{name:id==='PC13'?'B-PC1 (BURGUNDIA)':'B-PC2 (BURGUNDIA)',x:s2p.x,z:s2p.z,room:5,y:1.33})}
  else Object.assign(st,original)
  for(let [k,v] of points)anchors[key][k]=g.localToWorld(v.clone()).toArray()
 }
 anchors['SRV:CON']={jack:sp(.17,1.12,-.235),mid:sp(.2,.98,-.34),drop:sp(.21,0,-.35)}

 wrGroup.visible=(!sb||sb.hasWr)&&cab.WR1==='placed'
 accessPoints.forEach((id,i)=>apGroups[i].visible=present(s,id)&&cab[id]==='placed')
 // Sync Equipment Cabinet shelf items visibility (visible when stored inside cabinet!)
 for(let id of ['WR1','PH1','PH2',...accessPoints]){
  if(cabShelf[id])cabShelf[id].visible=cab[id]==='cabinet'
 }
 // Sync placed 3D iOS smartphones (PH1, PH2)
 for(let id of ['PH1','PH2']){
  let g=phoneGroups[id],st=phoneStations[id],p=s.phonePos?.[id]
  if(g)g.visible=cab[id]==='placed'
  if(g&&st&&p){
   g.position.set(p.x,p.y,p.z);g.rotation.y=p.ry||0
   Object.assign(st,{x:p.x,y:p.y+.90,z:p.z,room:p.room})
  }
 }
 // Sync movable WR1 (table) and wall-mounted AP positions + cable anchors!
 let wp=wirelessPos(s)
 if(wp.WR1){
  let p=wp.WR1
  wrGroup.position.set(p.x,p.y,p.z);wrGroup.rotation.y=p.ry||0
  Object.assign(wrStation,{x:p.x,y:p.y+.86,z:p.z,room:p.room})
  for(let [i,port] of ['WAN','LAN1','LAN2','LAN3','LAN4'].entries()){
   const at=(y,z)=>wrGroup.localToWorld(new V((i-2)*.04,y,z)).toArray()
   anchors['WR1:'+port]={jack:at(.8,-.12),mid:at(.8,-.3),drop:at(0,-.32)}
  }
 }
 accessPoints.forEach((id,i)=>{
  let p=wp[id],g=apGroups[i],st=apStations[i]
  if(!p||!g||!st)return
  g.position.set(p.x,p.y,p.z);g.rotation.y=p.ry||0
  Object.assign(st,{x:p.x,y:p.y,z:p.z,room:p.room})
  let baseY=p.room===3?FL2:0,fy=baseY+(baseY>0?.026:.024)
  anchors[id+':LAN']={jack:[p.x,p.y-.14,p.z],mid:[p.x,baseY+1.1,p.z],drop:[p.x,fy,p.z]}
 })
 // True 3-state LEDs on Wall Outlets (F1-F8, E1-E8), Admin Wall Panels (A1-A16) & Wall Riser Plates
 for(let wo of wallOutletDefs){
  wallCovers[wo.id].move(s.wallRuns?.[wo.id]?.outlet||wo)
  wallCovers[wo.id].cap.visible=!installed(s,wo.id)
  let aid=adminForWall(wo.id)
  let wRoom=wire(s,'WO:'+wo.id),wAdm=wire(s,'WA:'+aid),wRack=wire(s,'WP:'+wo.id)
  let up=!!(wRoom&&(wAdm||wRack)&&linkReady(s,'WO:'+wo.id))
  let col=up?mint:(wRoom||wAdm||wRack)?amberLed:0x334155
  if(wallOutletLeds[wo.id])wallOutletLeds[wo.id].material=mat(col)
  let admCol=(wRoom&&wAdm&&linkReady(s,'WA:'+aid))?mint:(wRoom||wAdm)?amberLed:0x334155
  if(adminWallLeds[aid])adminWallLeds[aid].material=mat(admCol)
 }
 for(const pipe of riserPipes)pipe.visible=!betaWall(s)
 for(const [port,cover] of Object.entries(riserCovers))cover.visible=!installed(s,runKey(port))
 for(let [dn,upP] of [['RISER:DN1','RISER:UP1'],['RISER:DN2','RISER:UP2']]){
  let w1=wire(s,dn),w2=wire(s,upP),up=!!(w1&&w2&&linkReady(s,dn))
  let col=up?mint:(w1||w2)?amberLed:0x334155
  if(riserLeds[dn])riserLeds[dn].material=mat(col)
  if(riserLeds[upP])riserLeds[upP].material=mat(col)
 }
 // Use the physical outlet and the actual floor of each end, even on a moved workstation.
 for(let item of sb?.placed||[])if(s.devices[item.targetId]){
  const {x,y,z,ry=0}=item
  const jack=[x+Math.sin(ry)*.24,y+.83,z+Math.cos(ry)*.24]
  customAnchors[item.targetId]={jack,drop:[jack[0],y,jack[2]]}
 }
 placedAnchors=customAnchors
 recalc(s,k=>anchor(s,k))
 for(let rec of animCables.values()){rec.target=0;rec.active=false}
 const lanes=new Set([...animCables.values()].map(rec=>rec.lane))
 const nextLane=()=>{
  for(let i=0;i<15;i++){
   const lane=i%2?(i+1)/2:-i/2
   if(!lanes.has(lane)){lanes.add(lane);return lane}
  }
  return animCables.size%15-7
 }
 for(let w of s.cables){
  if(w.via?.length)continue
  let a=endpoint(w.a),b=endpoint(w.b)
  if(!a||!b||a.rack&&a.rack===b.rack)continue
  const key=JSON.stringify([s.variant,w.a,w.b,w.type,a,b])
  if(!animCables.has(key))animCables.set(key,floorCable(w,a,b,nextLane()))
  const rec=animCables.get(key)
  rec.a=w.a;rec.b=w.b
  rec.target=1;rec.active=state(s,w)==='COM'||linkReady(s,w.a)
 }
 let dSig=JSON.stringify([s.variant,wallOutletDefs.map(w=>s.wallRuns?.[w.id]?.outlet),wp,sb?.placed,s.rackSlots,s.ties,s.cables.filter(w=>w.via?.length)])
 if(dSig!==lastDynWireSig){
  lastDynWireSig=dSig
  dynamicWiresGroup.traverse(o=>{if(o.isMesh)o.geometry.dispose()})
  dynamicWiresGroup.clear()
  for(let [key,on] of Object.entries(s.ties||{}))if(on){
   let [a,b]=key.split('-').map(k=>new V(...nodes[k]))
   for(let f of [.25,.5,.75]){
    let tie=new T.Mesh(new T.TorusGeometry(.079,.014,5,12),mat(0x273440))
    tie.position.lerpVectors(a,b,f);tie.position.y-=.045
    tie.quaternion.setFromUnitVectors(new V(0,0,1),b.clone().sub(a).normalize())
    dynamicWiresGroup.add(tie)
   }
  }
  for(let w of s.cables){
   if(w.via?.length){
    let route=measure(w.via,anchor(s,w.a),anchor(s,w.b))
    if(!route)continue
    let layer=(s.cables.indexOf(w)%8)*.013-.0455
    let pts=route.pts.map(([x,y,z],i)=>i&&i<route.pts.length-1?new V(x+layer,y-.045+(s.cables.indexOf(w)%2?-.013:.013),z+layer):new V(x,y,z))
    let color=w.metres<w.required?0xbc3624:cableColor(w.type)
    for(let i=1;i<pts.length;i++){
     let a=pts[i-1],b=pts[i],len=a.distanceTo(b)
     if(!len)continue
     let seg=new T.Mesh(new T.CylinderGeometry(.011,.011,len,7),mat(color))
     seg.position.lerpVectors(a,b,.5);seg.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize())
     dynamicWiresGroup.add(seg)
    }
    continue
   }
  }
 }
 let placed=sb?.placed||[]
 refreshFurniture(placed)
 let sig=JSON.stringify([placed,Object.keys(s.devices)])
 if(sig===lastPlacedSig)return
 lastPlacedSig=sig
 sandboxGroup.traverse(o=>{if(o.isMesh)o.geometry.dispose()});sandboxGroup.clear();dynamicStations=[]
 for(let item of placed){
  if(portable(item.targetId)||item.kind==='srv'||item.kind==='pc'||!s.devices[item.targetId])continue
  let m=makeMiniModel(item.kind)
  m.position.set(item.x,item.y,item.z);m.rotation.y=item.ry||0
  sandboxGroup.add(m)
  dynamicStations.push({name:item.label||item.id,id:item.targetId||item.id,room:item.room,x:item.x,y:item.y+(item.kind==='ap'?2.6:1.3),z:item.z})
 }
}
// First-person held cable visual attached to camera
scene.add(camera)
let hand=new T.Group();hand.position.set(.29,-.25,-.54);hand.visible=false;camera.add(hand)
let handMat=new T.MeshStandardMaterial({color:0x2563eb,roughness:.38,metalness:.1})
let handPlug=new T.Mesh(new RoundedBoxGeometry(.042,.032,.068,2,.005),new T.MeshStandardMaterial({color:0xb8c4ce,roughness:.3,metalness:.2}))
handPlug.position.set(0,.02,-.06);hand.add(handPlug)
for(let j=0;j<8;j++)dynBox(hand,-.016+j*.0046,.037,-.079,.002,.0016,.021,0xd3a344)
dynBox(hand,0,.038,-.049,.011,.003,.038,0xd2dee8,-.19)
for(let j=0;j<3;j++)dynBox(hand,0,.02,-.01+j*.012,.04,.036,.004,handMat)
let handBoot=new T.Mesh(new RoundedBoxGeometry(.038,.034,.055,2,.008),handMat)
handBoot.position.set(0,.02,0);hand.add(handBoot)
let handCurve=new T.CatmullRomCurve3([new V(0,.02,.02),new V(.02,-.01,.11),new V(.06,-.08,.18),new V(.01,-.16,.13),new V(-.05,-.12,.06),new V(-.02,-.05,.15),new V(.04,-.19,.24)])
let handCoil=new T.Mesh(new T.TubeGeometry(handCurve,44,.011,10,false),handMat)
hand.add(handCoil)
// Live dynamic floor cable trailing from plugged device to player's held plug
let liveTrailMat=new T.MeshStandardMaterial({color:0x0d9488,roughness:.38,metalness:.1})
let liveTrail=new T.Mesh(new CableTube(),liveTrailMat)
liveTrail.visible=false;liveTrail.frustumCulled=false;scene.add(liveTrail)
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
let firstSync=true,handLift=0,phoneLift=0
let carryRef=null
function setCarry(c){
 outlets.grip(c?.type==='mains'?c.source:null)
 if(c?.type==='mains')c=null
 if(c&&!carryRef)handLift=reduceMotion.matches?1:0
 carryRef=c
 eachRack(unit=>unit.hold(c))
 hand.visible=!!c
 handCoil.visible=!c?.from
 if(c){
  let col=cableColor(c.type)
  handMat.color.set(col);liveTrailMat.color.set(col)
 }
 if(!c?.from)liveTrail.visible=false
}
let deviceRack=new Map()
function updateTrail(){
 if(!carryRef?.from){liveTrail.visible=false;return}
 const a=endpoint(carryRef.from)
 if(!a){liveTrail.visible=false;return}
 const tip=hand.localToWorld(new V(0,.02,.025))
 // Stay inside the player's current room at doorways and on the stairs.
 const drop=[pos.x,floorY,pos.z]
 const pts=[...lead(a),...floorRoute(a.drop,drop,site2Mode,schoolMode),[tip.x,Math.max(floorY+.38,tip.y-.38),tip.z],tip.toArray()]
 liveTrail.geometry.shape(pts,carryRef.type==='ser'?.013:.010,site2Mode)
 liveTrail.visible=true
}
cyl(desk,-1.39,.93,.231,.069,.19,0x1b3a6b,0,0,.047);cyl(desk,-1.39,1.03,.231,.074,.022,black)
cyl(desk,-1.39,1.045,.231,.065,.016,dark)
let chair=obj(scene,-2.97,0,2.55,0,2.53);obstacle(-2.97,2.55,.67,.67)
shadow(chair,0,.006,0,1.37,1.27)
for(let i=0;i<5;i++){let p=obj(chair,0,0,0,0,i*PI*.4);box(p,0,.116,.16,.068,.052,.34,steel,.14);cyl(p,0,.053,.29,.046,.057,black,0,PI/2)}
cyl(chair,0,.267,0,.059,.37,steel)
obj(chair,0,.469,0,0,0,0,new T.Mesh(new RoundedBoxGeometry(.584,.119,.527,4,.056),mat(0x283a54)))
obj(chair,0,.828,-.273,-.147,0,0,new T.Mesh(new RoundedBoxGeometry(.54,.734,.101,4,.05),mat(0x2d415e)))
obj(chair,0,1.254,-.324,0,0,0,new T.Mesh(new RoundedBoxGeometry(.365,.168,.125,4,.05),mat(0x283a54)))
box(chair,0,.866,-.353,.117,.685,.064,0x334155,-.147)
for(let i=0;i<23;i++)box(chair,0,.56+i*.025,-.288-i*.0038,.449,.008,.066,0x1e293b,-.147)
for(let s of [-1,1]){
 box(chair,s*.307,.61,0,.046,.302,.062,steel)
 box(chair,s*.307,.762,.012,.078,.045,.346,dark)
 box(chair,s*.247,.84,-.323,.027,.681,.03,steel,-.147)
}
for(let [i,j] of edges){
 let [x,y,z]=nodes[i],[a,b,c]=nodes[j],dx=Math.abs(a-x),dy=Math.abs(b-y),dz=Math.abs(c-z)
 for(let sign of [-1,1])box(scene,(x+a)/2+(dx?0:sign*.092),(y+b)/2,(z+c)/2+(dx?sign*.092:0),dx||.022,dy||.055,dz||.022,0x89949e)
 for(let n=1;n<Math.max(dx,dy,dz)*2;n++){
  let t=n/Math.ceil(Math.max(dx,dy,dz)*2)
  box(scene,x+t*(a-x),y+t*dy-.015,z+t*(c-z),dx?.024:.19,.024,dx?.19:.024,0x9caab5)
 }
}
// Put tiny details (individual keycaps etc.) at the end of the instance
// buffer. A lower draw count can skip them without rebuilding the scene.
const fineDetails=[]
function addBoxes(parent,m,list){
 let inst=new T.InstancedMesh(cube,m,list.length),count=0,tail=list.length
 for(let a of list){
  const detail=m.isMeshStandardMaterial&&a.getMaxScaleOnAxis()<.049
  inst.setMatrixAt(detail?--tail:count++,a)
 }
 if(count<list.length){
  inst.computeBoundingSphere() // include details even when the first frame uses a reduced count
  fineDetails.push([inst,count,list.length])
 }
 parent.add(inst)
}
for(let base of [...pcGroups,srvDesk,...notebooks.map(o=>o.caps).filter(Boolean),...Object.values(prtGroups),lt4Group,r2Group,southSeal,labSealNorth,labSealEast,schoolGroup,site2Group]){
 for(let [m,list] of base.userData.mobile)addBoxes(base,m,list)
 delete base.userData.mobile
}
for(let [m,list] of sets)addBoxes(scene,m,list)
for(let [m,gs] of tubes)scene.add(new T.Mesh(mergeGeometries(gs),m))
scene.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}})
let streaks=[]
function piHalf(){return Math.PI/2}
let pos=new V(.62,1.57,5.08),yaw=.043,pitch=-.131,bob=0,walk=0,floorY=0
function resize(){
 let a=innerWidth/innerHeight;camera.aspect=a;camera.fov=a<1.38?Math.min(96,63*1.38/a):63;camera.updateProjectionMatrix()
 graphics.resize()
}
window.addEventListener('resize',resize)
function collide(){
 if(touchesStation(pos.x,pos.z,floorY))return true
 let inStairRamp=pos.z>=4.52&&pos.z<=5.68&&pos.x>=-5.66&&pos.x<=-.45
 if(inStairRamp){
  let stairH=T.MathUtils.clamp((-.60-pos.x)/4.30,0,1)*FL2
  if(Math.abs(floorY-stairH)>.65)return true
  return false
 }
 if(floorY>=2.05){
  // 2nd Floor bounds: x in [-5.66, 11.42], z in [-5.42, 5.55]
  if(pos.x<-5.66||pos.x>11.42||pos.z<-5.42||pos.z>5.55)return true
  // Safety railing around stairwell drop (x in [-4.86, -0.32], z > 4.16); top landing x < -4.86 stays open!
  if(pos.z>4.16&&pos.x>-4.86&&pos.x<-.32)return true
  if(schoolMode){
   // Partition at x = 7.05 separating 201-es/Könyvtár from Tanári szoba (open doorway z in [-0.65, 1.25])
   if(Math.abs(pos.x-7.05)<.30&&(pos.z<-.65||pos.z>1.25))return true
   if(schoolBlocks.some(b=>b.floor>=2&&Math.abs(pos.x-b.x)<b.w/2+.24&&Math.abs(pos.z-b.z)<b.d/2+.23))return true
  }
  return false
 }
 let inMain=pos.x>-5.39&&pos.x<5.39&&pos.z>-5.39&&pos.z<5.39
 let inRoom2=pos.x>=5.39&&pos.x<17.39&&pos.z>-5.39&&pos.z<-1.12
 let inDoor2=pos.x>=5.25&&pos.x<=6.55&&pos.z>-3.25&&pos.z<-1.85
 let inOffice=schoolMode&&pos.x>=6.25&&pos.x<17.39&&pos.z>=-1.12&&pos.z<5.39
 let inOfficeDoor=schoolMode&&pos.x>=9.05&&pos.x<=10.55&&pos.z>=-1.25&&pos.z<=.25
 let inPassage=site2Mode&&((pos.x>2.12&&pos.x<3.48&&pos.z>5.25&&pos.z<6.45)||
  (pos.x>2.04&&pos.x<9.78&&pos.z>=6.35&&pos.z<=8.46)||
  (pos.x>8.34&&pos.x<9.66&&pos.z>5.42&&pos.z<6.45))
 let inEastDoor=schoolMode&&pos.x>=5.25&&pos.x<=6.55&&pos.z>=2.75&&pos.z<=4.25
 let inHall=site2Mode&&pos.x>=6.15&&pos.x<=11.72&&pos.z>=-.25&&pos.z<=5.60
 let inHallExit=site2Mode&&pos.x>=11.55&&pos.x<=12.40&&pos.z>=2.75&&pos.z<=4.25
 let inYard=site2Mode&&pos.x>=12.25&&pos.x<=18.12&&pos.z>=-.22&&pos.z<=5.60
 let inSiteBDoor=site2Mode&&pos.x>=17.95&&pos.x<=18.85&&pos.z>=2.75&&pos.z<=4.25
 let inSiteB1=site2Mode&&pos.x>=18.75&&pos.x<=22.30&&pos.z>=-.20&&pos.z<=5.55
 let inSiteBMidDoor=site2Mode&&pos.x>=22.15&&pos.x<=23.05&&pos.z>=2.72&&pos.z<=4.28
 let inSiteB2=site2Mode&&pos.x>=22.90&&pos.x<=26.90&&pos.z>=-.20&&pos.z<=5.55
 if(!inPassage&&!inMain&&!inRoom2&&!inDoor2&&!inOffice&&!inOfficeDoor&&!inEastDoor&&!inHall&&!inHallExit&&!inYard&&!inSiteBDoor&&!inSiteB1&&!inSiteBMidDoor&&!inSiteB2)return true
 // Seal doorways into hidden wings
 if(!schoolMode&&pos.x>=8.55&&pos.x<=11.05&&Math.abs(pos.z-wallZ)<.36)return true
 if(!schoolMode&&pos.z>=2.35&&pos.z<=4.65&&Math.abs(pos.x-5.95)<.36)return true
 // Ground floor: solid side wall under staircase (cannot walk under stairs from north side)
 if(pos.z>4.25&&pos.x<-.72)return true
 if(schoolMode&&schoolBlocks.some(b=>b.floor<2&&Math.abs(pos.x-b.x)<b.w/2+.24&&Math.abs(pos.z-b.z)<b.d/2+.23))return true
 if(site2Mode&&site2Blocks.some(b=>Math.abs(pos.x-b.x)<b.w/2+.24&&Math.abs(pos.z-b.z)<b.d/2+.23))return true
 return blocks.some(({x,z,a,w,d})=>{let dx=pos.x-x,dz=pos.z-z
 return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<w/2+.24&&Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<d/2+.23})
}
function look(x,y){yaw-=x;pitch=T.MathUtils.clamp(pitch-y,-1.38,1.38)}
let height=0,vertical=0
function leap(){if(!height)vertical=3.65}
function position(){return {x:pos.x,y:floorY,z:pos.z,yaw,pitch}}
function restore(p){
 smoothVx=smoothVz=height=vertical=bob=0
 if(!p||![p.x,p.y,p.z,p.yaw,p.pitch].every(Number.isFinite))return
 floorY=p.y;pos.set(p.x,floorY+1.57,p.z);yaw=p.yaw;pitch=p.pitch
 if(collide())jump(false)
}
function pose(){return {...position(),y:floorY+height}}
const avatars=new Map(),idleAvatars=[]
function createAvatar(){
let partner=new T.Group(),track=peerTrack(),legs=[],stride=0,partnerSettled=true
let head=new T.Group()
head.position.y=1.60
partner.add(head)
scene.add(partner);partner.visible=false
function limb(x,y,z,w,h,d,c){
 let mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,.045),mat(c))
 mesh.position.set(x,y,z);partner.add(mesh);return mesh
}
limb(0,1.14,0,.46,.64,.26,0x315688)
head.attach(limb(0,1.63,0,.265,.32,.27,0xd3a27e))
head.attach(limb(0,1.765,.024,.28,.11,.265,0x3c2b21))
for(let sign of [-1,1]){
 legs.push(limb(sign*.122,.42,0,.19,.86,.22,0x253349))
 limb(sign*.295,1.15,0,.14,.53,.2,0x315688)
 limb(sign*.295,.81,0,.12,.23,.15,0xd3a27e)
 head.attach(limb(sign*.06,1.64,-.137,.034,.024,.01,0x263344))
}
let badge=new T.Sprite(new T.SpriteMaterial({transparent:true}))
badge.scale.set(1.3,.24,1);badge.position.y=2.06;partner.add(badge)
function receive(peer){
 if(!peer?.pos){
  legs[0].rotation.x=legs[1].rotation.x=0;partner.visible=false;track=peerTrack();partner.name='';partnerSettled=true;return
 }
 let p=peer.pos
 if(partner.name!==peer.name){
  track=peerTrack()
  partner.position.set(p.x,p.y,p.z);partner.rotation.y=p.yaw||0;head.rotation.x=(p.pitch||0)*.7
  partner.name=peer.name
  badge.material.map?.dispose()
  badge.material.map=texture(384,72,g=>{rect(g,'#163561',0,0,384,72);g.textAlign='center';txt(g,'white',peer.name,192,50,31)})
  badge.material.needsUpdate=true
 }
 partnerSettled=false
 track.push(p,performance.now())
}
function tick(dt){
 let p=track.read(performance.now())
 if(p){
  let ox=partner.position.x,oz=partner.position.z
  let err=Math.hypot(p.x-ox,p.y-partner.position.y,p.z-oz)
  if(err>2.5){
   partner.position.set(p.x,p.y,p.z);partner.rotation.y=p.yaw;head.rotation.x=p.pitch*.7
  }else{
   let k=1-Math.exp(-42*dt)
   partner.position.x+=(p.x-ox)*k
   partner.position.y+=(p.y-partner.position.y)*k
   partner.position.z+=(p.z-oz)*k
   let dy=p.yaw-partner.rotation.y
   partner.rotation.y+=Math.atan2(Math.sin(dy),Math.cos(dy))*k
   head.rotation.x+=(p.pitch*.7-head.rotation.x)*k
  }
  let remErr=Math.hypot(p.x-partner.position.x,p.y-partner.position.y,p.z-partner.position.z)
  let remYaw=Math.abs(Math.atan2(Math.sin(p.yaw-partner.rotation.y),Math.cos(p.yaw-partner.rotation.y)))
  partnerSettled=!track.moving()&&remErr<.003&&remYaw<.005
  let distance=Math.hypot(partner.position.x-ox,partner.position.z-oz)
  partner.visible=Math.hypot(partner.position.x-pos.x,partner.position.y-floorY,partner.position.z-pos.z)>.37
  stride+=distance*4.4
  let swing=Math.min(1,distance/Math.max(.001,dt*2.7))*Math.sin(stride)*.49
  legs[0].rotation.x+=(swing-legs[0].rotation.x)*Math.min(1,dt*24)
  legs[1].rotation.x=-legs[0].rotation.x
 }
}
return {receive,tick,moving:()=>!partnerSettled||track.moving()||Math.abs(legs[0].rotation.x)>.005}
}
function peerView(peer){
 if(!peer||peer.roster){
  for(const [name,avatar] of avatars)if(!peer?.roster.includes(name)){
   avatar.receive(null);avatars.delete(name);idleAvatars.push(avatar)
  }
  for(const p of peer?.group||[])peerView(p)
  return
 }
 if(!peer.pos)return
 if(!avatars.has(peer.name))avatars.set(peer.name,idleAvatars.pop()||createAvatar())
 avatars.get(peer.name).receive(peer)
}
let smoothVx=0,smoothVz=0
function peerMoving(){
 for(const avatar of avatars.values())if(avatar.moving())return true
 return Math.abs(smoothVx)>.02||Math.abs(smoothVz)>.02||height>0||hand.visible&&handLift<1||phoneHand.visible&&phoneLift<1||doors.some(d=>d.open>.001&&d.open<.999)||[...animCables.values()].some(c=>c.progress!==c.target)}
function move(dt,keys){
 height=Math.max(0,height+vertical*dt-4.905*dt*dt)
 vertical=height?vertical-9.81*dt:0
 look(((+!!keys.ArrowRight)-(+!!keys.ArrowLeft))*dt*1.8,((+!!keys.ArrowDown)-(+!!keys.ArrowUp))*dt*1.55)
 let inX=+!!keys.KeyD-!!keys.KeyA,inZ=+!!keys.KeyS-!!keys.KeyW
 let inLen=Math.hypot(inX,inZ)||1
 let targetSpd=keys.ShiftLeft||keys.ShiftRight?6.1:2.55
 let tvx=(inX/inLen)*(inX||inZ?targetSpd:0),tvz=(inZ/inLen)*(inX||inZ?targetSpd:0)
 let accel=1-Math.exp(-(inX||inZ?36:48)*dt)
 smoothVx+=(tvx-smoothVx)*accel
 smoothVz+=(tvz-smoothVz)*accel
 if(Math.abs(smoothVx)<.005&&!inX)smoothVx=0
 if(Math.abs(smoothVz)<.005&&!inZ)smoothVz=0
 let dx=(smoothVx*Math.cos(yaw)+smoothVz*Math.sin(yaw))*dt,dz=(smoothVz*Math.cos(yaw)-smoothVx*Math.sin(yaw))*dt
 let oldX=pos.x,oldZ=pos.z
 let steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.095))
 for(let i=0;i<steps;i++){
  pos.x+=dx/steps;if(collide())pos.x-=dx/steps
  pos.z+=dz/steps;if(collide())pos.z-=dz/steps
 }

 // Smooth staircase elevation between Ground Floor (0) and 2nd Floor (FL2 = 4.10)
 if(pos.z>=4.52&&pos.z<=5.68&&pos.x>=-5.66&&pos.x<=-.45){
  floorY=T.MathUtils.clamp((-.60-pos.x)/4.30,0,1)*FL2
 }else{
  floorY=floorY>=FL2/2?FL2:0
 }
 pos.y=floorY+1.57
 return Math.hypot(pos.x-oldX,pos.z-oldZ)
}
const startingMonitors=new Set()
let nextBootFrame=0
function paintStartup(m,now){
 const g=m.tex.image.getContext('2d'),id=m.id
 const progress=Math.max(0,Math.min(1,1-(m.state.live.boot[id]-now)/(1000*bootSeconds(id))))
 rect(g,'#0e2038',0,0,768,440)
 rect(g,'#f3b73b',0,0,768,10)
 txt(g,'#f6c157','NETSHIFT   /   '+names[id],48,75,27,'monospace')
 txt(g,'#ffffff','Rendszerindítás',48,191,55)
 txt(g,'#c7d7e8',bootText(m.state,id,now),48,269,23,'monospace')
 rect(g,'#385276',48,337,670,14)
 rect(g,'#f3b73b',48,337,670*progress,14)
 m.tex.needsUpdate=true
}
const hiddenFloor=[]
function hideOtherFloor(g,upper){
 if(g.visible&&upper!==(floorY>=2)){hiddenFloor.push(g);g.visible=false}
}
const locatorMat=new T.MeshBasicMaterial({color:0xffcb16})
let traced=null,traceUntil=0
function traceWire(w){
 for(const rec of animCables.values())if(rec.target&&rec.a===w.a&&rec.b===w.b){
  traced=rec;traceUntil=performance.now()+20000;return true
 }
 return false
}
function update(dt,time,keys,work){
 if(traced&&performance.now()>traceUntil)traced=null
 shipment.visible=!!readyAt&&labNow()>=readyAt
 if(startingMonitors.size&&time>=nextBootFrame){
  nextBootFrame=time+.5
  const now=labNow()
  for(const m of startingMonitors)paintStartup(m,now)
 }
 for(const avatar of avatars.values())avatar.tick(dt)
 let distance=0,steps=Math.ceil(dt*60)
 for(let i=0;i<steps;i++)distance+=move(dt/steps,keys)
 walk+=distance*5.5
 bob+=((distance>.0001&&!reduceMotion.matches?1:0)-bob)*(1-Math.exp(-12*dt))
 let baseFov=camera.aspect<1.38?Math.min(96,63*1.38/camera.aspect):63
 let wide=Math.min(94,2*Math.atan(1.33/camera.aspect)*180/PI)
 let f=baseFov+Math.max(0,wide-baseFov)*T.MathUtils.clamp((.02-pos.z)/1.07,0,1)
 if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}
 camera.position.copy(pos);camera.position.y+=height+Math.sin(walk)*.022*bob+(reduceMotion.matches?0:.002*Math.sin(time*1.3))
 camera.rotation.set(pitch,yaw,.004*bob*Math.cos(walk/2),'YXZ')
 camera.updateMatrixWorld()
 if(placeKind){
  let rIdx=floorY>=2?3:pos.z>=wallZ?(site2Mode&&pos.x>18.4?5:0):pos.x>=5.95?2:1
  if(placeKind.startsWith('ap')){
   let tx=pos.x-Math.sin(yaw)*3.0,tz=pos.z-Math.cos(yaw)*3.0
   let snapped=snapToWall(tx,tz,floorY,rIdx)
   if(snapped){
    ghostGroup.visible=true
    ghostGroup.position.set(snapped.x,snapped.y,snapped.z);ghostGroup.rotation.y=snapped.ry
    ghostPos=snapped
   }else{
    ghostGroup.visible=false
    ghostPos=null
   }
  }else{
   ghostGroup.visible=true
   const reach=placeKind==='mini'||placeKind==='notebook'?T.MathUtils.clamp(.79/Math.tan(Math.max(.3,-pitch)),.92,2.4):placeKind==='strip'?T.MathUtils.clamp(1.48/Math.tan(Math.max(.4,-pitch)),.65,2.4):2.8
   let gx=pos.x-Math.sin(yaw)*reach,gz=pos.z-Math.cos(yaw)*reach
   ghostPos=placement(gx,gz)
   placementError=ghostPos&&placeKind==='strip'&&placingId?outlets.stripError(placingId,ghostPos):''
   if(placementError)ghostPos=null
   ghostMat.color.set(ghostPos?0x2563eb:0xe23e39)
   ghostGroup.position.set(gx,ghostPos?.y??floorY,gz)
   let turn=placeRot-ghostGroup.rotation.y
   ghostGroup.rotation.y+=Math.atan2(Math.sin(turn),Math.cos(turn))*(reduceMotion.matches?1:1-Math.exp(-30*dt))
  }
 }
 const span=.54*Math.tan(camera.fov*PI/360),sway=reduceMotion.matches?0:bob
 if(hand.visible){
  handLift=Math.min(1,handLift+dt*5.8)
  hand.position.x=Math.min(.48,span*camera.aspect*.62)
  hand.position.y=-span*.37-.16*(1-handLift)**3+Math.sin(walk)*.012*sway
  hand.rotation.set(.28,.28,Math.cos(walk/2)*.037*sway)
 }
 if(phoneHand.visible){
  phoneLift=Math.min(1,phoneLift+dt*5)
  phoneHand.position.x=-Math.min(.39,span*camera.aspect*.61)
  phoneHand.position.y=-span*.36-.22*(1-phoneLift)**3-Math.sin(walk)*.01*sway
  phoneHand.rotation.z=.08-Math.cos(walk/2)*.025*sway
 }
 updateTrail()
 outlets.tick(dt,time,camera,walk,sway)
 // Animate floor cables unrolling + data packet pulses traveling along active floor cables
 for(let [key,c] of animCables){
  if(c===traced&&c.target){
   c.normalMat??=c.mesh.material;c.mesh.material=locatorMat
  }else if(c.normalMat){c.mesh.material=c.normalMat;delete c.normalMat}
  if(!c.target&&(c.progress<=0||reduceMotion.matches)){
   scene.remove(c.mesh,...c.pulses);c.path.dispose();animCables.delete(key);continue
  }
  if(c.progress!==c.target){
   let step=reduceMotion.matches?1:dt*(c.target>c.progress?3.4:5)
   c.progress=c.target>c.progress?Math.min(1,c.progress+step):Math.max(0,c.progress-step)
   let ease=1-Math.pow(1-c.progress,2.2)
   let count=Math.floor(c.total*ease/48)*48
   c.mesh.visible=count>6
   c.mesh.geometry.setDrawRange(0,count)
  }
  let showPulse=!reduceMotion.matches&&c.active&&c.progress>.96
  for(let k=0;k<c.pulses.length;k++){
   let b=c.pulses[k];b.visible=showPulse
   if(showPulse){
    let u=(time*c.speed+c.phase+k*.5)%1
    if(k===1)u=1-u
    c.path.getPointAt(u,b.position)
   }
  }
 }
 for(const tray of Object.values(prtSheets))if(tray.visible){
  const progress=reduceMotion.matches?1:Math.min(1,(performance.now()-tray.userData.start)/1100)
  tray.scale.y=.297*progress;tray.position.z=-.101+progress*.1485
 }
 // Smooth automatic door opening as player approaches either doorway
 for(let d of doors){
  let dist=floorY<1.5?Math.hypot(pos.x-d.x,pos.z-d.z):99,want=dist<2.65?1:0
  if(want&&d.open<.08){
   let side=d.ry===0?(pos.z>d.z?1:-1):(pos.x<d.x?1:-1)
   d.dir=side
  }
  d.open+=(want-d.open)*(reduceMotion.matches?1:1-Math.exp(-10*dt))
  let ang=d.open*1.48*d.dir
  if(graphics.mode==='detail'&&Math.abs((d.shadowAngle??0)-ang)>.025){
   renderer.shadowMap.needsUpdate=true;d.shadowAngle=ang
  }
  d.left.rotation.y=ang;d.right.rotation.y=-ang
 }
 for(let i=0;i<blinks.length;i++)blinks[i].visible=!!blinks[i].userData.on&&Math.sin(time*(4+i%8)+4*i)>.1
 if(work?.active){
  const room=floorY>=FL2/2?3:pos.z>=wallZ?0:pos.x>=5.95?2:1
  work.tick(dt,time,room)
 }
 const showHand=hand.visible,showPhone=phoneHand.visible,showTrail=liveTrail.visible
 if(work?.active)hand.visible=phoneHand.visible=liveTrail.visible=false
 if(detailed())for(const h of rackHousings)h.spin(time,h.active&&!reduceMotion.matches)
 eachRack(unit=>unit.tick(time,graphics.fast))
 for(let [inst,simple,full] of fineDetails)inst.count=graphics.fast?simple:full
 // Keep all casters when regenerating the sun map and at the stairwell.
 if(pos.z<3.5&&(floorY===0||floorY===FL2)&&(graphics.fast||!renderer.shadowMap.needsUpdate)){
  for(const g of pcGroups)hideOtherFloor(g,g.position.y>=2)
  for(const h of rackHousings)hideOtherFloor(h.parent,!!h.upper)
  for(const g of [desk,srvDesk,lt4Group,prtGroups.PRT1,prtGroups.PRT2])hideOtherFloor(g,g.position.y>=2)
 }
 try{render(camera)}finally{
  for(const g of hiddenFloor)g.visible=true
  hiddenFloor.length=0
 }
 hand.visible=showHand;phoneHand.visible=showPhone;liveTrail.visible=showTrail
 const roomIdx=currentRoom()
 let subRoom=site2Mode&&floorY<2&&pos.z>5.85?9:floorY>=FL2/2?(schoolMode&&pos.x>=7.05?5:3):(site2Mode&&pos.z>=wallZ&&pos.x>=5.95?(pos.x<12.00?9:pos.x<18.35?6:pos.x<22.60?7:8):roomIdx)
 let aim=target()
 return {target:aim,yaw,pos,blocks,lab:roomIdx>0,room:roomIdx,subRoom,school:schoolMode,site2:site2Mode,floor:floorY>=FL2/2?2:1,ghostPos}
}
function available(st){
 if(st.id==='shipment')return shipment.visible
 let {id,pcIdx}=st
 if(pcIdx!==undefined)return pcGroups[pcIdx].visible
 if(id==='SRV')return srvDesk.visible
 if(id==='WR1')return wrGroup.visible
 if(accessPoints.includes(id))return apGroups[+id.slice(-1)-1].visible
 if(id==='PH1'||id==='PH2')return phoneGroups[id].visible
 if(id==='PRT1'||id==='PRT2')return prtGroups[id].visible
 if(id==='LT4')return lt4Group.visible
 if(id==='rack5')return site2Mode
 if(id==='bin5')return site2Mode
 if(id==='boxB')return site2Mode
 return true
}
function target(){
 const roomIdx=currentRoom()
 let f=Math.cos(pitch),dir={x:-Math.sin(yaw)*f,y:Math.sin(pitch),z:-Math.cos(yaw)*f}
 let q=!carryRef&&outlets.hit(camera.position,dir,roomIdx)||selectTarget(dynamicStations.length?stations.concat(dynamicStations):stations,camera.position,dir,roomIdx,available)
 if(!q)return null
 let p=new V(q.x,q.y,q.z).project(camera)
 if(p.z<=0||p.z>=1||Math.abs(p.x)>.97||Math.abs(p.y)>.97)return null
 let outlet
 if(q.id==='RISER_EM'||q.id==='RISER_FSZ'){
  const side=q.id==='RISER_EM',axis=side?'x':'z'
  for(const port of riserDefs[+side].ports){
   const [x,y,z]=anchors[port].jack,t=((side?x:z)-camera.position[axis])/dir[axis]
   const dx=camera.position.x+t*dir.x-x,dz=camera.position.z+t*dir.z-z
   if(t>0&&Math.hypot(dx,dz)<.08&&Math.abs(camera.position.y+t*dir.y-y)<.067){
    outlet=runKey(port);break
   }
  }
 }
 if(q.id.startsWith('ADMIN_')&&dir.z<-.1){
  const panel=adminWallDefs.find(a=>a.id===q.id)
  for(const id of panel.ports){
   const [x,y,z]=anchors['WA:'+id].jack,t=(z-camera.position.z)/dir.z
   if(t>0&&Math.abs(camera.position.x+t*dir.x-x)<.083&&Math.abs(camera.position.y+t*dir.y-y)<.077){
    outlet=wallForAdmin(id);break
   }
  }
 }
 return {name:q.name,id:q.id,power:q.power,strip:q.strip,outlet,x:(p.x+1)*50,y:(1-p.y)*50}
}
const lamp=light(scene,1.47,2.02,2.06,0xfffbf4,.8,2.5)
function wiring(s,rackId=1){
 activeHw=cabinet(rackId)
 activeHw.sync(s,rackId)
}
function closeup(rect,z,ax,ay,x,y,t,preview){
 let cur=activeHw||hw
 let focus=cur.view(rect,z,ax,ay,x,y)
 cur.tick(t);cur.ghost(...preview);cur.loose.visible=false
 floor.visible=false;let prevHand=hand.visible,prevTrail=liveTrail.visible,prevPhone=phoneHand.visible;hand.visible=false;liveTrail.visible=false;phoneHand.visible=false
 render(focus,true)
 cur.loose.visible=true;floor.visible=true;hand.visible=prevHand;liveTrail.visible=prevTrail;phoneHand.visible=prevPhone
 return cur.screen()
}
function jump(lab){
 smoothVx=smoothVz=bob=0
 if(lab==='school'){
  height=vertical=0;floorY=0;pos.set(9.8,1.57,-2.25);yaw=PI;pitch=-.09;return
 }
 if(lab==='siteB'){
  height=vertical=0;floorY=0;pos.set(20.15,1.57,2.35);yaw=0;pitch=-.05;return
 }
 let target=typeof lab==='number'?lab:(lab?1:0)
 height=vertical=0
 if(target===0){floorY=0;pos.set(.62,1.57,5.08);yaw=.043;pitch=-.131}
 else if(target===1){floorY=0;pos.set(0,1.57,-1.05);yaw=0;pitch=-.115}
 else if(target===2){floorY=0;pos.set(12,1.57,-1.35);yaw=0;pitch=-.115}
 else{floorY=FL2;pos.set(1.5,FL2+1.57,-.9);yaw=0;pitch=-.11}
}
let lastScene=''
const buildWall=wallScene({scene,camera,wallOutletDefs,adminWallDefs,mounts:[...apMountPoints,...riserDefs],mat,texture,noise,reduceMotion})
function status(s,owner){
 readyAt=s.market?.parcel?.ready||0
 buildWall.sync(s)
 updatePages(s,owner)
 // Reopening an unchanged terminal or menu needs no network or texture rebuild.
 const signature=JSON.stringify([s.live?.feed,s.live?.ports,s.live?.boot,s.live?.blocked,s.live?.storm,s.variant,s.drilling,s.wallRuns,s.sandbox,s.cables,s.devices,s.rackSlots,s.power,s.autoMDIX,s.walls,s.pc,s.clients,s.verified,s.server,s.server6,s.ties,s.wireless,s.wirelessPos,s.cabinet,s.phonePos,s.printers])
 if(signature===lastScene)return
 lastScene=signature
 if(graphics.mode==='detail'&&(site2Mode!==isSite2(s)||schoolMode!==isSchool(s)))renderer.shadowMap.needsUpdate=true
 site2Mode=isSite2(s)
 deviceRack.clear()
 for(let [n,ids] of Object.entries(s.rackSlots||{})){
  if(ids.length&&annexRacks.has(+n))cabinet(+n)
  for(const id of ids)deviceRack.set(id,+n)
 }
 eachRack((unit,n)=>{unit.sync(s,n);unit.hold(carryRef)})
 syncSandbox3D(s)
 stripFootprints=Object.entries(s.power?.strips||{}).map(([id,q])=>({id,...footprint('strip',q.x,q.z,q.ry)[0],y:q.y}))
 outlets.sync(s,stations)
 for(const [i,g] of pcGroups.entries())g.userData.running=powered(s,allClients[i])
 srvDesk.userData.running=powered(s,"SRV")
 for(const [id,m,color] of powerLeds)m.material=mat(!supplied(s,id)?0x172135:powered(s,id)?color:amberLed)
 for(const h of rackHousings){
  const slot=h.upper&&site2Mode?5:h.id
  h.active=s.rackSlots[slot]?.some(id=>supplied(s,id))
 }
 for(const b of blinks)b.userData.on=s.rackSlots[b.userData.rack]?.some(id=>powered(s,id))
 // Refresh live 2D Topology Whiteboard whenever cables, devices, IPs, or Wi-Fi change
 let topoKey=JSON.stringify([s.live?.ports,s.live?.boot,s.live?.blocked,s.live?.storm,s.variant,s.drilling,s.wallRuns,s.power,s.sandbox,s.walls,s.pc,s.cables,s.devices,s.rackSlots,s.pc.ip,s.clients,s.server?.ip,s.server?.services,s.wireless,s.cabinet,s.wirelessPos])
 const net=network(s)
 if(topoKey!==lastTopoKey){lastTopoKey=topoKey;drawTopology(topoCanvas,s,net);topoTex.needsUpdate=true}
 let srv=serverConf(s),sd=serverDiag(s,net)
 firstSync=false
 srvLed.material=mat(!powered(s,'SRV')?0x121d25:sd.link?mint:amberLed)
 for(let pid of ['PRT1','PRT2']){
  let pc=printerConf(s,pid),plink=!!effectivePeer(s,pid+':LAN')
  if(prtLeds[pid])prtLeds[pid].material=mat(!powered(s,pid)?0x121d25:plink?mint:amberLed)

 }
 const hosts6=six(s,net).hosts
 startingMonitors.clear()
 for(let m of monitors){
 let {id,lt,tex}=m
 if(s.live?.boot[id]&&supplied(s,id)){
  m.state=s;m.key='boot';startingMonitors.add(m);paintStartup(m,labNow())
  continue
 }
 delete m.state
 if(!powered(s,id)){
  if(m.key!=='off'){rect(tex.image.getContext('2d'),'#090e13',0,0,768,440);tex.needsUpdate=true;m.key='off'}
  continue
 }
 if(id==='SRV'){
  let key=JSON.stringify([srv.ip,sd.link,sd.gateway,srv.services.dhcp.enabled,srv.services.dns.enabled,srv.services.http.enabled])
  if(m.key===key)continue
  m.key=key
  let g=tex.image.getContext('2d')
  rect(g,'#f1f5f9',0,0,768,440)
  rect(g,'#1b3a6b',0,0,768,72)
  rect(g,'#c98a1d',0,72,768,6)
  txt(g,'#ffffff','MECHWART LABOR  ·  SZERVER',26,48,28,'monospace')
  txt(g,'#0f172a','SRV-01',30,164,72)
  txt(g,sd.link?'#15803d':'#b45309',sd.link?(sd.gateway?'ONLINE · ÁTJÁRÓ OK':'LINK UP · '+sd.peer):'NINCS KÁBEL',32,232,34,'monospace')
  txt(g,'#334155','IP: '+(srv.ip||'Nincs beállítva'),32,292,32,'monospace')
  let badges=[['DHCP',srv.services.dhcp.enabled],['DNS',srv.services.dns.enabled],['HTTP',srv.services.http.enabled]]
  m.info={name:'SRV-01',heading:'MECHWART  /  SZERVER',ok:sd.link,services:badges,
   line:sd.link?(sd.gateway?'ONLINE · ÁTJÁRÓ OK':'LINK UP · '+sd.peer):'NINCS KÁBEL',detail:srv.ip||'Nincs beállítva'}
  badges.forEach(([name,on],idx)=>{
   let bx=32+idx*236
   rect(g,on?'#15803d':'#cbd5e1',bx,336,210,64)
   txt(g,on?'#ffffff':'#475569',name+': '+(on?'BE':'KI'),bx+24,380,32,'monospace')
  })
  tex.needsUpdate=true;continue
 }
 let d=lt?null:diagnostics(s,id,net),target=lt?consoleDevice(s,id):client(s,id).ip
 let v6=!lt&&hosts6.find(h=>h.id===id)?.resolve
 let dispName=site2Mode&&id==='PC13'?'B-PC1':site2Mode&&id==='PC14'?'B-PC2':names[id]
 let key=JSON.stringify([dispName,target,d,v6,s.verified[id]])
 if(m.key===key)continue
 m.key=key
 let g=tex.image.getContext('2d')
 rect(g,'#f4f7fb',0,0,768,440)
 rect(g,'#1b3a6b',0,0,768,68)
 rect(g,'#c98a1d',0,68,768,6)
 txt(g,'#ffffff',(site2Mode&&['PC13','PC14','LT4'].includes(id)?'BURGUNDIA  ·  ':'MECHWART LABOR  ·  ')+(lt?'KONZOL':'MUNKAÁLLOMÁS'),24,45,27,'monospace')
 txt(g,'#0f172a',dispName,30,170,74)
 let ok=lt?target:(d.online||d.localDns||v6)
 let col=ok?'#15803d':'#b45309'
 const line=lt?(target?'COM1  →  '+target:'NINCS KONZOLKÁBEL'):ok?(v6?(d.online?'IPv4 + IPv6  ·  ONLINE':'IPv6  ·  ONLINE'):d.online?'INTERNET  ·  ONLINE':'HELYI HÁLÓZAT  ·  OK'):d.link?'LAN  ·  KORLÁTOZOTT':'KÁBEL KIHÚZVA'
 const detail=lt?'9600 baud   8N1   COM1':(target||'0.0.0.0')
 m.info={name:dispName,heading:(site2Mode&&['PC13','PC14','LT4'].includes(id)?'BURGUNDIA':'MECHWART')+'  /  '+(lt?'KONZOL':'MUNKAÁLLOMÁS'),line,detail,lt,ok}
 txt(g,col,line,31,250,36,'monospace')
 txt(g,'#334155',detail,32,316,32,'monospace')
 rect(g,'#e2e8f0',32,368,700,20)
 rect(g,col,32,368,ok?700:120,20)
 tex.needsUpdate=true
 }
}
graphics.init(()=>detailScene({scene,renderer,texture,tile,floorTile,city,woodFloor,ao,key,lampTop,monitors,glassMat,deskTop,doors,pcGroups,chairs,rackHousings,wrGroup,wrShelf:cabShelf.WR1,notebooks,prtGroups,srvDesk,schoolGroup,reduceMotion}));resize()
return {position,pose,traceWire,buildWall,graphics,outlets,placementPoint:()=>ghostPos,placementError:()=>placementError,restore,target,peerView,peerMoving,leap,anchor,update,look,status,wiring,closeup,ghost:(...a)=>(activeHw||hw).ghost(...a),jump,setCarry,setCarryPhone,setPlaceGhost}
}
