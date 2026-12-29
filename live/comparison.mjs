import fs from 'node:fs'
import {createHash,randomBytes} from 'node:crypto'
const limit=300000
const file=new URL('../.responses/flip-comparison.json',import.meta.url)
const fresh=()=>({salt:randomBytes(16).toString('hex'),rows:[{},{}],ms:[0,0]})
function report({rows:[a,b],ms}){
 const ids=Object.keys(a).filter(id=>id in b)
 const totals=[0,0],changes=[0,0,0]
 for(const id of ids){
  totals[0]+=a[id];totals[1]+=b[id]
  changes[1+Math.sign(b[id]-a[id])]++
 }
 return {ms,n:ids.length,totals,changes,opened:[Object.keys(a).length,Object.keys(b).length],complete:ms.every(t=>t>=limit)}
}
export function comparison(store=true,clock=Date.now){
 let data=store&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):fresh()
 let phase=-1,last=clock(),timer
 function save(){
  if(!store)return
  const tmp=new URL('flip-comparison.tmp',file)
  fs.writeFileSync(tmp,JSON.stringify(data),{mode:0o600})
  fs.renameSync(tmp,file)
 }
 function tick(){
  const now=clock()
  if(phase>=0)data.ms[phase]=Math.min(limit,data.ms[phase]+Math.max(0,now-last))
  last=now
 }
 function checkpoint(){tick();clearTimeout(timer);timer=null;save()}
 if(store)setInterval(()=>{if(phase>=0&&data.ms[phase]<limit)checkpoint()},5000).unref()
 return {
  stage(index){checkpoint();phase=index},
  reset(){data=fresh();checkpoint()},
  enter(id,play){
   tick()
   if(phase<0||data.ms[phase]>=limit)return
   const key=createHash('sha256').update(data.salt+id).digest('hex')
   const rows=data.rows[phase]
   rows[key]=(rows[key]||0)+Number(play)
   if(store)timer??=setTimeout(checkpoint,250)
  },
  remaining(){tick();return phase<0?null:limit-data.ms[phase]},
  results(){tick();return report(data)}
 }
}
