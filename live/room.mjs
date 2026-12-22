import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import {randomBytes} from 'node:crypto'
import QR from './qr/vendor/QRCode/index.js'
const read=f=>fs.readFileSync(new URL(f,import.meta.url))
const external=process.env.PUBLIC_URL
const ip=external?"127.0.0.1":process.env.LAN_IP||Object.values(os.networkInterfaces()).flat().find(i=>!i.internal&&i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
if(!ip) throw Error('Wi-Fi 연결을 확인하세요')
const code=process.env.ROOM_CODE||randomBytes(9).toString('hex'),base='/'+code, url=(external||'http://'+ip+':4789')+base+'/'
const qr=new QR(0,1);qr.addData(url);qr.make()
const n=qr.getModuleCount()
let path=''
for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))path+='M'+j+' '+i+'h1v1h-1z'
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'"><rect x="-4" y="-4" width="100%" height="100%" fill="white"/><path d="'+path+'"/></svg>'
fs.writeFileSync(new URL('../join.svg',import.meta.url),svg)
const seen=new Map(),clients=new Map(),people=new Map(),emoji=['👏','😂','💡','❤️','❓']
const settings=new URL('activities.json',import.meta.url)
let config=JSON.parse(fs.readFileSync(settings))
const topics=[
 ['게임',/게임|롤을|배그|오버워치|마인크래프트|발로란트/],['영상 편집',/영상 *편집|영상 *제작/],['그림',/그림|그리기|드로잉|일러스트/],['독서',/독서|책 *[을읽]|소설 *읽/],['코딩',/코딩|프로그래밍|개발/],['영상 시청',/유튜브|쇼츠|영상 *보|영상 *시청/],['영화·드라마',/넷플릭스|영화|드라마/],['음악',/음악|노래|작곡|악기|기타 *[치연]|피아노/],['운동',/운동|러닝|달리기|농구|축구|헬스|등산|수영/],['요리',/요리|베이킹/],['춤',/춤|댄스/],['글쓰기',/글쓰기|글을 *쓰|소설 *쓰/],['대화',/수다|대화|통화/],['공부',/공부|과제|문제 *풀/],['여행',/여행/],['사진',/사진/],['뜨개질',/뜨개/],['퍼즐',/퍼즐/]]
