// Orthographic projection of a layered processor package.
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
let yaw=-.55,tilt=.58,open=0,goal=0,drag=null,frame;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
function draw(){
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(2,devicePixelRatio);
 canvas.width=w*d;canvas.height=h*d;
 const scale=Math.min(w/530,h/430)*d;
 ctx.setTransform(scale,0,0,scale,w*d/2,h*d*.56);
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const project=([x,y,z])=>[x*c-y*s,(x*s+y*c)*tilt-z*Math.sqrt(1-tilt**2)];
 function shape(points,color,line=0){
  ctx.beginPath();points.forEach((p,i)=>ctx[i?'lineTo':'moveTo'](...project(p)));
  if(line){ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()}
  else{ctx.closePath();ctx.fillStyle=color;ctx.fill()}
 }
 const rect=(x,y,z,a,b,col)=>shape([[x,y,z],[x+a,y,z],[x+a,y+b,z],[x,y+b,z]],col);
 function slab(r,z,t,top,side,edge){
  let points=[[-r,-r],[r,-r],[r,r],[-r,r]];
  points.forEach((a,i)=>{
   const b=points[(i+1)%4];
   shape([[...a,z],[...b,z],[...b,z+t],[...a,z+t]],i%2?side:edge);
  });
  rect(-r,-r,z+t,2*r,2*r,top)
 }
 let shadow=ctx.createRadialGradient(0,35,12,0,35,214);
 shadow.addColorStop(0,'#071c4680');shadow.addColorStop(1,'#16387700');
 ctx.save();ctx.scale(1,.61);ctx.fillStyle=shadow;ctx.fillRect(-225,-220,450,500);ctx.restore();
 for(let k=0;k<4;k++)for(let j=-9;j<=9;j++){
   const path=[[132,j*12],[160,j*12],[192,j*15],[214+14*Math.cos(j*49),j*15]].map(([x,y])=>[[x,y,-7],[-y,x,-7],[-x,-y,-7],[y,-x,-7]][k]);
   shape(path,'#5882ba55',.8);const [u,v]=project(path[3]);ctx.fillStyle='#578ade80';ctx.beginPath();ctx.arc(u,v,1.7,0,7);ctx.fill()
 }
 slab(133,-10,9,'#193351','#0c1529','#304768');slab(134,-1,2,'#244774','#8caad3','#6585a8');
 for(let i=-122;i<=122;i+=6){
  for(const sign of [-1,1]){
   rect(i,sign*122-7,1,3,14,'#e9bf75');rect(sign*122-7,i,1,14,3,'#ffe3a4');
   shape([[i,sign*115,1],[i*.8,sign*88,1]],'#96afd5',.7);
   shape([[sign*115,i,1],[sign*88,i*.8,1]],'#96afd5',.7)
  }
 }
 slab(94,1,7,'#121b34','#070e1e','#30446a');
 let base=9+open*50;
 slab(91,base,8,'#2957b2','#0a2159','#5687da');
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
  const x=i*20-9,y=j*20-9;rect(x,y,base+8,18,18,['#4788f0','#76baf9','#1753cb','#153a94'][Math.abs(i*7+j*5)%4]);
  for(let k=1;k<17;k+=3)rect(x+k,y+2,base+8,.7,14,'#a2e9ff99')
 }
 let z=20+open*105;
 const lid=ctx.createLinearGradient(-130,-60,110,100);
 ['#576781','#293750','#101e37','#263956'].forEach((v,i)=>lid.addColorStop(i/3,v));
 slab(97,z,9,'#bbcae3','#566784','#9cacc5');slab(96,z+9,3,lid,'#d9e5f6','#6f84a3');
 ctx.save();ctx.translate(...project([0,0,z+12]));ctx.transform(c,s*tilt,-s,c*tilt,0,0);
 ctx.fillStyle='#eff6ff';ctx.font='bold 45px Arial';ctx.fillText('AO',-72,5);
 ctx.font='12px monospace';ctx.fillStyle='#bcd5ff';ctx.fillText('RTL   /   AI',-69,30);
 ctx.fillStyle='#98bafb';ctx.fillRect(-73,-75,7,7);
 for(let i=0;i<24;i++)ctx.fillRect(14+i*2.5,59,1+(i%3)*.4,13);
 ctx.restore()
}
function animate(){open=motion.matches?goal:open+(goal-open)*.14;if(Math.abs(goal-open)<.002)open=goal;draw();if(open!==goal)frame=requestAnimationFrame(animate)}
document.querySelector('#layers').onclick=e=>{goal=1-goal;e.currentTarget.textContent=goal?'Assemble chip':'Separate layers';cancelAnimationFrame(frame);animate()};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt]};
canvas.onpointermove=e=>{if(drag){yaw=drag[2]+(e.clientX-drag[0])*.009;tilt=Math.min(.74,Math.max(.34,drag[3]+(e.clientY-drag[1])*.003));draw()}};
canvas.onlostpointercapture=()=>drag=null;
canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();yaw+=e.key==='ArrowLeft'?-.13:.13;draw()}};
new ResizeObserver(draw).observe(canvas);
