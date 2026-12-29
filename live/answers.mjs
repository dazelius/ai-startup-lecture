import fs from 'node:fs'
import {createHash} from 'node:crypto'
const root=new URL('../.responses/',import.meta.url)
fs.mkdirSync(root,{recursive:true,mode:0o700})
const date=()=>new Date(Date.now()+9*3600000).toISOString()
const path=day=>new URL(day+'.json',root)
const digest=key=>createHash('sha256').update(key).digest('hex')
export const validKey=k=>typeof k==='string'&&/^[0-9a-f]{32}$/.test(k)
function read(day){
 const file=path(day)
 return fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):[]
}
function save(day,rows){
 const tmp=new URL(day+'.tmp',root)
 fs.writeFileSync(tmp,JSON.stringify(rows),{mode:0o600})
 fs.renameSync(tmp,path(day))
}
export function record({id,secret,...answer}){
 const time=date(),day=time.slice(0,10),rows=read(day),person=digest(day+id)
 const index=rows.findIndex(a=>a.person===person&&a.round===answer.round)
 const row={...answer,person,reader:validKey(secret)?digest(secret):null,time:time.slice(11,19)}
 if(index<0)rows.push(row)
 else rows[index]=row
 save(day,rows)
}
export function saveHearts(round,author,count){
 for(const day of days()){
 const rows=read(day),person=digest(day+author)
 const a=rows.find(x=>x.round===round&&x.person===person)
 if(a){a.likes=count;save(day,rows);return}
 }
}
export function publish(key,r){
 for(const day of days()){
 const rows=read(day)
 let changed=false
 for(const a of rows)if(a.game===key&&a.no<=r&&!a.open){a.open=true;changed=true}
 if(changed)save(day,rows)
 }
}
function days(){
 return fs.readdirSync(root).filter(f=>/^\d{4}-\d{2}-\d{2}\.json$/.test(f)).map(f=>f.slice(0,10)).sort().reverse()
}
export function history(host,secret,day){
 const reader=host?null:digest(secret)
 const available=days().filter(d=>host||read(d).some(a=>a.reader===reader))
 const selected=available.includes(day)?day:available[0]
 const rows=selected?read(selected):[]
 const people=new Map(),rounds=new Map()
 const answers=[]
 for(const a of rows){
 if(!host&&a.reader!==reader)continue
 if(!people.has(a.person))people.set(a.person,people.size+1)
 if(!rounds.has(a.round))rounds.set(a.round,rounds.size+1)
 answers.push({likes:a.likes,person:people.get(a.person),round:rounds.get(a.round),time:a.time,page:a.page,type:a.type,q:a.q,answer:a.answer,result:a.game?(a.open?a.result:'미공개'):''})
 }
 return {days:available,day:selected,answers}
}
