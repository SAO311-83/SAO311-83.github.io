import {loadMicroPython} from './runtime/micropython.mjs';
async function boot(){
 const mp=await loadMicroPython({heapsize:12*1024*1024,pystack:64*1024});
 const source=await (await fetch('engine.py')).text();
 // Record the first visit to each decision point, keeping the trace bounded.
 const lines=source.split('\n').map((line,i)=>{
   const track=/^(moves = get_all_moves\(position|return position.evaluate|evaluation, _ = minimax|best_move = move|cuts \+=|alpha = max|beta = min|return (max|min)_eval, best_move|score \+= \(white_|if request\['prune'\]|score, best = minimax)/.test(line.trim());
   return track?line.match(/^ */)[0]+'record('+i+')\n'+line:line
 });
 mp.runPython(lines.join('\n')+`
seen = []
def record(n):
    if n not in seen:
        seen.append(n)

def process(data):
    global seen
    seen = []
    return json.dumps([handle(data),seen])
`);
 const process=mp.globals.get('process');
 self.onmessage=({data})=>{
   try{const [response,trace]=JSON.parse(process(JSON.stringify(data)));
   postMessage({...JSON.parse(response),trace})}
   catch(e){postMessage({error:String(e)})}
 };
 postMessage({source})
}
boot().catch(e=>postMessage({error:String(e)}))
