import fs from 'node:fs'
import {randomInt,randomBytes} from 'node:crypto'
const file=new URL('../.responses/lounge-ab.json',import.meta.url)
const windowMs=30000,duration=120000
export function experiment({clock=Date.now,save=true}={}){
 let report=save&&fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null
 let start,token,active=false,assign,users,blocked=false
 function begin(){
  start=clock();token=randomBytes(6).toString('hex');active=true;blocked=false
  assign=Array.from({length:5},()=>[]);users=new Map()
 }
 function user(id){
  if(!users.has(id))users.set(id,{tests:[],mask:assign.map(pool=>{
   if(!pool.length){let bit=randomInt(2);pool.push(bit,1-bit)}
   return pool.pop()
  })})
  return users.get(id)
 }
 function view(id){
  if(!active)return {active:false,blocked}
  return {active:true,token,seconds:Math.max(0,Math.ceil((duration-clock()+start)/1000)),mask:id==='host'?null:user(id).mask}
 }
 function opportunity(id,v){
  if(!active||v.token!==token||id==='host'||!Number.isInteger(v.mask)||v.mask<1||v.mask>31)return
  const now=clock(),u=user(id)
  if(now-start>duration-windowMs)return
  for(let i=0;i<5;i++)if(i!==1&&(v.mask&(1<<i)))u.tests[i]??={at:now,game:v.game,ok:false}
 }
 function action(id,game,kind,others=false){
  if(!active)return
  const u=users.get(id)
  if(!u)return
  const now=clock()
  if(others&&kind==="play"&&now-start<=duration-windowMs)u.tests[1]??={at:now,game,ok:false}
  u.tests.forEach((t,i)=>{
   if(t.game!==game||now-t.at>windowMs)return
   if(i===1){
    if(kind==='play'&&!t.started)t.first=now
    if((kind==='ten'||kind==='pulse'||kind==='leave')&&t.first!=null&&now-t.first>=9900)t.ok=true
    if(kind==='leave'||kind==='play'&&t.started)t.first=null
    if(kind==='play')t.started=true
   }else if(kind==='play')t.ok=true
  })
 }
 function finish(invalid=false){
  if(!active)return
  active=false;blocked=invalid
  const elapsed=Math.min(duration,clock()-start)
  const rows=Array.from({length:5},()=>[{n:0,hits:0},{n:0,hits:0}])
  let pending=0
  if(!invalid)for(const u of users.values())u.tests.forEach((t,i)=>{
   if(start+elapsed-t.at<windowMs){pending++;return}
   const group=rows[i][u.mask[i]];group.n++;if(t.ok)group.hits++
  })
  report={rows,elapsed,pending,invalid,at:Date.now()}
  if(save){
   const tmp=new URL('lounge-ab.tmp',file)
   fs.writeFileSync(tmp,JSON.stringify(report),{mode:0o600});fs.renameSync(tmp,file)
  }
  users.clear()
 }
 function tick(){if(active&&clock()-start>=duration)finish();return active}
 return {view,begin,opportunity,action,finish,tick,report:()=>report||{empty:true},running:()=>active}
}
