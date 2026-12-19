// Optional fittings follow their real parent, including moving doors, PCs and
// map-specific walls. Shared geometry keeps the extra equipment inexpensive.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const alloy=new T.MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.43})
function fittings(parent,build){
 const parts=[]
 function block(x,y,z,w,h,d,c,tilt=0){
  const g=new T.BoxGeometry(w,h,d)
  g.rotateX(tilt);g.translate(x,y,z)
  const rgb=new T.Color(c),a=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<a.length;i+=3)rgb.toArray(a,i)
  g.setAttribute('color',new T.BufferAttribute(a,3))
  parts.push(g)
 }
 build(block)
 const o=new T.Mesh(mergeGeometries(parts),alloy)
 o.receiveShadow=o.castShadow=true
 parent.add(o)
 for(const g of parts)g.dispose()
}

function plate(parent,m,x,y,z,w,h,rx=0){
 const o=new T.Mesh(new T.PlaneGeometry(w,h),m)
 o.position.set(x,y,z);o.rotation.x=rx;o.receiveShadow=true
 parent.add(o)
 return o
}

function workstation(texture,shadow){
 const g=new T.Group(),flat=-Math.PI/2
 const grille=texture(512,688,(c,w,h)=>{
  const wash=c.createLinearGradient(0,0,w,h)
  wash.addColorStop(0,'#506071');wash.addColorStop(.52,'#28303a');wash.addColorStop(1,'#19212c')
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  for(let j=0;j<68;j++)for(let i=0;i<42;i++){
   const x=8+i*12+(j%2)*6,y=9+j*10
   c.fillStyle='#84909a';c.beginPath();c.arc(x,y+1,4,0,6.29);c.fill()
   c.fillStyle='#06080c';c.beginPath();c.arc(x,y,4.4,0,6.29);c.fill()
  }
 })
 plate(g,new T.MeshStandardMaterial({map:grille,roughness:.46,metalness:.37}),.778,1.168,.136,.261,.349)
 const legends=texture(1216,384,c=>{
  c.fillStyle='#d3d8e2';c.textAlign='center';c.textBaseline='middle'
  const rows=[
   'Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Pr Sc Pa Num / *',
   '0 1 2 3 4 5 6 7 8 9 Ö Ü Ó ← Ins H 7 8 9',
   '↹ Q W E R T Z U I O P Ő Ú ↵ Del ↑ 4 5 6',
   '⇧ A S D F G H J K L É Á Ű ↵ End ↓ 1 2 3',
   '⇧ Í Y X C V B N M , . - ⇧ · ↑ + 0 , ↵',
   'Ctrl ◇ Alt · · · · · · · AltGr ◇ Ctrl ← ↓ → 0 , ↵'
  ]
  rows.forEach((row,j)=>row.split(' ').forEach((v,i)=>{
   c.font='500 '+(v.length>2?14:21)+'px Arial'
   c.fillText(v,32+i*64,32+j*64)
  }))
 })
 plate(g,new T.MeshStandardMaterial({map:legends,transparent:true,depthWrite:false}),-.084,.888,.268,.646,.204,flat)
 fittings(g,box=>{
  box(-.186,.888,.353,.236,.004,.027,0x151b21)
  box(.447,.894,.241,.011,.009,.023,0x626974)
  box(.447,.89,.23,.002,.003,.022,0x13181e,-.29)
  box(.778,1.379,.134,.262,.056,.005,0x272e38)
  for(const x of [.681,.718]){
   box(x,1.38,.138,.029,.014,.005,0x97a4ad)
   box(x,1.38,.141,.026,.011,.002,0x080d14)
   box(x,1.382,.142,.021,.004,.002,0x2669a4)
  }
  for(const x of [.855,.887])box(x,1.38,.138,.013,.013,.004,0x0b121d)
  for(const s of [-1,1])box(.778+s*.134,1.166,.136,.004,.36,.009,0x43505f)
 })
 const rear=texture(440,712,(c,w,h)=>{
  c.fillStyle='#28313e';c.fillRect(0,0,w,h)
  c.fillStyle='#11161f'
  for(let i=0;i<42;i++)for(let j=0;j<20;j++){
   c.beginPath();c.arc(10+i*10,13+j*10,3.8,0,6.29);c.fill()
  }
  c.fillStyle='#111820';c.fillRect(204,236,230,218)
  c.fillStyle='#0c101a';c.beginPath();c.arc(318,346,104,0,6.3);c.fill()
  c.strokeStyle='#505c69';c.lineWidth=4
  for(let i=0;i<8;i++){c.beginPath();c.arc(318,346,21+i*12,0,6.29);c.stroke()}
  c.fillStyle='#394454';c.fillRect(12,236,168,228)
  for(const x of [36,108])for(let i=0;i<4;i++){
   c.fillStyle='#090e13';c.fillRect(x,263+i*47,49,26)
   c.fillStyle=i%2?'#1f5791':'#79808c';c.fillRect(x+5,268+i*47,39,7)
  }
  for(let i=0;i<5;i++){
   c.fillStyle='#0e1621';c.fillRect(16,486+i*43,406,34)
   c.fillStyle='#404957';c.fillRect(21,490+i*43,394,26)
   for(let j=0;j<17;j++){c.fillStyle='#10151f';c.fillRect(39+j*21,496+i*43,10,14)}
  }
 })
 plate(g,new T.MeshStandardMaterial({map:rear,metalness:.28,roughness:.5}),.778,1.124,-.357,.269,.502).rotation.y=Math.PI
 const vents=texture(768,128,(c,w,h)=>{
  c.fillStyle='#191e25';c.fillRect(0,0,w,h)
  for(let j=0;j<2;j++)for(let i=0;i<75;i++){
   c.fillStyle='#445059';c.fillRect(7+i*10,10+j*61,6,47)
   c.fillStyle='#090d12';c.fillRect(7+i*10,10+j*61,6,45)
  }
 })
 plate(g,new T.MeshStandardMaterial({map:vents}),0,1.486,-.165,.78,.091).rotation.y=Math.PI
 fittings(g,box=>{
  box(0,1.25,-.2,.426,.237,.075,0x1b2532)
  box(0,1.02,-.216,.094,.36,.071,0x232e39)
  for(const y of [1.124,1.153,1.028])box(.86,y,-.378,.024,.014,.044,0x202936)
 })
 const wire=new T.MeshStandardMaterial({color:0x151922,roughness:.6})
 const leads=[
  [[.447,.862,.22],[.45,.85,.11],[.51,.831,-.085],[.426,.831,-.281],[.43,.831,-.465],[.61,.864,-.48],[.832,.981,-.473],[.86,1.124,-.391]],
  [[-.09,.858,.157],[-.139,.85,.086],[-.29,.831,-.014],[-.294,.831,-.209],[-.149,.832,-.34],[.04,.847,-.324],[.08,.831,-.45],[.08,.818,-.52],[.21,.69,-.55],[.52,.67,-.543],[.793,.777,-.539],[.86,1.153,-.391]],
  [[.09,1.159,-.21],[.14,.886,-.26],[.328,.839,-.4],[.492,.834,-.437],[.716,.861,-.473],[.844,.919,-.479],[.86,1.028,-.391]]
 ]
 const cables=leads.map(line=>new T.TubeGeometry(new T.CatmullRomCurve3(line.map(v=>new T.Vector3(...v))),36,.0034,6))
 const o=new T.Mesh(mergeGeometries(cables),wire)
 o.castShadow=true;g.add(o)
 for(const cable of cables)cable.dispose()
 for(const x of [-.938,.938])plate(g,shadow,x,.007,0,.37,1.18,flat)
 plate(g,shadow,.778,.826,-.112,.49,.69,flat)
 plate(g,shadow,0,.826,-.177,.6,.48,flat)
 plate(g,shadow,.447,.844,.265,.123,.19,flat)
 return g
}

