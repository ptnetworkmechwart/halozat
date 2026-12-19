// Cabinet geometry is in metres. The rack editor and its socket library use
// much smaller units, scaled here to fit faceplates in the walkable rooms.
import * as T from 'three'
import {assembly,component,bolt,jack,consoleJack,wanJack,grip} from './rackParts.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const carbon=0x171d24,slate=0x354352,silver=0x9caab6,black=0x080c10,edge=0x506273

function frame(box,disc){
 box(0,1.53,.535,.677,.726,.033,black)
 for(const s of [-1,1]){
  const x=s*.375
  box(x,1.219,.559,.062,2.218,.041,carbon)
  box(s*.4,1.216,.581,.004,2.2,.006,edge)
  box(s*.413,1.24,.551,.018,2.43,.052,0x151c24)
  box(s*.422,1.24,.574,.004,2.43,.007,edge)
  box(s*.345,1.188,.574,.007,2.104,.018,slate)
  // Recessed side doors and folded edges.
  for(const z of [-.466,.466])box(s*.436,1.226,z,.01,2.318,.023,black)
  for(const y of [.683,1.813]){
   box(s*.438,y,0,.011,1.108,.918,0x212932)
   box(s*.447,y+.315,0,.015,.087,.17,black)
   box(s*.455,y+.307,0,.01,.034,.14,0x3f4954)
   box(s*.46,y+.323,0,.005,.006,.14,silver)
  }
  for(const y of [.123,1.248,2.367])box(s*.44,y,0,.01,.009,.91,edge)
  for(const y of [.237,1.208,2.193]){
   box(s*.44,y,-.485,.018,.112,.029,black)
   box(s*.452,y,-.482,.007,.072,.034,edge)
  }
  for(const y of [.13,2.282,2.43]){
   disc(s*.372,y,.58,.017,.007,black)
   disc(s*.372,y,.586,.012,.007,silver,12,.01)
   box(s*.372,y,.59,.014,.003,.001,carbon,0,0,.8)
  }
  box(s*.32,.047,.45,.156,.054,.158,black)
  box(s*.32,.013,.45,.132,.026,.13,slate)
  for(const y of [.294,.645,1.04,1.936,2.121]){
   box(s*.39,y,.597,.049,.036,.046,0x202c38)
   box(s*.39,y,.623,.055,.029,.012,black)
   box(s*.39,y+.011,.63,.055,.003,.001,edge)
   box(s*.41,y,.631,.008,.022,.005,slate)
  }
 }
 box(0,.088,.529,.839,.068,.084,0x1d2630)
 box(0,.121,.576,.81,.005,.008,edge)
 box(0,2.266,.561,.717,.014,.042,black)
 box(0,2.433,.557,.717,.012,.05,edge)
 box(0,2.505,.553,.853,.021,.022,0x303a44)
 for(const s of [-1,1])box(s*.338,2.35,.565,.016,.143,.044,0x202b36)
 // Rear door with three hinges and lock escutcheon.
 box(0,1.24,-.513,.789,2.321,.041,carbon)
 for(const y of [.25,1.25,2.25])box(.382,y,-.537,.036,.113,.024,edge)
 box(-.347,1.28,-.551,.048,.314,.048,black)
 box(-.347,1.292,-.583,.023,.228,.03,edge)
}
function blade(box){
 box(0,0,.53,.674,.169,.049,carbon)
 for(const s of [-1,1]){
  box(s*.319,0,.563,.034,.16,.031,slate)
  box(0,s*.081,.56,.597,.004,.018,edge)
 }
 box(0,0,.556,.589,.14,.012,black)
}
function caddy(box){
 box(0,0,.565,.063,.133,.012,0x273340)
 box(0,.014,.573,.053,.092,.008,black)
 for(const s of [-1,1])box(s*.028,.012,.577,.003,.098,.005,edge)
 box(0,-.045,.579,.055,.023,.012,0x475765)
 box(0,-.052,.587,.037,.005,.006,carbon)
 box(.018,-.044,.587,.01,.01,.003,0xa0adbb)
 box(-.014,-.044,.587,.014,.006,.003,0x10232e)
 box(0,.06,.577,.05,.004,.005,edge)
}
function fan(box,disc){
 disc(0,0,0,.067,.007,black,32)
 for(let i=0;i<9;i++){
  const a=i*Math.PI*2/9
  box(.038*Math.cos(a),.038*Math.sin(a),.006,.049,.021,.004,slate,.24,0,a+.28)
 }
 disc(0,0,.008,.022,.01,edge,24)
 disc(0,0,.014,.016,.003,carbon,24)
}
function fanCover(){
 const rings=[]
 for(let i=0;i<5;i++)rings.push(new T.TorusGeometry(.016+.0117*i,.0014,4,36))
 for(let i=0;i<2;i++)rings.push(new T.BoxGeometry(.128,.002,.001).rotateZ(Math.PI*(.25+i*.5)))
 const geo=mergeGeometries(rings)
 for(const g of rings)g.dispose()
 return geo
}
function cooling(g,guard,housing){
 const rotors=new T.InstancedMesh(component(fan),guard.rotor,8)
 const front=new T.InstancedMesh(guard.geometry,guard.material,8)
 const m=new T.Matrix4()
 const lamp=new T.InstancedMesh(guard.lens,guard.light,2)
 for(let row=0;row<2;row++){
  const y=row?1.965:1.095
  for(let i=0;i<4;i++)front.setMatrixAt(row*4+i,m.makeTranslation(-.215+i*.1433,y,.584))
  lamp.setMatrixAt(row,m.makeTranslation(.299,y+.055,.582))
 }
 g.add(rotors,front,lamp)
 housing.spin=(time,move)=>{
  lamp.visible=!!housing.active
  if(time&&!move)return
  for(let i=0;i<8;i++){
   m.makeRotationZ(time*5.7+i*.49).setPosition(-.215+(i%4)*.1433,i>3?1.965:1.095,.564)
   rotors.setMatrixAt(i,m)
  }
  rotors.instanceMatrix.needsUpdate=true
 }
 housing.spin(0,false)
}
function wirelessCase(box,disc){
 for(const s of [-1,1]){
  box(s*.169,.004,0,.005,.054,.226,slate)
  box(s*.167,.026,0,.009,.006,.224,edge)
  disc(s*.15,0,-.111,.007,.004,silver,12)
  disc(s*.15,0,-.114,.004,.003,black,12)
 }
 box(0,.026,.11,.328,.004,.006,edge)
 box(0,-.025,.11,.328,.003,.006,black)
 box(0,.018,-.111,.202,.003,.003,edge)
 for(const x of [-.12,0,.12]){
  box(x,.04,-.086,.026,.022,.035,carbon)
  box(x,.05,-.086,.02,.004,.022,edge)
 }
}
function miniCase(box){
 for(const s of [-1,1]){
  box(s*.364,.846,0,.005,.13,.36,slate)
  box(s*.36,.905,0,.006,.004,.357,edge)
  for(let i=0;i<20;i++)box(s*.367,.847,-.14+i*.012,.002,.058,.007,black)
  box(0,.845+s*.059,.181,.719,.003,.003,s>0?edge:carbon)
 }
 for(let i=0;i<6;i++)box(.15+i*.029,.92,-.022,.009,.002,.172,black)
}
function cableSet(s){
 const parts=[]
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const x=side*(.376+i*.009)
  const points=[[side*.296,2.565,.36],[x,2.483,.558],[x,2.23,.599],[x,1.92,.604],[x,1.19,.603],[x,.64,.603],[x,.31,.601],[side*(.284+i*.013),.151,.531]]
  if((i===1||i===2)!==s)continue
  parts.push(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),36,.0042,6))
 }
 const merged=mergeGeometries(parts)
 for(const g of parts)g.dispose()
 return merged
}
function plaque(texture,w,h,draw,options={}){
 const map=texture(w,h,draw)
 map.anisotropy=8
 return new T.MeshStandardMaterial({map,metalness:.26,roughness:.48,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.19,...options})
}
function plate(p,m,x,y,z,w,h,angle=0,rx=0){
 const o=new T.Mesh(flat,m)
 o.scale.set(w,h,1);o.position.set(x,y,z);o.rotation.set(rx,angle,0,'YXZ')
 p.add(o)
 return o
}
const flat=new T.PlaneGeometry()
function cosmetics(texture){
 const grid=plaque(texture,768,192,(c,w,h)=>{
  c.fillStyle='#414f5b';c.fillRect(0,0,w,h)
  for(let j=0;j<20;j++)for(let i=0;i<78;i++){
   c.beginPath()
   for(let k=0;k<6;k++){
    const a=k*Math.PI/3
    c.lineTo(i*10.4+(j%2)*5.2+4.4*Math.sin(a),j*9.6+4.4*Math.cos(a))
   }
   c.closePath();c.fillStyle='#080d11';c.fill()
  }
 })
 const rails=plaque(texture,64,4032,(c,w,h)=>{
  const grad=c.createLinearGradient(0,0,w,0)
  ;['#1e2b37','#9daab6','#697684','#4a5766','#182029'].forEach((a,i)=>grad.addColorStop(i/4,a))
  c.fillStyle=grad;c.fillRect(0,0,w,h)
  c.textAlign='center';c.font='bold 21px Arial'
  for(let i=0;i<42;i++){
   const y=i*96
   c.fillStyle='#c9d0d6';c.fillRect(0,y,w,2)
   c.fillStyle='#f6fbff';c.fillText(String(42-i),44,y+56)
   for(let j=0;j<3;j++){
    c.fillStyle='#b9c9d5';c.fillRect(8,y+9+j*31,19,21)
    c.fillStyle='#0c131a';c.fillRect(8,y+7+j*31,19,20)
   }
  }
 })
 const tag=plaque(texture,384,100,(c,w,h)=>{
  c.fillStyle='#caced1';c.fillRect(0,0,w,h)
  c.fillStyle='#0a1119'
  for(let j=0;j<71;j++)c.fillRect(12+5*j,9,1+((j*67)%5),48)
  c.font='bold 26px monospace';c.fillText('NS / 19"    42U   REV 3',10,87)
 })
 const plateId=plaque(texture,360,465,(c,w,h)=>{
  c.fillStyle='#1b2530';c.fillRect(0,0,w,h)
  c.fillStyle='#a5b2bb';c.fillRect(25,40,310,9)
  c.font='bold 63px Arial';c.fillText('NS',20,120);c.font='bold 36px Arial';c.fillText('STORAGE',20,167)
  c.fillStyle='#070e15';c.fillRect(25,211,301,110)
  c.fillStyle='#64757e';c.fillRect(46,235,19,59);c.fillRect(84,235,19,59)
  c.fillStyle='#84949c';c.font='bold 37px Arial';c.fillText('SAS  /  8',24,410)
 })
 return {grid,rails,tag,plateId}
}
export function cabinets({rackHousings,texture,wrGroup,wrShelf}){
 const {grid,rails,tag,plateId}=cosmetics(texture)
 const sets=[],oldLabels=[]
 const guard={geometry:fanCover(),lens:new T.BoxGeometry(.007,.009,.006),light:new T.MeshBasicMaterial({color:0x42ffb2}),material:new T.MeshStandardMaterial({color:0x566370,metalness:.61,roughness:.43}),
  rotor:new T.MeshStandardMaterial({vertexColors:true,metalness:.27,roughness:.52})}
 const looms=[cableSet(false),cableSet(true)]
 const sheath=[0x101722,0x275487,0x1d737b,0x344c6b].map(color=>new T.MeshStandardMaterial({color,roughness:.52}))
 function mount(p){
  const g=new T.Group()
  p.add(g);sets.push(g)
  return g
 }
 for(const housing of rackHousings){
  const {parent,id,branch}=housing
  for(const item of parent.children)if(item.userData.legacyRack)oldLabels.push(item)
  const g=mount(parent)
  const {place,commit}=assembly(g)
  place(frame,0,0,0)
  for(const s of [-1,1]){
   plate(g,rails,s*.36,1.192,.583,.031,2.11)
   for(const y of [.287,1.408,2.193])plate(g,grid,s*.445,y,0,.72,.127,s*Math.PI/2)
   plate(g,tag,s*.446,1.916,.22,.186,.048,s*Math.PI/2)
  }
  // Existing conduits on RACK 01 remain connected to its overhead tray.
  if(id!==1){
   g.add(new T.Mesh(looms[0],sheath[0]),new T.Mesh(looms[1],sheath[1+id%3]))
  }
  plate(g,grid,0,1.25,-.536,.612,2.16,Math.PI)
  const cages=[]
  for(const [j,y] of [.224,.400,.576,.752,.928,2.157].entries()){
   place(blade,0,y,0)
   if((j+id)%3===0){
    plate(g,grid,0,y,.568,.59,.133)
    plate(g,tag,.169,y,.57,.125,.032)
   }else{
    for(let i=0;i<8;i++){
     const x=-.262+i*.067
     place(caddy,x,y,0)
     cages.push(new T.PlaneGeometry(.052,.085).translate(x,y+.014,.578))
    }
    plate(g,plateId,.244,y,.569,.084,.126)
   }
   for(const s of [-1,1]){
    place(grip,s*.319,y,.554,.00063)
    for(const t of [-1,1])place(bolt,s*.32,y+t*.061,.58,.00045,0,s*.53)
   }
  }
  const mesh=new T.Mesh(mergeGeometries(cages),grid)
  g.add(mesh)
  for(const part of cages)part.dispose()
  cooling(g,guard,housing)
  for(const y of [1.095,1.965]){
   place(blade,0,y,0)
   for(const s of [-1,1])place(grip,s*.319,y,.56,.00062)
  }
  // Empty slots sit behind the live front plates. Nothing obstructs the
  // patch cables or the mains leads emerging underneath the equipment.
  if(id>2){
   for(const y of [1.334,1.463,1.592,1.721])plate(g,grid,0,y,.561,.666,.119)
  }
  if(branch)plate(g,tag,.294,.092,.582,.139,.035)
  commit()
 }
 for(const parent of [wrGroup,wrShelf]){
  const g=mount(parent)
  g.position.y=parent===wrGroup ? .8 : 0
  plate(g,grid,0,.031,.018,.294,.118,0,-Math.PI/2)
  const a=assembly(g)
  a.place(wirelessCase,0,0,0)
  for(let i=0;i<5;i++)a.place(i?jack:wanJack,(i-2)*.04,0,-.11,.00046,Math.PI)
  for(const s of [-1,1])plate(g,grid,.172*s,0,0,.174,.031,s*Math.PI/2)
  a.commit()
 }
 return on=>{
  for(const g of sets)g.visible=on
  for(const o of oldLabels)o.visible=!on
 }
}

export function desktopSwitch(parent){
 const a=assembly(parent)
 a.place(miniCase,0,0,0)
 for(const s of [-1,1])for(const y of [.8,.889])a.place(bolt,.35*s,y,.181,.00045,0,s*.77)
 for(let i=0;i<11;i++){
  const x=(171+i*111+(i>=8?26:0)+(i===10?22:0))/2000-.365
  a.place(i===10?consoleJack:jack,x,.843,.181,.00067)
 }
 a.commit()
}
