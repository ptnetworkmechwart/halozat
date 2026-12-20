import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {optics} from './optics.js'
import {cabinets,desktopSwitch} from './rackCabinet.js'
import {equipment,updateDisplays} from './equipment.js'
import {interior} from './interior.js'
import {campus} from './campus.js'

// Tileable, multi-scale noise packed into a single texture. Independent of
// the game seed and generated once, even when changing maps or presets.
function makeGrain(){
 const size=512,data=new Uint8Array(size*size*4)
 let seed=12345
 function random(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const mix=(a,b,t)=>a+(b-a)*t
 const layers=[8,16,32,64,128,256].map(n=>{
  const table=Float32Array.from({length:n*n},random)
  return (x,y)=>{
   x*=n/size;y*=n/size
   const i=Math.floor(x),j=Math.floor(y),k=(i+1)%n,l=(j+1)%n
   let u=x-i,v=y-j
   u*=u*(3-2*u);v*=v*(3-2*v)
   return mix(mix(table[j*n+i],table[j*n+k],u),mix(table[l*n+i],table[l*n+k],u),v)
  }
 })
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4
  let sum=0,weight=.5
  for(const noise of layers){sum+=noise(x,y)*weight;weight*=.5}
  data[i]=sum*255;data[i+1]=random()*255;data[i+2]=layers[5](x,y)*255;data[i+3]=255
 }
 const t=new T.DataTexture(data,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
 t.generateMipmaps=true;t.needsUpdate=true
 return t
}

const paint=`
 vec3 wn=abs(inverseTransformDirection(normalize(vNormal),viewMatrix));
 vec2 uvDetail=wn.y>.6?wp.xz:vec2(wn.x>.6?wp.z:wp.x,wp.y);
 vec3 grain=texture2D(surfaceNoise,uvDetail*.95).rgb-.5;
 float cloud=texture2D(surfaceNoise,uvDetail*.143).r-.5;
`
const finishes={
 tile:`
  vec2 cell=uvDetail/.75;
  vec2 gap=abs(fract(cell+.5)-.5);
  vec2 aa=fwidth(cell);
  vec2 grout=1.-smoothstep(-aa*.5,.0025+aa*.5,gap);
  float seal=max(grout.x,grout.y);
  float daylight=smoothstep(.5,5.4,max(-wp.z,-wp.x));
  float pool=.5+.5*cos(wp.x*1.49)*cos(wp.z*1.8);

  float tone=texture2D(surfaceNoise,(floor(cell)+.5)/512.).g-.5;
  float speck=texture2D(surfaceNoise,uvDetail*.42).b;
  diffuseColor.rgb=vec3(.36,.394,.428)*(.78+.22*daylight+.14*pool)*(1.+tone*.085+cloud*.085+grain.g*.38+grain.b*.16+.1*smoothstep(.72,.9,speck)-seal*.39);
 `,
 oak:`
  vec2 board=uvDetail;
  float wave=texture2D(surfaceNoise,board*vec2(.16,.47)).r;
  board.y+=.019*wave;
  float fibre=texture2D(surfaceNoise,board*vec2(.15,3.8)).b;
  float streak=texture2D(surfaceNoise,board*vec2(.14,1.7)).r;
  float ring=sin(39.*streak+143.*board.y);
  float warmth=clamp(streak+.15*ring+(fibre-.5)*.49+grain.g*.13,0.,1.);
  diffuseColor.rgb=mix(vec3(.40,.235,.117),vec3(.73,.489,.244),warmth);
 `,
 paint:`
  diffuseColor.rgb*=1.+grain.g*.155+grain.b*.07+cloud*.08;
  float h=mod(wp.y,4.1);
  diffuseColor.rgb*=.60+.40*smoothstep(.06,.98,min(h,4.10-h));
  diffuseColor.rgb*=.84+.18*smoothstep(.4,2.4,h);
 `,
 brushed:`
  float hair=texture2D(surfaceNoise,uvDetail*vec2(.27,5.)).g;
  diffuseColor.rgb*=.91+hair*.18+grain.b*.07;
 `,
 fabric:`
  vec2 weave=uvDetail*940.;
  float thread=cos(weave.x)*sin(weave.y);
  diffuseColor.rgb*=1.+grain.g*.62+grain.b*.26+thread*.2*(1.-smoothstep(1.,3.,length(fwidth(weave))));
 `,
 ceiling:`
  vec2 cell=uvDetail/.6;
  vec2 gap=abs(fract(cell+.5)-.5);
  vec2 join=1.-smoothstep(vec2(.002),.008+fwidth(cell),gap);
  diffuseColor.rgb*=1.+grain.b*.15+grain.g*.21-.18*max(join.x,join.y);
 `,
 grass:`
  diffuseColor.rgb*=.82+grain.g*.75+grain.b*.7+cloud*.7;
 `,
 woodFloor:`
  vec2 p=uvDetail*vec2(.12,2.4);
  diffuseColor.rgb*=.84+.32*texture2D(surfaceNoise,p).r+.2*grain.b;
 `
}

function finishMaterial(original,kind,grain,lens){
 const floor=kind==='tile'||kind==='woodFloor'
 const m=original.clone()
 m.roughness=({tile:.58,oak:.47,brushed:.38,fabric:.92,paint:.8,woodFloor:.44})[kind]||.87
 m.metalness=kind==='brushed' ? .55 : .015
 if(kind==='tile')m.map=null
 m.customProgramCacheKey=()=>kind
 m.onBeforeCompile=shader=>{
  shader.uniforms.surfaceNoise={value:grain}
  shader.vertexShader='varying vec3 wp;\n'+shader.vertexShader.replace('#include <project_vertex>',`
   #include <project_vertex>
   wp=(vec4(mvPosition.xyz-viewMatrix[3].xyz,0.)*viewMatrix).xyz;
  `)
  shader.fragmentShader='varying vec3 wp;\nuniform sampler2D surfaceNoise;\n'+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+paint+finishes[kind])
   .replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.1*grain.b+.16*cloud,.16,.99);
   `)
  if(floor){
   Object.assign(shader.uniforms,{mirrorMap:lens.reflection,mirrorProjection:lens.projector,mirrorHeight:lens.level})
   shader.fragmentShader='uniform sampler2D mirrorMap;uniform mat4 mirrorProjection;uniform float mirrorHeight;\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',`
    if(abs(wp.y-mirrorHeight)<.06){
     vec4 coord=mirrorProjection*vec4(wp,1.);
     vec2 st=coord.xy/coord.w+(grain.rb+grain.gb)*.003;
     vec3 bounce=textureLod(mirrorMap,st,2.9+cloud*2.+grain.b*.53).rgb;
     float f=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight=mix(outgoingLight,min(bounce,vec3(3.)),.099+.34*f);
    }
    #include <opaque_fragment>
   `)
  }
 }
 return m
}

export function detailScene({scene,renderer,texture,tile,floorTile,city,woodFloor,ao,key,lampTop,monitors,glassMat,deskTop,doors,pcGroups,chairs,rackHousings,wrGroup,wrShelf,notebooks,prtGroups,srvDesk,schoolGroup,reduceMotion}){
 const grain=makeGrain(),outdoors=campus(texture,grain)
 const windows=[],floors=[],swaps=[],surfaces=new Map(),lights=[]
 const lens=optics(renderer,scene,floors)
 // PMREM also requires a floating-point colour attachment. Retain the
 // ordinary lights on WebGL 2 drivers that only render to 8-bit targets.
 let environment=null
 if(lens.hdr){
  const pmrem=new T.PMREMGenerator(renderer)
  const room=new RoomEnvironment()
  environment=pmrem.fromScene(room,.02,.1,100,{size:128}).texture
  pmrem.dispose();room.dispose()
 }
 const panels=new Map(),mobileShadows=[],minis=[]
 const falloff=texture(256,256,(c,w,h)=>{
  const image=c.createImageData(w,h)
  for(let i=0;i<w*h;i++){
   const x=(i%w-128)/128,z=((i>>8)-128)/128
   const r=(x**4+z**4)**.25
   const a=Math.max(0,1-r*r)
   image.data[i*4+3]=255*a*a
  }
  c.putImageData(image,0,0)
 })
 const footShadow=new T.MeshBasicMaterial({map:falloff,transparent:true,opacity:.32,depthWrite:false})
 function glazing(opacity){
  const m=new T.MeshStandardMaterial({color:0xb1d1e9,transparent:true,opacity,metalness:.15,roughness:.23,depthWrite:false})
  m.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
    diffuseColor.a+=.38*grazing;
    #include <opaque_fragment>
   `)
  }
  return m
 }
 const cityGlass=glazing(.084)
 function surface(m){
  if(m===ao)return footShadow
  if(m.map===city)return cityGlass
  if(panels.has(m.map)){
   const lcd=new T.MeshStandardMaterial({color:0x090d12,emissive:0xffffff,emissiveMap:m.map,emissiveIntensity:1.04,metalness:.34,roughness:.225})
   lcd.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
     float light=smoothstep(.03,.54,r.y+.18*abs(r.x));
     float strip=1.-smoothstep(.032,.15,abs(r.y-.42-.08*r.x));
     // Soft room reflections on the glass. Keep the centre clear for text.
     vec2 uv=vEmissiveMapUv;
     vec2 pane=(uv-.5)*vec2(.74,.5)+vec2(r.x*.5,r.y*.36);
     float window=1.-smoothstep(.22,.31,abs(pane.y-.13));
     float blinds=smoothstep(.02,.13,abs(fract(pane.x*5.)-.5));
     float reflection=window*blinds*smoothstep(.22,.71,abs(pane.x));
     float corner=smoothstep(.13,.74,length(uv-.5));
     outgoingLight+=vec3(.74,.87,1.)*(.024*light+.013*strip+.008*corner+.042*reflection+.004*(1.+r.x));
     #include <opaque_fragment>
    `)
   }
   panels.get(m.map).lcd=lcd
   return lcd
  }
  if(m===glassMat)return glazing(.185)
  if(m.map===tile||m.map===floorTile)return finishMaterial(m,'tile',grain,lens)
  if(m===woodFloor)return finishMaterial(m,'woodFloor',grain,lens)
  const c=m.color?.getHex()
  if(m.isMeshBasicMaterial&&!m.map&&c===0xf9fbfd){
   const emit=m.clone();emit.color.multiplyScalar(5.2);return emit
  }
  if(!m.isMeshStandardMaterial||m.map||m.transparent)return
  let kind
  if(c===deskTop||c===0x78350f)kind='oak'
  if(c===0x283a54||c===0x2d415e)kind='fabric'
  if([0x6b7785,0xb7c2cc,0x89949e,0x9caab5,0x94a3b8,0x223041,0x475569,0x334155,0x64748b,0x1b222c,0x2c3643,0x1c3455,0x304c70,0xb7c5d6].includes(c))kind='brushed'
  if([0xe6ebf1,0xe4e9f0,0xf5ede0,0xd5dce4,0xe2e8f0,0xcbd5e1,0xdbe2ea].includes(c))kind='paint'
  if(c===0xeef2f6||c===0xf3ece1)kind='ceiling'
  if(c===0x3f7d32||c===0x5d9b49)kind='grass'
  if(kind)return finishMaterial(m,kind,grain,lens)
 }
 let gear
 function register(root,on=false){
  for(const m of monitors)panels.set(m.tex,m)
  root.traverse(o=>{
   if(o.userData.switchFront){
    desktopSwitch(o)
    minis.push(o);o.visible=on
    return
   }
   if(o.parent?.userData.rackParts||o.userData.machined)return
   if(o.isPointLight||o.isHemisphereLight||o===lampTop)lights.push([o,o.intensity,o.color.clone()])
   if(!o.isMesh||!o.material)return
   const m=o.material
   if(m.isMeshStandardMaterial&&!m.transparent&&!o.castShadow&&!o.receiveShadow){
    mobileShadows.push(o)
    o.castShadow=o.receiveShadow=on
   }
   if(m.map===city)windows.push(o)
   if(!surfaces.has(m))surfaces.set(m,surface(m))
   const next=surfaces.get(m)
   if(next){
    swaps.push([o,m,next])
    if(on)o.material=next
   }
   if(m.map===floorTile||m.map===tile||m===woodFloor)floors.push(o)
  })
  gear?.syncNotebooks(on)
 }
 register(scene)
 gear=equipment({texture,pcGroups,srvDesk,notebooks,prtGroups,schoolGroup,reduceMotion})
 gear.syncNotebooks(false)
 const cabinetsVisible=cabinets({rackHousings,texture,wrGroup,wrShelf})
 const decorate=interior({windows,doors,pcGroups,chairs,texture,footShadow})
 scene.add(outdoors)
 const sun=new T.DirectionalLight(0xffe6c6,1.52)
 sun.target.position.set(9,3,0)
 sun.position.copy(sun.target.position).add(new T.Vector3(-1.15,.59,-1).multiplyScalar(23))
 sun.castShadow=true
 const size=Math.min(3072,renderer.capabilities.maxTextureSize)
 sun.shadow.mapSize.set(size,size)
 Object.assign(sun.shadow.camera,{left:-20,right:20,top:13,bottom:-13,near:1,far:68})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.intensity=.98;sun.shadow.bias=-.00015;sun.shadow.normalBias=.018
 scene.add(sun,sun.target)
 function enable(on){
  lampTop.shadow.intensity=on ? .38 : 1
  gear.enable(on)
  cabinetsVisible(on)
  for(const g of minis)g.visible=on
  decorate(on)
  for(const o of mobileShadows)o.castShadow=o.receiveShadow=on
  outdoors.visible=sun.visible=on
  scene.environment=on?environment:null
  scene.environmentIntensity=on ? .142 : 1
  scene.fog.density=on ? .017 : .014
  key.intensity=on ? .36 : 1.18
  for(const [o,m,next] of swaps)if(o.material===(on?m:next))o.material=on?next:m
  for(const [light,i,c] of lights){
   light.color.copy(c);light.intensity=i
   if(!on)continue
   if(light.isHemisphereLight){
    light.intensity=environment ? .97 : 1.14;light.color.set(0xd5e4ff)
   }else if(light.position.y<3&&light.isPointLight)light.intensity=i*.28
   else light.intensity=i*1.13
  }
  if(!on){
   lens.release()
   sun.shadow.map?.dispose()
   sun.shadow.map=null
  }
 }
 return {enable,register,render(camera,closeup){gear.update(camera);updateDisplays(monitors,texture);lens.draw(camera,closeup)}}
}
