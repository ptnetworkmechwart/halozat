import {WebGLRenderer,BoxGeometry,CylinderGeometry,TorusGeometry,SphereGeometry,MeshLambertMaterial} from 'three'

const storageKey='netshift.graphics'
const profiles=['auto','fast','detail']

// Only measure uninterrupted 3D frames. A menu, background tab or deliberate idle
// frame cap should never be mistaken for a slow graphics card.
export function qualityController(software=false){
 let level=0,count=0,elapsed=0,slow=0,fps=0
 function reset(mode){
  level=mode==='detail'?0:software?2:mode==='fast'?1:0
  count=elapsed=slow=fps=0
 }
 function sample(ms,adaptive=true){
  if(!(ms>0)){count=elapsed=slow=0;return false}
  elapsed+=ms;count++
  if(ms>28)slow++
  if(elapsed<900||count<4)return false
  fps=Math.round(1000*count/elapsed)
  const reduce=adaptive&&slow>=count*.6&&fps<(level?27:38)&&level<3
  count=elapsed=slow=0
  if(reduce)level=fps<16?Math.max(2,level+1):level+1
  return reduce
 }
 return {reset,sample,get level(){return level},get fps(){return fps}}
}

// Adjust only the 3D drawing buffer in detailed mode. Use distinct down/up
// thresholds and long recovery windows so an isolated stutter has no effect.
export function detailBudget(){
 let tier=0,frames=0,total=0,slow=0,quick=0
 function clear(){frames=total=slow=quick=0}
 function sample(ms){
  if(!(ms>0)||ms>250){clear();return false}
  frames++;total+=ms
  if(ms>25)slow++
  if(ms<19)quick++
  if(total<1500||frames<8)return false
  if(slow>=frames*.63&&tier<2){tier++;clear();return true}
  if(quick>frames*.9&&tier>0){
   if(total<6000)return false
   tier--;clear();return true
  }
  clear();return false
 }
 return {sample,reset(){tier=0;clear()},get scale(){return [1,.88,.78][tier]}}
}

export function film(canvas,scene){
 let mode='auto'
 try{const value=localStorage.getItem(storageKey);if(profiles.includes(value))mode=value}catch{}
 // The detailed path already multisamples its off-screen target. Avoid
 // allocating another full-size multisampled buffer for the final quad.
 const options={powerPreference:'high-performance',alpha:true}
 const wantAA=mode==='auto'&&navigator.hardwareConcurrency>4
 const context=wantAA&&canvas.getContext('webgl2',{...options,antialias:true,failIfMajorPerformanceCaveat:true})
 const renderer=new WebGLRenderer({canvas,...options,context:context||null,antialias:false})
 const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 const software=!!(debug&&/swiftshader|llvmpipe|software renderer|basic render/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)))
 const quality=qualityController(software),budget=detailBudget()
 let rack=false,fast=false,advanced,buildDetail,active=false
 const shapes=[],surfaces=[],lambert=new Map()
 function collectDetails(o){
  const geo=o.geometry,p=geo?.parameters
  const mat=o.material
  if(mat?.isMeshStandardMaterial&&!mat.transparent){
   if(!lambert.has(mat)){
    const simple=new MeshLambertMaterial({map:mat.map,side:mat.side,vertexColors:mat.vertexColors})
    simple.color=mat.color // preserve live colours, e.g. the cable in hand
    lambert.set(mat,simple)
   }
   surfaces.push([o,mat,lambert.get(mat)])
  }
  if(geo?.type==='TorusGeometry'&&p.tubularSegments>12){
   shapes.push([o,geo,new TorusGeometry(p.radius,p.tube,5,12,p.arc)])
  }else if(geo?.type==='SphereGeometry'&&p.widthSegments>10){
   shapes.push([o,geo,new SphereGeometry(p.radius,10,6,p.phiStart,p.phiLength,p.thetaStart,p.thetaLength)])
  }else if(geo?.type==='RoundedBoxGeometry'){
   shapes.push([o,geo,new BoxGeometry(p.width,p.height,p.depth)])
  }else if(geo?.type==='CylinderGeometry'&&p.radialSegments>10){
   shapes.push([o,geo,new CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,10,p.heightSegments,p.openEnded,p.thetaStart,p.thetaLength)])
  }
 }
 function resize(){
  // Keep the rack readable and the HTML interface at native resolution.
  const pixels=rack&&fast?1150000:[2950000,760000,360000,205000][quality.level]
  const ratio=Math.min(devicePixelRatio,fast?1:1.6,Math.sqrt(pixels/Math.max(1,innerWidth*innerHeight)))*(active&&!rack?budget.scale:1)
  if(canvas.width!==Math.floor(innerWidth*ratio)||canvas.height!==Math.floor(innerHeight*ratio)){
   renderer.setDrawingBufferSize(innerWidth,innerHeight,ratio)
  }
 }
 function apply(){
  if(active){advanced.enable(false);active=false}
  fast=quality.level>0
  renderer.shadowMap.enabled=!fast
  renderer.shadowMap.needsUpdate=!fast
  scene.traverse(o=>{
   if(o.isPointLight||o.isSpotLight)o.visible=!fast
   if(o.isHemisphereLight)o.intensity=fast?2.45:1.55
  })
  for(let [mesh,full,simple] of shapes)mesh.geometry=fast?simple:full
  for(let [mesh,full,simple] of surfaces){
   if(mesh.material===full||mesh.material===simple)mesh.material=fast?simple:full
  }
  if(mode==='detail'){
   advanced??=buildDetail()
   advanced.enable(true);active=true
  }
  document.body.classList.toggle('detailGraphics',active)
  document.body.classList.toggle('fastGraphics',fast)
  resize()
 }
 function select(value){
  if(!profiles.includes(value))return
  mode=value;budget.reset();quality.reset(mode);apply()
  try{localStorage.setItem(storageKey,mode)}catch{}
 }
 function measure(ms){
  if(quality.sample(ms,mode!=='detail'))apply()
  if(active&&budget.sample(rack?0:ms))resize()
 }
 function render(camera,closeup=false){
  if(rack!==closeup){rack=closeup;resize()}
  if(active)advanced.render(camera,closeup)
  else renderer.render(scene,camera)
 }
 function init(factory){buildDetail=factory;scene.traverse(collectDetails);quality.reset(mode);apply()}
 // Mobile devices can be created after the player changes quality.
 function register(group){advanced?.register(group,active)}
 return {renderer,render,init,register,resize,select,measure,get mode(){return mode},get fast(){return fast},get fps(){return quality.fps}}
}
