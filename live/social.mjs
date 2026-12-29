// This state belongs to one visit to the community slide, not the shared score board.
export function community(){
 const recent=[new Map(),new Map(),new Map()],live=new Map(),comments=[[],[],[]],applause=new Map(),last=new Map()
 let notice=null
 function play(id,game){
  if(game<0){live.delete(id);return}
  const at=Date.now()
  live.set(id,{game,at});recent[game].set(id,at)
 }
 const leader=g=>[...g.values()].sort((a,b)=>b.score-a.score||a.order-b.order)[0]
 function record(game,old,g){
  const top=leader(g)
  if(old&&top&&old.num!==top.num)notice={game,order:top.order,previous:old.num,from:old.name,to:top.name,score:top.score,at:Date.now()}
 }
 function act(id,name,v,board){
  const i=v.game
  if(!Number.isInteger(i)||i<0||i>2)return false
  if(v.kind==='leave'){live.delete(id);return true}
  if(v.kind==='pulse'){
   if(live.get(id)?.game===i)live.get(id).at=Date.now()
   return true
  }
  if(v.kind==='comment'){
   const text=typeof v.text==='string'?v.text.replace(/\s+/g,' ').trim().slice(0,48):''
   if(!text||Date.now()-(last.get(id)||0)<1500)return false
   last.set(id,Date.now());comments[i].unshift({name,text,author:id})
   comments[i].length=Math.min(20,comments[i].length)
   return true
  }
  const g=board.games[i],top=leader(g)
  if(v.kind!=='clap'||!top||top.order!==v.order||top===g.get(id))return false
  if(!applause.has(top.order))applause.set(top.order,new Set())
  applause.get(top.order).add(id)
  return true
 }
 function state(id,b){
  const now=Date.now()
  for(const [key,p] of live)if(now-p.at>8500)live.delete(key)
  const counts=[0,0,0]
  for(const p of live.values())counts[p.game]++
  const games=recent.map((m,i)=>{
   for(const [k,t] of m)if(now-t>60000)m.delete(k)
   const order=leader(b.games[i])?.order,set=applause.get(order)
   return {playing:counts[i],players:m.size,comments:comments[i].slice(0,6).map(({name,text,author})=>({name,text,mine:author===id})),order,claps:set?.size||0,done:set?.has(id)||false}
  })
  return {games,notice:notice&&now-notice.at<5500?notice:null}
 }
 function others(id,game){return [...live].some(([k,p])=>k!==id&&p.game===game&&Date.now()-p.at<8500)}
 return {leader,record,play,state,act,others}
}
