import {assembly,bolt,ear,cartridge,channel,socketModel} from './rackParts.js'
import {switchPlate,routerPlate,blankPlate,patchPlate,ductPlate} from './faceplate.js'
import {CableTube} from './cablepath.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {supplied,powered,state,types,wire,wallMeta} from './physical.js'
import {rackSlots,linkReady} from './sim.js'
const V=T.Vector3,pi=Math.PI,S=.000424
export function hardware(host,texture,noise,bloom,isDetailed=()=>false){
const root=new T.Group()
host.add(root);root.position.set(0,1.53,.575);root.scale.setScalar(S)
let base=new T.Group(),overview=new T.Group(),dynamic=new T.Group(),preview=new T.Group(),loose=new T.Group()
root.add(base,overview,dynamic,preview,loose)
for(const group of root.children)group.userData.rackParts=true
overview.visible=false
const trim=assembly(base)
let detailed=false,lastState,lastRack,carried
let indicators=[],sockets={},cache=new Map(),lights=[],leds,lastBuild='',signature='',ghostKey='',curRackH=1370
const std=(color,metalness=.17,roughness=.38)=>new T.MeshStandardMaterial({color,metalness,roughness})
function mat(c){if(c.isMaterial)return c
 if(!cache.has(c))cache.set(c,c.startsWith('!')?new T.MeshBasicMaterial({color:'#'+c.slice(1)}):std(c))
 return cache.get(c)}
let brushed=std('#9faab5',.51,.3),rim=std('#c6d0d5',.42,.27),dark=std('#121824'),rubber=std('#0b1017',.1,.65),gold=std('#eaa74c',.41,.3)
function mesh(p,geometry,m,x,y,z,rx=0,ry=0,rz=0){
 let o=new T.Mesh(geometry,mat(m));o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o
}
function box(p,x,y,z,w,h,d,m,r=0){return mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)}
function circle(p,x,y,z,r,depth,m,r2=r){return mesh(p,new T.CylinderGeometry(r,r2,depth,24),m,x,y,z,pi/2)}
function panelTexture(w,h,draw){
 let tex=texture(w*2,h*2,g=>{g.scale(2,2);draw(g);noise(g,w*2,h*2,detailed?10:15)})
 if(detailed){
  tex.anisotropy=8
  const m=new T.MeshStandardMaterial({map:tex,metalness:.32,roughness:.36,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.36})
  // Fine brushing catches light differently as the rack camera pivots.
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float grain=fract(43758.*sin(floor(vMapUv.y*420.)*.714))-.5;
    roughnessFactor+=grain*.09;
   `)
  }
  return m
 }
 return new T.MeshStandardMaterial({map:tex,metalness:.18,roughness:.43,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.13})
}
function face(p,x,y,z,w,h,m){return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)}
function release(p){
 p.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.machined)return;if(o.isSprite){o.material.dispose()}if(o.isMesh){o.geometry.dispose()
 if(o.material.map&&o.material.map!==bloom){o.material.map.dispose();o.material.dispose()}}})
 p.clear()
}
function batch(p){
 let lists=new Map()
 for(let o of p.children){
 if(!o.isMesh)continue
 let m=o.material
 if(!lists.has(m))lists.set(m,[])
 o.updateMatrix()
 let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
 geo.applyMatrix4(o.matrix);lists.get(m).push(geo)
 }
 for(let o of p.children.slice())if(o.isMesh){p.remove(o);o.geometry.dispose()}
 for(let [m,gs] of lists){mesh(p,mergeGeometries(gs),m,0,0,0);for(let g of gs)g.dispose()}
}
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function text(g,x,y,str,size=25,c='#ecf3f6',align='center',family='Arial'){
 g.fillStyle=c;g.textAlign=align;g.font='bold '+size+'px '+family;g.fillText(str,x,y)
}
function paint(g,w,h,top,mid,bot){
 let v=g.createLinearGradient(0,0,0,h)
 for(let [t,c] of [[0,'#0a0f17'],[.02,top],[.21,mid],[.83,bot],[.98,bot],[1,'#070d14']])v.addColorStop(t,c)
 rect(g,v,0,0,w,h)
 for(let y=3;y<h;y+=2)rect(g,'#d7e8f906',0,y,w,1)
 rect(g,'#ffffff45',0,4,w,2);rect(g,'#0000006e',0,h-6,w,4)
}
function vents(g,x,y,w,h){
 for(let j=0;j<h-10;j+=12)for(let i=0;i<w-11;i+=13){
 let a=x+i+(j%24?6:0)
 rect(g,'#c7e1fb35',a,y+j+2,9,9);rect(g,'#090f16',a,y+j,9,9)
 }}
function decal(g,x,y,id,role,pc=false){
 rect(g,'#00000048',x+2,y+4,149,62);rect(g,pc?'#b8c6cf':'#f9b743',x,y,149,62)
 text(g,x+75,y+46,id,id.length<5?47:38,'#09111b')
 text(g,x+74,y+95,role,21,'#c5d3df')
}
function logo(g,x,y){
 for(let i=0;i<9;i++){let h=[9,16,27,17,8,17,27,16,9][i];rect(g,'#c7e1ec',x+i*10,y-h/2,5,h)}
 text(g,x+42,y+41,'CISCO',26,'#dfeef2')
}
function screw(x,y){
 if(detailed){trim.place(bolt,x,y,9,1,0,Math.sin(x*y));return}
 circle(base,x,y,9,13,9,black);circle(base,x,y,15,10,5,brushed)
 let a=Math.sin(x*y)
 for(let i=0;i<2;i++)box(base,x,y,18,14,2.4,1.6,dark).rotation.z=a+i*pi/2
}
const black='#090e15'
function port(id,x,y,consolePort=false,wanSerial=false){
 const p=sockets[id]={id,x,y,lamp:lights.length,consolePort,wanSerial}
 lights.push([x-23,y+23],[x+23,y+23])
 if(detailed){trim.place(socketModel(p),x,y,0);return}
 let edge=consolePort?'#25afc3':wanSerial?'#dc2626':brushed
 box(base,x,y,5,70,55,9,rubber)
 box(base,x,y,11,66,51,13,edge)
 box(base,x,y,18,55,40,4,black)
 box(base,x,y-20,20,23,10,3,black)
 for(let i=0;i<8;i++)box(base,x-19+i*5.45,y+10,20.5,2.6,14,1.4,gold)
 for(let n of [-1,1]){
 box(base,x+31*n,y,21,3,46,6,rim)
 box(base,x+25*n,y-14,21,5,10,4,dark)
 }
 box(base,x,y+23,21,64,3,6,rim)
 box(base,x-23,y+23,24,16,7,3,black)
 box(base,x+23,y+23,24,16,7,3,black)
}
// A rack has dozens of ports. Draw all its LEDs together and only upload
// instance colours when a link or activity light actually changes.
function buildLights(){
 trim.commit()
 leds=new T.InstancedMesh(new T.BoxGeometry(13,4.7,2),mat('!ffffff'),lights.length)
 let transform=new T.Matrix4()
 for(let [i,[x,y]] of lights.entries()){
  leds.setMatrixAt(i,transform.makeTranslation(x,y,26))
  leds.setColorAt(i,mat('#172a27').color)
 }
 base.add(leds)
 // In the room view a port is only a few pixels wide. Keep the labels,
 // LEDs and cables, but skip individual pins and screw threads.
 release(overview);overview.visible=false
 if(detailed)return
 box(overview,0,0,-94,1610,curRackH,161,rubber)
 for(let p of Object.values(sockets))box(overview,p.x,p.y,10,64,46,16,black)
 batch(overview)
}
function setLight(index,colour){
 leds.setColorAt(index,mat(colour).color)
 leds.instanceColor.needsUpdate=true
}
function device(y,w,h,m,x=0){
 box(base,x,y,-50,w,h,100,dark,8)
 face(base,x,y,3.5,w-6,h-6,m)
 if(detailed){
  for(const s of [-1,1]){
   if(h>=230)trim.place(ear,x+s*771,y,0)
   box(base,x,y+s*(h/2-3),4,w-98,4,5,s===1?brushed:rubber)
  }
 }
 for(let j of [-1,1])for(let i of [-1,1])screw(x+j*(w/2-24),y+i*(h/2-30))
}
function lightbar(id,x,y,color){
 box(base,x,y,10,28,12,11,black)
 indicators.push({id,color:'!'+color,index:lights.length})
 lights.push([x,y])
}
function buildSwitch(id,y){
 device(y,1594,234,panelTexture(1590,230,g=>{
  if(detailed)return switchPlate(g,id)
  paint(g,1590,230,'#697d91','#3a4b60','#1e2b3c')
  decal(g,50,67,id,'SWITCH')
  text(g,268,58,'CON',22,'#60edfb')
  text(g,874,28,'FAST ETHERNET     0 / 1 – 24',18,'#c0d0de')
  for(let j=0;j<12;j++){
   let x=370+78*j+Math.floor(j/4)*16
   if(j%4===0)rect(g,'#060d18b0',x-37,62,307,125)
   text(g,x,57,''+(j*2+1),23);text(g,x,212,''+(j*2+2),23)
  }
  rect(g,'#a8bdce',1340,25,3,178)
  text(g,1397,74,'Gi0/1',24);text(g,1492,74,'Gi0/2',24)
  text(g,1445,191,'UPLINK',19,'#b3d2e7')
 }))
 if(detailed)for(let k=0;k<3;k++)trim.place(channel,-308+328*k,y-9,0)
 port(id+':CON',-527,y-9,true)
 for(let j=0;j<24;j++)port(id+':Fa0/'+(j+1),370+78*Math.floor(j/2)+Math.floor(j/8)*16-795,y+(j%2?-40:22))
 port(id+':Gi0/1',602,y-9);port(id+':Gi0/2',697,y-9)
 lightbar(id,-669,y+77,'22c55e')
}
function buildBlank(y,caption,rackId){
 device(y,1594,234,panelTexture(1590,230,g=>{
  if(detailed)return blankPlate(g,rackId)
  paint(g,1590,230,'#455366','#1b2b39','#101923')
  for(let x=84;x<1580;x+=300)vents(g,x,34,214,177)
  rect(g,'#0e1821',540,66,510,102);rect(g,'#72899e',552,72,486,3)
  text(g,795,133,caption,28,'#98aebe')
 }))
}
function buildRouter(id,y,hasG2=false){
 if(detailed){
  trim.place(cartridge,-118,y,0)
  for(const s of [-1,1])for(const t of [-1,1])trim.place(bolt,-118+s*119,y+t*82,6,.55,0,s*.4)
 }
 device(y,1594,234,panelTexture(1590,230,g=>{
  if(detailed)return routerPlate(g,id,hasG2)
  paint(g,1590,230,'#69899c','#385968','#203846')
  decal(g,54,67,id,'ROUTER')
  logo(g,261,88);vents(g,386,32,148,174)
  rect(g,'#17202b',552,24,250,186);rect(g,'#ef4444',552,24,250,4)
  text(g,618,56,'Se0/0/0',20,'#fca5a5');text(g,736,56,'Se0/0/1',20,'#fca5a5')
  text(g,677,202,'SERIAL WAN (HWIC-2T)',15,'#fca5a5')
  let cx=878
  text(g,cx,55,'CON',24,'#65f2fc')
  rect(g,'#76c9d7',954,27,3,168)
  text(g,1035,55,'Gi0/0',24);text(g,1155,55,'Gi0/1',24)
  if(hasG2)text(g,1275,55,'Gi0/2',24)
  rect(g,'#91bdce',1390,27,3,168)
  text(g,hasG2?1155:1095,204,'GIGABIT ETHERNET',18)
  text(g,1460,119,'SYS',21);text(g,1460,167,'PWR',21)
 }))
 port(id+':Se0/0/0',618-795,y-2,false,true)
 port(id+':Se0/0/1',736-795,y-2,false,true)
 port(id+':CON',878-795,y-2,true)
 port(id+':Gi0/0',1035-795,y-2)
 port(id+':Gi0/1',1155-795,y-2)
 if(hasG2)port(id+':Gi0/2',1275-795,y-2)
 lightbar(id,666,y+62,'22c55e');lightbar(id,666,y+25,'38bdf8')
}
function buildWR1(y){
 const id='WR1'
 device(y,1594,234,panelTexture(1590,230,g=>{
  paint(g,1590,230,'#52657a','#2d3d4f','#192532')
  decal(g,50,67,'WR1','WIRELESS')
  text(g,315,55,'WAN',22,'#fde68a');text(g,425,55,'LAN1',21);text(g,525,55,'LAN2',21);text(g,625,55,'LAN3',21);text(g,725,55,'LAN4',21)
  rect(g,'#94a3b8',810,25,3,178)
  text(g,1190,126,'WIRELESS ROUTER · 2.4 / 5 GHz',24,'#cbd5e1')
 }))
 port('WR1:WAN',315-795,y-2);port('WR1:LAN1',425-795,y-2);port('WR1:LAN2',525-795,y-2);port('WR1:LAN3',625-795,y-2);port('WR1:LAN4',725-795,y-2)
 lightbar(id,-669,y+77,'22c55e')
}
function build(s,rackId=1){
 release(base);hold(null);sockets={};lights=[];indicators=[]
 let list=rackSlots(s)[rackId]||[]
 let n=list.length
 // Dynamic rack vertical layout: non-overlapping spacing for up to 5 routers/switches + bottom panel
 let ys=n<=3?[457,161,-134]:n===4?[502,258,14,-230]:[565,323,81,-161,-403]
 let botY=n<=3?-437:n===4?-478:-606
 let botH=n<=4?244:152
 let rackH=n<=4?1370:1400
 curRackH=rackH
 box(base,0,0,-94,1610,rackH,161,rubber)
 if(n<=3){
  for(let y of [605,309,14,-281,-593]){
   box(base,0,y,-7,1598,52,59,dark,6)
   face(base,0,y,26,1590,48,panelTexture(1590,48,g=>{
    if(detailed)return ductPlate(g)
    paint(g,1590,48,'#384a5c','#23303e','#121b27')
    for(let x=22;x<1580;x+=39){rect(g,'#ffffff1c',x,12,25,29);rect(g,'#05080f',x,10,25,29)}
   }))
  }
 }
 // Mount every router / switch / WR1 in this rack cabinet!
 for(let i=0;i<Math.max(3,n);i++){
  let id=list[i],y=ys[i]
  if(y===undefined)continue
  if(!id)buildBlank(y,'RACK '+String(rackId).padStart(2,'0')+'  /  SZABAD HELY (+ ROUTER / SWITCH)',rackId)
  else if(id==='WR1')buildWR1(y)
  else if(id.startsWith('R'))buildRouter(id,y,!!s.devices[id]?.ports['Gi0/2'])
  else buildSwitch(id,y)
 }
 if(detailed&&rackId<=2){
  const upper=rackId===2,room=upper?'E':'F'
  const ports=(upper?[185,375,565,755]:[150,335,520,705]).map((x,i)=>{
   const key=room+(i+1)
   return {id:'WP:'+key,x,label:wallMeta[key].code}
  })
  if(!upper)ports.push({id:'ISP:LAN',x:965,label:'ISP',isp:true})
  for(const [i,x] of (upper?[1115,1375]:[1235,1455]).entries()){
   ports.push({id:'WAN:'+(upper?'B':'A')+(i+1),x,label:'WAN-S'+(i+1),serial:true})
  }
  device(botY,1594,botH,panelTexture(1590,botH-4,c=>patchPlate(c,rackId,botH-4,ports)))
  for(const p of ports)port(p.id,p.x-795,botY+2,false,p.serial)
  batch(base);return
 }
 if(rackId>2){batch(base);return}
 if(rackId===2){
  // RACK 02 (EMELET / BURGUNDIA): Wall Outlets (E1..E4) + WAN Serial Leased Line (WAN-S1/S2 ↔ Mechwart)
  device(botY,1594,botH,panelTexture(1590,botH-4,g=>{
   paint(g,1590,botH-4,'#5c6e80','#2e3c4c','#17212d')
   text(g,470,40,'EMELET / BURGUNDIA · FALI ALJZATOK',20,'#e2e8f0')
   for(let [i,x] of [185,375,565,755].entries())text(g,x,botH-24,wallMeta['E'+(i+1)].code,23,'#f8fafc')
   rect(g,'#95aabe',905,20,3,botH-44)
   text(g,1245,40,'WAN SERIAL BÉRELT VONAL (↔ MECHWART)',18,'#fca5a5')
   text(g,1115,botH-24,'WAN-S1',22,'#fecaca');text(g,1375,botH-24,'WAN-S2',22,'#fecaca')
  }))
  for(let [i,x] of [185,375,565,755].entries())port('WP:E'+(i+1),x-795,botY+2)
  port('WAN:B1',1115-795,botY+2,false,true)
  port('WAN:B2',1375-795,botY+2,false,true)
  batch(base);return
 }
 // RACK 01 (FÖLDSZINT / MECHWART): Wall Outlets (F1..F4) + ISP (WAN) + WAN Serial Leased Line (WAN-S1/S2 ↔ Burgundia)
 device(botY,1594,botH,panelTexture(1590,botH-4,g=>{
  paint(g,1590,botH-4,'#5c6e80','#2e3c4c','#17212d')
  text(g,445,40,'MECHWART · FALI CSATLAKOZÓK',20,'#e2e8f0')
  for(let [i,x] of [150,335,520,705].entries())text(g,x,botH-24,wallMeta['F'+(i+1)].code,23,'#f8fafc')
  rect(g,'#95aabe',825,20,3,botH-44)
  text(g,965,40,'ISP (WAN)',19,'#f1f6fc')
  text(g,965,botH-24,'ISP',24,'#f1f6fc')
  rect(g,'#95aabe',1105,20,3,botH-44)
  text(g,1345,40,'WAN SERIAL (↔ BURGUNDIA)',18,'#fca5a5')
  text(g,1235,botH-24,'WAN-S1',22,'#fecaca');text(g,1455,botH-24,'WAN-S2',22,'#fecaca')
 }))
 for(let [i,x] of [150,335,520,705].entries())port('WP:F'+(i+1),x-795,botY+2)
 port('ISP:LAN',965-795,botY+2)
 port('WAN:A1',1235-795,botY+2,false,true)
 port('WAN:A2',1455-795,botY+2,false,true)
 batch(base)
}
const cables={lan:std('#136af3',.08,.32),cross:std('#ff9315',.05,.32),con:std('#20d4cd',.09,.29),ser:std('#dc2626',.08,.32)}
function boot(group,x,y,z,type){
 const c=cables[type]
 if(detailed&&type==='ser'){
  box(group,x,y,z+22,72,37,42,brushed,3)
  box(group,x,y,z+51,76,38,53,c,5)
  for(const s of [-1,1]){
   circle(group,x+42*s,y,z+34,6,54,brushed)
   circle(group,x+42*s,y,z+68,9,31,dark)
   for(let i=0;i<5;i++)circle(group,x+42*s,y,z+58+i*5,10,2,rim)
  }
  circle(group,x,y,z+88,13,31,c,19)
  return
 }
 if(detailed){
  // Plug shoulder, latch and ribbed strain relief.
  box(group,x,y,z+21,49,32,34,'#c3d4dc',2)
  for(const s of [-1,1])box(group,x+23*s,y,z+19,3,28,21,brushed)
  box(group,x,y-18,z+29,14,4,43,rim,.8).rotation.x=.15
  box(group,x,y-17,z+50,21,6,30,c,2)
  box(group,x,y,z+48,47,35,39,c,4)
  for(let i=0;i<5;i++)circle(group,x,y,z+68+i*8,18-i*1.35,5,c)
  circle(group,x,y,z+83,11,38,c,16)
  return
 }
 box(group,x,y,z+22,47,34,41,'#8a9ba8',3)
 for(let j=0;j<8;j++)box(group,x-16+j*4.6,y+17,z+15,2,2,30,gold)
 box(group,x,y,z+49,46,37,42,c,6)
 box(group,x,y+18,z+58,22,6,36,c,2)
 circle(group,x,y,z+85,13,36,c,20)
 for(let j=0;j<4;j++)circle(group,x,y,z+73+8*j,20-1.6*j,4,c)
 box(group,x,y-15,z+21,13,5,44,'#c3d6e0').rotation.x=.17
}
const contact=new T.MeshBasicMaterial({color:0x01050c,opacity:.4,transparent:true,depthWrite:false})
function cable(group,a,b,type,n,ghost=false){
 let c=cables[type],start=new V(a.x,a.y,116),end=new V(b.x,b.y,116)
 let wide=Math.abs(a.x-b.x),depth=161+(n%5)*23
 let drop=82+wide*.12+19*(n%3),mid=(a.x+b.x)/2
 let x1=a.x*.87+mid*.13,x2=b.x*.87+mid*.13
 let low=Math.min(a.y,b.y)-drop
 let pts=[start,new V(a.x,a.y-7,depth-20),new V(x1,a.y-68,depth+21),new V(mid+(wide<145?115:0),low,depth+38),new V(x2,b.y-68,depth+21),new V(b.x,b.y-7,depth-20),end]
 if(Math.abs(a.y-b.y)>130){
 const [top,bot]=a.y>b.y?[a,b]:[b,a]
 let side=top.x<bot.x?1:-1
 let lift=new V(top.x+side*Math.min(140,wide*.16+34),top.y-140,depth+27)
 let dip=new V(bot.x-side*(wide*.28+76),bot.y-drop*.63,depth+26)
 pts=[new V(top.x,top.y,116),new V(top.x,top.y-8,depth-15),lift,new V(mid,(top.y+bot.y)*.5-48,depth+55),dip,new V(bot.x,bot.y-55,depth+17),new V(bot.x,bot.y-6,depth-14),new V(bot.x,bot.y,116)]
 // Once both ends are seated, take longer patch leads across the
 // nearest horizontal duct and down the side of the cabinet. Keep the
 // pointer preview direct and preserve the plug positions at both ends.
 if(detailed&&!ghost&&top.y-bot.y>430){
  const dir=mid>=0?1:-1,rail=dir*(833+(n%3)*26)
  const z=154+Math.floor(n/3)%4*24
  const exit=top.y-(curRackH>1370?109:137)
  const entry=bot.y+(curRackH>1370?82:125)
  const tx=top.x+dir*Math.min(106,Math.abs(rail-top.x)*.31)
  const bx=bot.x+dir*Math.min(97,Math.abs(rail-bot.x)*.32)
  pts=[new V(top.x,top.y,116),new V(top.x,top.y-9,171),new V(tx,exit+17,205),
   new V((rail+tx)/2,exit-4,z+15),new V(rail-dir*56,exit,z),new V(rail,exit-57,z),
   new V(rail,entry+55,z),new V(rail-dir*58,entry,z),new V((rail+bx)/2,entry-8,z+22),
   new V(bx,entry-12,204),new V(bot.x,bot.y+10,170),new V(bot.x,bot.y,116)]
 }
 }
 if(ghost){
  // Only the path and the two transforms change during a drag.
  if(group.userData.type!==type){
   release(group)
   group.userData.type=type
   const cord=mesh(group,new CableTube(64),c,0,0,0);cord.frustumCulled=false
   for(let i=0;i<2;i++){
    const plug=new T.Group();group.add(plug);boot(plug,0,0,16,type);batch(plug)
   }
  }
  const [cord,first,last]=group.children
  cord.geometry.shape(pts,10.8,null)
  first.position.set(a.x,a.y,0);last.position.set(b.x,b.y,0)
  return
 }
 let path=new T.CatmullRomCurve3(pts)
 mesh(group,new T.TubeGeometry(path,detailed?112:78,10.8,16,false),c,0,0,0)
 {
 let shadePath=new T.CatmullRomCurve3(pts.map(t=>new V(t.x+10,t.y-23,34)))
 mesh(group,new T.TubeGeometry(shadePath,52,14,6,false),contact,0,0,0)
 }
 boot(group,a.x,a.y,16,type);boot(group,b.x,b.y,16,type)
}
// The preview, plug boot and room cable must meet at the same duct opening.
function duct(p){
 const side=p.x<0?-1:1,lane=p.lane||0
 return {x:side*(775-(lane%6)*66),z:95+Math.floor(lane/6)*68}
}
function outlet(id){
 let p=sockets[id]
 if(!p)return null
 const {x,z}=duct(p)
 let at=(x,y,z)=>root.localToWorld(new V(x,y,z)).toArray()
 const jack=at(x,-665,z),mid=at(x,-2110,z+85)
 return {jack,mid,drop:[mid[0],root.parent.getWorldPosition(new V()).y,mid[2]]}
}
let heldKey=''
function hold(c){
 carried=c
 let key=c?.from&&sockets[c.from]?c.from+'|'+c.type+'|'+sockets[c.from].lane:''
 if(key===heldKey)return
 heldKey=key;release(loose)
 if(key){directCable(loose,sockets[c.from],c.type,0);batch(loose)}
}
function directCable(group,p,type,n){
 // Direct cable entering from the room/floor via the rack side duct straight into the switch/router port!
 let c=cables[type],side=p.x<0?-1:1,{x:ductX,z}=duct(p),depth=Math.max(z+25,155+(n%4)*18)
 let pts=[new V(p.x,p.y,116),new V(p.x,p.y-10,depth),new V(p.x+side*120,p.y-75,depth+20),new V(ductX,Math.max(-638,p.y-150),depth-10),new V(ductX,-665,z)]
 mesh(group,new T.TubeGeometry(new T.CatmullRomCurve3(pts),56,10.8,12,false),c,0,0,0)
 boot(group,p.x,p.y,16,type)
}
function sync(s,rackId=1){
 lastState=s;lastRack=rackId
 const previous=carried
 detailed=isDetailed()
 contact.opacity=detailed ? .13 : .4
 // An expansion elsewhere should not re-create this cabinet's textures.
 const slots=rackSlots(s)[rackId]||[]
 const bKey=[detailed,rackId,...slots.map(id=>id+(s.devices[id]?.ports?.['Gi0/2']?'+':''))].join('|')
 const rebuild=lastBuild!==bKey
 if(rebuild){
  lastBuild=bKey;build(s,rackId);buildLights();signature=''
  preview.visible=false;ghostKey='';delete preview.userData.type
 }
 for(const lamp of indicators)setLight(lamp.index,!supplied(s,lamp.id)?'#172a27':powered(s,lamp.id)?lamp.color:'!ffb627')
 let str=rackId+'|'+s.cables.filter(w=>sockets[w.a]||sockets[w.b]).map(w=>[w.a,w.b,w.type].join('/')).join('|')
 if(str!==signature){
 signature=str;release(dynamic)
 const used=[new Set(),new Set()]
 const outgoing=new Set()
 for(let {a,b} of s.cables)if(!!sockets[a]!==!!sockets[b])outgoing.add(sockets[a]||sockets[b])
 // Keep other leads still when one cable is moved or unplugged.
 for(let p of outgoing)if(p.hasLane)used[+(p.x>=0)].add(p.lane)
 for(let p of Object.values(sockets)){
  const lanes=used[+(p.x>=0)]
  if(outgoing.has(p)&&p.hasLane)continue
  p.hasLane=outgoing.has(p)
  let i=0
  while(lanes.has(i))i++
  p.lane=i
  if(p.hasLane)lanes.add(i)
 }
 for(let p of Object.values(sockets))if(!p.hasLane){
  const lanes=used[+(p.x>=0)]
  while(lanes.has(p.lane))p.lane++
 }
 s.cables.forEach(({a,b,type},i)=>{
  if(sockets[a]&&sockets[b])cable(dynamic,sockets[a],sockets[b],type,i)
  else if(sockets[a])directCable(dynamic,sockets[a],type,i)
  else if(sockets[b])directCable(dynamic,sockets[b],type,i)
 })
 batch(dynamic)
 }
 if(rebuild&&previous)hold(previous)
 for(let p of Object.values(sockets)){
  if(p.id.startsWith('WAN:')){
   let k=p.id.slice(4),otherWan='WAN:'+(k.startsWith('A')?'B'+k.slice(1):'A'+k.slice(1))
   let wHere=wire(s,p.id),wThere=wire(s,otherWan),bothUp=!!(wHere&&wThere&&linkReady(s,p.id))
   setLight(p.lamp,bothUp?'!56ff84':(wHere||wThere)?'!ff9900':'#172a27')
   p.on=bothUp
   continue
  }
  if(p.id.startsWith('WP:')){
   let k=p.id.slice(3),wRoom=wire(s,'WO:'+k),wRack=wire(s,p.id),bothUp=!!(wRoom&&wRack&&linkReady(s,p.id))
   setLight(p.lamp,bothUp?'!56ff84':(wRoom||wRack)?'!ff9900':'#172a27')
   p.on=bothUp
   continue
  }
  let q=state(s,wire(s,p.id))
  if(q==='UP'&&!linkReady(s,p.id))q='WAIT'
  p.storm=s.live?.storm.some(node=>node.startsWith(p.id.split(':')[0]+'@'))
  setLight(p.lamp,s.live?.err[p.id]?'!ff2626':q==='DOWN'?'#172a27':q==='COM'?'!3eefff':q==='UP'?'!56ff84':q==='EMPTY'||q==='POWER'?'#172a27':'!ff8000')
  p.on=q==='UP'
 }
}
function tick(time,simple=false){
 if(lastState&&isDetailed()!==detailed)sync(lastState,lastRack)
 if(overview.visible!==simple){
  overview.visible=simple
  for(let m of base.children)m.visible=!simple||m===leds||!!m.material.map
 }
 for(let p of Object.values(sockets)){
  let lit=p.on&&Math.sin(1+p.lamp/2+time*(p.storm?57:11))>.24
  if(p.lit===lit)continue
  p.lit=lit;setLight(p.lamp+1,lit?'!f0fd70':'#172a27')
 }
}
let focus=new T.PerspectiveCamera(26,1,.08,30),plane=new T.Plane(),normal=new V(),origin=new V()
function view(rect,zoom,ax,ay,panX,panY){
 root.updateWorldMatrix(true,false)
 let w=innerWidth,h=innerHeight
 let unit=Math.max(1820/rect.width,(curRackH>1370?1420:1325)/rect.height)/zoom
 let dist=3400
 focus.aspect=w/h
 focus.fov=360/pi*Math.atan(unit*h/(2*dist))
 focus.setViewOffset(w,h,(w-rect.width)/2-rect.left,(h-rect.height)/2-rect.top,w,h)
 let tgt=new V(panX,panY,10)
 focus.position.copy(root.localToWorld(new V(panX+dist*Math.sin(ax)*Math.cos(ay),panY+dist*Math.sin(ay),10+dist*Math.cos(ax)*Math.cos(ay))))
 focus.lookAt(root.localToWorld(tgt));focus.updateMatrixWorld()
 normal.set(0,0,1).transformDirection(root.matrixWorld);origin.set(0,0,23);root.localToWorld(origin);plane.setFromNormalAndCoplanarPoint(normal,origin)
 return focus
}
function screen(){
 return Object.values(sockets).map(({id,x,y})=>{
 let project=(x,y)=>root.localToWorld(new V(x,y,23)).project(focus)
 let p=project(x,y),q=project(x+72,y+58)
 return {id,x:(1+p.x)*innerWidth/2,y:(1-p.y)*innerHeight/2,w:Math.abs(q.x-p.x)*innerWidth/2,h:Math.abs(q.y-p.y)*innerHeight/2}
 })
}
function ghost(id,type,x,y,to){
 let key=id?[id,type,x,y,to,focus.fov,focus.position.toArray(),innerWidth,innerHeight].join(','):''
 if(key===ghostKey)return
 ghostKey=key;preview.visible=!!id
 if(!id)return
 let ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2/innerWidth-1,1-y*2/innerHeight),focus)
 let hit=ray.ray.intersectPlane(plane,new V());if(!hit)return
 let p=root.worldToLocal(hit)
 let start=sockets[id]||{x:0,y:-650}
 let target=sockets[to]||{x:T.MathUtils.clamp(p.x,-855,855),y:T.MathUtils.clamp(p.y,-660,660)}
 if(!sockets[to]&&Math.hypot(start.x-target.x,start.y-target.y)<66)target={x:target.x+90,y:target.y-145}
 cable(preview,start,target,type,2,true)
}
return {sync,tick,screen,view,ghost,root,hold,loose,outlet}
}
