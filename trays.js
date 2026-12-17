// Coordinates in metres. Only the shaft connects floors.
export const nodes={},edges=[],adj={}
for(let f of [0,1]){
 for(let [row,z] of [-5.45,-1.15,1.45,3.8].entries()){
  let xs=[-5.3,-1.8,1.85,5.25,9.3,11.4,14.4,17.35].slice(0,f?6:row>=2?4:8)
  for(let [i,x] of xs.entries()){
   let k=''+f+row+i
   nodes[k]=[x,3.04+4.1*f,z];adj[k]=[]
   if(i)edges.push([''+f+row+(i-1),k])
   if(row)edges.push([''+f+(row-1)+i,k])
  }
 }
}
edges.push(['013','113'])
for(let [a,b] of edges){adj[a].push(b);adj[b].push(a)}
export const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
export function nearest(p){
 return Object.keys(nodes).filter(k=>+k[0]===+(p[1]>=4.1)).sort((a,b)=>dist(p,nodes[a])-dist(p,nodes[b]))[0]
}
export const edgeId=(a,b)=>[a,b].sort().join('-')
export const spans=path=>path.slice(1).map((b,i)=>edgeId(path[i],b))
export function measure(path,a,b){
 if(!path?.length||!a||!b||path.some((k,i)=>!nodes[k]||i&&!adj[k].includes(path[i-1])))return null
 let pts=[a,...path.map(k=>nodes[k]),b]
 let length=pts.slice(1).reduce((sum,p,i)=>sum+dist(p,pts[i]),0)
 return {pts,required:Math.ceil((length+.4)*10)/10}
}
export function occupancy(s,exclude){
 let usage={}
 for(let w of s.cables)if(w!==exclude&&w.via)for(let k of spans(w.via))(usage[k]??=[]).push(w)
 return usage
}
export function recalc(s,anchor){
 for(let w of s.cables)if(w.via){
  let a=anchor(w.a),b=anchor(w.b),m=measure(w.via,a,b)
  w.required=m&&nearest(a)===w.via[0]&&nearest(b)===w.via.at(-1)?m.required:999
 }
 let usage=occupancy(s)
 for(let k of Object.keys(s.ties||{}))if(!usage[k]||usage[k].length<2)delete s.ties[k]
}
