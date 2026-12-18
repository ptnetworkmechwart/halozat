// The print queue is a history. Physical sheets survive clearing the queue.
export const sheetsAt=(s,at)=>Object.values(s.sheets||{}).filter(sheet=>sheet.at===at&&!sheet.owner)
export const inHand=(s,name)=>Object.values(s.sheets||{}).find(sheet=>sheet.owner===name)
export function issueSheet(s,printer,job){
 s.sheets??={}
 let id=String(job.id)
 while(s.sheets[id])id+='x'
 s.sheets[id]={id,at:printer,title:job.title.slice(0,120),body:job.body.slice(0,2500),from:job.from}
}
export function pickSheet(s,id,owner){
 const sheet=s.sheets?.[id]
 if(!sheet||sheet.owner||!owner||inHand(s,owner))return false
 sheet.owner=owner
 return true
}
export function putSheet(s,owner,to){
 const sheet=inHand(s,owner)
 if(!sheet)return false
 if(to==='bin')delete s.sheets[sheet.id]
 else{
  if(to)sheet.at=to
  delete sheet.owner
 }
 return true
}
export function releaseSheets(s){
 for(const sheet of Object.values(s.sheets||{}))delete sheet.owner
}
