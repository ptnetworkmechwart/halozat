// The advanced path is allocated only on explicit selection of detailed graphics.
// Keep the HUD, topology and text outside the 3D colour pipeline.
import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'

const vertexShader=`
 varying vec2 vUv;
 void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const common=`
 varying vec2 vUv;
 uniform highp sampler2D sceneDepth;
 uniform vec2 pixel;
 uniform mat4 inverseLens;
 vec3 positionAt(vec2 uv){
  ivec2 at=clamp(ivec2(uv/pixel),ivec2(0),textureSize(sceneDepth,0)-ivec2(1));
  float z=texelFetch(sceneDepth,at,0).x;
  uv=(vec2(at)+.5)*pixel;
  vec4 p=inverseLens*vec4(vec3(uv,z)*2.-1.,1.);
  return p.xyz/p.w;
 }
`
// Reconstruct the local tangent plane from the shorter one-sided differences.
// Two radii preserve fine creases without giving distant objects dark outlines.
const occlusion=common+`
 vec3 axis(vec2 at,vec2 delta,vec3 p){
  vec3 a=positionAt(at+delta)-p, b=p-positionAt(at-delta);
  if(dot(a,a)==0.)return b;
  if(dot(b,b)==0.)return a;
  return abs(a.z)<abs(b.z)?a:b;
 }
 void main(){
  vec2 center=(floor(vUv/pixel)+.5)*pixel;
  vec3 p=positionAt(center);
  vec3 n=normalize(cross(axis(center,vec2(2.*pixel.x,0.),p),axis(center,vec2(0.,2.*pixel.y),p)));
  float theta=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec2 dir=vec2(cos(theta),sin(theta));
  vec2 radius=min(.2,.21/max(.1,-p.z))/vec2(inverseLens[0][0],inverseLens[1][1]);
  float shade=0.;
  for(int i=0;i<14;i++){
   float t=(float(i)+1.)/14.;
   vec2 tap=center+dir*(radius*t*t+pixel*1.25);
   vec3 d=positionAt(tap)-p;
   float len=length(d);
   float vis=max(0.,dot(n,d)/max(len,.0002)-.075-.0006/max(len,.0002));
   shade+=vis*(1.-smoothstep(.06,.52,len));
   dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
  }
  gl_FragColor=vec4(max(.26,1.-shade*.244),-p.z/(2.-p.z),0.,1.);
 }
`
const finish=common+`
 uniform highp sampler2D beauty,contact;
 uniform vec2 aoPixel;
 uniform float strength;
 float gather(float z){
  vec2 sum=vec2(0.);
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 tap=texture2D(contact,vUv+vec2(float(i),float(j))*aoPixel).rg;
   float d=(2.*tap.y/max(.0001,1.-tap.y)-z)/(.013+.019*z);
   float w=1./(1.+d*d);
   sum+=vec2(tap.x,1.)*w;
  }
  return (sum.x+.01)/(sum.y+.01);
 }
 vec3 glare(float level){
  vec3 light=textureLod(beauty,vUv,level).rgb;
  return max(light-.72,0.);
 }
 void main(){
  vec3 lit=texture2D(beauty,vUv).rgb;
  float ao=gather(-positionAt(vUv).z);
  lit*=mix(1.,ao,strength*.5);
  lit+=strength*(.058*glare(2.)+.075*glare(4.)+.06*glare(6.));
  vec2 d=vUv-.5;
  lit*=1.045-.41*dot(d,d)*strength;
  // A soft shoulder preserves the colour of the walls near the windows.
  lit=max(vec3(0.),lit-.0034);
  lit*=.92+.10*smoothstep(vec3(.04),vec3(.44),lit);
  lit*=vec3(1.,1.,1.018);
  vec3 excess=max(lit-.48,0.);
  lit=min(lit,vec3(.48))+.52*(1.-exp(-excess*1.92));
  gl_FragColor=vec4(lit,1.);
  #include <colorspace_fragment>
 }
