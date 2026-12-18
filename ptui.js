import {timedCommand} from './liveUI.js'
import {ask} from './leases.js'
import {serverConf,serverDiag,serverCmd,wirelessConf,wifiConnected,printerConf,dhcpDetail,diagnostics,valid,ipok,effectivePeer} from './sim.js'
import {allClients,allEndpoints,phones,names,client,present,peer,wire,label} from './physical.js'
import {server6,global6,linklocal,canon} from './ipv6.js'
const validBits=b=>/^\d+$/.test(String(b||'').trim())&&Number(b)>=1&&Number(b)<=128
const validGW=a=>global6(a)||linklocal(a)

const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const splitIp=ip=>{let a=String(ip||'0.0.0.0').trim().split('.');return [0,1,2,3].map(i=>Number.isFinite(Number(a[i]))&&a[i]!==''?String(Math.max(0,Math.min(255,parseInt(a[i],10)))): '0')}
const joinIp=(a,b,c,d)=>[a,b,c,d].map(x=>Math.max(0,Math.min(255,parseInt(x,10)||0))).join('.')
const ipToNum=ip=>ip.split('.').reduce((a,b)=>((a<<8)+(Number(b)&255))>>>0,0)
const numToIp=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255].join('.')

const PT_SERVICES=['HTTP','DHCP','DHCPv6','TFTP','DNS','SYSLOG','AAA','NTP','EMAIL','FTP','IoT','VM Management','Radius EAP','PRP']

let srvState={top:'Services',svc:'DHCP',cfg:'FastEthernet0',desk:'',selPool:-1,selDns:-1,editFile:null,showCache:false}

export function resetPTServerTab(tab){
 if(tab==='net'||tab==='config')srvState.top='Config'
 else if(tab==='cmd')srvState={...srvState,top:'Desktop',desk:'cmd'}
 else if(tab==='dhcp'){srvState.top='Services';srvState.svc='DHCP'}
 else if(tab==='dns'){srvState.top='Services';srvState.svc='DNS'}
 else if(tab==='http'){srvState.top='Services';srvState.svc='HTTP'}
 else if(!srvState.top)srvState.top='Services'
}

function poolRowObj(q){
 let start=q.start||q.net||'0.0.0.0',mask=q.mask||'0.0.0.0'
 let maxU=q.maxUsers
 if(!maxU){
  if(ipok(q.start)&&ipok(q.end)&&ipok(mask)&&mask!=='0.0.0.0'){
   maxU=Math.max(1,ipToNum(q.end)-ipToNum(q.start)+1)
  }else if(ipok(mask)&&mask!=='0.0.0.0'){
   let hosts=Math.max(0,((~ipToNum(mask))>>>0)-1)
   maxU=Math.min(512,hosts||512)
  }else maxU=512
 }
 return {name:q.name||'serverPool',gw:q.gw||'0.0.0.0',dns:q.dns||'0.0.0.0',start,mask,maxUsers:maxU,tftp:q.tftp||'0.0.0.0',wlc:q.wlc||'0.0.0.0'}
}

