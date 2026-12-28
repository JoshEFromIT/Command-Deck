// The ship's stores: every picture and model the game needs is ordered here. A few files travel at
// a time. The one that will be seen soonest goes first, and what is needed at once overtakes the
// rest. How a file is fetched is handed in, so the order can be tested without a network.

// How soon something will be seen: it should be on the screen already, it belongs to the first
// picture, to the bridge, to the place she is heading for, or to some later moment.
export const soon={now:0,first:1,bridge:2,near:3,later:4}

export function stores(fetching,{hands=10,again=2,wait=ms=>new Promise(r=>setTimeout(r,ms))}={}){
 const orders=new Map(),queue=new Set();let out=0,number=0,due=false
 const next=()=>{let best;for(const o of queue)if(!best||o.rank<best.rank||o.rank===best.rank&&o.number<best.number)best=o;return best}
 // A file that got lost on the way is asked for again, after a little while.
 const attempt=(o,left)=>Promise.resolve().then(()=>fetching(o.file,o.how,o.rank)).catch(e=>{if(!left)throw e;return wait(700*(again-left+1)).then(()=>attempt(o,left-1))})
 function send(){
   due=false
   // What is needed now does not wait for a free hand. An order is done before it is handed over, so whoever gets it can drop it.
   for(let o;(o=next())&&(out<hands||o.rank===soon.now&&out<hands+6);){
     queue.delete(o);out++;const done=hand=>what=>{o.done=true;hand(what)};attempt(o,again).then(done(o.ok),done(o.no)).finally(()=>{out--;send()})
   }
 }
 // Orders placed together are sorted before the first of them leaves.
 const later=()=>{if(!due){due=true;Promise.resolve().then(send)}}
 return {
   // Whoever orders a file again gets the same one. Ordering it for sooner moves it up.
   order(file,rank=soon.later,how={}){
     let o=orders.get(file)
     if(!o){o={file,rank,how,number:number++,done:false};o.promise=new Promise((ok,no)=>{o.ok=ok;o.no=no});orders.set(file,o);queue.add(o);later()}
     else if(rank<o.rank){o.rank=rank;if(queue.has(o))later()}
     return o.promise
   },
   // It has been handed over and nobody will ask for its contents again. Until then the ledger holds on to them.
   drop(file){const o=orders.get(file);if(o?.done)o.promise=Promise.resolve()},
   // How many of the orders up to this rank have arrived, and how many there are.
   tally(rank=soon.later){let here=0,all=0;for(const o of orders.values())if(o.rank<=rank){all++;if(o.done)here++}return {here,all}},
   // Settles once nothing that has been ordered so far is on its way any more.
   async settled(){for(let n=-1;n!==orders.size;){n=orders.size;await Promise.allSettled([...orders.values()].map(o=>o.promise))}}
 }
}
