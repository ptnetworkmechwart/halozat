// Direct single-pass hardware WebGL render (eliminates offscreen MSAA resolve & extra full-screen quad latency)
export function film(renderer){
 return (scene,camera)=>{
  renderer.render(scene,camera)
 }
}
