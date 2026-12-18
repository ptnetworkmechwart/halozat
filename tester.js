import {portInfo} from './live.js'
import {wire,state,other,dev,portname,adminForWall,wallForAdmin,label,types} from './physical.js'
import {effectivePeer} from './sim.js'
function paired(s,p){
 let k=portname(p)
 if(dev(p)==='WO')return wire(s,'WA:'+adminForWall(k))||!wire(s,'WP:'+k)?'WA:'+adminForWall(k):'WP:'+k
 if(dev(p)==='WA')return 'WO:'+wallForAdmin(k)
 if(dev(p)==='WP')return 'WO:'+k
 if(dev(p)==='RISER')return 'RISER:'+(k.startsWith('DN')?'UP':'DN')+k.slice(2)
}
export function lineReport(s,w){
 let ends=[],seen=new Set([w])
 for(let start of [w.a,w.b]){
 let cur=start,ports=[cur],fault=''
 while(paired(s,cur)){
 let next=paired(s,cur),cable=wire(s,next)
 ports.push(next)
 if(!cable){fault='Üres aljzat · '+label(next);break}
 if(seen.has(cable)){fault='Visszahurkolt kábel';break}
 seen.add(cable)
 cur=other(cable,next);ports.push(cur)
 }
 ends.push({ports,cur,fault})
 }
 let status=[...seen].map(q=>state(s,q)).find(t=>!['UP','COM'].includes(t))
 let [a,b]=ends
 const info=ends.map(({cur})=>portInfo(s,cur)).filter(Boolean)
 const pending=info.find(t=>/Listening|Learning|Blocking|Discarding|negotiation|LACP|PAgP|err-disabled/.test(t))
 let failure=pending||a.fault||b.fault||({'POWER':'Nincs tápellátás','SHORT':'Rövid kábel vagy elmozdított végpont','MDI-X':'Hibás érpárkiosztás','DOWN':'Inaktív vagy leállított port','WALL':'Hiányzó PC-kapcsolat'})[status]
 if(!failure&&w.type!=='con'&&(effectivePeer(s,a.cur)!==b.cur||effectivePeer(s,b.cur)!==a.cur))failure='Hibás fali párosítás'
 let settings=ends.map(({cur})=>{
 let p=s.devices[dev(cur)]?.ports[portname(cur)]
 if(!p)return ''
 let desc=!p.up?'shutdown':dev(cur).startsWith('SW')?(p.mode==='trunk'?'trunk · natív VLAN '+p.native+' · engedélyezett '+p.allow:'access · VLAN '+p.access):p.ip||'nincs IPv4-cím'
 return [label(cur),desc,portInfo(s,cur)].filter(Boolean).join(' · ')
 }).filter(Boolean)
 let [x,y]=ends.map(({cur})=>s.devices[dev(cur)]?.ports[portname(cur)])
 let warn=x?.mode==='trunk'&&y?.mode==='trunk'&&x.native!==y.native?'Eltérő natív VLAN a két trunkporton.':''
 return {path:[...a.ports.reverse(),...b.ports].map(label),settings,failure,warn,status:pending&&!pending.includes('err-disabled')?'VÁR':failure?'HIBA':w.type==='con'?'COM':'UP'}
}
export function panel(s,esc){
 let rows=s.cables.map((w,i)=>{
 let r=lineReport(s,w)
 return `<article class="traceRow"><span class="traceState ${r.failure?'err':r.warn?'warn':''}">${r.status}</span><div><b>${esc(r.path.join('  →  '))}</b><p>${esc(r.settings.join('   /   ')||types[w.type].name)}</p>${r.failure||r.warn?`<strong>${esc(r.failure||r.warn)}</strong>`:''}</div><input value="${esc(w.tag)}" data-label="${i}" maxlength="32" aria-label="Kábelcímke ${i+1}" placeholder="Címke · ${i+1}"></article>`
 })
 return `<div class="tracePanel"><div class="row"><button class="action ghost" data-do="map5">‹ Térkép</button><h2>Kábelvizsgáló</h2></div><p>Minden sor egy fizikai kábel két végpontját követi a passzív aljzatokon át. Az UP jelzés az élő fizikai kapcsolatot mutatja. A kábelcímkéket a játék automatikusan menti.</p>${rows.join('')||'<h3>Még nincs bekötve kábel.</h3>'}</div>`
}

