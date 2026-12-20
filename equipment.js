// Fine fittings share meshes and textures, including the keyboard legends.
// Dimensions in metres, local to each movable device.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {component,jack} from './rackParts.js'

const pi=Math.PI,flat=-pi/2,ink=0x0d131b,frame=0x263039,satin=0x74808b,silver=0xb6c1ca
const finish=new T.MeshStandardMaterial({vertexColors:true,metalness:.31,roughness:.39})
const plane=new T.PlaneGeometry()
function part(parent,fn,x=0,y=0,z=0){
 const o=new T.Mesh(component(fn),finish)
 o.position.set(x,y,z);parent.add(o);return o
}
function panel(g,map,x,y,z,w,h,rx=0,ry=0){
 const o=new T.Mesh(plane,map)
 o.scale.set(w,h,1);o.position.set(x,y,z);o.rotation.set(rx,ry,0,'YXZ')
 g.add(o);return o
}
function coat(map){
 map.anisotropy=6
 return new T.MeshStandardMaterial({map,metalness:.14,roughness:.48,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13})
}
function fill(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function text(c,s,x,y,n,color='#e7edf3',font='Arial'){
 c.font='600 '+n+'px '+font;c.fillStyle=color;c.fillText(s,x,y)
}
function grad(c,x,y,w,h,colors){
 const v=c.createLinearGradient(x,y,x+w,y+h)
 colors.forEach((s,i)=>v.addColorStop(i/(colors.length-1),s));fill(c,v,x,y,w,h)
}
function grille(c,w,h){
 grad(c,0,0,w,h,['#75818b','#35414b','#66707a'])
 c.beginPath()
 for(let j=0;j<h/10+1;j++)for(let i=0;i<w/11;i++){
  const x=i*11+5.5*(j%2),y=j*10
  c.moveTo(x+4,y);c.arc(x,y,4.25,0,pi*2)
 }
 c.fillStyle='#0a0f14';c.fill()
}
function intake(c,w,h){
 grad(c,0,0,w,h,['#20262f','#0a0f14','#141e27'])
 for(const y of [195,578]){
  c.save();c.translate(w/2,y)
  c.fillStyle='#10171c';c.beginPath();c.arc(0,0,182,0,pi*2);c.fill()
  c.strokeStyle='#4d555b';c.lineWidth=7;c.stroke()
  for(let i=0;i<9;i++){
   c.rotate(2*pi/9)
   c.beginPath();c.moveTo(0,39);c.bezierCurveTo(45,90,90,120,56,158)
   c.quadraticCurveTo(-6,185,-32,145);c.quadraticCurveTo(12,104,-20,32)
   c.fillStyle='#313d47';c.fill()
  }
  c.fillStyle='#171d23';c.beginPath();c.arc(0,0,47,0,2*pi);c.fill();c.restore()
 }
}
function tower(box,disc){
 // Recesses leave the original power LED and inventory badge exposed.
 for(const s of [-1,1]){
  box(s*.146,0,.248,.01,.58,.013,satin)
  box(s*.139,0,.25,.006,.58,.009,ink)
  box(s*.153,0,0,.005,.54,.451,frame)
  for(const z of [-.208,.208])box(s*.156,0,z,.002,.524,.004,ink)
  for(const y of [-.26,.26])box(s*.156,y,0,.002,.004,.42,ink)
  box(s*.151,.272,.014,.006,.005,.433,satin)
  box(0,.297,s*.212,.279,.003,.008,ink)
 }
 for(const y of [-.258,-.148])box(0,y,.247,.272,.006,.009,ink)
 box(0,.3,0,.296,.006,.48,0x353e47)
 box(0,-.276,.249,.274,.016,.009,0x20272f)
 box(0,.226,.25,.272,.009,.012,satin)
 box(0,.29,.25,.28,.006,.011,edgeColor)
 disc(0,.259,.25,.023,.004,0x9ca7ac,24)
 disc(0,.259,.253,.019,.002,ink,24)
 for(const x of [.077,.109]){
  disc(x,.259,.253,.011,.004,satin)
  disc(x,.259,.256,.007,.003,ink)
 }
 for(let i=0;i<4;i++)box(0,-.281+i*.006,.256,.242,.002,.003,ink)
}
const edgeColor=0x526372
function display(box,disc){
 for(const s of [-1,1]){
  box(.509*s,0,0,.012,.594,.005,0x333e47)
  box(0,s*.289,0,1.005,.004,.005,ink)
  box(.516*s,-.005,-.026,.004,.595,.041,edgeColor)
  box(.182*s,-.437,-.072,.015,.006,.246,0x4e5961)
 }
 box(0,-.304,.001,1.013,.023,.006,0x303a44)
 box(0,-.317,.003,.994,.002,.003,satin)
 box(0,.298,-.006,1,.005,.019,edgeColor)
 box(0,-.448,-.067,.417,.005,.265,0x48535e)
 box(0,-.388,-.044,.068,.123,.012,edgeColor)
 box(0,-.386,-.036,.025,.05,.006,ink)
 for(let i=0;i<4;i++)disc(.36+i*.026,-.303,.005,.005,.002,0x68737c,10)
 disc(.473,-.303,.005,.008,.003,silver)
 disc(.473,-.303,.007,.006,.002,ink)
 for(let i=0;i<40;i++)box(-.39+i*.02,.219,-.031,.012,.002,.033,ink)
}
function laptopCase(box,disc){
 for(const s of [-1,1]){
  box(0,-.015,s*.495,.95,.018,.009,edgeColor)
  box(.499*s,-.024,0,.006,.011,.954,ink)
  for(const z of [-.19,-.072,.046]){
   box(.502*s,-.041,z,.004,.034,.083,satin)
   box(.505*s,-.041,z,.005,.025,.072,ink)
   box(.508*s,-.038,z,.002,.005,.057,0x3577a2)
  }
  for(let i=0;i<16;i++)box(s*.476,.003,-.285+i*.029,.024,.002,.009,ink)
  box(s*.34,.02,-.452,.119,.067,.093,satin)
  box(s*.34,.049,-.452,.115,.008,.058,0x485560)
 }
 box(0,-.024,.5,.122,.009,.006,ink)
 disc(.4,-.038,.499,.004,.006,silver)
}
function webcam(box,disc){
 disc(0,0,0,.008,.002,ink)
 disc(0,0,.0013,.005,.002,0x39536d)
 disc(.001,.001,.0025,.0017,.001,0xb6daee)
 for(const s of [-1,1])disc(s*.035,0,0,.002,.002,ink,8)
}
function keyboard(texture){
 const layout=[
 'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Ins Del',
 '0 1 2 3 4 5 6 7 8 9 Ö Ü Ó ←:2',
 'Tab:1.5 Q W E R T Z U I O P Ő Ú ↵:1.5',
 'Caps:1.75 A S D F G H J K L É Á Ű ↵:1.25',
 '⇧:1.3 Í Y X C V B N M , . - ⇧:1.7 ↑ End',
 'Ctrl:1.4 Fn Alt _:5.2 AltGr:1.4 Ctrl ◇ ← ↓ →'
 ]
 const parts=[]
 const keys=texture(1500,600,c=>{
  fill(c,'#090e15',0,0,1500,600);c.textAlign='center'
  layout.forEach((row,j)=>{
   const items=row.split(' ').map(item=>item.split(':'))
   const base=1500/items.reduce((n,[,size])=>n+Number(size||1),0)
   let x=0
   for(const [key,units] of items){
    const w=base*Number(units||1),y=100*j
    grad(c,x+3,y+4,w-6,90,key==='Esc'?['#bc652c','#90421c']:['#36404c','#161e27'])
    fill(c,'#85909b',x+6,y+5,w-12,2)
    if(key!=='_')text(c,key,x+w/2,y+61,key.length>1?27:34)
    const p=new T.BoxGeometry((w-6)/1500,.99,90/600)
    p.translate((x+w/2)/1500-.5,0,(y+49)/600-.5)
    const {position,uv}=p.attributes
    for(let i=0;i<position.count;i++)uv.setXY(i,position.getX(i)+.5,.5-position.getZ(i))
    parts.push(p);x+=w
   }
  })
 })
 const mesh=new T.Mesh(mergeGeometries(parts),coat(keys))
 for(const g of parts)g.dispose()
 return mesh
}
function laser(box,disc){
 // Cassette, bypass cover, paper guides and output rollers.
 box(0,.812,.251,.48,.105,.007,0xabb5bd)
 box(0,.814,.257,.465,.092,.008,0xd4dce1)
 box(0,.838,.262,.194,.035,.008,ink)
 box(0,.843,.269,.183,.017,.021,satin)
 box(0,.903,.233,.472,.065,.01,0xdce1e4)
 box(0,.934,.24,.455,.004,.002,satin)
 box(0,.879,.24,.17,.011,.002,0x778490)
 box(0,.997,.234,.498,.1,.011,frame)
 disc(-.18,1,.239,.023,.004,silver,24)
 disc(-.18,1,.241,.02,.0015,ink,24)
 for(let i=0;i<3;i++)disc(-.115+i*.038,1,.242,.013,.008,i===2?0xa64e33:0x98a3ae)
 for(const s of [-1,1]){
  box(s*.279,.913,0,.007,.26,.427,0xb7c2ce)
  box(s*.194,1.1,.009,.039,.012,.231,0x535f68)
  box(s*.155,1.102,.003,.004,.008,.21,satin)
  box(s*.239,1.104,-.158,.02,.041,.14,satin)
  box(s*.22,.889,-.231,.005,.205,.007,satin)
  box(s*.254,.801,.228,.003,.055,.006,satin)
 }
 box(0,1.123,-.163,.46,.014,.126,0xd1d8dd)
 box(0,1.109,-.11,.417,.027,.014,ink)
 for(let i=0;i<5;i++)box(-.16+i*.08,1.111,-.1,.046,.017,.016,0x54606b)
 for(let i=0;i<7;i++)box((i-3)*.039,1.098,.013,.004,.002,.216,0x485562)
 box(0,.748,.224,.49,.009,.019,ink)
 box(.161,.594,.272,.15,.016,.036,satin)
 box(0,.31,.267,.58,.004,.003,ink)
}
function copier(box,disc){
 for(let i=0;i<3;i++){
  const y=.18+.219*i
  box(0,y,.347,.733,.213,.019,0xc3cdd5)
  box(0,y+.045,.359,.26,.047,.016,frame)
  box(0,y+.06,.37,.24,.024,.021,satin)
  box(.316,y,.359,.028,.113,.008,satin)
 }
 box(0,.832,.383,.635,.019,.164,0x202f3f)
 box(.176,1.009,.35,.386,.134,.078,frame,.31)
 box(.134,1.019,.395,.215,.085,.009,ink,.31)
 for(let i=0;i<3;i++)disc(.274+i*.032,1.01,.396,.012,.01,i===2?0x2a957c:silver)
 box(0,1.158,0,.767,.034,.609,0xdce3ec)
 box(-.07,1.19,0,.58,.042,.422,satin)
 box(-.224,1.229,0,.279,.06,.432,0xc2cbd8)
 box(.128,1.214,0,.395,.017,.353,frame,0,0,.08)
}

export function equipment({texture,pcGroups,srvDesk,notebooks,prtGroups,schoolGroup,reduceMotion}){
 const screenVent=coat(texture(640,384,grille)),fans=texture(480,768,intake)
 const phase={value:0}
 function cooler(on){
  const m=new T.MeshStandardMaterial({map:fans,roughness:.56})
  m.onBeforeCompile=shader=>{
   shader.uniforms.spin=on?phase:{value:0}
   shader.fragmentShader='uniform float spin;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 uv=vMapUv;
    vec2 center=vec2(.5,uv.y>.5?573./768.:190./768.);
    vec2 p=(uv-center)*vec2(480.,768.);
    float a=spin*(1.-smoothstep(169.,178.,length(p)));
    vec2 spun=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
    vec2 st=center+spun/vec2(480.,768.);
    vec3 wheel=texture2D(map,st).rgb;
    float bars=.5+.5*cos(251.327*uv.x);
    float ribs=1.-smoothstep(.007,.03,fwidth(uv.x));
    diffuseColor.rgb*=wheel*(.96+.49*(bars-.5)*ribs)+vec3(.009,.013,.017)*(.4+bars*ribs);
   `)
  }
  return m
 }
 const air=cooler(false),spinning=cooler(true)
 const pad=coat(texture(520,304,(c,w,h)=>{
  fill(c,'#2c3643',0,0,w,h);grad(c,3,3,w-6,h-6,['#8a949f','#64717f'])
  fill(c,'#526273',w/2,h-43,2,38)
 }))
 const tag=coat(texture(400,160,c=>{
  fill(c,'#d7dde0',0,0,400,160);text(c,'NETSHIFT    /    LAB',16,38,29,'#25303a')
  for(let i=0;i<82;i++)fill(c,'#141920',17+i*4.4,57,1+i*31%4,59)
  text(c,'NET   •   24     /     REV 02',17,146,23,'#212b33','monospace')
 }))
 const set=[],keys=keyboard(texture),fine=[],coolers=[]
 function attach(parent,g=new T.Group()){
  parent.add(g);set.push(g);return g
 }
 const desk=new T.Group()
 part(desk,tower,.778,1.121,-.111)
 part(desk,display,0,1.299,-.105)
 const coolerSlot=desk.children.length
 panel(desk,air,.778,1.168,.14,.269,.347)
 for(const s of [-1,1])panel(desk,screenVent,.778+s*.157,1.137,-.174,.241,.15,0,s*pi/2)
 panel(desk,screenVent,.778,1.425,-.151,.216,.239,flat)
 panel(desk,tag,.778,1.425,.033,.104,.041,flat)
 panel(desk,tag,.107,1.231,-.239,.118,.049,0,pi)
 panel(desk,tag,.619,1.293,-.251,.116,.048,0,-pi/2)
 for(const g of pcGroups){
  const group=attach(g,desk.clone())
  fine.push(group);coolers.push(group.children[coolerSlot])
 }
 const srv=attach(srvDesk)
 part(srv,display,-.16,1.175,.006).scale.set(.568,.612,.62)
 coolers.push(panel(srv,air,.24,1.18,.236,.214,.269))
 panel(srv,screenVent,.24,1.401,0,.2,.3,flat)
 const small=keys.clone();small.position.set(-.16,.854,.17);small.scale.set(.39,.008,.134);srv.add(small)
 let mounted=0
 function syncNotebooks(on){
  while(mounted<notebooks.length){
   const {base,lid,model}=notebooks[mounted++]
   const [w,d,y,z,kz,kw,kd,ky,py,pz,cam,depth]=[
    [.803,.548,.055,0,-.055,.726,.26,.062,.058,.177,.24,.017],
    [.52,.36,.828,.04,.01,.45,.18,.835,.834,.141,.156,.014],
    [.68,.442,.819,0,-.056,.58,.205,.822,.822,.136,.195,.014]
   ][model]
   const g=attach(base),top=attach(lid)
   g.visible=top.visible=on
   part(g,laptopCase,0,y,z).scale.set(w,w,d)
   part(top,webcam,0,cam,depth+.002).scale.setScalar(w/.8)
   panel(top,screenVent,0,-cam+.006,depth+.001,w*.49,.009)
   panel(g,pad,0,py+.001,pz,w*.338,d*.269,flat)
   const kb=keys.clone()
   kb.scale.set(kw,.007,kd);kb.position.set(0,ky+.004,kz);g.add(kb)
   panel(g,tag,w*.363,py+.001,pz,.106*w,.044*w,flat)
  }
 }
 const printers=[]
 for(const [id,p] of Object.entries(prtGroups)){
  const g=attach(p)
  part(g,laser)
  const socket=part(g,jack,0,.88,-.232)
  socket.scale.setScalar(.00047);socket.rotation.y=pi
  panel(g,tag,-.146,.903,.24,.071,.028)
  for(const s of [-1,1])panel(g,screenVent,s*.284,.959,-.046,.244,.092,0,s*pi/2)
  panel(g,screenVent,0,.987,-.233,.317,.085,0,pi)
  panel(g,tag,.155,.843,-.233,.109,.045,0,pi)
  const map=texture(500,156,()=>{})
  panel(g,new T.MeshBasicMaterial({map}),.11,1,.246,.209,.071)
  printers.push({id,p,map})
 }
 const copierGroup=attach(schoolGroup)
 copierGroup.position.set(11.8,0,4.95);copierGroup.rotation.y=pi
 part(copierGroup,copier)
 for(const sign of [-1,1])panel(copierGroup,screenVent,.412*sign,.883,0,.346,.155,0,sign*pi/2)
 const point=new T.Vector3()
 function update(camera){
  phase.value=reduceMotion.matches?0:(performance.now()*.004)%(2*pi)
  for(const o of coolers)o.material=o.parent.parent.userData.running?spinning:air
  // Desktop fine parts and grilles occupy just a few pixels beyond this range.
  for(const g of fine){
   point.copy(g.parent.position);point.y+=1.2
   g.visible=camera.position.distanceToSquared(point)<64
  }
  for(const pr of printers){
   const mode=pr.p.userData.lcd||'off'
   const left=pr.p.userData.remaining
   if(pr.mode===mode&&pr.left===left)continue
   pr.left=left
   pr.mode=mode
   const c=pr.map.image.getContext('2d')
   fill(c,'#0c1721',0,0,500,156)
   text(c,pr.id==='PRT1'?'PRT-01':'PRT-02',20,90,54,'#e1e9ed')
   if(mode!=='off'){
    fill(c,'#083d43',236,9,254,138)
    text(c,mode==='ready'?'KÉSZ':mode==='paper'?'KIADVA':mode==='empty'?'ÜRES':'NINCS LAN',249,73,39,'#97fff0')
    text(c,'A4  /  '+left+' lap',249,120,28,'#d1efff')
   }
   pr.map.needsUpdate=true
  }
 }
 function enable(on){
  for(const g of set)g.visible=on
  for(const {caps} of notebooks)if(caps)caps.visible=!on
 }
 return {syncNotebooks,update,enable}
}
// Repaint only when the simulation's monitor key changes. Power-off and
// firmware startup keep their live textures from the base game.
function desktop(c,data){
 const {name,heading,line,detail,ok,lt,services}=data
 grad(c,0,0,768,440,['#0d1d30','#162e49','#124567'])
 for(let i=0;i<5;i++){
  const y=275-i*30
  c.beginPath();c.moveTo(0,440);c.bezierCurveTo(320,y,464,y+160,768,y-208)
  c.lineTo(768,440);c.fillStyle=['#367db344','#49b7d555','#2579ca70','#124778ac','#071e3c9f'][i];c.fill()
 }
 fill(c,'#061221c9',0,0,768,44)
 fill(c,'#ffb341',17,12,16,19);text(c,heading,49,31,23)
 text(c,'NETSHIFT',630,31,21,'#b4d2ec')
 fill(c,'#08172ae6',41,77,578,274)
 fill(c,'#284665',41,77,578,37)
 for(let i=0;i<3;i++){c.fillStyle=['#f68575','#ffbf53','#68cba5'][i];c.beginPath();c.arc(61+i*19,95,5.1,0,6.29);c.fill()}
 text(c,lt?'Konzol  /  COM1':'Hálózati állapot',129,102,19,'#cfdfef')
 text(c,name,68,186,55,'white')
 const col=ok?'#69f4ba':'#ffc270'
 fill(c,col,70,211,12,23)
 text(c,line,98,232,28,col)
 text(c,detail,68,277,25,'#dbe9fc','monospace')
 if(services){
  for(const [i,[label,active]] of services.entries())text(c,label+(active?' BE':' KI'),68+i*171,327,22,active?'#65f0b3':'#abb9cc')
 }else{
  for(let i=0;i<4;i++)fill(c,i===0||ok?col:'#3b536d',69+i*16,326-5*i,10,6+5*i)
  text(c,lt?'Soros kapcsolat':'Ethernet',151,333,20,'#a9c5df')
 }
 fill(c,'#07111ce8',0,398,768,42)
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)fill(c,['#60c2eb','#ffcc65','#85e3ac','#e9eef5'][i],290+48*i,408+j*12,21,9)
}
export function updateDisplays(monitors,texture){
 for(const m of monitors){
  if(!m.lcd||m.drawn===m.key)continue
  m.drawn=m.key
  if(!m.info||m.key==='boot'||m.key==='off'){
   m.lcd.emissiveMap=m.tex;continue
  }
  m.desktop??=texture(768,440,()=>{})
  desktop(m.desktop.image.getContext('2d'),m.info)
  m.desktop.needsUpdate=true
  m.lcd.emissiveMap=m.desktop
 }
}
