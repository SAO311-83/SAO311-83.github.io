const el=id=>document.getElementById(id), inputs=[...document.querySelectorAll('input')];
let autoTimer;
let engine,source=[],board=[],moves=[],historyStack=[],selected=-1,ply=0,last=[],trace=[],cursor=-1,search=null,busy=false;
const coord=i=>'abcdefgh'[i%8]+(8-Math.floor(i/8));
const settings=()=>({depth:+el('depth').value,prune:el('method').value==='ab',weights:Object.fromEntries(inputs.map(e=>[e.id,+e.value]))});
function display(lines,highlight,first=0){
 const code=el('code');code.replaceChildren();
 lines.forEach((text,i)=>{
  let line=document.createElement('span');
  line.textContent=String(first+i+1).padStart(3)+'  '+text+'\n';
  if(i===highlight)line.className='focus';
  code.append(line)
 });
 code.scrollLeft=0
}
function config(id){
 clearTimeout(autoTimer);
 const s=settings();
 inputs.forEach(e=>e.nextElementSibling.value=e.value);
 const lines=['depth = '+s.depth,'prune = '+(s.prune?'True':'False'),...inputs.map(e=>e.id+' = '+e.value),'',s.prune?'minimax_alpha_beta(':'minimax(','    board, depth,',...(s.prune?['    -float("inf"), float("inf"),']:[]),'    True',')'];
 display(lines,['depth','method',...inputs.map(e=>e.id)].indexOf(id));
 el('file').textContent='Settings · Python';
 cursor=-1;navigation();
 el('explain').textContent='These values apply to the next AI move. The arrows replay the previous search, one decision at a time.'
}
function navigation(){
 el('prev').disabled=cursor<=0;el('forward').disabled=cursor>=trace.length-1;
 el('step').textContent=trace.length?(cursor<0?'View trace':(cursor+1)+' / '+trace.length):'No trace yet'
}
function showTrace(i,auto=false){
 clearTimeout(autoTimer);
 if(i<0||i>=trace.length)return;
 cursor=i;const n=trace[i],start=Math.max(0,n-3),text=source[n].trim();
 display(source.slice(start,start+10),n-start,start);
 if(auto && i+1<trace.length)autoTimer=setTimeout(()=>showTrace(i+1,true),650);
 el('file').textContent='engine.py · '+(search.prune?'α–β':'Minimax')+' · d'+search.depth;
 el('explain').textContent=text.includes('cuts')?'A bound ruled out the remaining alternatives at this node.':text.includes('get_all_moves')?'Generate legal replies for '+(text.includes('WHITE')?'White.':'Red.'):text.includes('evaluate')?'At a leaf, evaluate the position from White’s perspective.':text.includes('score +=')?'Adjust the evaluation for the difference in '+(text.includes('capture')?'captures.':'mobility.'):text.includes('best_move =')?'Keep the move that improved the score.':text.includes('return')?'Return this branch’s best score and position.':text.includes('alpha =')||text.includes('beta =')?'Tighten the search bound.':'Follow the recursive search with the chosen settings.';
 navigation()
}
function draw(){
 const grid=el('board');grid.replaceChildren();
 board.forEach((p,i)=>{
  let cell=document.createElement('button'),target=moves.find(m=>m[0][0]===selected&&m[0][1]===i);
  cell.className='sq'+((i+Math.floor(i/8))%2?' playable':'')+(last.includes(i)?' recent':'')+(selected===i?' picked':'')+(target?' target':'');
  cell.disabled=busy||(!target&&!moves.some(m=>m[0][0]===i));
  cell.setAttribute('aria-label',coord(i)+(p<0?' red':p?' white':' empty')+(Math.abs(p)===2?' king':'')+(target?' move here':''));
  if(p)cell.innerHTML='<i class="disc '+(p>0?'white':'red')+'">'+(Math.abs(p)===2?'♛':'')+'</i>';
  cell.onclick=()=>{
   if(busy)return;
   if(target){
    historyStack.push({board,ply,last});board=target[1];last=target[0];selected=-1;ply++;clearStats();ask(1)
   }else{selected=selected===i?-1:i;draw();if(selected>=0)grid.children[i].focus({preventScroll:true})}
  };
  grid.append(cell)
 });
 el('undo').disabled=!historyStack.length;
 el('count').textContent='Red '+board.filter(x=>x<0).length+' · White '+board.filter(x=>x>0).length;
 el('last').textContent=last.map(coord).join(' → ');
 el('params').disabled=busy;el('defaults').disabled=busy
}
function clearStats(){
 trace=[];for(const key of ['nodes','cuts','score'])el(key).textContent='—';config()
}
function ask(turn){
 busy=true;moves=[];draw();
 if(turn===1){search=settings();el('turn').textContent='White is thinking…'}
 engine.postMessage({...settings(),board,ply,turn})
}
function fail(msg){
 console.error(msg);el('turn').textContent='Engine error. Try New game.';el('explain').textContent=String(msg).slice(0,220)
}
function start(undo=false){
 if(engine)engine.terminate();
 if(undo){({board,ply,last}=historyStack.pop())}
 else{board=[];ply=0;last=[];historyStack=[]}
 busy=true;selected=-1;moves=[];clearStats();draw();
 el('turn').textContent='Loading Python…';
 engine=new Worker('search-worker.js',{type:'module'});
 engine.onerror=e=>fail(e.message);
 engine.onmessage=({data:r})=>{
  if(r.error)return fail(r.error);
  if(r.source){source=r.source.split('\n');ask(-1);return}
  board=r.board;
  if(r.move){
   ply++;last=r.move;trace=r.trace;
   for(const key of ['nodes','cuts','score'])el(key).textContent=r[key].toLocaleString('en');
   showTrace(0,!matchMedia("(prefers-reduced-motion: reduce)").matches);ask(-1);return
  }
  moves=r.moves;busy=false;
  el('turn').textContent=({'1':'White wins','-1':'You win!','3':'Draw · 150 moves'})[r.winner]||'Your turn · Red';
  draw()
 }
}
el('undo').onclick=()=>start(true);el('reset').onclick=()=>start();
el('prev').onclick=()=>showTrace(cursor-1);el('forward').onclick=()=>showTrace(cursor+1);
el('config').onclick=()=>config();
el('params').oninput=e=>config(e.target.id);
el('defaults').onclick=()=>{inputs.forEach(e=>e.value=e.defaultValue);el('depth').value=3;el('method').value='ab';config()};
start()
