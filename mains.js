// Coordinates of the fixed 230 V plates. The last two coordinates are
// suggested floor positions for migrating the old per-device outlets.
const S=Math.PI,W=S/2,E=-W
function plate(id,room,x,z,ry,sx,sz,h=.93){
 const floor=room===3?4.1:room===5 ? .034 : 0
 return {id:'AC'+id,room,x,y:floor+h,z,ry,sx,sz,floor}
}
const common=[
 plate('01',0,2.96,-.522,0,1.35,1.94),
 plate('02',0,-4.04,-.522,0,-1.96,2.46),
 plate('03',0,5.827,1.04,E,4.82,1.48),
 plate('04',0,1.57,5.836,S,2.55,4.65),
 plate('11',1,-2.62,-.84,S,-2.62,-2.92),
 plate('12',1,4.14,-.84,S,1.94,-2.92),
 plate('21',2,7.53,-.805,S,9.3,-2.92),
 plate('22',2,14.18,-.805,S,14.2,-2.92),
 plate('31',3,-5.84,-3.56,W,-1.6,-2.87,.31),
 plate('33',3,2.66,5.825,S,3,4.35),
 plate('34',3,11.826,-1.98,E,8.5,-2.56),
 plate('35',3,11.826,1.61,E,8.28,1.88)
]
const lab=[...common,plate('32',3,7.85,-5.84,0,4.04,-2.87,.31)]
const school=[...common,plate('32',3,6.967,-2.63,E,4.04,-2.87),
 plate('41',4,7.7,-.55,0,8.26,1),plate('42',4,14.35,-.55,0,14.2,1)]
const site2=[...lab,plate('51',5,18.99,-.459,0,20.2,1.74),
 plate('52',5,22.51,1.32,E,21.56,2.19),plate('53',5,25,-.459,0,24.94,3.04)]
export const wallPower=s=>s.variant==='school'?school:s.variant==='site2'?site2:lab
export const powerZone=(s,q)=>q.room===3&&s.variant==='school'?+(q.x>7.05):q.room===5?+(q.x>22.6):0
export const maxStrips=20

// Group fixed equipment by its nearest distribution area. Movable
// equipment and strips use their current coordinates instead.
function bank(s,id){
 const site=s.variant==='site2'
 if(s.rackSlots?.[2]?.includes(id)||id==='LT4')return site?'51':'34'
 if(s.rackSlots?.[5]?.includes(id))return '34'
 if(s.rackSlots?.[10]?.includes(id)||s.rackSlots?.[11]?.includes(id))return '02'
 if(s.rackSlots?.[3]?.includes(id)||s.rackSlots?.[4]?.includes(id))return '03'
 if(['PC','PC2','PRT1','AP1'].includes(id))return '11'
 if(['PC3','PC4'].includes(id))return '12'
 if(['PC5','PC6'].includes(id))return '21'
 if(['PC7','PC8'].includes(id))return '22'
 if(['PC9','PC10','PC17','PC18'].includes(id))return '31'
 if(['PC11','PC12','PC19','PC20'].includes(id))return '32'
 if(id==='AP2'||id==='WR1')return '33'
 if(id==='PC13'||id==='PC14')return site?'53':id==='PC13'?'41':'42'
 if(id==='PC15')return '34'
 if(id==='PC16')return '35'
 if(id==='PRT2')return '53'
 if(id==='PH1'||id==='PH2')return '04'
 if(/^LT/.test(id))return '02'
 return '01'
}
export function supplyArea(s,id){
 return s.power?.strips?.[id]||s.wirelessPos?.[id]||s.sandbox?.placed?.find(q=>q.targetId===id)
  ||wallPower(s).find(q=>q.id==='AC'+bank(s,id))
}
export function sameArea(s,a,b){
 return !!a&&!!b&&a.room===b.room&&powerZone(s,a)===powerZone(s,b)
}
export function migrateSockets(s,devices){
 const p=s.power,links=p.sockets
 const old=Object.keys(links).filter(id=>links[id]===true||devices.has(links[id]))
 if(!old.length)return
 const used=new Set(Object.values(links)),groups=new Map()
 // Existing strips keep their positions and output assignments.
 for(const id of old.sort((a,b)=>Number(!!p.strips?.[b])-Number(!!p.strips?.[a]))){
  delete links[id]
  const strip=p.strips?.[id]
  if(!strip&&!devices.has(id))continue
  const area=supplyArea(s,id)
  const choices=wallPower(s).filter(q=>sameArea(s,area,q)).sort((a,b)=>
   Math.hypot(a.x-area.x,a.z-area.z)-Math.hypot(b.x-area.x,b.z-area.z))
  const wall=choices.find(q=>!used.has(q.id)||(!strip&&groups.get(q.id)?.length<4))
  if(!wall)continue
  used.add(wall.id)
  if(strip){links[id]=wall.id;continue}
  if(!groups.has(wall.id))groups.set(wall.id,[])
  groups.get(wall.id).push(id)
 }
 for(const [key,ids] of groups){
  const q=wallPower(s).find(o=>o.id===key)
  const strips=p.strips??={}
  let n=1
  while(strips['EXT'+n])n++
  if(n>maxStrips)continue
  const name='EXT'+n
  strips[name]={x:q.sx,y:q.floor,z:q.sz,ry:0,room:q.room,on:true}
  links[name]=key
  ids.forEach((id,i)=>links[id]=name+'.'+(i+1))
 }
}
