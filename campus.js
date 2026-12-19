// A seeded outdoor scene, shared across the three maps. Separate depth layers
// keep the courtyard, tree canopies and facades in parallax on both floors.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export function campus(texture,grain){
 const group=new T.Group()
 let seed=76283
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pick=a=>a[Math.floor(rand()*a.length)]
 const pi=Math.PI
 const plane=(m,x,y,z,w,h,angle=0,rx=0)=>{
  const o=new T.Mesh(new T.PlaneGeometry(w,h),m)
  o.position.set(x,y,z);o.rotation.set(rx,angle,0,'YXZ')
  group.add(o)
  return o
 }
 const sky=new T.Mesh(new T.SphereGeometry(53,32,16),new T.ShaderMaterial({
  uniforms:{grain:{value:grain}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`varying vec3 ray;
  uniform sampler2D grain;
  void main(){
   vec3 d=normalize(ray);
   float h=clamp(d.y,0.,1.);
   vec3 blue=mix(vec3(2.5,3.,3.4),vec3(.24,.68,1.42),smoothstep(.0,.54,h));
   vec2 p=d.xz/(h+.09)*.054;
   float n=texture2D(grain,p).r*.58+texture2D(grain,2.2*p).r*.25+texture2D(grain,p*5.1).r*.17;
   vec3 c=mix(blue,vec3(3.2,3.3,3.4),smoothstep(.51,.68,n)*.9);
   float sun=max(0.,dot(d,normalize(vec3(-1.15,.59,-1.))));
   gl_FragColor=vec4(c+vec3(1.,.88,.63)*(pow(sun,12.)*.5+pow(sun,450.)*8.),1.);
  }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-2;group.add(sky)
 function terrain(paved){
  const m=new T.MeshLambertMaterial({color:paved?0xc1bcb3:0x77904a,emissive:paved?0x7d7a74:0x4a582a})
  m.customProgramCacheKey=()=>paved?'path':'lawn'
  m.onBeforeCompile=shader=>{
   shader.uniforms.noiseMap={value:grain}
   shader.vertexShader='varying vec2 worldXZ;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    worldXZ=(modelMatrix*vec4(transformed,1.)).xz;
   `)
   shader.fragmentShader='varying vec2 worldXZ;\nuniform sampler2D noiseMap;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 n=texture2D(noiseMap,worldXZ*.41).rgb-.5;
    float cluster=texture2D(noiseMap,worldXZ*.081).r-.5;
   `+(paved?`
    vec2 block=worldXZ/vec2(.52,.26);
    block.x+=.5*mod(floor(block.y),2.);
    vec2 gap=abs(fract(block+.5)-.5);
    vec2 grout=1.-smoothstep(vec2(.005),.016+fwidth(block),gap);
    diffuseColor.rgb*=1.+.38*n.g+.25*n.b+cluster*.19-.31*max(grout.x,grout.y);
   `:`
    diffuseColor.rgb*=1.+n.g*.84+n.b*.67+n.r*.36+vec3(.87,.64,.38)*cluster;
   `))
  }
  return m
 }
 const yard=terrain(false),path=terrain(true)
 plane(yard,8,-.25,0,96,86,0,-pi/2).receiveShadow=true
 for(const z of [-8,-16,11])plane(path,8,-.23,z,82,2.6,0,-pi/2).receiveShadow=true
 for(const x of [-16,1.6,16.9,30])plane(path,x,-.22,0,2.4,68,0,-pi/2).receiveShadow=true
 const batch=new Map()
 function block(x,y,z,w,h,d,m,angle){
  let geo=new T.BoxGeometry(w,h,d)
  geo.rotateY(angle);geo.translate(x,y,z)
  if(!batch.has(m))batch.set(m,[])
  batch.get(m).push(geo)
 }
 function facade(palette){
  const map=texture(1536,1024,(c,w,h)=>{
   function rect(fill,...a){c.fillStyle=fill;c.fillRect(...a)}
   rect(palette[0],0,0,w,h)
   for(let j=0;j<4;j++){
    const y=16+j*252
    rect('#463d3520',0,y,w,8)
    rect('#fff8eebb',0,y+8,w,3)
    rect(palette[1],0,y+31,w,156)
    for(let i=0;i<12;i++){
     const x=12+i*128
     rect('#161e29aa',x,y+40,108,149)
     rect('#ece7db',x+6,y+46,104,144)
     for(const a of [x+11,x+61]){
      const grad=c.createLinearGradient(a,y+51,a,y+182)
      grad.addColorStop(0,pick(['#7895ab','#566c7b','#a8bac2','#8495a0']))
      grad.addColorStop(1,pick(['#152639','#2c4048','#48616f']))
      rect(grad,a,y+51,43,134)
      if(rand()<.52){
       const end=y+55+rand()*120
       rect('#c4c0af',a,y+51,43,end-y-51)
       for(let b=y+51;b<end;b+=5)rect('#30344677',a,b,43,1.8)
      }
      rect('#18233060',a,y+51,43,11);rect('#0a182743',a,y+51,6,134)
     }
     rect('#d3d5d3',x+10,y+98,96,4)
     rect('#49342960',x+2,y+193,112,9);rect('#fff4d9',x,y+189,114,4)
     if(i%4===0){
      rect('#36302b44',x-11,y,6,252);rect('#fffceb77',x-7,y,3,252)
     }
    }
   }
   for(let n=0;n<20000;n++)rect('#4535290b',rand()*w,rand()*h,rand()*3,rand()*28)
   rect('#303c46',0,0,w,14);rect('#00000041',0,14,w,13)
   rect('#4e5761',0,h-48,w,48)
  })
  map.anisotropy=4
  const m=new T.MeshBasicMaterial({map})
  m.color.multiplyScalar(1.38)
  return m
 }
 const facades=[['#d9cdb9','#b99477'],['#c5936f','#915b45'],['#d0d4d0','#757f83'],['#bcbdb2','#a6a6a0']].map(facade)
 const parapet=new T.MeshBasicMaterial({color:0xa0adb4}),trim=new T.MeshBasicMaterial({color:0x566270})
 function building(x,z,w,h,a,m){
  const dx=Math.cos(a),dz=-Math.sin(a),nx=-dz,nz=dx
  plane(m,x,h*.5-.25,z,w,h,a)
  block(x-nx*3,h*.5-.29,z-nz*3,w,h,5.95,trim,a)
  block(x,h-.24,z,w+.14,.12,.43,trim,a)
  block(x,h-.12,z,w+.25,.13,.51,parapet,a)
  for(let i=0;i<4;i++){
   const k=(rand()-.5)*w*.83
   block(x+k*dx-nx*2,h+.2,z+k*dz-nz*2,.68+rand()*2,.7+rand(),1.1,parapet,a)
   block(x+k*dx-nx*2,h+.9,z+k*dz-nz*2,.09,2.1,.09,trim,a)
  }
  for(let i=-1;i<=1;i++)block(x+w*i*dx/3,h*.5,z+w*i*dz/3,.095,h-.6,.19,parapet,a)
 }
 for(let i=-1;i<=1;i++){
  building(7+i*19,-26-rand()*5,18.9,10+rand()*5,0,facades[i+1])
  building(7+i*20,24+rand()*4,19.9,9+rand()*4,pi,facades[i+2])
 }
 for(let i of [-1,1]){
  building(-25,10*i,20,11+rand()*4,pi/2,facades[i+2])
  building(41,10*i,20,12+rand()*3,-pi/2,facades[i+1])
 }
 building(-30,-25,19,9,0,facades[2])
 building(39,-29,26,12,0,facades[1])
 const metal=new T.MeshStandardMaterial({color:0x48515a,metalness:.27,roughness:.43})
 const slats=new T.MeshStandardMaterial({color:0xa98258,roughness:.75})
 for(const [x,z,s] of [[-5,-10.1,1],[9,-10.1,1],[21,-10.1,1],[10,12.4,-1],[21,12.4,-1]]){
  for(const i of [-1,1]){
   block(x+i*.79,.01,z,.054,.48,.41,metal,0)
   block(x+i*.79,.42,z-s*.245,.054,.53,.056,metal,0)
  }
  for(let i=0;i<5;i++)block(x,.24,z+(i-2)*.103,1.87,.044,.094,slats,0)
  for(let i=0;i<3;i++)block(x,.414+i*.101,z-s*.20,1.87,.088,.035,slats,0)
 }
 for(const x of [-10.5,3.3,14.9,27.1])for(const z of [9.47,-13.93]){
  block(x,1.62,z,.088,3.74,.088,metal,0)
  block(x,.22,z,.151,.93,.151,metal,0)
  block(x,3.51,z+.22,.15,.058,.53,metal,0)
  block(x,3.44,z+.55,.33,.13,.61,metal,0)
  block(x,3.37,z+.55,.29,.035,.56,parapet,0)
 }
 for(const [m,parts] of batch){
  const o=new T.Mesh(mergeGeometries(parts),m)
  o.receiveShadow=o.castShadow=m===metal||m===slats
  group.add(o)
  parts.forEach(g=>g.dispose())
 }
 // Branches are drawn from the trunk outwards. Sunlit crowns are built up
 // from individual clusters with perforated edges instead of opaque disks.
 function canopy(hue){
  const map=texture(896,1024,(c,w,h)=>{
   const tips=[]
   function branch(x,y,angle,len,r,n){
    const dx=Math.sin(angle)*len,dy=-Math.cos(angle)*len
    const a=x+dx,b=y+dy
    c.lineCap='round';c.lineWidth=r;c.strokeStyle='#403832'
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.58*dx+rand()*16-8,y+dy*.39,a,b);c.stroke()
    c.lineWidth=r*.26;c.strokeStyle='#84705a'
    c.beginPath();c.moveTo(x-r*.28,y);c.lineTo(a-r*.28,b);c.stroke()
    if(n===0||n<=3&&rand()<.11){tips.push([a,b]);return}
    if(n<=3&&rand()<.66)tips.push([a,b])
    const spread=.24+rand()*.45
    branch(a,b,angle*.71-spread,len*(.63+rand()*.19),r*.64,n-1)
    branch(a,b,angle*.71+spread,len*(.62+rand()*.2),r*.59,n-1)
    if(n>2)branch(a,b,angle*.62+.4*rand()-.2,len*.8,r*.53,n-1)
   }
   branch(w/2,h,.015,261,27,6)
   tips.sort((a,b)=>b[1]-a[1])
   for(const [x,y] of tips){
    const light=rand()*11+(550-y)*.014
    const size=27+rand()*54
    for(let layer=0;layer<3;layer++){
     c.fillStyle='hsl('+(hue+rand()*27-11)+','+(28+rand()*19)+'%,'+(10+layer*10+light)+'%)'
     c.beginPath()
     for(let i=0;i<43;i++){
      const a=rand()*6.28,r=rand()*size,rx=x+r*Math.sin(a)-layer*4,ry=y+r*Math.cos(a)-layer*9
      c.moveTo(rx,ry);c.ellipse(rx,ry,1+rand()*6,1+rand()*3,rand()*3,0,6.29)
     }
     c.fill()
    }
   }
  })
  const m=new T.MeshBasicMaterial({map,alphaTest:.36,side:T.DoubleSide})
  m.color.multiplyScalar(1.35)
  return m
 }
 const foliage=[canopy(88),canopy(107),canopy(76)]
 const shade=new T.MeshBasicMaterial({map:texture(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#14231ad6');g.addColorStop(1,'#14231a00')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 }),transparent:true,depthWrite:false})
 // Group plant cards by species. Even on the upper floor the entire garden
 // costs three opaque draws plus a single transparent contact-shadow layer.
 const plants=new Map()
 function card(m,x,y,z,w,h,angle,rx=0){
  const g=new T.PlaneGeometry(w,h)
  g.rotateX(rx);g.rotateY(angle);g.translate(x,y,z)
  if(!plants.has(m))plants.set(m,[])
  plants.get(m).push(g)
 }
 function tree(x,z,h,a,sink=0){
  card(pick(foliage),x,h*.5-.21-sink,z,h*(.78+rand()*.38),h,a)
  card(shade,x+.65,-.19,z,h*.93,h*.56,0,-pi/2)
 }
 for(let i=0;i<11;i++){
  const x=-20+i*5+rand()*3
  tree(x,-20+rand()*1.8,3+rand()*6,.1)
  tree(x,-23,1.8+rand()*2,.15)
  tree(x,18+rand()*3,4+rand()*6,-.14)
 }
 for(let i=-1;i<=2;i++){
  tree(-14,i*7-4,9+rand()*3,1.27)
  tree(36,i*7-4,7+rand()*4,1.65)
 }
 for(let x of [-9,-3.3,5.6,12.7,22.3])tree(x,-11-rand()*3,4.2+rand()*3.2,rand()*.35-.2)
 tree(-10.8,2.3,8.5,1.6);tree(-12.2,-4.8,7.3,1.25)
 for(let i=0;i<34;i++){
  const x=i*1.35-16
  if([1.6,16.9,-5,9,21].some(k=>Math.abs(x-k)<1.6))continue
  tree(x,-9.6-rand()*.55,2.3+rand()*.55,.04,1.29)
  if(i<14)tree(-8.6+rand()*.36,x,2.6+rand()*.45,1.49,1.46)
 }
 for(let x of [-3,7,14,26])tree(x,14,5+rand()*3,.35)
 for(let i=0;i<21;i++){
  const x=i*1.52-5
  if([10,16.9,21].every(k=>Math.abs(x-k)>1.65))tree(x,12.9+rand()*.45,2.4+rand()*.75,.2,1.41)
 }
 for(let i=0;i<11;i++)tree(32.1,-7+i*1.52,2.5+rand()*.49,1.48,1.46)
 for(const [m,parts] of plants){
  const o=new T.Mesh(mergeGeometries(parts),m)
  o.castShadow=m!==shade
  group.add(o)
  for(const part of parts)part.dispose()
 }
 return group
}