`

export function optics(renderer,scene,floors){
 const gl=renderer.getContext()
 const hdr=!!gl.getExtension('EXT_color_buffer_float')
 const type=hdr?T.HalfFloatType:T.UnsignedByteType
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES)
 const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES)
 const msaa=[4,2].find(n=>samples?.includes(n)&&depthSamples?.includes(n))||0
 const beauty=new T.WebGLRenderTarget(1,1,{
  type,samples:msaa,depthTexture:new T.DepthTexture(1,1),
  minFilter:T.LinearMipMapLinearFilter,generateMipmaps:true
 })
 const contact=new T.WebGLRenderTarget(1,1,{type,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 const uniforms={
  pixel:{value:new T.Vector2()},aoPixel:{value:new T.Vector2()},
  inverseLens:{value:new T.Matrix4()},strength:{value:1},
  sceneDepth:{value:beauty.depthTexture},beauty:{value:beauty.texture},contact:{value:contact.texture}
 }
 const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const pass=fragmentShader=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,depthTest:false,depthWrite:false})
 const shade=pass(occlusion),compose=pass(finish)
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shade)
 quad.frustumCulled=false
 // A single oblique reflection camera follows the current storey. The floor
 // samples a rough mip level so the finish reads as polished vinyl, not glass.
 const mirror=new Reflector(new T.PlaneGeometry(1,1),{multisample:0})
 mirror.rotation.x=-Math.PI/2
 const target=mirror.getRenderTarget()
 target.texture.type=type
 target.texture.generateMipmaps=true
 target.texture.minFilter=T.LinearMipmapLinearFilter
 const reflection={value:target.texture},projector={value:new T.Matrix4()},level={value:-20}
 const inverseFloor=new T.Matrix4()
 // The old projector still maps world positions into the previous image.
 // With a blurred floor this permits small head movements without a second
 // scene render on every frame. Refresh immediately on cuts or shadow edits.
 const eye=new T.Vector3(),rotation=new T.Quaternion(),projection=new T.Matrix4()
 let stamp=-Infinity,lastFloor=-1
 function reflect(camera,closeup){
  level.value=-20
  if(closeup||camera.rotation.x>.7)return
  const p=camera.position
  const y=p.y>5.1?4.1:p.x>18.35 ? .034 : 0
  if(p.y-y<.1)return
  level.value=y
  const now=performance.now()
  if(y===lastFloor&&!renderer.shadowMap.needsUpdate&&now-stamp<175&&
     eye.distanceToSquared(p)<.14*.14&&Math.abs(rotation.dot(camera.quaternion))>.99975&&
     projection.equals(camera.projectionMatrix))return
  eye.copy(p);rotation.copy(camera.quaternion);projection.copy(camera.projectionMatrix)
  stamp=now;lastFloor=y
  mirror.position.y=y+.008
  mirror.updateMatrixWorld()
  camera.updateMatrixWorld()
  const hidden=floors.filter(o=>o.visible)
  for(const o of hidden)o.visible=false
  try{
   mirror.onBeforeRender(renderer,scene,camera)
   projector.value.multiplyMatrices(mirror.material.uniforms.textureMatrix.value,inverseFloor.copy(mirror.matrixWorld).invert())
  }finally{for(const o of hidden)o.visible=true}
 }
 function draw(camera,closeup){
  const w=Math.max(1,renderer.domElement.width),h=Math.max(1,renderer.domElement.height)
  const aw=Math.ceil(w/2),ah=Math.ceil(h/2)
  beauty.setSize(w,h)
  contact.setSize(aw,ah)
  const mw=Math.min(640,aw),mh=Math.min(416,ah)
  if(target.width!==mw||target.height!==mh){target.setSize(mw,mh);lastFloor=-1}
  uniforms.pixel.value.set(1/w,1/h)
  uniforms.aoPixel.value.set(1/aw,1/ah)
  uniforms.inverseLens.value.copy(camera.projectionMatrixInverse)
  uniforms.strength.value=closeup ? .38 : 1
  reflect(camera,closeup)
  renderer.setRenderTarget(beauty)
  renderer.render(scene,camera)
  renderer.setRenderTarget(contact)
  quad.material=shade
  renderer.render(quad,screen)
  renderer.setRenderTarget(null)
  quad.material=compose
  renderer.render(quad,screen)
 }
 function release(){
  lastFloor=-1
  for(const rt of [beauty,contact,target])rt.dispose()
 }
 return {draw,reflection,projector,level,release,hdr}
}