export function interior({windows,doors,pcGroups,chairs,texture,footShadow}){
 const decorations=[]
 function attach(parent,g=new T.Group()){
  parent.add(g);decorations.push(g);return g
 }
 const pc=workstation(texture,footShadow)
 for(const parent of pcGroups)attach(parent,pc.clone())
 const seat=new T.Group()
 fittings(seat,box=>{
  box(0,.388,.133,.103,.045,.384,0x1d2630)
  box(0,.69,.299,.142,.19,.104,0x212932,.108)
  box(0,.371,0,.23,.069,.17,0x262e3b)
  box(.128,.361,.025,.209,.013,.012,0x677786)
  box(.232,.36,.025,.097,.022,.038,0x202730)
  for(const x of [-.04,.04])box(x,.693,.354,.019,.075,.016,0x536573,.11)
 })
 for(const chair of chairs)attach(chair,seat.clone())
 for(const pane of windows){
  const g=attach(pane.parent)
  g.position.copy(pane.position);g.quaternion.copy(pane.quaternion)
  const width=pane.scale.x,top=pane.scale.y/2-.055
  const bays=Math.round(width/1.5),spacing=width/bays
  fittings(g,box=>{
   box(0,top-.036,.195,width,.074,.081,0xabb5bd)
   box(0,top-.08,.208,width,.009,.056,0x526170)
   for(let i=0;i<bays;i++){
    const x=(i+.5)*spacing-width/2,count=[7,8,6,12,10,7,6,8][i%8]
    const bottom=top-.098-count*.036
    for(let k=0;k<count;k++)box(x,top-.1-k*.036,.2,spacing-.018,.004,.054,0xd4d8dc,-.38)
    box(x,bottom,.2,spacing-.014,.019,.058,0xb3bac3)
    for(const s of [-1,1])box(x+s*(spacing*.5-.16),(top+bottom)/2,.226,.004,top-bottom,.004,0x8c949b)
   }
  })
 }
 const steel=0x9ca7b4,rubber=0x27323b
 for(const {left,right} of doors){
  for(const [pivot,s] of [[left,1],[right,-1]]){
   const g=attach(pivot)
   fittings(g,box=>{
    box(.936*s,1.275,0,.038,2.54,.038,rubber)
    for(const side of [-1,1]){
     box(.47*s,.132,.025*side,.868,.205,.007,steel)
     box(.47*s,2.329,.014*side,.66,.021,.019,rubber)
     box(.47*s,1.074,.014*side,.66,.016,.019,rubber)
     for(const edge of [-1,1]){
      box((.47+.318*edge)*s,1.7,.015*side,.017,1.27,.018,rubber)
      box(.82*s,1.08+edge*.125,.039*side,.043,.033,.049,steel)
     }
     for(const y of [.29,1.31,2.29])box(.023*s,y,.026*side,.033,.137,.031,steel)
    }
    box(.226*s,2.45,.045,.325,.082,.062,steel)
    box(.339*s,2.522,.049,.026,.07,.026,rubber)
    box(.213*s,2.55,.049,.277,.01,.024,steel)
   })
  }
 }
 const labDoor=doors.find(d=>d.z<0&&d.ry===0)
 if(labDoor){
  const g=attach(labDoor.left.parent)
  const sign=texture(1024,176,(c,w,h)=>{
   c.fillStyle='#173455';c.fillRect(0,0,w,h)
   c.fillStyle='#f9b843';c.fillRect(0,0,180,h)
   c.font='bold 92px Arial';c.fillStyle='#183453';c.fillText('101',15,121)
   c.fillStyle='white';c.font='bold 78px Arial';c.fillText('INFORMATIKA',240,117)
   c.strokeStyle='white';c.lineWidth=7;c.strokeRect(874,48,100,66)
   c.fillRect(918,115,12,12);c.fillRect(890,126,68,6)
  })
  fittings(g,box=>box(0,2.917,.147,1.42,.253,.05,steel))
  plate(g,new T.MeshStandardMaterial({map:sign}),0,2.917,.173,1.4,.24)
 }
 return on=>{for(const g of decorations)g.visible=on}
}
