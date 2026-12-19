// Oriented rectangles in the XZ plane, using the same +Y rotation as Three.
export function footprint(kind,x,z,a=0){
 const box=(w,d,u=0,v=0)=>({x:x+u*Math.cos(a)+v*Math.sin(a),z:z-u*Math.sin(a)+v*Math.cos(a),a,w,d})
 if(kind==='mini'||kind==='notebook')return [box(.82,.56)]
 if(kind==='strip')return [box(1.02,.24)]
 if(kind==='pc')return [box(2.18,1),box(.82,.88,-.298,1.02)]
 if(kind==='srv')return [box(.94,.58)]
 if(kind==='wr')return [box(.74,.48)]
 if(kind==='ph1'||kind==='ph2')return [box(.52,.4)]
 return [box(.68,.52)]
}
export function overlaps(a,b,gap=.04){
 const dx=b.x-a.x,dz=b.z-a.z
 if(Math.abs(dx)+Math.abs(dz)>a.w+a.d+b.w+b.d+gap*2)return false
 const angle=(a.a||0)-(b.a||0),c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
 for(const [p,q] of [[a,b],[b,a]]){
  const co=Math.cos(p.a||0),si=Math.sin(p.a||0)
  if(Math.abs(dx*co-dz*si)>(p.w+q.w*c+q.d*s)*.5+gap||
     Math.abs(dx*si+dz*co)>(p.d+q.d*c+q.w*s)*.5+gap)return false
 }
 return true
}
export function inside(b,x,z,pad=.2){
 let dx=x-b.x,dz=z-b.z,c=Math.cos(b.a||0),s=Math.sin(b.a||0)
 return Math.abs(dx*c-dz*s)<b.w/2+pad&&Math.abs(dx*s+dz*c)<b.d/2+pad
}
const zones=[
 [-5.62,5.62,-.42,5.58,0],[-5.62,5.62,-5.62,-.95,1],[6.26,17.55,-5.62,-.95,2],
 [6.26,17.55,-.42,5.58,4],[18.82,22.34,-.18,5.56,5],[22.87,26.94,-.18,5.56,5]
]
export function placementRoom(parts,y,site,school){
 if(y!==0&&y!==4.1)return -1
 let areas=y===0?zones.filter(q=>q[4]===4?school:q[4]!==5||site):
  school?[[-5.65,6.78,-5.62,5.6,3],[7.32,11.58,-5.62,5.6,3]]:[[-5.65,11.58,-5.62,5.6,3]]
 for(let [left,right,top,bottom,room] of areas)if(parts.every(b=>{
  let c=Math.abs(Math.cos(b.a)),s=Math.abs(Math.sin(b.a))
  let hw=(c*b.w+s*b.d)/2,hd=(c*b.d+s*b.w)/2
  return b.x-hw>=left&&b.x+hw<=right&&b.z-hd>=top&&b.z+hd<=bottom
 }))return room
 return -1
}