function syncIndexHtmlToHttp(h,content){
 let tm=content.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
 let hm=content.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
 let stripped=content.replace(/<style[\s\S]*?<\/style>/gi,'').replace(/<script[\s\S]*?<\/script>/gi,'').replace(/<title[\s\S]*?<\/title>/gi,'').replace(/<h1[\s\S]*?<\/h1>/gi,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
 if(tm)h.title=tm[1].trim()||h.title
 if(hm)h.heading=hm[1].trim()||h.heading
 if(stripped)h.body=stripped
}

export function renderPTServer(win,s,ctx){
 let {serialVia,srvLog,setSrvLog,refresh,toast,beep,record,close,openPortPlug}=ctx
 let srv=serverConf(s),sd=serverDiag(s),v6=s.server6||{ip:server6,bits:64,gw:'fe80::1'}
 srv.services.extra??={tftp:true,syslog:true,ntp:true,ftp:true,email:false,aaa:false,iot:false,dhcpv6:false,vm:false,radius:false,prp:false}

 const redraw=()=>renderPTServer(win,s,ctx)
 win.className='ptWin ptServerWin'
 let titleStr=serialVia?names[serialVia]+' COM → SRV-01':'SRV-01 (Server-PT)'

 win.innerHTML=`
 <div class="ptTitleBar">
  <div class="ptWinTitle"><span class="ptDot"></span>${esc(titleStr)}</div>
  <div class="ptTopTabs">${['Physical','Config','Services','Desktop','Programming','Attributes'].map(t=>`<button type="button" class="ptTopTab ${srvState.top===t?'active':''}" data-pttop="${t}">${t}</button>`).join('')}</div>
  <div class="ptWinActs">
   <button class="ptMiniBtn" data-do="restart" data-n="SRV" title="Újraindítás">↻</button>
   <span class="ptLinkPill ${sd.link?'up':''}">${sd.link?'LINK UP':'LINK DOWN'}</span>
   ${serialVia?'':'<button type="button" class="ptMiniBtn" id="ptSrvCom">CON · '+esc(peer(s,'SRV:CON')||'szabad')+'</button>'}
   <button type="button" class="ptCloseBtn" data-do="close" aria-label="Bezárás">×</button>
  </div>
 </div>
 <div class="ptBody" id="ptSrvBody"></div>
 <div class="ptFooter"><label><input type="checkbox" disabled> Top</label><span class="ptFootInfo">FastEthernet0: ${esc(srv.ip||'0.0.0.0')} / ${esc(srv.mask||'0.0.0.0')} · GW: ${esc(srv.gw||'0.0.0.0')} · ${sd.peer?esc(label(sd.peer)):'Nincs kábel'}</span></div>`

 win.querySelectorAll('[data-pttop]').forEach(b=>b.onclick=()=>{srvState.top=b.dataset.pttop;srvState.editFile=null;srvState.showCache=false;beep(600,.03,.08);redraw()})
 let comBtn=win.querySelector('#ptSrvCom')
 if(comBtn)comBtn.onclick=()=>openPortPlug('SRV','serial')

 const body=win.querySelector('#ptSrvBody')

 // ---------------- SERVICES TAB ----------------
 if(srvState.top==='Services'){
  body.innerHTML=`<div class="ptSplit">
   <aside class="ptSide">
    <div class="ptSideHead">SERVICES</div>
    ${PT_SERVICES.map(name=>`<button type="button" class="ptSideBtn ${srvState.svc===name?'active':''}" data-ptsvc="${name}">${name}</button>`).join('')}
   </aside>
   <main class="ptMain" id="ptSvcMain"></main>
  </div>`
  body.querySelectorAll('[data-ptsvc]').forEach(b=>b.onclick=()=>{srvState.svc=b.dataset.ptsvc;srvState.editFile=null;srvState.showCache=false;beep(600,.03,.08);redraw()})
  const main=body.querySelector('#ptSvcMain')

  if(srvState.svc==='DHCP'){
   let pools=srv.services.dhcp.pools
   let hasPlaceholder=!pools.length
   let rows=hasPlaceholder?[{name:'serverPool',gw:'0.0.0.0',dns:'0.0.0.0',start:'0.0.0.0',mask:'0.0.0.0',maxUsers:512,tftp:'0.0.0.0',wlc:'0.0.0.0'}]:pools.map(poolRowObj)
   if(srvState.selPool>=rows.length)srvState.selPool=rows.length-1
   let cur=srvState.selPool>=0?rows[srvState.selPool]:rows[0]
   let sOct=splitIp(cur.start),mOct=splitIp(cur.mask)
   let canRemove=!hasPlaceholder&&srvState.selPool>=0&&pools.length>0

   main.innerHTML=`
    <div class="ptSecTitle">DHCP</div>
    <div class="ptRule"></div>
    <div class="ptForm ptDhcpForm">
     <div class="ptRow ptDhcpTop">
      <label class="ptLbl">Interface</label>
      <select class="ptSel ptIfSel"><option>FastEthernet0</option></select>
      <label class="ptLbl ptSvcLbl">Service</label>
      <div class="ptRadios">
       <label><input type="radio" name="dhcpSvc" value="on" ${srv.services.dhcp.enabled?'checked':''}> On</label>
       <label><input type="radio" name="dhcpSvc" value="off" ${!srv.services.dhcp.enabled?'checked':''}> Off</label>
      </div>
     </div>
     <div class="ptGrid2">
      <label class="ptLbl">Pool Name</label><input class="ptLineIn" id="dPoolName" value="${esc(cur.name)}">
      <label class="ptLbl">Default Gateway</label><input class="ptLineIn" id="dGw" value="${esc(cur.gw)}">
      <label class="ptLbl">DNS Server</label><input class="ptLineIn" id="dDns" value="${esc(cur.dns)}">
     </div>
     <div class="ptOctRow">
      <label class="ptLbl">Start IP Address :</label>
      <div class="ptOct4">${sOct.map((v,i)=>`<input class="ptLineIn ptOct" id="dSt${i}" value="${esc(v)}" maxlength="3">`).join('')}</div>
     </div>
     <div class="ptOctRow">
      <label class="ptLbl">Subnet Mask:</label>
      <div class="ptOct4">${mOct.map((v,i)=>`<input class="ptLineIn ptOct" id="dMk${i}" value="${esc(v)}" maxlength="3">`).join('')}</div>
     </div>
     <div class="ptGrid2">
      <label class="ptLbl">Maximum Number of Users :</label><input class="ptLineIn" id="dMax" value="${esc(cur.maxUsers)}">
      <label class="ptLbl">TFTP Server:</label><input class="ptLineIn" id="dTftp" value="${esc(cur.tftp)}">
      <label class="ptLbl">WLC Address:</label><input class="ptLineIn" id="dWlc" value="${esc(cur.wlc)}">
     </div>
     <div class="ptBtnBar3">
      <button type="button" class="ptBtn" id="dAdd">Add</button>
      <button type="button" class="ptBtn" id="dSave">Save</button>
      <button type="button" class="ptBtn" id="dRem" ${canRemove?'':'disabled'}>Remove</button>
     </div>
    </div>
    <div class="ptTableWrap">
     <table class="ptTable">
      <thead><tr><th>Pool<br>Name</th><th>Default<br>Gateway</th><th>DNS<br>Server</th><th>Start<br>IP<br>Address</th><th>Subnet<br>Mask</th><th>Max<br>User</th><th>TFTP<br>Server</th><th>WLC<br>Address</th></tr></thead>
      <tbody>
       ${rows.map((r,i)=>`<tr data-prow="${i}" class="${srvState.selPool===i||(srvState.selPool<0&&i===0)?'sel':''}">
        <td>${esc(r.name)}</td><td>${esc(r.gw)}</td><td>${esc(r.dns)}</td><td>${esc(r.start)}</td><td>${esc(r.mask)}</td><td>${esc(r.maxUsers)}</td><td>${esc(r.tftp)}</td><td>${esc(r.wlc)}</td>
       </tr>`).join('')}
      </tbody>
     </table>
    </div>`

   main.querySelectorAll('input[name="dhcpSvc"]').forEach(r=>r.onchange=()=>{
    srv.services.dhcp.enabled=r.value==='on';refresh();redraw()
   })
   const readPool=()=>{
    let name=main.querySelector('#dPoolName').value.trim()||'serverPool'
    let gw=main.querySelector('#dGw').value.trim()||'0.0.0.0'
    let dns=main.querySelector('#dDns').value.trim()||'0.0.0.0'
    let start=joinIp(main.querySelector('#dSt0').value,main.querySelector('#dSt1').value,main.querySelector('#dSt2').value,main.querySelector('#dSt3').value)
    let mask=joinIp(main.querySelector('#dMk0').value,main.querySelector('#dMk1').value,main.querySelector('#dMk2').value,main.querySelector('#dMk3').value)
    let maxUsers=Math.max(1,Math.min(65534,parseInt(main.querySelector('#dMax').value,10)||512))
    let tftp=main.querySelector('#dTftp').value.trim()||'0.0.0.0'
    let wlc=main.querySelector('#dWlc').value.trim()||'0.0.0.0'
    if(gw!=='0.0.0.0'&&!ipok(gw)){toast('Hibás Default Gateway IP.');return null}
    if(dns!=='0.0.0.0'&&!ipok(dns)){toast('Hibás DNS Server IP.');return null}
    let net='0.0.0.0',end=''
    if(ipok(start)&&ipok(mask)&&mask!=='0.0.0.0'){
     let netN=(ipToNum(start)&ipToNum(mask))>>>0
     let bcN=(netN+(~ipToNum(mask)>>>0))>>>0
     net=numToIp(netN)
     let stN=Math.max(netN+1,ipToNum(start))
     end=numToIp(Math.min(bcN-1,stN+maxUsers-1))
    }
    return {name,net,mask,start,end,gw:gw==='0.0.0.0'?'':gw,dns:dns==='0.0.0.0'?'':dns,maxUsers,tftp,wlc}
   }
   main.querySelector('#dAdd').onclick=()=>{
    let rec=readPool();if(!rec)return
    if(pools.some(q=>q.name.toLowerCase()===rec.name.toLowerCase()))return toast('Ilyen nevű pool már létezik — használd a Save gombot vagy adj meg új nevet!')
    pools.push(rec);srvState.selPool=pools.length-1;refresh();toast('DHCP pool hozzáadva: '+rec.name);redraw()
   }
   main.querySelector('#dSave').onclick=()=>{
    let rec=readPool();if(!rec)return
    if(hasPlaceholder){pools.push(rec);srvState.selPool=0}
    else{
     let idx=srvState.selPool>=0?srvState.selPool:pools.findIndex(q=>q.name.toLowerCase()===rec.name.toLowerCase())
     if(idx>=0)pools[idx]=rec;else{pools.push(rec);srvState.selPool=pools.length-1}
    }
    refresh();toast('DHCP pool mentve: '+rec.name);redraw()
   }
   main.querySelector('#dRem').onclick=()=>{
    if(!canRemove)return
    pools.splice(srvState.selPool,1)
    srvState.selPool=pools.length?Math.min(srvState.selPool,pools.length-1):-1
    refresh();toast('DHCP pool törölve.');redraw()
   }
   main.querySelectorAll('[data-prow]').forEach(tr=>tr.onclick=()=>{
    srvState.selPool=Number(tr.dataset.prow);redraw()
   })
   return
  }

  if(srvState.svc==='HTTP'){
   let h=srv.services.http
   let files=h.files||[]
   if(srvState.editFile!==null){
    let isNew=srvState.editFile==='__new__'
    let f=isNew?{name:'newpage.html',editable:true,content:'<html>\n<head><title>New Page</title></head>\n<body>\n<h1>Mechwart Webszerver</h1>\n<p>Új HTML oldal.</p>\n</body>\n</html>'}:files[srvState.editFile]
    main.innerHTML=`
     <div class="ptSecTitle">HTTP</div>
     <div class="ptRule"></div>
     <div class="ptHttpTop">
      <div class="ptHttpBox"><div class="ptHttpLbl">HTTP</div><div class="ptRadios"><label><input type="radio" name="httpOn" value="on" ${h.enabled?'checked':''}> On</label><label><input type="radio" name="httpOn" value="off" ${!h.enabled?'checked':''}> Off</label></div></div>
      <div class="ptHttpBox"><div class="ptHttpLbl">HTTPS</div><div class="ptRadios"><label><input type="radio" name="httpsOn" value="on" ${h.https?'checked':''}> On</label><label><input type="radio" name="httpsOn" value="off" ${!h.https?'checked':''}> Off</label></div></div>
     </div>
     <div class="ptSubHead">File Manager — Editor</div>
     <div class="ptEditorBox">
      <div class="ptRow" style="margin-bottom:8px"><label class="ptLbl" style="min-width:85px">File Name:</label><input class="ptBoxIn" id="ptFName" value="${esc(f?.name||'')}" ${isNew?'':'readonly'}></div>
      <textarea class="ptTextArea" id="ptFBody" rows="15">${esc(f?.content||'')}</textarea>
      <div class="ptRightBtns"><button type="button" class="ptBtn" id="ptFSave">Save</button><button type="button" class="ptBtn" id="ptFBack">File Manager</button></div>
     </div>`
    main.querySelectorAll('input[name="httpOn"]').forEach(r=>r.onchange=()=>{h.enabled=r.value==='on';refresh();redraw()})
    main.querySelectorAll('input[name="httpsOn"]').forEach(r=>r.onchange=()=>{h.https=r.value==='on';refresh();redraw()})
    main.querySelector('#ptFBack').onclick=()=>{srvState.editFile=null;redraw()}
    main.querySelector('#ptFSave').onclick=()=>{
     let name=main.querySelector('#ptFName').value.trim(),content=main.querySelector('#ptFBody').value
     if(!name)return toast('Adj meg fájlnevet!')
     if(isNew){
      let ex=files.findIndex(x=>x.name.toLowerCase()===name.toLowerCase())
      if(ex>=0)files[ex].content=content;else files.push({name,editable:true,content})
     }else if(f){f.content=content}
     if(name.toLowerCase()==='index.html')syncIndexHtmlToHttp(h,content)
     srvState.editFile=null;refresh();toast('Fájl elmentve: '+name);redraw()
    }
    return
   }
   main.innerHTML=`
    <div class="ptSecTitle">HTTP</div>
    <div class="ptRule"></div>
    <div class="ptHttpTop">
     <div class="ptHttpBox"><div class="ptHttpLbl">HTTP</div><div class="ptRadios"><label><input type="radio" name="httpOn" value="on" ${h.enabled?'checked':''}> On</label><label><input type="radio" name="httpOn" value="off" ${!h.enabled?'checked':''}> Off</label></div></div>
     <div class="ptHttpBox"><div class="ptHttpLbl">HTTPS</div><div class="ptRadios"><label><input type="radio" name="httpsOn" value="on" ${h.https?'checked':''}> On</label><label><input type="radio" name="httpsOn" value="off" ${!h.https?'checked':''}> Off</label></div></div>
    </div>
    <div class="ptSubHead">File Manager</div>
    <div class="ptTableWrap ptHttpWrap">
     <table class="ptTable ptFileTable">
      <thead><tr><th style="width:32px"></th><th>File Name</th><th style="width:26%">Edit</th><th style="width:26%">Delete</th></tr></thead>
      <tbody>
       ${files.map((f,i)=>`<tr>
        <td class="ptNumCol">${i+1}</td>
        <td>${esc(f.name)}</td>
        <td class="ptActCol">${f.editable?`<button type="button" class="ptLinkBtn" data-fedit="${i}">(edit)</button>`:''}</td>
        <td class="ptActCol"><button type="button" class="ptLinkBtn" data-fdel="${i}">(delete)</button></td>
       </tr>`).join('')}
      </tbody>
     </table>
    </div>
    <div class="ptRightBtns">
     <button type="button" class="ptBtn" id="ptNewFile">New File</button>
     <button type="button" class="ptBtn" id="ptImportFile">Import</button>
    </div>`

   main.querySelectorAll('input[name="httpOn"]').forEach(r=>r.onchange=()=>{h.enabled=r.value==='on';refresh();redraw()})
   main.querySelectorAll('input[name="httpsOn"]').forEach(r=>r.onchange=()=>{h.https=r.value==='on';refresh();redraw()})
   main.querySelectorAll('[data-fedit]').forEach(b=>b.onclick=()=>{srvState.editFile=Number(b.dataset.fedit);redraw()})
   main.querySelectorAll('[data-fdel]').forEach(b=>b.onclick=()=>{
    let idx=Number(b.dataset.fdel),nm=files[idx]?.name
    files.splice(idx,1);refresh();toast('Fájl törölve: '+nm);redraw()
   })
   main.querySelector('#ptNewFile').onclick=()=>{srvState.editFile='__new__';redraw()}
   main.querySelector('#ptImportFile').onclick=()=>{
    let inp=document.createElement('input');inp.type='file';inp.accept='.html,.htm,.txt,.css,.js'
    inp.onchange=()=>{
     let file=inp.files?.[0];if(!file)return
     file.text().then(content=>{
      let ex=files.findIndex(x=>x.name.toLowerCase()===file.name.toLowerCase())
      if(ex>=0)files[ex].content=content;else files.push({name:file.name,editable:true,content})
      if(file.name.toLowerCase()==='index.html')syncIndexHtmlToHttp(h,content)
      refresh();toast('Importálva: '+file.name);redraw()
     })
    };inp.click()
   }
   return
  }

  if(srvState.svc==='DNS'){
   let recs=srv.services.dns.records||[]
   if(srvState.selDns>=recs.length)srvState.selDns=-1
   let sel=srvState.selDns>=0?recs[srvState.selDns]:null
   let selType=sel?.type||'A Record'
   main.innerHTML=`
    <div class="ptSecTitle">DNS</div>
    <div class="ptRule"></div>
    <div class="ptDnsTop">
     <label class="ptLbl">DNS Service</label>
     <div class="ptRadios">
      <label><input type="radio" name="dnsSvc" value="on" ${srv.services.dns.enabled?'checked':''}> On</label>
      <label><input type="radio" name="dnsSvc" value="off" ${!srv.services.dns.enabled?'checked':''}> Off</label>
     </div>
    </div>
    <div class="ptRule"></div>
    <div class="ptSubHead">Resource Records</div>
    <div class="ptForm">
     <div class="ptDnsRow1">
      <label class="ptLbl">Name</label>
      <input class="ptBoxIn" id="dnsName" value="${esc(sel?.host||'')}">
      <label class="ptLbl ptTypeLbl">Type</label>
      <select class="ptSel" id="dnsType">${['A Record','CNAME','SOA','NS'].map(t=>`<option ${selType===t?'selected':''}>${t}</option>`).join('')}</select>
     </div>
     <div class="ptDnsRow2">
      <label class="ptLbl" id="dnsAddrLbl">${selType==='CNAME'?'Host Name':'Address'}</label>
      <input class="ptBoxIn" id="dnsAddr" value="${esc(sel?.ip||'')}">
     </div>
     <div class="ptBtnBar3">
      <button type="button" class="ptBtn" id="dnsAdd">Add</button>
      <button type="button" class="ptBtn" id="dnsSave">Save</button>
      <button type="button" class="ptBtn" id="dnsRem" ${srvState.selDns>=0?'':'disabled'}>Remove</button>
     </div>
    </div>
    <div class="ptTableWrap ptDnsWrap">
     <table class="ptTable">
      <thead><tr><th style="width:16%">No.</th><th style="width:30%">Name</th><th style="width:24%">Type</th><th style="width:30%">Detail</th></tr></thead>
      <tbody>
       ${recs.map((r,i)=>`<tr data-drow="${i}" class="${srvState.selDns===i?'sel':''}">
        <td>${i+1}</td><td>${esc(r.host)}</td><td>${esc(r.type||'A Record')}</td><td>${esc(r.ip)}</td>
       </tr>`).join('')}
      </tbody>
     </table>
    </div>
    ${srvState.showCache?`<div class="ptCacheBox"><b>DNS Cache / Forwarding</b> · Külső továbbítás (www.netshift.test): <button type="button" class="ptBtn" id="dnsFwdBtn">${srv.services.dns.forward?'On':'Off'}</button> · Rekordok száma: ${recs.length}</div>`:''}
    <div class="ptLeftBtns"><button type="button" class="ptBtn" id="dnsCacheBtn">DNS Cache</button></div>`

   main.querySelectorAll('input[name="dnsSvc"]').forEach(r=>r.onchange=()=>{srv.services.dns.enabled=r.value==='on';refresh();redraw()})
   main.querySelector('#dnsType').onchange=e=>{
    main.querySelector('#dnsAddrLbl').textContent=e.target.value==='CNAME'?'Host Name':'Address'
   }
   const readRec=()=>{
    let host=main.querySelector('#dnsName').value.trim().toLowerCase()
    let type=main.querySelector('#dnsType').value
    let ip=main.querySelector('#dnsAddr').value.trim()
    if(!host||!/^[a-z0-9.-]+$/.test(host)){toast('Adj meg érvényes domain nevet (pl. mechwart.hu).');return null}
    if(type==='A Record'&&!ipok(ip)){toast('A Record esetén adj meg érvényes IPv4-címet!');return null}
    if(!ip){toast('Töltsd ki az Address mezőt!');return null}
    return {host,type,ip}
   }
   main.querySelector('#dnsAdd').onclick=()=>{
    let r=readRec();if(!r)return
    recs.push(r);srvState.selDns=recs.length-1;refresh();toast('DNS rekord hozzáadva: '+r.host);redraw()
   }
   main.querySelector('#dnsSave').onclick=()=>{
    let r=readRec();if(!r)return
    if(srvState.selDns>=0)recs[srvState.selDns]=r
    else{let idx=recs.findIndex(x=>x.host.toLowerCase()===r.host);if(idx>=0)recs[idx]=r;else{recs.push(r);srvState.selDns=recs.length-1}}
    refresh();toast('DNS rekord mentve: '+r.host);redraw()
   }
   main.querySelector('#dnsRem').onclick=()=>{
    if(srvState.selDns<0)return
    recs.splice(srvState.selDns,1);srvState.selDns=-1;refresh();toast('DNS rekord törölve.');redraw()
   }
   main.querySelectorAll('[data-drow]').forEach(tr=>tr.onclick=()=>{srvState.selDns=Number(tr.dataset.drow);redraw()})
   main.querySelector('#dnsCacheBtn').onclick=()=>{srvState.showCache=!srvState.showCache;redraw()}
   let fwd=main.querySelector('#dnsFwdBtn')
   if(fwd)fwd.onclick=()=>{srv.services.dns.forward=!srv.services.dns.forward;refresh();redraw()}
   return
  }

  // Other Packet Tracer Services (DHCPv6, TFTP, SYSLOG, AAA, NTP, EMAIL, FTP, IoT, VM Management, Radius EAP, PRP)
  let svcKey=srvState.svc.toLowerCase().replace(/\s+/g,'')
  let isOn=!!srv.services.extra[svcKey]
  main.innerHTML=`
   <div class="ptSecTitle">${esc(srvState.svc)}</div>
   <div class="ptRule"></div>
   <div class="ptDnsTop">
    <label class="ptLbl">Service</label>
    <div class="ptRadios">
     <label><input type="radio" name="exSvc" value="on" ${isOn?'checked':''}> On</label>
     <label><input type="radio" name="exSvc" value="off" ${!isOn?'checked':''}> Off</label>
    </div>
   </div>
   <div class="ptRule"></div>
   ${srvState.svc==='SYSLOG'?`<div class="ptSubHead">System Log (HTTP / Network)</div><div class="ptTableWrap"><table class="ptTable"><thead><tr><th>Time</th><th>Client</th><th>Message</th></tr></thead><tbody>${(srv.httpLog||[]).length?srv.httpLog.map(l=>`<tr><td>${esc(l.time)}</td><td>${esc(l.client)} (${esc(l.from)})</td><td>GET ${esc(l.host+l.path)} → ${l.status} OK</td></tr>`).join(''):'<tr><td colspan="3" style="text-align:center;color:#666">No syslog messages recorded yet.</td></tr>'}</tbody></table></div>`
   :srvState.svc==='DHCPv6'?`<div class="ptInfoNote">IPv6 Server Address: <code>${esc(v6.ip)}/${esc(v6.bits)}</code> · Gateway: <code>${esc(v6.gw)}</code><br>A gyakorlati laborban a fő szolgáltatások a <b>HTTP</b>, <b>DHCP</b> és <b>DNS</b> füleken állíthatók be.</div>`
   :`<div class="ptInfoNote"><b>${esc(srvState.svc)}</b> szolgáltatás állapota: <b>${isOn?'On':'Off'}</b>.<br>A hálózati labor fő aktív szerverszolgáltatásai a <b>HTTP</b>, <b>DHCP</b> és <b>DNS</b> füleken érhetők el.</div>`}`
  main.querySelectorAll('input[name="exSvc"]').forEach(r=>r.onchange=()=>{srv.services.extra[svcKey]=r.value==='on';refresh();redraw()})
  return
 }

 // ---------------- CONFIG TAB ----------------
 if(srvState.top==='Config'){
  body.innerHTML=`<div class="ptSplit">
   <aside class="ptSide">
    <div class="ptSideHead">GLOBAL</div>
    <button type="button" class="ptSideBtn ${srvState.cfg==='Settings'?'active':''}" data-ptcfg="Settings">Settings</button>
    <div class="ptSideHead" style="margin-top:8px">INTERFACE</div>
    <button type="button" class="ptSideBtn ${srvState.cfg==='FastEthernet0'?'active':''}" data-ptcfg="FastEthernet0">FastEthernet0</button>
   </aside>
   <main class="ptMain" id="ptCfgMain"></main>
  </div>`
  body.querySelectorAll('[data-ptcfg]').forEach(b=>b.onclick=()=>{srvState.cfg=b.dataset.ptcfg;redraw()})
  const main=body.querySelector('#ptCfgMain')
  if(srvState.cfg==='Settings'){
   main.innerHTML=`
    <div class="ptSecTitle">Global Settings</div><div class="ptRule"></div>
    <form id="ptCfgGlob" class="ptForm">
     <div class="ptGrid2">
      <label class="ptLbl">Display Name</label><input class="ptBoxIn" value="SRV-01" readonly>
      <label class="ptLbl">Gateway (IPv4)</label><input class="ptBoxIn" name="gw" value="${esc(srv.gw||'')}" placeholder="172.16.8.129">
      <label class="ptLbl">DNS Server (IPv4)</label><input class="ptBoxIn" name="dns" value="${esc(srv.dns||srv.ip||'')}" placeholder="172.16.8.138">
      <label class="ptLbl">IPv6 Gateway</label><input class="ptBoxIn" name="gw6" value="${esc(v6.gw||'fe80::1')}">
     </div>
     <div class="ptLeftBtns"><button class="ptBtn">Save</button></div>
    </form>`
   main.querySelector('#ptCfgGlob').onsubmit=e=>{
    e.preventDefault();let o=Object.fromEntries(new FormData(e.target))
    if(o.gw&&!ipok(o.gw))return toast('Hibás IPv4 Gateway.')
    if(o.gw6&&!validGW(o.gw6))return toast('Hibás IPv6 Gateway.')
    srv.gw=o.gw.trim();srv.dns=o.dns.trim()
    if(o.gw6)s.server6={...v6,gw:canon(o.gw6)}
    refresh();toast('Global beállítások mentve!');redraw()
   }
  }else{
   main.innerHTML=`
    <div class="ptSecTitle">FastEthernet0</div><div class="ptRule"></div>
    <div class="ptInfoNote" style="margin-bottom:10px">Fizikai kapcsolat: <b>${sd.peer?esc(label(sd.peer)):'Nincs kábel bedugva'}</b> · Link: <b style="color:${sd.link?'#15803d':'#b91c1c'}">${sd.link?'UP':'DOWN'}</b> · Átjáró: <b style="color:${sd.gateway?'#15803d':'#b91c1c'}">${sd.gateway?'ELÉRHETŐ':'NEM ELÉRHETŐ'}</b></div>
    <form id="ptCfgFe" class="ptForm">
     <div class="ptGrid2">
      <label class="ptLbl">IPv4 Address</label><input class="ptBoxIn" name="ip" value="${esc(srv.ip||'')}" placeholder="172.16.8.138">
      <label class="ptLbl">Subnet Mask</label><input class="ptBoxIn" name="mask" value="${esc(srv.mask||'')}" placeholder="255.255.255.192">
      <label class="ptLbl">Default Gateway</label><input class="ptBoxIn" name="gw" value="${esc(srv.gw||'')}" placeholder="172.16.8.129">
      <label class="ptLbl">IPv6 Address</label><input class="ptBoxIn" name="v6" value="${esc(v6.ip||'')}" placeholder="2001:db8:40::10">
      <label class="ptLbl">IPv6 Prefix</label><input class="ptBoxIn" name="bits" value="${esc(v6.bits??64)}" placeholder="64">
     </div>
     <div class="ptLeftBtns"><button class="ptBtn">Save</button></div>
    </form>`
   main.querySelector('#ptCfgFe').onsubmit=e=>{
    e.preventDefault();let o=Object.fromEntries(new FormData(e.target))
    if(!valid(o.ip,o.mask)||o.gw&&!ipok(o.gw))return toast('Hibás IPv4-cím, maszk vagy átjáró.')
    if(o.v6&&(!global6(o.v6)||!validBits(o.bits)))return toast('Hibás IPv6-cím vagy prefix.')
    Object.assign(srv,{ip:o.ip.trim(),mask:o.mask.trim(),gw:o.gw.trim()})
    if(o.v6)s.server6={...v6,ip:canon(o.v6),bits:Number(o.bits)}
    refresh();toast('FastEthernet0 mentve!');redraw()
   }
  }
  return
 }

 // ---------------- DESKTOP TAB ----------------
 if(srvState.top==='Desktop'){
  if(!srvState.desk){
   body.innerHTML=`<div class="ptDeskGrid">
    <button type="button" class="ptDeskApp" data-ptd="ip"><div class="ptDeskIco" style="background:#2563eb">IP</div><span>IP Configuration</span></button>
    <button type="button" class="ptDeskApp" data-ptd="cmd"><div class="ptDeskIco" style="background:#111827">&gt;_</div><span>Command Prompt</span></button>
    <button type="button" class="ptDeskApp" data-ptd="leases"><div class="ptDeskIco" style="background:#0f766e">DHCP</div><span>DHCP Leases</span></button>
   </div>`
   body.querySelectorAll('[data-ptd]').forEach(b=>b.onclick=()=>{srvState.desk=b.dataset.ptd;redraw()})
   return
  }
  if(srvState.desk==='ip'){
   body.innerHTML=`<div class="ptMain" style="height:100%">
    <div class="ptDeskBar"><span>IP Configuration</span><button type="button" class="ptBtn" id="ptDBack">× Close</button></div>
    <form id="ptIpForm" class="ptForm" style="max-width:560px;margin:12px auto">
     <div class="ptGrid2">
      <label class="ptLbl">IPv4 Address</label><input class="ptBoxIn" name="ip" value="${esc(srv.ip||'')}" placeholder="172.16.8.138">
      <label class="ptLbl">Subnet Mask</label><input class="ptBoxIn" name="mask" value="${esc(srv.mask||'')}" placeholder="255.255.255.192">
      <label class="ptLbl">Default Gateway</label><input class="ptBoxIn" name="gw" value="${esc(srv.gw||'')}" placeholder="172.16.8.129">
      <label class="ptLbl">DNS Server</label><input class="ptBoxIn" name="dns" value="${esc(srv.dns||srv.ip||'')}" placeholder="172.16.8.138">
      <label class="ptLbl">IPv6 Address</label><input class="ptBoxIn" name="v6" value="${esc(v6.ip||'')}">
      <label class="ptLbl">IPv6 Prefix</label><input class="ptBoxIn" name="bits" value="${esc(v6.bits??64)}">
      <label class="ptLbl">IPv6 Gateway</label><input class="ptBoxIn" name="gw6" value="${esc(v6.gw||'fe80::1')}">
     </div>
     <div class="ptLeftBtns"><button class="ptBtn">Save</button></div>
    </form></div>`
   body.querySelector('#ptDBack').onclick=()=>{srvState.desk='';redraw()}
   body.querySelector('#ptIpForm').onsubmit=e=>{
    e.preventDefault();let o=Object.fromEntries(new FormData(e.target))
    if(!valid(o.ip,o.mask)||o.gw&&!ipok(o.gw))return toast('Hibás IPv4-cím, maszk vagy átjáró.')
    if(o.v6&&(!global6(o.v6)||!validBits(o.bits)||o.gw6&&!validGW(o.gw6)))return toast('Hibás IPv6-cím, prefix vagy átjáró.')
    Object.assign(srv,{ip:o.ip.trim(),mask:o.mask.trim(),gw:o.gw.trim(),dns:o.dns.trim()})
    if(o.v6)s.server6={ip:canon(o.v6),bits:Number(o.bits),gw:canon(o.gw6)}
    refresh();toast('IP beállítások mentve!');redraw()
   }
   return
  }
  if(srvState.desk==='leases'){
   let active=allEndpoints.filter(id=>present(s,id)&&client(s,id).dhcp&&client(s,id).dhcpServer===srv.ip&&client(s,id).ip)
   body.innerHTML=`<div class="ptMain" style="height:100%">
    <div class="ptDeskBar"><span>Aktív DHCP-bérletek (${active.length})</span><button type="button" class="ptBtn" id="ptDBack">× Close</button></div>
    <div class="ptTableWrap" style="margin-top:10px"><table class="ptTable"><thead><tr><th>Kliens</th><th>IP-cím</th><th>Pool</th><th>Forrás</th></tr></thead><tbody>
     ${active.length?active.map(id=>{let p=client(s,id);return `<tr><td>${esc(names[id])}</td><td>${esc(p.ip)}</td><td>${esc(p.dhcpPool||'—')}</td><td>${p.viaRelay?'Relay: '+esc(p.viaRelay):'Helyi VLAN'}</td></tr>`}).join(''):'<tr><td colspan="4" style="text-align:center;color:#666">Még nincs kiosztott DHCP bérlet.</td></tr>'}
    </tbody></table></div></div>`
   body.querySelector('#ptDBack').onclick=()=>{srvState.desk='';redraw()}
   return
  }
  // Command Prompt
  body.innerHTML=`<div class="ptMain" style="height:100%;display:flex;flex-direction:column">
   <div class="ptDeskBar"><span>Command Prompt — SRV-01</span><button type="button" class="ptBtn" id="ptDBack">× Close</button></div>
   <div class="cliShell" id="ptSrvCli" style="flex:1;margin-top:8px"><span class="log"></span><form class="line"><span>SRV-01&gt; </span><input aria-label="SRV-01 parancssor" spellcheck="false" autocomplete="off" autocapitalize="off"></form></div></div>`
  body.querySelector('#ptDBack').onclick=()=>{srvState.desk='';redraw()}
  let shell=body.querySelector('#ptSrvCli'),field=shell.querySelector('input')
  let paint=()=>{shell.firstChild.textContent=srvLog;field.value='';shell.scrollTop=shell.scrollHeight}
  paint();shell.onclick=()=>{if(!window.getSelection().toString())field.focus()};field.focus()
  shell.lastChild.onsubmit=e=>{
   e.preventDefault();let cmd=field.value
   if(cmd.trim()==='cls'||cmd.trim()==='clear'){srvLog='';setSrvLog('');paint();return}
   if(field.stopJob)return
   record('SRV-01 › '+cmd)
   if(/^ping\s/i.test(cmd.trim())){
    srvLog+='SRV-01> '+cmd+'\n'
    if(timedCommand(s,{id:'SRV'},cmd,field,line=>{srvLog=(srvLog+line).slice(-40000);ctx.srvLog=srvLog;setSrvLog(srvLog);paint()},refresh))return
   }
   srvLog+='SRV-01> '+cmd+'\n'+serverCmd(s,cmd)+'\n'
   srvLog=srvLog.slice(-40000);setSrvLog(srvLog);paint();beep(540,.046,.09)
  }
  return
 }

 // ---------------- PHYSICAL / PROGRAMMING / ATTRIBUTES ----------------
 body.innerHTML=`<div class="ptMain" style="height:100%">
  <div class="ptSecTitle">SRV-01 — ${esc(srvState.top)}</div><div class="ptRule"></div>
  <div class="ptInfoNote">
   <p><b>Eszköz:</b> Server-PT (SRV-01) · FastEthernet0 ↔ <code>${sd.peer?esc(label(sd.peer)):'Nincs bekötve'}</code> (<b style="color:${sd.link?'#15803d':'#b91c1c'}">${sd.state}</b>)</p>
   <p><b>IPv4:</b> <code>${esc(srv.ip||'—')} / ${esc(srv.mask||'—')}</code> · <b>GW:</b> <code>${esc(srv.gw||'—')}</code></p>
   <p><b>Aktív szolgáltatások:</b> DHCP (${srv.services.dhcp.enabled?'On':'Off'}), DNS (${srv.services.dns.enabled?'On':'Off'}), HTTP (${srv.services.http.enabled?'On':'Off'}), HTTPS (${srv.services.http.https?'On':'Off'})</p>
  </div></div>`
}

// ============================================================================
// CISCO PACKET TRACER: HomeRouter-PT-AC (Wireless Tri-Band Home Router) GUI
// ============================================================================
function ensureWRPT(d){
 d.pt??={}
 let p=d.pt
 p.wanType??='dhcp'
 p.wanIp??='0.0.0.0';p.wanMask??='255.255.255.0';p.wanGw??='0.0.0.0';p.wanDns??='0.0.0.0'
 p.hostName??='';p.domainName??='';p.mtu??='Auto';p.mtuSize??=1500
 p.leaseTime??=0;p.dns2??='0.0.0.0';p.dns3??='0.0.0.0';p.wins??='0.0.0.0'
 p.ispVlanEnabled??=false;p.vlanInternet??=10;p.vlanVoip??=20;p.vlanIptv??=30
 p.bands??={
  '24':{mode:d.enabled?'Auto':'Disabled',ssid:d.ssid||'Default',broadcast:true,channel:d.channel?String(d.channel):'1',bw:'Auto',sec:d.sec==='open'?'Disabled':'WPA2 Personal',enc:'AES',pass:d.pass||''},
  '51':{mode:'Auto',ssid:d.ssid||'Default',broadcast:true,channel:'Auto',bw:'Auto',sec:d.sec==='open'?'Disabled':'WPA2 Personal',enc:'AES',pass:d.pass||''},
  '52':{mode:'Auto',ssid:d.ssid||'Default',broadcast:true,channel:'Auto',bw:'Auto',sec:d.sec==='open'?'Disabled':'WPA2 Personal',enc:'AES',pass:d.pass||''}
 }
 // Keep 2.4 GHz band synchronized with core WR1 fields
 p.bands['24'].ssid=d.ssid||'Default'
 if(!d.enabled)p.bands['24'].mode='Disabled'
 p.bands['24'].sec=d.sec==='open'?'Disabled':(p.bands['24'].sec==='Disabled'?'WPA2 Personal':p.bands['24'].sec)
 p.bands['24'].pass=d.pass||''
 p.macFilter??={port:'2.4G',enabled:false,mode:'prevent',list:Array(50).fill('00:00:00:00:00:00')}
 p.advanced??={apIso:false,frameBurst:false,auth:'Auto',basicRate:'Default',txRate:'Auto',nTxRate:'Auto',cts:'Auto',beacon:100,dtim:1,frag:2346,rts:2347,wifiStartH:'00',wifiStartM:'00',wifiEndH:'23',wifiEndM:'59',beamforming:false}
 p.restrictions??={policyIdx:1,name:'',status:'disabled',action:'never',days:{every:true,mon:false,tue:false,wed:false,thu:false,fri:false,sat:false,sun:false},tFromH:'00',tFromM:'00',tToH:'00',tToM:'00',urls:['','','',''],keywords:['','','','']}
 p.portForward??={presets:Array(5).fill(0).map(()=>({app:'None',ext:'---',int:'---',proto:'---',ipOct:0,en:false})),custom:Array(5).fill(0).map(()=>({name:'',ext:0,int:0,proto:'Both',ipOct:0,en:false}))}
 p.admin??={pass:'admin',http:true,https:false,viaWireless:true,remoteMgmt:false,remoteWeb:'http',remoteUpgrade:false,allowAny:true,allowFrom:'0.0.0.0',allowTo:'0',remotePort:8080}
 return p
}

const WR_TABS={
 Setup:['Basic Setup','DDNS','MAC Address Clone','Advanced Routing'],
 Wireless:['Basic Wireless Settings','Wireless Security','Guest Network','Wireless MAC Filter','Advanced Wireless Settings'],
 Security:['Firewall','VPN'],
 'Access Restrictions':['Internet Access Policy'],
 'Applications & Gaming':['Single Port Forwarding','Port Range Forwarding','Port Range Triggering','DMZ','QoS'],
 Administration:['Management','Log','Diagnostics','Factory Defaults','Firmware Upgrade'],
 Status:['Router','Local Network','Wireless']
}

const WR_HELP={
 Setup:'Configure your Internet (WAN) connection, Router LAN IP address, Subnet Mask, and built-in DHCP Server settings. Click Save Settings at the bottom to apply.',
 Wireless:'Configure 2.4 GHz and 5 GHz SSIDs, radio channels, WPA2 wireless security, MAC address filtering, and advanced Wi-Fi parameters.',
 Security:'Configure SPI Firewall protection and VPN passthrough options for the wireless router.',
 'Access Restrictions':'Create Internet Access Policies to block specific websites by URL or keyword for connected wireless clients.',
 'Applications & Gaming':'Configure Single Port Forwarding, Port Range Forwarding, DMZ, and QoS rules to forward external traffic to LAN hosts.',
 Administration:'Change router management password, Web Utility access options, Remote Management, or restore Factory Defaults.',
 Status:'View real-time WAN uplink, Router LAN IP, DHCP range, and connected wireless clients.'
}

let wrState={top:'GUI',tab:'Setup',sub:'Basic Setup',showClients:false}

export function renderPTWirelessRouter(win,s,ctx){
 let {refresh,toast,beep,close,moveWr,storeWr}=ctx
 let wc=wirelessConf(s),d=wc.WR1,pt=ensureWRPT(d)
 let wanW=wire(s,'WR1:WAN'),wanEff=effectivePeer(s,'WR1:WAN')
 let conns=[...allClients,...phones].filter(c=>wifiConnected(s,c).target==='WR1')
 const redraw=()=>renderPTWirelessRouter(win,s,ctx)

 win.className='ptWin ptRouterWin'
 win.innerHTML=`
 <div class="ptTitleBar">
  <div class="ptWinTitle"><span class="ptDot"></span>WR1 (HomeRouter-PT-AC)</div>
  <div class="ptTopTabs">${['Physical','Config','GUI','Attributes'].map(t=>`<button type="button" class="ptTopTab ${wrState.top===t?'active':''}" data-wrtop="${t}">${t}</button>`).join('')}</div>
  <div class="ptWinActs">
   <button class="ptMiniBtn" data-do="restart" data-n="WR1" title="Újraindítás">↻</button>
   <span class="ptLinkPill ${wanEff?'up':''}">${wanEff?'WAN UP':'WAN DOWN'}</span>
   <button type="button" class="ptMiniBtn" id="wrPorts">Portok</button>
   <button type="button" class="ptMiniBtn" id="wrMove3d">Áthelyezés (3D)</button>
   <button type="button" class="ptMiniBtn" id="wrStoreCab">Szekrénybe</button>
   <button type="button" class="ptCloseBtn" data-do="close" aria-label="Bezárás">×</button>
  </div>
 </div>
 <div class="ptBody wrOuterBody" id="wrPtBody"></div>
 <div class="ptFooter"><label><input type="checkbox" disabled> Top</label><span class="ptFootInfo">WAN: ${wanW?esc(label(peer(s,'WR1:WAN'))):'Nincs bekötve'} · LAN: ${esc(d.ip)}/${esc(d.mask)} · SSID: ${esc(d.ssid)} · Kliensek: ${conns.length}</span></div>`

 win.querySelectorAll('[data-wrtop]').forEach(b=>b.onclick=()=>{wrState.top=b.dataset.wrtop;beep(600,.03,.08);redraw()})
 win.querySelector('#wrPorts').onclick=ctx.ports
 win.querySelector('#wrMove3d').onclick=moveWr
 win.querySelector('#wrStoreCab').onclick=storeWr

 const outer=win.querySelector('#wrPtBody')

 if(wrState.top!=='GUI'){
  let lanInfo=[1,2,3,4].map(n=>{let w=wire(s,'WR1:LAN'+n);return `<li><b>LAN ${n}:</b> ${w?esc(label(peer(s,'WR1:LAN'+n))):'Szabad'}</li>`}).join('')
  outer.innerHTML=`<div class="ptMain" style="height:100%">
   <div class="ptSecTitle">WR1 — ${esc(wrState.top)}</div><div class="ptRule"></div>
   <div class="ptInfoNote">
    <p><b>Üzemmód:</b> <label style="margin-right:14px"><input type="radio" name="wrModeCfg" value="router" ${d.mode==='router'?'checked':''}> Router (NAT + DHCP)</label><label><input type="radio" name="wrModeCfg" value="ap" ${d.mode==='ap'?'checked':''}> Bridge / AP mód</label></p>
    <p><b>WAN (Internet) port:</b> <code>${wanW?esc(label(peer(s,'WR1:WAN')))+(wanEff&&wanEff!==peer(s,'WR1:WAN')?' → '+esc(label(wanEff)):''):'Nincs bekötve'}</code> (<b style="color:${wanEff?'#15803d':'#b91c1c'}">${wanEff?'UPLINK OK':'NINCS HÁLÓZAT'}</b>)</p>
    <ul style="margin:6px 0 6px 18px">${lanInfo}</ul>
    <p><b>Csatlakoztatott kliensek (${conns.length}):</b> ${conns.length?conns.map(c=>esc(names[c])).join(', '):'Nincs csatlakozott eszköz'}</p>
   </div></div>`
  outer.querySelectorAll('input[name="wrModeCfg"]').forEach(r=>r.onchange=()=>{d.mode=r.value;refresh();toast('WR1 mód mentve: '+d.mode);redraw()})
  return
 }

 // ---------------- GUI TAB (HomeRouter-PT-AC) ----------------
 let subs=WR_TABS[wrState.tab]||[]
 if(!subs.includes(wrState.sub))wrState.sub=subs[0]
 let ipOct=splitIp(d.ip),dnsOct=splitIp(d.dns||'0.0.0.0'),dns2Oct=splitIp(pt.dns2),dns3Oct=splitIp(pt.dns3),winsOct=splitIp(pt.wins)
 let prefix3=ipOct[0]+'.'+ipOct[1]+'.'+ipOct[2]+'.'
 let startLast=parseInt((d.start||'').split('.')[3],10)
 if(!Number.isFinite(startLast))startLast=100
 let endLast=parseInt((d.end||'').split('.')[3],10)
 let maxUsers=Number.isFinite(endLast)&&endLast>=startLast?endLast-startLast+1:50

 let leftTitle=wrState.sub==='Basic Setup'?'Internet Setup'
  :wrState.sub==='Basic Wireless Settings'?'Basic Wireless<br>Settings'
  :wrState.sub==='Wireless Security'?'Wireless Security'
  :wrState.sub==='Wireless MAC Filter'?'Wireless MAC Filter'
  :wrState.sub==='Advanced Wireless Settings'?'Advanced Wireless'
  :wrState.sub==='Internet Access Policy'?'Internet Setup'
  :wrState.sub==='Single Port Forwarding'?'Single Port'
  :wrState.sub==='Management'?'Management'
  :wrState.sub

 outer.innerHTML=`
 <div class="wrGuiWrap">
  <div class="wrBanner">
   <div class="wrBanTop">Wireless Tri-Band Home Router</div>
   <div class="wrBanMid"><span>Firmware Version: v0.9.7</span></div>
   <div class="wrNavBar">
    <div class="wrCurTab">${esc(wrState.tab)}</div>
    <div class="wrNavRight">
     <div class="wrModelRow"><span class="wrModelL">Wireless Tri-Band Home Router</span><span class="wrModelR">HomeRouter-PT-AC</span></div>
     <div class="wrMainTabs">${Object.keys(WR_TABS).map(t=>`<button type="button" class="wrTabBtn ${wrState.tab===t?'active':''}" data-wrtab="${t}">${esc(t)}</button>`).join('')}</div>
     <div class="wrSubTabs">${subs.map(st=>`<button type="button" class="wrSubBtn ${wrState.sub===st?'active':''}" data-wrsub="${st}">${esc(st)}</button>`).join('')}</div>
    </div>
   </div>
  </div>
  <div class="wrContentGrid">
   <div class="wrFormArea" id="wrFormArea"></div>
   <aside class="wrHelpCol"><b>Help...</b><p>${esc(WR_HELP[wrState.tab]||'')}</p></aside>
  </div>
  <div class="wrSaveBar">
   <button type="button" class="wrSaveBtn" id="wrSaveSettings">Save Settings</button>
   <button type="button" class="wrCancelBtn" id="wrCancelSettings">Cancel Changes</button>
  </div>
 </div>`

 outer.querySelectorAll('[data-wrtab]').forEach(b=>b.onclick=()=>{wrState.tab=b.dataset.wrtab;wrState.sub=WR_TABS[wrState.tab][0];wrState.showClients=false;beep(600,.03,.08);redraw()})
 outer.querySelectorAll('[data-wrsub]').forEach(b=>b.onclick=()=>{wrState.sub=b.dataset.wrsub;wrState.showClients=false;beep(600,.03,.08);redraw()})
 outer.querySelector('#wrCancelSettings').onclick=()=>{toast('Módosítások elvetve.');redraw()}

 const area=outer.querySelector('#wrFormArea')
 let saveHandler=()=>{refresh();toast('WR1 beállítások mentve!');redraw()}

 // ---------- SETUP -> BASIC SETUP (Images 4 & 5) ----------
 if(wrState.tab==='Setup'&&wrState.sub==='Basic Setup'){
  let rangeEnd=Math.min(254,startLast+maxUsers-1)
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Internet Setup</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Internet<br>Connection type</div>
    <div class="wrRightCell">
     <select class="ptSel" id="wrWanType" style="min-width:255px">
      <option value="dhcp" ${pt.wanType==='dhcp'?'selected':''}>Automatic Configuration - DHCP</option>
      <option value="static" ${pt.wanType==='static'?'selected':''}>Static IP</option>
      <option value="pppoe" ${pt.wanType==='pppoe'?'selected':''}>PPPoE</option>
     </select>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Optional Settings<br>(required by some<br>internet service<br>providers)</div>
    <div class="wrRightCell">
     <div class="wrFLine"><label>Host Name:</label><input class="ptBoxIn" id="wrHost" value="${esc(pt.hostName)}" style="width:280px"></div>
     <div class="wrFLine"><label>Domain Name:</label><input class="ptBoxIn" id="wrDom" value="${esc(pt.domainName)}" style="width:280px"></div>
     <div class="wrFLine"><label>MTU:</label><select class="ptSel" id="wrMtu" style="width:92px"><option ${pt.mtu==='Auto'?'selected':''}>Auto</option><option ${pt.mtu==='Manual'?'selected':''}>Manual</option></select>
      <label style="min-width:38px;margin-left:8px">Size:</label><input class="ptBoxIn" id="wrMtuSz" value="${esc(pt.mtuSize)}" style="width:88px" ${pt.mtu==='Auto'?'disabled':''}></div>
    </div>
   </div>

   <div class="wrSecRow"><div class="wrLeftBlk">Network Setup</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Router IP</div>
    <div class="wrRightCell">
     <div class="wrFLine"><label style="min-width:165px">IP Address:</label>
      <span class="wrIp4">${ipOct.map((v,i)=>`<input class="ptBoxIn wrOct" id="wrIp${i}" value="${esc(v)}" maxlength="3">${i<3?' . ':''}`).join('')}</span>
     </div>
     <div class="wrFLine"><label style="min-width:165px">Subnet Mask:</label>
      <select class="ptSel" id="wrMask" style="min-width:290px">${['255.255.255.0','255.255.255.128','255.255.255.192','255.255.255.224','255.255.255.240','255.255.255.248','255.255.255.252'].map(m=>`<option ${d.mask===m?'selected':''}>${m}</option>`).join('')}</select>
     </div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">DHCP Server<br>Settings</div>
    <div class="wrRightCell">
     <div class="wrDhcpBar">
      <span class="wrDhcpLbl">DHCP<br>Server:</span>
      <label><input type="radio" name="wrDhcpEn" value="on" ${d.dhcp?'checked':''}> Enabled</label>
      <label><input type="radio" name="wrDhcpEn" value="off" ${!d.dhcp?'checked':''}> Disabled</label>
      <button type="button" class="wrGrayBtn" id="wrDhcpRes">DHCP<br>Reservation</button>
     </div>
     <div class="wrFLine"><label style="min-width:105px">Start IP Address:</label><span id="wrPref" class="wrMono">${esc(prefix3)}</span><input class="ptBoxIn" id="wrStartOct" value="${startLast}" style="width:76px;margin-left:6px"></div>
     <div class="wrFLine"><label style="min-width:105px">Maximum number<br>of Users:</label><input class="ptBoxIn" id="wrMaxU" value="${maxUsers}" style="width:76px"></div>
     <div class="wrFLine"><label style="min-width:105px">IP Address Range:</label><span id="wrRange" class="wrMono">${esc(prefix3)} ${startLast} - ${rangeEnd}</span></div>
     <div class="wrFLine"><label style="min-width:105px">Client Lease Time:</label><input class="ptBoxIn" id="wrLease" value="${esc(pt.leaseTime)}" style="width:260px"> <span style="font-size:11.5px;margin-left:6px">minutes (0 means one day)</span></div>
     <div class="wrFLine"><label style="min-width:90px">Static DNS 1:</label><span class="wrIp4">${dnsOct.map((v,i)=>`<input class="ptBoxIn wrOctLg" id="wrDns1_${i}" value="${esc(v)}" maxlength="3">${i<3?' . ':''}`).join('')}</span></div>
     <div class="wrFLine"><label style="min-width:90px">Static DNS 2:</label><span class="wrIp4">${dns2Oct.map((v,i)=>`<input class="ptBoxIn wrOctLg" id="wrDns2_${i}" value="${esc(v)}" maxlength="3">${i<3?' . ':''}`).join('')}</span></div>
     <div class="wrFLine"><label style="min-width:90px">Static DNS 3:</label><span class="wrIp4">${dns3Oct.map((v,i)=>`<input class="ptBoxIn wrOctLg" id="wrDns3_${i}" value="${esc(v)}" maxlength="3">${i<3?' . ':''}`).join('')}</span></div>
     <div class="wrFLine"><label style="min-width:90px">WINS:</label><span class="wrIp4">${winsOct.map((v,i)=>`<input class="ptBoxIn wrOctLg" id="wrWins_${i}" value="${esc(v)}" maxlength="3">${i<3?' . ':''}`).join('')}</span></div>
     <div class="ptRule" style="margin:10px 0"></div>
     <div style="font-weight:700;font-size:12px;margin-bottom:6px">ISP Vlans</div>
     <div class="ptRadios" style="margin-bottom:8px;padding-left:28px">
      <label><input type="radio" name="wrIspVlan" value="on" ${pt.ispVlanEnabled?'checked':''}> Enabled</label>
      <label><input type="radio" name="wrIspVlan" value="off" ${!pt.ispVlanEnabled?'checked':''}> Disabled</label>
     </div>
     <fieldset class="wrVlanBox" ${pt.ispVlanEnabled?'':'disabled'}>
      <div>Vlan IDs:</div>
      <div class="wrVlanRow">
       <span>Internet: <input type="number" class="ptBoxIn" style="width:46px" value="${pt.vlanInternet}"></span>
       <span>VoIP: <input type="number" class="ptBoxIn" style="width:46px" value="${pt.vlanVoip}"></span>
       <span>IpTV: <input type="number" class="ptBoxIn" style="width:46px" value="${pt.vlanIptv}"></span>
      </div>
      <div style="margin-top:6px">Port Vlans:</div>
      <div class="wrVlanRow">${[1,2,3,4].map(n=>`<span>Port ${n}: <select class="ptSel"><option>Internet</option><option>VoIP</option><option>IpTV</option></select></span>`).join('')}</div>
      <div class="wrVlanRow">${['2.4GHz','5GHz - 1','5GHz - 2'].map(b=>`<span>${b}: <select class="ptSel"><option>Internet</option><option>VoIP</option><option>IpTV</option></select></span>`).join('')}</div>
     </fieldset>
    </div>
   </div>`

  const updRange=()=>{
   let pref=[0,1,2].map(i=>Math.max(0,Math.min(255,parseInt(area.querySelector('#wrIp'+i).value,10)||0))).join('.')+'.'
   let st=Math.max(1,Math.min(254,parseInt(area.querySelector('#wrStartOct').value,10)||100))
   let mx=Math.max(1,Math.min(254,parseInt(area.querySelector('#wrMaxU').value,10)||50))
   area.querySelector('#wrPref').textContent=pref
   area.querySelector('#wrRange').textContent=pref+' '+st+' - '+Math.min(254,st+mx-1)
  }
  ;['#wrIp0','#wrIp1','#wrIp2','#wrStartOct','#wrMaxU'].forEach(sel=>area.querySelector(sel).oninput=updRange)
  area.querySelector('#wrMtu').onchange=e=>{area.querySelector('#wrMtuSz').disabled=e.target.value==='Auto'}
  area.querySelectorAll('input[name="wrIspVlan"]').forEach(r=>r.onchange=()=>{pt.ispVlanEnabled=r.value==='on';area.querySelector('.wrVlanBox').disabled=!pt.ispVlanEnabled})
  area.querySelector('#wrDhcpRes').onclick=()=>toast('DHCP foglalások: '+conns.length+' aktív kliens ('+(conns.map(c=>names[c]).join(', ')||'nincs')+')')

  saveHandler=()=>{
   let newIp=joinIp(area.querySelector('#wrIp0').value,area.querySelector('#wrIp1').value,area.querySelector('#wrIp2').value,area.querySelector('#wrIp3').value)
   let newMask=area.querySelector('#wrMask').value
   if(!valid(newIp,newMask))return toast('Hibás Router IP vagy Subnet Mask.')
   let pref=newIp.split('.').slice(0,3).join('.')
   let st=Math.max(1,Math.min(254,parseInt(area.querySelector('#wrStartOct').value,10)||100))
   let mx=Math.max(1,Math.min(254,parseInt(area.querySelector('#wrMaxU').value,10)||50))
   let dns1=joinIp(area.querySelector('#wrDns1_0').value,area.querySelector('#wrDns1_1').value,area.querySelector('#wrDns1_2').value,area.querySelector('#wrDns1_3').value)
   d.ip=newIp;d.mask=newMask
   d.dhcp=area.querySelector('input[name="wrDhcpEn"]:checked').value==='on'
   d.start=pref+'.'+st;d.end=pref+'.'+Math.min(254,st+mx-1)
   d.dns=dns1==='0.0.0.0'?'':dns1
   pt.wanType=area.querySelector('#wrWanType').value
   pt.hostName=area.querySelector('#wrHost').value.trim()
   pt.domainName=area.querySelector('#wrDom').value.trim()
   pt.mtu=area.querySelector('#wrMtu').value
   pt.mtuSize=parseInt(area.querySelector('#wrMtuSz').value,10)||1500
   pt.leaseTime=parseInt(area.querySelector('#wrLease').value,10)||0
   pt.dns2=joinIp(area.querySelector('#wrDns2_0').value,area.querySelector('#wrDns2_1').value,area.querySelector('#wrDns2_2').value,area.querySelector('#wrDns2_3').value)
   pt.dns3=joinIp(area.querySelector('#wrDns3_0').value,area.querySelector('#wrDns3_1').value,area.querySelector('#wrDns3_2').value,area.querySelector('#wrDns3_3').value)
   pt.wins=joinIp(area.querySelector('#wrWins_0').value,area.querySelector('#wrWins_1').value,area.querySelector('#wrWins_2').value,area.querySelector('#wrWins_3').value)
   refresh();toast('Setup beállítások mentve!');redraw()
  }
 }

 // ---------- WIRELESS -> BASIC WIRELESS SETTINGS (Image 6) ----------
 else if(wrState.tab==='Wireless'&&wrState.sub==='Basic Wireless Settings'){
  const ch24=['Auto','1 - 2.412GHz','2 - 2.417GHz','3 - 2.422GHz','4 - 2.427GHz','5 - 2.432GHz','6 - 2.437GHz','7 - 2.442GHz','8 - 2.447GHz','9 - 2.452GHz','10 - 2.457GHz','11 - 2.462GHz']
  const ch5=['Auto','36 - 5.180GHz','40 - 5.200GHz','44 - 5.220GHz','48 - 5.240GHz','149 - 5.745GHz','153 - 5.765GHz']
  const bandBlock=(key,title,chs)=>{
   let b=pt.bands[key]
   let curCh=chs.find(c=>c.startsWith(String(b.channel)+' ')||c===String(b.channel))||chs[0]
   return `<div class="wrBandTitle">${title}</div>
    <div class="wrBandGrid">
     <label>Network Mode:</label><select class="ptSel" data-bk="${key}" data-bf="mode">${['Auto','Mixed','BG-Mixed','Wireless-B Only','Wireless-G Only','Wireless-N Only','Disabled'].map(m=>`<option ${b.mode===m?'selected':''}>${m}</option>`).join('')}</select>
     <label>Network Name (SSID):</label><input class="ptLineIn" data-bk="${key}" data-bf="ssid" value="${esc(b.ssid)}">
     <label>SSID Broadcast:</label><div class="ptRadios"><label><input type="radio" name="br_${key}" value="on" ${b.broadcast?'checked':''}> Enabled</label><label><input type="radio" name="br_${key}" value="off" ${!b.broadcast?'checked':''}> Disabled</label></div>
     <label>Standard Channel:</label><select class="ptSel" data-bk="${key}" data-bf="channel">${chs.map(c=>`<option ${curCh===c?'selected':''}>${c}</option>`).join('')}</select>
     <label>Channel Bandwidth:</label><select class="ptSel" data-bk="${key}" data-bf="bw">${['Auto','20 MHz','40 MHz','80 MHz'].map(w=>`<option ${b.bw===w?'selected':''}>${w}</option>`).join('')}</select>
    </div>`
  }
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">${leftTitle}</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow"><div class="wrLeftLbl"></div><div class="wrRightCell">
    ${bandBlock('24','2.4 GHz',ch24)}
    <div style="height:18px"></div>
    ${bandBlock('51','5 GHz - 1',ch5)}
    <div style="height:18px"></div>
    ${bandBlock('52','5 GHz - 2',ch5)}
   </div></div>`
  saveHandler=()=>{
   for(let key of ['24','51','52']){
    let b=pt.bands[key]
    b.mode=area.querySelector(`[data-bk="${key}"][data-bf="mode"]`).value
    b.ssid=area.querySelector(`[data-bk="${key}"][data-bf="ssid"]`).value.trim()||'Default'
    b.broadcast=area.querySelector(`input[name="br_${key}"]:checked`).value==='on'
    let chStr=area.querySelector(`[data-bk="${key}"][data-bf="channel"]`).value
    b.channel=chStr==='Auto'?'Auto':String(parseInt(chStr,10)||6)
    b.bw=area.querySelector(`[data-bk="${key}"][data-bf="bw"]`).value
   }
   d.enabled=Object.values(pt.bands).some(b=>b.mode!=='Disabled')
   d.ssid=pt.bands['24'].ssid
   d.channel=parseInt(pt.bands['24'].channel,10)||6
   refresh();toast('Basic Wireless Settings mentve! (SSID: '+d.ssid+')');redraw()
  }
 }

 // ---------- WIRELESS -> WIRELESS SECURITY (Image 7) ----------
 else if(wrState.tab==='Wireless'&&wrState.sub==='Wireless Security'){
  const modes=['Disabled','WEP','WPA Personal','WPA2 Personal','WPA Enterprise','WPA2 Enterprise']
  const secBlock=(key,title)=>{
   let b=pt.bands[key],needKey=b.sec!=='Disabled'
   return `<div class="wrSecBox">
    <div class="wrBandTitle">${title}</div>
    <div class="wrBandGrid">
     <label>Security Mode:</label><select class="ptSel" data-sk="${key}" data-sf="sec">${modes.map(m=>`<option ${b.sec===m?'selected':''}>${m}</option>`).join('')}</select>
     ${needKey?`<label>Encryption:</label><select class="ptSel" data-sk="${key}" data-sf="enc">${['AES','TKIP','TKIP or AES'].map(e=>`<option ${b.enc===e?'selected':''}>${e}</option>`).join('')}</select>
     <label>Passphrase:</label><input class="ptBoxIn" data-sk="${key}" data-sf="pass" value="${esc(b.pass||'')}" placeholder="Min. 8 karakter">`:''}
    </div></div>`
  }
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Wireless Security</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow"><div class="wrLeftLbl"></div><div class="wrRightCell" style="padding:0">
    ${secBlock('24','2.4 GHz')}
    ${secBlock('51','5 GHz - 1')}
    ${secBlock('52','5 GHz - 2')}
   </div></div>`
  area.querySelectorAll('[data-sf="sec"]').forEach(sel=>sel.onchange=()=>{
   let k=sel.dataset.sk;pt.bands[k].sec=sel.value
   if(k==='24'){d.sec=sel.value==='Disabled'?'open':'wpa2'}
   redraw()
  })
  saveHandler=()=>{
   for(let key of ['24','51','52']){
    let b=pt.bands[key]
    b.sec=area.querySelector(`[data-sk="${key}"][data-sf="sec"]`).value
    let enc=area.querySelector(`[data-sk="${key}"][data-sf="enc"]`)
    let pas=area.querySelector(`[data-sk="${key}"][data-sf="pass"]`)
    if(enc)b.enc=enc.value
    if(pas)b.pass=pas.value
   }
   d.sec=pt.bands['24'].sec==='Disabled'?'open':'wpa2'
   d.pass=pt.bands['24'].pass||''
   if(d.sec==='wpa2'&&!d.pass.trim())return toast('WPA2 módhoz adj meg Passphrase jelszót!')
   refresh();toast('Wireless Security mentve!');redraw()
  }
 }

 // ---------- WIRELESS -> WIRELESS MAC FILTER (Image 8) ----------
 else if(wrState.tab==='Wireless'&&wrState.sub==='Wireless MAC Filter'){
  let mf=pt.macFilter
  let rowsHtml=''
  for(let i=0;i<15;i++){
   let a=String(i+1).padStart(2,'0'),b=String(i+26).padStart(2,'0')
   rowsHtml+=`<div class="wrMacRow">
    <label>MAC ${a}:</label><input class="ptBoxIn" data-mac="${i}" value="${esc(mf.list[i]||'00:00:00:00:00:00')}" ${mf.enabled?'':'disabled'}>
    <label>MAC ${b}:</label><input class="ptBoxIn" data-mac="${i+25}" value="${esc(mf.list[i+25]||'00:00:00:00:00:00')}" ${mf.enabled?'':'disabled'}>
   </div>`
  }
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Wireless MAC Filter</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Access Resolution</div>
    <div class="wrRightCell">
     <div class="wrFLine" style="justify-content:center;margin-bottom:10px"><label style="font-weight:700;min-width:95px">Wireless Port:</label><select class="ptSel" id="mfPort">${['2.4G','5G-1','5G-2'].map(v=>`<option ${mf.port===v?'selected':''}>${v}</option>`).join('')}</select></div>
     <div class="ptRule" style="margin-bottom:10px"></div>
     <div class="ptRadios" style="gap:90px;margin-bottom:10px">
      <label><input type="radio" name="mfEn" value="on" ${mf.enabled?'checked':''}> Enabled</label>
      <label><input type="radio" name="mfEn" value="off" ${!mf.enabled?'checked':''}> Disabled</label>
     </div>
     <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px;opacity:${mf.enabled?1:.45}">
      <label><input type="radio" name="mfMode" value="prevent" ${mf.mode==='prevent'?'checked':''} ${mf.enabled?'':'disabled'}> Prevent PCs listed below from accessing the wireless network</label>
      <label><input type="radio" name="mfMode" value="permit" ${mf.mode==='permit'?'checked':''} ${mf.enabled?'':'disabled'}> Permit PCs listed below to access wireless network</label>
     </div>
     <button type="button" class="ptBtn" id="mfClientsBtn">Wireless Client List</button>
     ${wrState.showClients?`<div class="ptCacheBox" style="margin-top:8px"><b>Connected Wireless Clients (${conns.length}):</b> ${conns.length?conns.map(c=>`${esc(names[c])} (${esc(client(s,c).ip||'DHCP')})`).join(', '):'None'}</div>`:''}
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">MAC Address<br>filter list</div>
    <div class="wrRightCell">${rowsHtml}</div>
   </div>`
  area.querySelectorAll('input[name="mfEn"]').forEach(r=>r.onchange=()=>{mf.enabled=r.value==='on';redraw()})
  area.querySelector('#mfClientsBtn').onclick=()=>{wrState.showClients=!wrState.showClients;redraw()}
  saveHandler=()=>{
   mf.port=area.querySelector('#mfPort').value
   mf.mode=area.querySelector('input[name="mfMode"]:checked')?.value||'prevent'
   area.querySelectorAll('[data-mac]').forEach(inp=>{mf.list[Number(inp.dataset.mac)]=inp.value.trim()||'00:00:00:00:00:00'})
   refresh();toast('Wireless MAC Filter mentve!');redraw()
  }
 }

 // ---------- WIRELESS -> ADVANCED WIRELESS SETTINGS (Image 9) ----------
 else if(wrState.tab==='Wireless'&&wrState.sub==='Advanced Wireless Settings'){
  let adv=pt.advanced
  const hrs=Array.from({length:24},(_,i)=>String(i).padStart(2,'0'))
  const mins=Array.from({length:60},(_,i)=>String(i).padStart(2,'0'))
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Advanced Wireless</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow"><div class="wrLeftLbl"></div><div class="wrRightCell">
    <div class="wrAdvGrid">
     <span class="wrMuted">AP Isolation:</span><div class="ptRadios wrMuted"><label><input type="radio" disabled> Enabled</label><label><input type="radio" disabled> Disabled</label></div><span class="wrMuted">(Default: Disabled)</span>
     <span class="wrMuted">Frame Burst:</span><div class="ptRadios wrMuted"><label><input type="radio" disabled> Enabled</label><label><input type="radio" disabled> Disabled</label></div><span class="wrMuted">(Default: Disabled)</span>
     <b>Authentication Type:</b><select class="ptSel" id="advAuth" disabled><option>Auto</option><option>Open System</option><option>Shared Key</option></select><span>(Default: Auto)</span>
     <span class="wrMuted">Basic Rate:</span><select class="ptSel" disabled><option>Default</option></select><span class="wrMuted">(Default: Default)</span>
     <span class="wrMuted">Transmission Rate:</span><select class="ptSel" disabled><option>Auto</option></select><span class="wrMuted">(Default: Auto)</span>
     <span class="wrMuted">N Transmission Rate:</span><select class="ptSel" disabled><option>Auto</option></select><span class="wrMuted">(Default: Auto)</span>
     <span class="wrMuted">CTS Protection Mode:</span><select class="ptSel" disabled><option>Auto</option></select><span class="wrMuted">(Default: Auto)</span>
    </div>
    <div class="ptRule" style="margin:10px 0"></div>
    <div class="wrAdvGrid2 wrMuted">
     <span>Beacon Interval:</span><input class="ptBoxIn" value="${adv.beacon}" disabled><span>(Default: 100, Milliseconds,<br>Range: 1-65535)</span>
     <span>DTIM Interval:</span><input class="ptBoxIn" value="${adv.dtim}" disabled><span>(Default: 1, Range: 1-255)</span>
     <span>Fragmentation Threshold:</span><input class="ptBoxIn" value="${adv.frag}" disabled><span>(Default: 2346,<br>Range: 256-2346)</span>
     <span>RTS Threshold:</span><input class="ptBoxIn" value="${adv.rts}" disabled><span>(Default: 2347, Range: 0-2347)</span>
    </div>
    <div class="ptRule" style="margin:10px 0"></div>
    <div class="wrFLine" style="gap:8px;margin-bottom:10px"><b style="min-width:165px">Enable WiFi:</b>
     <select class="ptSel" id="advSH">${hrs.map(h=>`<option ${adv.wifiStartH===h?'selected':''}>${h}</option>`).join('')}</select> :
     <select class="ptSel" id="advSM">${mins.map(m=>`<option ${adv.wifiStartM===m?'selected':''}>${m}</option>`).join('')}</select> to
     <select class="ptSel" id="advEH">${hrs.map(h=>`<option ${adv.wifiEndH===h?'selected':''}>${h}</option>`).join('')}</select> :
     <select class="ptSel" id="advEM">${mins.map(m=>`<option ${adv.wifiEndM===m?'selected':''}>${m}</option>`).join('')}</select>
    </div>
    <div class="wrFLine"><b style="min-width:165px">Beamforming:</b>
     <div class="ptRadios" style="gap:90px">
      <label><input type="radio" name="advBeam" value="on" ${adv.beamforming?'checked':''}> Enable</label>
      <label><input type="radio" name="advBeam" value="off" ${!adv.beamforming?'checked':''}> Disable</label>
     </div>
    </div>
   </div></div>`
  saveHandler=()=>{
   adv.wifiStartH=area.querySelector('#advSH').value;adv.wifiStartM=area.querySelector('#advSM').value
   adv.wifiEndH=area.querySelector('#advEH').value;adv.wifiEndM=area.querySelector('#advEM').value
   adv.beamforming=area.querySelector('input[name="advBeam"]:checked').value==='on'
   refresh();toast('Advanced Wireless Settings mentve!');redraw()
  }
 }

 // ---------- ACCESS RESTRICTIONS -> INTERNET ACCESS POLICY (Image 10) ----------
 else if(wrState.tab==='Access Restrictions'){
  let pol=pt.restrictions
  const hrs=Array.from({length:24},(_,i)=>String(i).padStart(2,'0'))
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Internet Setup</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow">
    <div class="wrLeftLbl"></div>
    <div class="wrRightCell">
     <div class="wrFLine" style="gap:10px">
      <label style="min-width:120px">Access Policy:</label>
      <select class="ptSel" id="polIdx" style="width:120px">${[1,2,3,4,5,6,7,8,9,10].map(n=>`<option value="${n}" ${pol.policyIdx===n?'selected':''}>${n}(${n===pol.policyIdx?esc(pol.name):''})</option>`).join('')}</select>
      <button type="button" class="ptBtn" id="polDel">Delete This Entry</button>
      <button type="button" class="ptBtn" disabled>Summary</button>
     </div>
     <div class="wrFLine"><label style="min-width:120px">Enter Policy Name:</label><input class="ptBoxIn" id="polName" value="${esc(pol.name)}" style="flex:1"></div>
     <div class="wrFLine"><label style="min-width:120px">Status:</label>
      <div class="ptRadios" style="gap:80px">
       <label><input type="radio" name="polSt" value="enabled" ${pol.status==='enabled'?'checked':''}> Enabled</label>
       <label><input type="radio" name="polSt" value="disabled" ${pol.status!=='enabled'?'checked':''}> Disabled</label>
      </div>
     </div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Applied PCs</div>
    <div class="wrRightCell">
     <div class="wrFLine" style="gap:12px"><button type="button" class="wrGrayBtn" style="min-width:210px" id="polEditList">Edit List</button><span style="font-size:11.5px">(This Policy applies only to PCs on the List.)</span></div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Access Restriction</div>
    <div class="wrRightCell">
     <div style="display:flex;flex-direction:column;gap:5px">
      <label><input type="radio" name="polAct" value="always" ${pol.action==='always'?'checked':''}> Always</label>
      <label><input type="radio" name="polAct" value="never" ${pol.action==='never'?'checked':''}> Never</label>
      <label><input type="radio" name="polAct" value="time" ${pol.action==='time'?'checked':''}> Specific Time</label>
     </div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Schedule</div>
    <div class="wrRightCell">
     <div class="wrFLine" style="align-items:flex-start"><label style="min-width:120px">Days:</label>
      <div class="wrDaysGrid">
       ${[['every','EveryDay'],['mon','Mon'],['tue','Tue'],['wed','Wed'],['thu','Thu'],['fri','Fri'],['sat','Sat'],['sun','Sun']].map(([k,lbl])=>`<label><input type="checkbox" ${pol.days[k]?'checked':''} ${pol.action==='time'?'':'disabled'}> ${lbl}</label>`).join('')}
      </div>
     </div>
     <div class="wrFLine" style="gap:6px"><label style="min-width:120px">Times:</label>
      <select class="ptSel">${hrs.map(h=>`<option>${h}</option>`).join('')}</select> :
      <select class="ptSel"><option>00</option><option>30</option></select> to
      <select class="ptSel">${hrs.map(h=>`<option>${h}</option>`).join('')}</select> :
      <select class="ptSel"><option>00</option><option>30</option></select>
     </div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Website Blocking by<br>URL Address</div>
    <div class="wrRightCell">
     <div class="wr2ColIn">
      <label>URL 1: <input class="ptBoxIn" data-url="0" value="${esc(pol.urls[0])}"></label>
      <label>URL 3: <input class="ptBoxIn" data-url="2" value="${esc(pol.urls[2])}"></label>
      <label>URL 2: <input class="ptBoxIn" data-url="1" value="${esc(pol.urls[1])}"></label>
      <label>URL 4: <input class="ptBoxIn" data-url="3" value="${esc(pol.urls[3])}"></label>
     </div>
    </div>
   </div>
   <div class="wrSecRow">
    <div class="wrLeftLbl">Website Blocking by<br>Keyword</div>
    <div class="wrRightCell">
     <div class="wr2ColIn">
      <label>Keyword 1: <input class="ptBoxIn" data-kw="0" value="${esc(pol.keywords[0])}"></label>
      <label>Keyword 3: <input class="ptBoxIn" data-kw="2" value="${esc(pol.keywords[2])}"></label>
      <label>Keyword 2: <input class="ptBoxIn" data-kw="1" value="${esc(pol.keywords[1])}"></label>
      <label>Keyword 4: <input class="ptBoxIn" data-kw="3" value="${esc(pol.keywords[3])}"></label>
     </div>
    </div>
   </div>`
  area.querySelector('#polEditList').onclick=()=>toast('Alkalmazva minden WR1 Wi-Fi kliensre ('+conns.length+' db).')
  area.querySelector('#polDel').onclick=()=>{pol.name='';pol.status='disabled';pol.action='never';pol.urls=['','','',''];pol.keywords=['','','',''];refresh();toast('Szabályzat törölve.');redraw()}
  saveHandler=()=>{
   pol.policyIdx=Number(area.querySelector('#polIdx').value)||1
   pol.name=area.querySelector('#polName').value.trim()
   pol.status=area.querySelector('input[name="polSt"]:checked').value
   pol.action=area.querySelector('input[name="polAct"]:checked').value
   area.querySelectorAll('[data-url]').forEach(i=>pol.urls[Number(i.dataset.url)]=i.value.trim())
   area.querySelectorAll('[data-kw]').forEach(i=>pol.keywords[Number(i.dataset.kw)]=i.value.trim())
   refresh();toast('Access Restrictions szabályzat mentve!');redraw()
  }
 }

 // ---------- APPLICATIONS & GAMING -> SINGLE PORT FORWARDING (Image 11) ----------
 else if(wrState.tab==='Applications & Gaming'){
  let pf=pt.portForward
  const apps=['None','FTP','Telnet','SMTP','DNS','HTTP','POP3','HTTPS','SSH']
  const appPorts={FTP:[21,21,'TCP'],Telnet:[23,23,'TCP'],SMTP:[25,25,'TCP'],DNS:[53,53,'Both'],HTTP:[80,80,'TCP'],POP3:[110,110,'TCP'],HTTPS:[443,443,'TCP'],SSH:[22,22,'TCP']}
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">Single Port</div><div class="wrRightHdr"></div></div>
   <div class="wrPortWrap">
    <table class="wrPortTbl">
     <thead><tr><th class="wrPortLeft">Application Name</th><th>External<br>Port</th><th>Internal<br>Port</th><th>Protocol</th><th>To IP Address</th><th>Enabled</th></tr></thead>
     <tbody>
      ${pf.presets.map((r,i)=>`<tr>
       <td class="wrPortLeft"><select class="ptSel" data-pfapp="${i}">${apps.map(a=>`<option ${r.app===a?'selected':''}>${a}</option>`).join('')}</select></td>
       <td>${esc(r.ext)}</td><td>${esc(r.int)}</td><td>${esc(r.proto)}</td>
       <td>${esc(prefix3)} <input class="ptBoxIn wrOct" data-pfpip="${i}" value="${r.ipOct}"></td>
       <td style="text-align:center"><input type="checkbox" data-pfpen="${i}" ${r.en?'checked':''}></td>
      </tr>`).join('')}
      ${pf.custom.map((r,i)=>`<tr>
       <td class="wrPortLeft"><input class="ptBoxIn" style="width:92px" data-pfcname="${i}" value="${esc(r.name)}"></td>
       <td><input class="ptBoxIn" style="width:68px" data-pfcext="${i}" value="${r.ext}"></td>
       <td><input class="ptBoxIn" style="width:68px" data-pfcint="${i}" value="${r.int}"></td>
       <td><select class="ptSel" data-pfcpro="${i}">${['Both','TCP','UDP'].map(pr=>`<option ${r.proto===pr?'selected':''}>${pr}</option>`).join('')}</select></td>
       <td>${esc(prefix3)} <input class="ptBoxIn wrOct" data-pfcip="${i}" value="${r.ipOct}"></td>
       <td style="text-align:center"><input type="checkbox" data-pfcen="${i}" ${r.en?'checked':''}></td>
      </tr>`).join('')}
     </tbody>
    </table>
   </div>`
  area.querySelectorAll('[data-pfapp]').forEach(sel=>sel.onchange=()=>{
   let idx=Number(sel.dataset.pfapp),v=sel.value,row=pf.presets[idx]
   row.app=v
   if(appPorts[v]){row.ext=appPorts[v][0];row.int=appPorts[v][1];row.proto=appPorts[v][2]}
   else{row.ext='---';row.int='---';row.proto='---'}
   redraw()
  })
  saveHandler=()=>{
   pf.presets.forEach((r,i)=>{r.ipOct=parseInt(area.querySelector(`[data-pfpip="${i}"]`).value,10)||0;r.en=area.querySelector(`[data-pfpen="${i}"]`).checked})
   pf.custom.forEach((r,i)=>{
    r.name=area.querySelector(`[data-pfcname="${i}"]`).value.trim()
    r.ext=parseInt(area.querySelector(`[data-pfcext="${i}"]`).value,10)||0
    r.int=parseInt(area.querySelector(`[data-pfcint="${i}"]`).value,10)||0
    r.proto=area.querySelector(`[data-pfcpro="${i}"]`).value
    r.ipOct=parseInt(area.querySelector(`[data-pfcip="${i}"]`).value,10)||0
    r.en=area.querySelector(`[data-pfcen="${i}"]`).checked
   })
   refresh();toast('Port Forwarding szabályok mentve!');redraw()
  }
 }

 // ---------- ADMINISTRATION -> MANAGEMENT / FACTORY DEFAULTS (Image 12) ----------
 else if(wrState.tab==='Administration'){
  let adm=pt.admin
  if(wrState.sub==='Factory Defaults'){
   area.innerHTML=`
    <div class="wrSecRow"><div class="wrLeftBlk">Factory Defaults</div><div class="wrRightHdr"></div></div>
    <div class="wrSecRow"><div class="wrLeftLbl">Restore<br>Factory Defaults</div><div class="wrRightCell">
     <p style="font-size:12.5px;margin-bottom:12px">Restore all WR1 wireless router settings back to default lab values.</p>
     <button type="button" class="ptBtn" id="wrFactoryBtn">Restore Factory Defaults</button>
    </div></div>`
   area.querySelector('#wrFactoryBtn').onclick=()=>{
    Object.assign(d,{enabled:true,mode:'router',ssid:'Mechwart-WiFi',sec:'wpa2',pass:'mechwart2026',channel:6,ip:'192.168.50.1',mask:'255.255.255.0',dhcp:true,start:'192.168.50.10',end:'192.168.50.100',dns:'1.1.1.1'})
    delete d.pt;refresh();toast('WR1 gyári alapértékek visszaállítva.');redraw()
   }
  }else{
   let afOct=splitIp(adm.allowFrom)
   area.innerHTML=`
    <div class="wrSecRow"><div class="wrLeftBlk">Management</div><div class="wrRightHdr"></div></div>
    <div class="wrSecRow">
     <div class="wrLeftLbl">Router Access</div>
     <div class="wrRightCell">
      <div class="wrFLine"><label style="min-width:130px">Router Password:</label><input type="password" class="ptBoxIn" id="admPass1" value="${esc(adm.pass)}" style="flex:1"></div>
      <div class="wrFLine"><label style="min-width:130px">Re-enter to confirm:</label><input type="password" class="ptBoxIn" id="admPass2" value="${esc(adm.pass)}" style="flex:1"></div>
     </div>
    </div>
    <div class="wrSecRow">
     <div class="wrLeftLbl">Web Access</div>
     <div class="wrRightCell">
      <div class="wrGrayRow"><span>Web Utility Access:</span><div class="ptRadios" style="gap:70px"><label><input type="checkbox" ${adm.http?'checked':''} disabled> HTTP</label><label><input type="checkbox" ${adm.https?'checked':''} disabled> HTTPS</label></div></div>
      <div class="wrGrayRow" style="margin-top:8px"><span>Web Utility Access via Wireless:</span><div class="ptRadios" style="gap:55px"><label><input type="radio" name="admW" ${adm.viaWireless?'checked':''} disabled> Enabled</label><label><input type="radio" name="admW" ${!adm.viaWireless?'checked':''} disabled> Disabled</label></div></div>
     </div>
    </div>
    <div class="wrSecRow">
     <div class="wrLeftLbl">Remote Access</div>
     <div class="wrRightCell">
      <div class="wrGrayRow"><span>Remote Management:</span><div class="ptRadios" style="gap:55px"><label><input type="radio" name="admRem" value="on" ${adm.remoteMgmt?'checked':''}> Enabled</label><label><input type="radio" name="admRem" value="off" ${!adm.remoteMgmt?'checked':''}> Disabled</label></div></div>
      <div class="wrGrayRow" style="margin-top:8px;opacity:${adm.remoteMgmt?1:.45}"><span>Web Utility Access:</span><div class="ptRadios" style="gap:70px"><label><input type="radio" name="admRW" value="http" ${adm.remoteWeb==='http'?'checked':''} ${adm.remoteMgmt?'':'disabled'}> HTTP</label><label><input type="radio" name="admRW" value="https" ${adm.remoteWeb==='https'?'checked':''} ${adm.remoteMgmt?'':'disabled'}> HTTPS</label></div></div>
      <div class="wrGrayRow" style="margin-top:8px;opacity:${adm.remoteMgmt?1:.45}"><span>Remote Upgrade:</span><div class="ptRadios" style="gap:55px"><label><input type="radio" name="admRU" value="on" ${adm.remoteUpgrade?'checked':''} ${adm.remoteMgmt?'':'disabled'}> Enabled</label><label><input type="radio" name="admRU" value="off" ${!adm.remoteUpgrade?'checked':''} ${adm.remoteMgmt?'':'disabled'}> Disabled</label></div></div>
      <div style="margin-top:10px;font-size:12px">Allowed Remote Ip Address:</div>
      <div class="wrGrayBox" style="opacity:${adm.remoteMgmt?1:.45}">
       <div><label><input type="radio" name="admAny" value="any" ${adm.allowAny?'checked':''} ${adm.remoteMgmt?'':'disabled'}> Any Ip Address</label></div>
       <div class="wrFLine" style="margin-top:6px"><input type="radio" name="admAny" value="range" ${!adm.allowAny?'checked':''} ${adm.remoteMgmt?'':'disabled'}>
        ${afOct.map((v,i)=>`<input class="ptBoxIn wrOct" value="${v}" ${adm.remoteMgmt?'':'disabled'}>${i<3?' . ':''}`).join('')} to <input class="ptBoxIn wrOct" value="${esc(adm.allowTo)}" ${adm.remoteMgmt?'':'disabled'}>
       </div>
      </div>
      <div class="wrFLine" style="margin-top:8px"><label style="min-width:155px">Remote Management Port:</label><input class="ptBoxIn" id="admPort" value="${adm.remotePort}" style="width:76px" ${adm.remoteMgmt?'':'disabled'}></div>
     </div>
    </div>`
   area.querySelectorAll('input[name="admRem"]').forEach(r=>r.onchange=()=>{adm.remoteMgmt=r.value==='on';redraw()})
   saveHandler=()=>{
    let p1=area.querySelector('#admPass1').value,p2=area.querySelector('#admPass2').value
    if(p1!==p2)return toast('A két jelszó nem egyezik!')
    adm.pass=p1;adm.remotePort=parseInt(area.querySelector('#admPort').value,10)||8080
    refresh();toast('Administration beállítások mentve!');redraw()
   }
  }
 }

 // ---------- STATUS & OTHER SUB-TABS ----------
 else{
  area.innerHTML=`
   <div class="wrSecRow"><div class="wrLeftBlk">${esc(wrState.sub)}</div><div class="wrRightHdr"></div></div>
   <div class="wrSecRow"><div class="wrLeftLbl">Information</div><div class="wrRightCell">
    <div class="wrFLine"><label style="min-width:160px">Firmware Version:</label><span>v0.9.7 (HomeRouter-PT-AC)</span></div>
    <div class="wrFLine"><label style="min-width:160px">Operating Mode:</label><span>${d.mode==='router'?'Wireless Router (NAT + DHCP)':'Access Point / Bridge'}</span></div>
    <div class="wrFLine"><label style="min-width:160px">Internet (WAN) Link:</label><b style="color:${wanEff?'#15803d':'#b91c1c'}">${wanEff?'Connected ('+esc(label(wanEff))+')':'Disconnected'}</b></div>
    <div class="wrFLine"><label style="min-width:160px">Router LAN IP:</label><span>${esc(d.ip)} / ${esc(d.mask)}</span></div>
    <div class="wrFLine"><label style="min-width:160px">DHCP Server:</label><span>${d.dhcp?'Enabled ('+esc(d.start)+' – '+esc(d.end)+')':'Disabled'}</span></div>
    <div class="wrFLine"><label style="min-width:160px">DNS Server:</label><span>${esc(d.dns||'Auto')}</span></div>
    <div class="wrFLine"><label style="min-width:160px">Wireless 2.4 GHz:</label><span>${d.enabled?'Enabled':'Disabled'} · SSID: <b>${esc(d.ssid)}</b> · Ch ${d.channel} · ${d.sec==='open'?'Disabled (Open)':'WPA2 Personal'}</span></div>
    <div class="wrFLine"><label style="min-width:160px">Connected Clients:</label><span>${conns.length?conns.map(c=>esc(names[c])+' ('+esc(client(s,c).ip||'—')+')').join(', '):'0'}</span></div>
   </div></div>`
 }

 outer.querySelector('#wrSaveSettings').onclick=saveHandler
}

// ============================================================================
// CISCO PACKET TRACER: AccessPoint-PT (AP1 / AP2) — Exact Port 1 UI
// ============================================================================
let apState={top:'Config',sub:'Port 1'}

export function renderPTAccessPoint(win,s,id,ctx){
 let {refresh,toast,beep,moveAp,storeAp}=ctx
 let wc=wirelessConf(s),d=wc[id]
 d.authMode??=(d.sec==='open'?'Disabled':'WPA2-PSK')
 d.enc??=(d.sec==='open'?'Disabled':'AES')
 let w=wire(s,id+':LAN'),eff=effectivePeer(s,id+':LAN')
 let conns=[...allClients,...phones].filter(c=>wifiConnected(s,c).target===id)
 const redraw=()=>renderPTAccessPoint(win,s,id,ctx)

 win.className='ptWin ptApWin'
 win.innerHTML=`
 <div class="ptTitleBar">
  <div class="ptWinTitle"><span class="ptDot"></span>${esc(id)} (AccessPoint-PT)</div>
  <div class="ptTopTabs">${['Physical','Config','Attributes'].map(t=>`<button type="button" class="ptTopTab ${apState.top===t?'active':''}" data-aptop="${t}">${t}</button>`).join('')}</div>
  <div class="ptWinActs">
   <button class="ptMiniBtn" data-do="restart" data-n="${id}" title="Újraindítás">↻</button>
   <span class="ptLinkPill ${eff?'up':''}">${eff?'UPLINK UP':'NO UPLINK'}</span>
   <button type="button" class="ptMiniBtn" id="apMove3d">Felszerelés falra (3D)</button>
   <button type="button" class="ptMiniBtn" id="apStoreCab">Szekrénybe</button>
   <button type="button" class="ptCloseBtn" data-do="close" aria-label="Bezárás">×</button>
  </div>
 </div>
 <div class="ptBody" id="apPtBody"></div>
 <div class="ptFooter"><label><input type="checkbox" disabled> Top</label><span class="ptFootInfo">Port 0: ${w?esc(label(peer(s,id+':LAN'))):'Nincs bekötve'} · SSID: ${esc(d.ssid)} · Ch ${esc(d.channel)} · Kliensek: ${conns.length}</span></div>`

 win.querySelectorAll('[data-aptop]').forEach(b=>b.onclick=()=>{apState.top=b.dataset.aptop;beep(600,.03,.08);redraw()})
 win.querySelector('#apMove3d').onclick=moveAp
 win.querySelector('#apStoreCab').onclick=storeAp
 const body=win.querySelector('#apPtBody')

 if(apState.top==='Config'){
  body.innerHTML=`<div class="ptSplit">
   <aside class="ptSide">
    <div class="ptSideHead">GLOBAL</div>
    <button type="button" class="ptSideBtn ${apState.sub==='Settings'?'active':''}" data-apsub="Settings">Settings</button>
    <div class="ptSideHead" style="margin-top:8px">INTERFACE</div>
    <button type="button" class="ptSideBtn ${apState.sub==='Port 0'?'active':''}" data-apsub="Port 0">Port 0</button>
    <button type="button" class="ptSideBtn ${apState.sub==='Port 1'?'active':''}" data-apsub="Port 1">Port 1</button>
   </aside>
   <main class="ptMain apPortMain" id="apCfgMain"></main>
  </div>`
  body.querySelectorAll('[data-apsub]').forEach(b=>b.onclick=()=>{apState.sub=b.dataset.apsub;beep(600,.03,.08);redraw()})
  const main=body.querySelector('#apCfgMain')

  if(apState.sub==='Port 1'){
   let isWep=d.authMode==='WEP',isPsk=d.authMode==='WPA-PSK'||d.authMode==='WPA2-PSK'
   main.innerHTML=`
    <div class="apPortHead">Port 1</div>
    <div class="apPortBody">
     <div class="apRow"><span>Port Status</span><label><input type="checkbox" id="apOn" ${d.enabled?'checked':''}> On</label></div>
     <div class="apFormGrid">
      <span>SSID</span><input class="ptBoxIn" id="apSsid" value="${esc(d.ssid)}">
      <span>Frekvenciasáv</span><select class="ptSel" id="apBand"><option value="2.4">2,4 GHz</option><option value="5" ${d.band===5?'selected':''}>5 GHz</option></select>
      <span>Csatorna</span><select class="ptSel" id="apCh">${(d.band===5?[36,40,44,48,149,153,157,161]:Array.from({length:11},(_,i)=>i+1)).map(c=>`<option value="${c}" ${Number(d.channel)===c?'selected':''}>${c}</option>`).join('')}</select>
      <span>Hatótáv (3–12 m)</span><input type="number" min="3" max="12" step="0.5" class="ptBoxIn" id="apRange" value="${esc(d.range)}">
     </div>
     <fieldset class="apAuthBox">
      <legend>Authentication</legend>
      <div class="apAuthGrid">
       <div class="apAuthRadios">
        <label><input type="radio" name="apAuth" value="Disabled" ${d.authMode==='Disabled'?'checked':''}> Disabled</label>
        <label><input type="radio" name="apAuth" value="WEP" ${d.authMode==='WEP'?'checked':''}> WEP</label>
        <label><input type="radio" name="apAuth" value="WPA-PSK" ${d.authMode==='WPA-PSK'?'checked':''}> WPA-PSK</label>
        <label><input type="radio" name="apAuth" value="WPA2-PSK" ${d.authMode==='WPA2-PSK'?'checked':''}> WPA2-PSK</label>
       </div>
       <div class="apAuthFields">
        <span>WEP Key</span><input class="ptBoxIn" id="apWep" value="${isWep?esc(d.pass||''):''}" ${isWep?'':'disabled'}>
        <span>PSK Pass Phrase</span><input class="ptBoxIn" id="apPsk" value="${isPsk?esc(d.pass||''):''}" ${isPsk?'':'disabled'}>
        <span>User ID</span><input class="ptBoxIn" disabled>
        <span>Password</span><input class="ptBoxIn" type="password" disabled>
       </div>
      </div>
      <div class="apEncRow">
       <span>Encryption Type</span>
       <select class="ptSel" id="apEnc" ${isPsk?'':'disabled'}>
        ${['Disabled','AES','TKIP'].map(e=>`<option ${d.enc===e?'selected':''}>${e}</option>`).join('')}
       </select>
      </div>
     </fieldset>
    </div>`

   const commit=(msg)=>{
    d.enabled=main.querySelector('#apOn').checked
    d.ssid=main.querySelector('#apSsid').value.trim()||'Default'
    d.channel=Number(main.querySelector('#apCh').value)||6
    const range=main.querySelector('#apRange')
    d.range=Math.min(12,Math.max(3,Number(range.value)||10))
    range.value=d.range
    let auth=main.querySelector('input[name="apAuth"]:checked').value
    d.authMode=auth
    if(auth==='Disabled'){d.sec='open';d.enc='Disabled'}
    else if(auth==='WEP'){d.sec='wep';d.pass=main.querySelector('#apWep').value.trim();d.enc='Disabled'}
    else{d.sec='wpa2';d.pass=main.querySelector('#apPsk').value.trim();d.enc=main.querySelector('#apEnc').value==='Disabled'?'AES':main.querySelector('#apEnc').value}
    refresh()
    if(msg)toast(msg)
   }
   main.querySelector('#apOn').onchange=()=>{commit(id+' Port 1: '+(main.querySelector('#apOn').checked?'On':'Off'));redraw()}
   main.querySelector('#apSsid').onchange=()=>commit(id+' SSID mentve: '+d.ssid)
   main.querySelector('#apBand').onchange=e=>{
    d.band=+e.target.value;d.channel=d.band===5?36:6;refresh();redraw()
   }
   main.querySelector('#apCh').onchange=()=>commit(id+' csatorna: '+d.channel)
   main.querySelector('#apRange').onchange=()=>commit()
   main.querySelectorAll('input[name="apAuth"]').forEach(r=>r.onchange=()=>{
    let v=r.value;d.authMode=v
    if(v==='Disabled'){d.sec='open';d.enc='Disabled'}
    else if(v==='WEP'){d.sec='wep';d.enc='Disabled'}
    else{d.sec='wpa2';if(d.enc==='Disabled')d.enc='AES'}
    refresh();redraw()
   })
   main.querySelector('#apWep').onchange=()=>commit(id+' WEP kulcs mentve.')
   main.querySelector('#apPsk').onchange=()=>commit(id+' WPA2 jelszó mentve.')
   main.querySelector('#apEnc').onchange=()=>commit()
   return
  }

  if(apState.sub==='Port 0'){
   main.innerHTML=`<div class="apPortHead">Port 0 (Ethernet Uplink)</div>
    <div class="apPortBody">
     <div class="ptInfoNote">
      <p><b>Ethernet port:</b> <code>${esc(id)}:LAN</code> ↔ <code>${w?esc(label(peer(s,id+':LAN')))+(eff&&eff!==peer(s,id+':LAN')?' → '+esc(label(eff)):''):'Nincs kábel bedugva'}</code></p>
      <p><b>Link állapot:</b> <b style="color:${eff?'#15803d':'#b91c1c'}">${eff?'UP (Switch uplink aktív)':'DOWN (Kösd be egy fali csatlakozóba!)'}</b></p>
      <p><b>Csatlakoztatott Wi-Fi kliensek (${conns.length}):</b> ${conns.length?conns.map(c=>esc(names[c])).join(', '):'Nincs'}</p>
     </div>
    </div>`
   return
  }

  main.innerHTML=`<div class="apPortHead">Global Settings</div>
   <div class="apPortBody"><div class="apFormGrid"><span>Display Name</span><input class="ptBoxIn" value="${esc(id)}" readonly></div></div>`
  return
 }

 body.innerHTML=`<div class="ptMain" style="height:100%"><div class="ptSecTitle">${esc(id)} — ${esc(apState.top)}</div><div class="ptRule"></div>
  <div class="ptInfoNote"><p><b>Model:</b> AccessPoint-PT (${esc(id)}) · 2.4 GHz Wi-Fi Access Point</p>
  <p><b>Port 0 Uplink:</b> ${w?esc(label(peer(s,id+':LAN'))):'Nincs bekötve'}</p>
  <p><b>Port 1 SSID:</b> ${esc(d.ssid)} · Channel ${esc(d.channel)} · Auth: ${esc(d.authMode)}</p></div></div>`
}

// ============================================================================
// CISCO PACKET TRACER: Printer-PT (PRT-01 / PRT-02) + Network Print Queue
// ============================================================================
let prtState={top:'Config',sub:'FastEthernet0'}

export function renderPTPrinter(win,s,id,ctx){
 let {refresh,toast,beep}=ctx
 let p=printerConf(s,id),d=diagnostics(s,id)
 let sock=id+':LAN',w=wire(s,sock),eff=effectivePeer(s,sock)
 const redraw=()=>renderPTPrinter(win,s,id,ctx)

 win.className='ptWin ptPrtWin'
 win.innerHTML=`
 <div class="ptTitleBar">
  <div class="ptWinTitle"><span class="ptDot" style="background:#0f766e"></span>${esc(names[id]||id)} (Printer-PT · ${esc(p.model)})</div>
  <div class="ptTopTabs">${[['Physical','Physical'],['Config','Config'],['Queue','Nyomtatási sor ('+(p.jobs?.length||0)+')'],['Attributes','Attributes']].map(([k,lbl])=>`<button type="button" class="ptTopTab ${prtState.top===k?'active':''}" data-prttop="${k}">${lbl}</button>`).join('')}</div>
  <div class="ptWinActs">
   <span class="ptLinkPill ${eff?'up':''}">${eff?'LINK UP':'LINK DOWN'}</span>
   <button type="button" class="ptCloseBtn" data-do="close" aria-label="Bezárás">×</button>
  </div>
 </div>
 <div class="ptBody" id="prtPtBody"></div>
 <div class="ptFooter"><label><input type="checkbox" disabled> Top</label><span class="ptFootInfo">FastEthernet0: ${esc(p.ip||'0.0.0.0')} / ${esc(p.mask||'0.0.0.0')} · GW: ${esc(p.gw||'0.0.0.0')} · Papír: ${p.paper} lap</span></div>`

 win.querySelectorAll('[data-prttop]').forEach(b=>b.onclick=()=>{prtState.top=b.dataset.prttop;beep(600,.03,.08);redraw()})
 const body=win.querySelector('#prtPtBody')

 if(prtState.top==='Config'){
  body.innerHTML=`<div class="ptSplit">
   <aside class="ptSide">
    <div class="ptSideHead">GLOBAL</div>
    <button type="button" class="ptSideBtn ${prtState.sub==='Settings'?'active':''}" data-prtsub="Settings">Settings</button>
    <div class="ptSideHead" style="margin-top:8px">INTERFACE</div>
    <button type="button" class="ptSideBtn ${prtState.sub==='FastEthernet0'?'active':''}" data-prtsub="FastEthernet0">FastEthernet0</button>
   </aside>
   <main class="ptMain" id="prtCfgMain"></main>
  </div>`
  body.querySelectorAll('[data-prtsub]').forEach(b=>b.onclick=()=>{prtState.sub=b.dataset.prtsub;redraw()})
  const main=body.querySelector('#prtCfgMain')
  main.innerHTML=`
   <div class="ptSecTitle">${prtState.sub==='Settings'?'Global Settings — '+esc(names[id]):'FastEthernet0 — '+esc(names[id])}</div>
   <div class="ptRule"></div>
   <div class="ptInfoNote" style="margin-bottom:10px">
    <b>Fizikai kábel:</b> <code>${esc(sock)}</code> ↔ <code>${w?esc(label(peer(s,sock)))+(eff&&eff!==peer(s,sock)?' → '+esc(label(eff)):''):'Nincs bekötve (vegyél ki UTP kábelt a Kábeldobozból és dugd be a Rack switchbe!)'}</code> · <b style="color:${eff?'#15803d':'#b91c1c'}">${eff?'LINK UP':'DOWN'}</b>
    · <b>Átjáró:</b> <b style="color:${d.gateway?'#15803d':'#b91c1c'}">${d.gateway?'ELÉRHETŐ':'NEM ELÉRHETŐ'}</b>
   </div>
   <div class="ptRow" style="margin-bottom:10px">
    <span class="ptLbl">IP Configuration:</span>
    <div class="ptRadios">
     <label><input type="radio" name="prtMode" value="dhcp" ${p.dhcp?'checked':''}> DHCP</label>
     <label><input type="radio" name="prtMode" value="static" ${!p.dhcp?'checked':''}> Static</label>
    </div>
    <button type="button" class="ptBtn" id="prtDhcpBtn" style="margin-left:auto">DHCP-cím kérése</button>
   </div>
   <form id="prtIpForm" class="ptForm">
    <div class="ptGrid2">
     <label class="ptLbl">IPv4 Address</label><input class="ptBoxIn" name="ip" value="${esc(p.ip||'')}" placeholder="192.168.10.50">
     <label class="ptLbl">Subnet Mask</label><input class="ptBoxIn" name="mask" value="${esc(p.mask||'')}" placeholder="255.255.255.0">
     <label class="ptLbl">Default Gateway</label><input class="ptBoxIn" name="gw" value="${esc(p.gw||'')}" placeholder="192.168.10.1">
     <label class="ptLbl">DNS Server</label><input class="ptBoxIn" name="dns" value="${esc(p.dns||'')}" placeholder="172.16.8.138">
    </div>
    <div class="ptLeftBtns"><button class="ptBtn">Save</button></div>
   </form>`

  const runDhcp=()=>{
   ask(s,id);refresh()
   toast(p.leaseMsg)
   redraw()
  }
  main.querySelector('#prtDhcpBtn').onclick=runDhcp
  main.querySelectorAll('input[name="prtMode"]').forEach(r=>r.onchange=()=>{
   if(r.value==='dhcp')runDhcp()
   else{p.dhcp=false;refresh();redraw()}
  })
  main.querySelector('#prtIpForm').onsubmit=e=>{
   e.preventDefault()
   let o=Object.fromEntries(new FormData(e.target))
   if(!valid(o.ip,o.mask)||o.gw&&!ipok(o.gw)||o.dns&&!ipok(o.dns))return toast('Hibás IPv4-cím, maszk, átjáró vagy DNS.')
   Object.assign(p,{ip:o.ip.trim(),mask:o.mask.trim(),gw:o.gw.trim(),dns:o.dns.trim(),dhcp:false})
   refresh();toast(names[id]+' hálózati beállításai mentve!');redraw()
  }
  return
 }

 if(prtState.top==='Queue'){
  let jobs=p.jobs||[]
  body.innerHTML=`<div class="ptMain" style="height:100%">
   <div class="ptRow" style="justify-content:space-between;margin-bottom:8px">
    <div class="ptSecTitle" style="text-align:left;padding:0">Nyomtatási sor — ${esc(names[id])} (${jobs.length} dokumentum · Papír: ${p.paper} lap)</div>
    <div class="ptRow"><button type="button" class="ptBtn" id="prtRefill">Papír utántöltése (250)</button><button type="button" class="ptBtn" id="prtClear" ${jobs.length?'':'disabled'}>Sor ürítése</button></div>
   </div>
   <div class="ptRule"></div>
   <div class="prtQueueList">
    ${jobs.length?jobs.map((j,i)=>`<article class="prtSheet">
     <header><strong>#${jobs.length-i} · ${esc(j.title)}</strong><span>${esc(j.time)} · ${esc(j.from)} (${esc(j.fromIp)})${j.viaDns?' · DNS: '+esc(j.viaDns):''}</span></header>
     <pre>${esc(j.body)}</pre>
    </article>`).join(''):'<div class="ptInfoNote">Még nem érkezett nyomtatási feladat erre a nyomtatóra.<br>Nyiss meg egy PC-t (vagy telefont), indítsd el a <b>Nyomtató</b> alkalmazást, add meg a nyomtató IP-címét (<code>'+esc(p.ip||'nincs beállítva')+'</code>) vagy DNS-nevét, és küldj egy tesztoldalt!</div>'}
   </div></div>`
  body.querySelector('#prtRefill').onclick=()=>{p.paper=250;refresh();toast('Papírtálca feltöltve (250 lap).');redraw()}
  body.querySelector('#prtClear').onclick=()=>{p.jobs=[];refresh();toast('Nyomtatási sor kiürítve.');redraw()}
  return
 }

 body.innerHTML=`<div class="ptMain" style="height:100%"><div class="ptSecTitle">${esc(names[id])} — ${esc(prtState.top)}</div><div class="ptRule"></div>
  <div class="ptInfoNote"><p><b>Model:</b> ${esc(p.model)} (Network Laser Printer)</p>
  <p><b>Port:</b> <code>${esc(sock)}</code> ↔ <code>${w?esc(label(peer(s,sock))):'Nincs bekötve'}</code></p>
  <p><b>IPv4:</b> <code>${esc(p.ip||'0.0.0.0')} / ${esc(p.mask||'0.0.0.0')}</code> · <b>GW:</b> <code>${esc(p.gw||'0.0.0.0')}</code></p>
  <p><b>Kinyomtatott dokumentumok:</b> ${p.jobs?.length||0} db · <b>Papír:</b> ${p.paper} lap</p></div></div>`
}