function groups(values,topic){
 if(topic==='career'||topic==='job'){
 const answers=new Map()
 for(const raw of values){
 const text=raw.normalize('NFC').trim().replace(/\s+/g,' ')
 const k=text.toLowerCase().replace(/\s+/g,'')
 if(!answers.has(k))answers.set(k,[text,0])
 answers.get(k)[1]++
 }
 return [...answers.values()].sort((a,b)=>b[1]-a[1])
 }
 const map=new Map()
 for(const raw of values){
 const v=raw.normalize('NFC').replace(/\s+/g,' ').trim()
 const key=topics.find(([,re])=>re.test(v))?.[0]||v.replace(/^(저는|나는|전) /,'').replace(/(을|를|이|가)? *(했어요|했습니다|해요|할 때|하다가|하느라|했을 때|하는 것|하면서|입니다)[.! ]*$/,'').trim().toLowerCase()||v
 map.set(key,(map.get(key)||0)+1)
 }
 return [...map].sort((a,b)=>b[1]-a[1]).map(([k,n])=>[k.length>13?k.slice(0,12)+'…':k,n])
}
const careers=['창업','게임 개발','취업','창업','마케팅','아직 모르겠어요','웹 디자이너','창업','대기업 취업','개발자','유튜버','취업','창업','마케팅','기획자','아직 모르겠어요']
const jobs=['간호사','개발자','셰프','간호사','게임 기획자','교사','의사','개발자','소방관','교사','의사','간호사','작가','운동선수','변호사','개발자']
const examples=['게임을 했어요','게임 공략을 봤어요','그림을 그렸어요','친구랑 축구했어요','코딩','유튜브를 봤어요','그림 그리기','소설 읽기','게임을 만들었어요','노래를 불렀어요','베이킹','영화 보기','게임','영상 편집','농구','피아노 연습']
let rounds=new Map()
const icons=['🐥','🐧','🐸','🐱','🐰','🐼','🦊','🐹','🐨','🐯']
let serial=Date.now(),active='',votes=new Map()
const empty=()=>({q:'',options:[],answer:-1,id:++serial,open:false})
let poll=empty(),messages=[],featured='',reactions=emoji.map(()=>0),frame=null,page=0,version=0
let events=[],seq=Date.now(),chat=[]
function emit(person,type,text){
 const ev={seq:++seq,at:Date.now(),type,text,key:person.key,name:person.name,x:person.x}
 events.push(ev);events=events.slice(-32)
 if(type==='chat'){chat.push(ev);chat=chat.slice(-20)}
}
let bots=[],saved=null
function practice(n){
 events=events.filter(e=>!e.key.startsWith('bot-'));chat=chat.filter(e=>!e.key.startsWith('bot-'))
 if(n&&!saved)saved={poll,votes,rounds,active}
 if(!n&&saved){
  rounds=saved.rounds
  const row=active===saved.active?saved:rounds.get(active)
  poll=row?.poll||empty();votes=row?.votes||new Map();saved=null
 }
 bots=Array.from({length:n},(_,i)=>({name:'봇 '+(i+1),key:'bot-'+i,icon:icons[i%icons.length],x:5+90*((i*37)%n+.5)/n}))
 if(n){rounds=new Map();votes=new Map();poll=empty()}
}
setInterval(()=>{
 if(!bots.length||!active)return
 if(Math.random()<.18){
 const bot=bots[Math.floor(Math.random()*bots.length)]
 if(Math.random()<.35)emit(bot,'chat',['안녕하세요!','저도요!','오 재밌다','준비 완료!'][Math.floor(Math.random()*4)])
 else emit(bot,'react',emoji[Math.floor(Math.random()*emoji.length)])
 }
 for(const bot of bots){
 if(Math.random()<.32)bot.x=Math.max(4,Math.min(96,bot.x+(Math.random()-.5)*11))
 }
 if(poll.open&&(poll.text||poll.options.length)){
 const pending=bots.filter(b=>!votes.has(b.key))
 for(const b of pending.slice(0,Math.ceil(bots.length/14)))votes.set(b.key,poll.text?(poll.topic==='career'?careers:poll.topic==='job'?jobs:examples)[bots.indexOf(b)%16]:Math.floor(Math.random()*poll.options.length))
 }
 update()
},520)
function state(host,id){
 const {answer,...p}=poll
 const ids=external?[...seen.keys()]:[...new Set([...clients.values()].filter(c=>!c.host&&people.has(c.id)).map(c=>c.id))]
 const me=people.get(id)
 return {groups:poll.text&&!poll.open?groups(votes.values(),p.topic):undefined,eligible:new Set([...ids,...bots.map(b=>b.key),...votes.keys()]).size,active,chat,events:events.filter(e=>Date.now()-e.at<8000).map(e=>({...e,age:Math.floor((Date.now()-e.at)/1000)*1000})),self:me?.key,bots:bots.length,avatars:bots.concat(ids.map(k=>people.get(k)).filter(Boolean).map(({name,x,icon,key})=>({name,x,icon,key}))),icon:me?.icon,x:me?.x,p,answer:host||!p.open?answer:null,counts:host||!p.open?p.options.map((_,i)=>[...votes.values()].filter(v=>v===i).length):null,total:votes.size,online:external?seen.size:new Set([...clients.values()].filter(c=>!c.host&&people.has(c.id)).map(c=>c.id)).size,mine:votes.get(id),name:people.get(id)?.name,messages:host?messages:undefined,featured,reactions,page,version,url:host?url:undefined}
}
let timer
function update(){timer??=setTimeout(()=>{timer=null;for(const [r,c] of clients)r.write('data: '+JSON.stringify(state(c.host,c.id))+'\n\n')},90)}
setInterval(()=>{for(const r of clients.keys())r.write(':ping\n\n')},15000)
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
export async function room(req,res,host=true){
 const u=new URL(req.url,'http://x'),route=u.pathname.slice(host?5:base.length)
 const send=(data,status=200,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY'});res.end(data)}
 const fail=(msg='요청을 확인하세요')=>send(msg,400)
 if(!host&&!u.pathname.startsWith(base+'/'))return send('',404)
 try{
 if(req.method==='GET'){
 if(route==='/scene.js')return send(read('scene.js'),200,'application/javascript')
 if(route==='/arcade.js')return send(read('arcade.js'),200,'application/javascript')
 if(route==='/game.css')return send(read('game.css'),200,'text/css')
 if(route==='/')return send(read('room.html').toString().replace('HOST_FLAG',String(host)),200,'text/html; charset=utf-8')
 if(host&&route==='/settings')return send(JSON.stringify(config),200,'application/json')
 if(host&&route==='/qr')return send(svg,200,'image/svg+xml')
 if(host&&route==='/canvas')return send(read('../package/dist/html2canvas.min.js'),200,'application/javascript')
 if(route==='/frame'&&frame)return send(frame,200,'image/jpeg')
 if(external&&!host&&route==='/poll'){
 const id=u.searchParams.get('id')
 if(!/^[a-f0-9]{32}$/.test(id||''))return fail()
 if(people.has(id)&&!seen.has(id))update()
 if(people.has(id))seen.set(id,Date.now())
 return send(JSON.stringify(state(false,id)),200,'application/json')
 }
 if(route==='/events'&&(host||!external)){
 const id=u.searchParams.get('id')
 if(!host&&!/^[a-f0-9]{32}$/.test(id||''))return fail()
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
 clients.set(res,{host,id});res.on('close',()=>{clients.delete(res);update()});update();return
 }
 return send('',404)
 }
 if(req.method!=='POST'||req.headers['x-live']!=='1'||req.headers.origin&&req.headers.origin!==(!host&&external?external:'http://'+req.headers.host))return fail()
 let chunks=[],len=0
 for await(const c of req){len+=c.length;if(len>(host?1500000:4096))return fail();chunks.push(c)}
 const raw=Buffer.concat(chunks)
 if(host&&route==='/frame'){if((u.searchParams.get('slide')||'')!==active)return fail();frame=raw.length?raw:null;page=frame?Number(u.searchParams.get('page')):0;version++;update();return send('ok')}
 const b=JSON.parse(raw),{id,action,value}=b
 if(host){
 if(action==='bots'){
 if(![0,5,10,20,40,80].includes(value))return fail()
 practice(value)
 }else if(action==='settings'){
 if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!value)return fail()
 config={...config,[id]:value}
 fs.writeFileSync(settings,JSON.stringify(config,null,2))
 }else if(action==='stage'){
 if(typeof id!=='string'||id.length>100)return fail()
 const options=(value.options||[]).map(x=>clean(x,100)).filter(Boolean),q=clean(value.q,200)
 if(options.length>6)return fail()
 const topic=['career','job'].includes(value.topic)?value.topic:'';const text=value.text===true;if(text)options.length=0;const signature=JSON.stringify([q,options,text,topic])
 if(id!==active){frame=null;page=0;version++}
 active=id
 if(!id||!q||(!text&&options.length<2)){
 poll=empty();votes=new Map()
 if(!id&&saved){practice(0);poll=empty();votes=new Map()}
 }
 else{
 let row=rounds.get(id)
 if(!row||row.signature!==signature||value.reset){
 row={signature,poll:{q,options,text,topic,answer:-1,id:++serial,open:true},votes:new Map()}
 rounds.set(id,row)
 }
 poll=row.poll;votes=row.votes
 }
 }else if(action==='start'){
 if(active||bots.length)return fail('발표 중에는 편집기에서 페이지 투표를 설정하세요')
 const options=value.options.map(x=>clean(x,60)).filter(Boolean),q=clean(value.q,140),answer=value.answer
 if(!q||options.length<2||options.length>6||!Number.isInteger(answer)||answer< -1||answer>=options.length)return fail('보기 2~6개와 정답 번호를 확인하세요')
 poll={q,options,answer,id:++serial,open:true};votes=new Map()
 }else if(action==='close'){if(b.round!==poll.id)return fail('페이지가 변경되었습니다');poll.open=false}
 else if(action==='show')featured=messages.find(m=>m.key===value)?.text||''
 else if(action==='clear'){messages=[];chat=[];events=[];featured='';reactions.fill(0)}
 else return fail()
 }else{
 if(!/^[a-f0-9]{32}$/.test(id))return fail()
 if(action==='join'&&clean(value,14))people.set(id,{key:randomBytes(5).toString('hex'),icon:icons[people.size%icons.length],x:8+Math.random()*84,...people.get(id),name:clean(value,14),last:people.get(id)?.last||0})
 else{
 const person=people.get(id)
 if(!person)return fail('닉네임을 입력하세요')
 if(action==='move'){
 if(![-1,1].includes(value)||Date.now()-(person.move||0)<90)return fail()
 person.move=Date.now();person.x=Math.max(4,Math.min(96,person.x+value*5))
 }else if(action==='sentence'){
 const a=clean(value,poll.topic?24:80).replace(/\s+/g,' ')
 if(!poll.open||!poll.text||b.round!==poll.id||!a)return fail('답변을 확인해 주세요')
 votes.set(id,a)
 }else if(action==='vote'){
 if(poll.text||!poll.open||b.round!==poll.id||!Number.isInteger(value)||!poll.options[value])return fail('투표가 변경되었어요')
 votes.set(id,value)
 }else{
 if(Date.now()-(person[action==='react'?'reactionAt':'last']||0)<(action==='react'?220:700))return fail('잠시 후 다시 보내세요')
 person[action==='react'?'reactionAt':'last']=Date.now()
 if(action==='message'&&clean(value,200)){messages.unshift({text:clean(value,200),key:randomBytes(6).toString('hex')});messages.length=Math.min(100,messages.length)}
 else if(action==='chat'&&clean(value,70))emit(person,'chat',clean(value,70))
 else if(action==='react'&&Number.isInteger(value)&&emoji[value]){reactions[value]++;emit(person,'react',emoji[value])}
 else return fail()
 }
 }
 }
 update();send('ok')
 }catch{if(!res.headersSent)fail()}
}
setInterval(()=>{for(const [id,time] of seen)if(Date.now()-time>12000){seen.delete(id);update()}},3000)
if(process.env.RESTORE_ROOM){
 const old=JSON.parse(read('../previous-live.json'))
 messages=old.messages;featured=old.featured;reactions=old.reactions
}
http.createServer((req,res)=>room(req,res,false)).listen(Number(process.env.STUDENT_PORT)||(external?4790:4789),ip,()=>console.log(url))
