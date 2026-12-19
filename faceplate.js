// Artwork in the same 1590-unit coordinates as the cable editor. The metal
// shells, contacts, screws and latches are separate geometry in rackParts.js.
function fill(c,col,x,y,w,h){c.fillStyle=col;c.fillRect(x,y,w,h)}
function ink(c,s,x,y,n,col='#f4f8fc',weight=700,align='center'){
 c.font=weight+' '+n+'px Arial';c.fillStyle=col;c.textAlign=align;c.fillText(s,x,y)
}
function recess(c,x,y,w,h,body='#162130'){
 fill(c,'#f3faff77',x-1,y+1,w+2,h+2)
 fill(c,'#070d14',x-1,y-2,w+2,h+2)
 fill(c,body,x,y,w,h)
 fill(c,'#06101b66',x,y,w,4)
}
function grille(c,x,y,w,h,r=4){
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.beginPath()
 for(let j=0;j*r*2.15<h-r;j++){
  for(let i=0;i*r*2.5<w-r;i++){
   const a=x+r*(1+i*2.5+1.25*(j%2)),b=y+r*(1+j*2.15)
   for(let k=0;k<6;k++){
    const t=(k+.5)*Math.PI/3
    c[k?'lineTo':'moveTo'](a+Math.cos(t)*r,b+Math.sin(t)*r)
   }
   c.closePath()
  }
 }
 c.strokeStyle='#ffffff48';c.lineWidth=1.5;c.stroke();c.fillStyle='#080e14';c.fill()
 c.restore()
}
function badge(c,id,x,y,w=125,h=54){
 fill(c,'#050b1188',x+2,y+3,w,h)
 fill(c,'#ffd472',x,y,w,h)
 fill(c,'#efad32',x,y+h-5,w,5)
 fill(c,'#ffe7b0',x+2,y+1,w-4,2)
 ink(c,id,x+w/2,y+h*.762,id.length>4?32:39,'#101722',800)
}
function brushed(c,h,palette){
 const v=c.createLinearGradient(0,0,0,h)
 for(const [a,i] of [[0,2],[.03,0],[.28,1],[.81,1],[.97,2],[1,2]])v.addColorStop(a,palette[i])
 fill(c,v,0,0,1590,h)
 for(let y=1;y<h;y+=1.25){
  fill(c,y%3<1?'#e1efff19':'#061c320c',0,y,1590,.7)
  const k=Math.sin(y*17)*695+715
  fill(c,'#ffffff0d',k,y,130+88*Math.cos(y),.6)
 }
 for(const x of [0,1543]){
  fill(c,'#141e29d9',x,0,47,h)
  fill(c,'#ffffff50',x+3,0,2,h)
 }
}
export function switchPlate(c,id){
 brushed(c,230,['#e7edf1','#acb9c3','#697989'])
 const dark='#142433'
 fill(c,'#132233',47,0,165,230);fill(c,'#37bfd4',47,0,165,6)
 badge(c,id,67,77)
 ink(c,'SWITCH',130,163,22,'#f1f5fa')
 ink(c,'24 + 2 GE',130,190,17,'#90aabb')
 ink(c,'SYS',160,46,16,'#dae9ec')
 recess(c,225,64,86,125,'#243b4a')
 ink(c,'CON',268,53,24,dark)
 fill(c,'#63def4',232,75,72,5)
 ink(c,'9600',268,177,15,'#afc6d3')
 for(let j=0;j<3;j++){
  const left=331+j*328
  recess(c,left,61,312,126,'#263541')
  for(const dx of [0,233])fill(c,'#172a3d',left+dx,15,79,3)
  ink(c,'Fa0/'+(j*8+1)+' – '+(j*8+8),left+156,23,17,dark)
  for(let k=0;k<4;k++){
   const x=left+39+78*k,n=j*8+2*k+1
   ink(c,n,x,49,26,dark,800);ink(c,n+1,x,217,26,dark,800)
  }
 }
 fill(c,'#1f354e',1320,0,6,230)
 ink(c,'Gi0/1',1397,66,23,dark);ink(c,'Gi0/2',1492,66,23,dark)
 recess(c,1353,78,183,94,'#263746')
 fill(c,'#ffe178',1355,80,179,5)
 ink(c,'UPLINK',1445,205,20,dark)
}
export function routerPlate(c,id,g2){
 brushed(c,230,['#789498','#326472','#163844'])
 fill(c,'#0e3344',47,0,168,230)
 fill(c,'#6fd2c6',47,0,168,7)
 badge(c,id,67,65)
 ink(c,'ROUTER',130,154,22)
 ink(c,'ISR',130,184,17,'#97bdc9')
 grille(c,232,26,291,178,5.1)
 fill(c,'#183b46',271,85,207,54)
 ink(c,'NETSHIFT',374,121,26,'#d7e8ee')
 recess(c,542,14,270,202,'#1e2c39')
 fill(c,'#df634a',549,20,256,5)
 ink(c,'Se0/0/0',618,61,23);ink(c,'Se0/0/1',736,61,23)
 ink(c,'HWIC-2T  /  SERIAL',677,194,18,'#f2cebb')
 recess(c,827,25,103,179,'#12313c')
 ink(c,'CON',878,62,24,'#78f3ff')
 ink(c,'9600',878,185,16,'#badce6')
 const right=g2?1336:1216
 recess(c,969,23,right-969,180,'#163541')
 fill(c,'#85cac2',974,27,right-979,3)
 for(let i=0;i<(g2?3:2);i++)ink(c,'Gi0/'+i,1035+120*i,62,24)
 ink(c,'GIGABIT ETHERNET',(969+right)/2,188,19,'#c7e4eb')
 if(!g2)grille(c,1243,28,102,173)
 recess(c,1370,21,155,185,'#1b303a')
 ink(c,'SYS',1416,61,21);ink(c,'PWR',1416,99,21)
 grille(c,1384,123,128,66,3.8)
}
export function blankPlate(c,id){
 brushed(c,230,['#4a5661','#29333d','#131b25'])
 grille(c,65,21,1460,189,6)
 recess(c,466,73,659,86,'#1b2531')
 ink(c,'RACK  '+String(id).padStart(2,'0')+'    /    SZABAD HELY',795,111,28)
 ink(c,'ROUTER    +    SWITCH',795,140,17,'#afc1d5')
}
export function patchPlate(c,n,h,ports){
 brushed(c,h,['#596675','#2e3945','#16202d'])
 const short=h<180
 for(const {x,label,serial,isp} of ports){
  const w=serial?141:121,cy=h/2-2
  recess(c,x-w/2,cy-36,w,72,'#131d27')
  fill(c,serial?'#ed9269':isp?'#ffcd53':'#76b6d5',x-w/2,cy-36,7,72)
  const y=short?h-36:cy+50
  fill(c,'#dde4e8',x-w/2,y,w,short?29:38)
  ink(c,label,x,y+(short?23:28),short?21:24,'#121f2b')
 }
 const sep=n===1?1103:907
 fill(c,'#8192a3',sep,13,2,h-26)
 ink(c,(n===1?'MECHWART':'EMELET / BURGUNDIA')+'   ·   FALI ALJZATOK',n===1?427:467,short?27:46,22,'#e3edf6')
 ink(c,'WAN   /   '+(n===1?'BURGUNDIA':'MECHWART'),(sep+1543)/2,short?27:46,22,'#ffc3a0')
 if(n===1){
  ink(c,'ISP  (WAN)',965,short?27:46,22,'#ffda82')
  fill(c,'#8192a3',826,13,2,h-26)
 }
}
export function ductPlate(c){
 brushed(c,48,['#546171','#222d39','#0a1018'])
 for(let x=69;x<1528;x+=42)recess(c,x,7,27,34,'#080c14')
}
