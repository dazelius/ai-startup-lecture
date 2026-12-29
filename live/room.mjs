import {experiment} from './ab.mjs'
const ab=experiment()
setInterval(()=>{if(ab.running()){ab.tick();update()}},1000)
import {community} from './social.mjs'
import {comparison} from './comparison.mjs'
import {history,record,publish,validKey,saveHearts} from './answers.mjs'
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import {randomBytes} from 'node:crypto'
import QR from './qr/vendor/QRCode/index.js'
const read=f=>fs.readFileSync(new URL(f,import.meta.url))
const external=process.env.PUBLIC_URL
const ip=external?"127.0.0.1":process.env.LAN_IP||Object.values(os.networkInterfaces()).flat().find(i=>!i.internal&&i.family==='IPv4'&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
if(!ip) throw Error('Wi-Fi 연결을 확인하세요')
const codeFile=new URL('../.room-code',import.meta.url)
function stableCode(){
 if(!fs.existsSync(codeFile))fs.writeFileSync(codeFile,randomBytes(9).toString('hex'),{mode:0o600})
 return fs.readFileSync(codeFile,'utf8').trim()
}
const code=process.env.ROOM_CODE||stableCode(),base='/'+code, url=(external||'http://'+ip+':4789')+base+'/'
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
 if(topic==='idea')return Array.from(values,v=>[v,1])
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
const ideas=['공강 시간에 쓸 수 있는 빈 강의실을 지도에서 보여주는 앱','혼자 사는 학생끼리 과일을 한 상자씩 나눠 사는 서비스','학교 앞 식당의 남은 메뉴와 대기 시간을 미리 알려주는 전광판','이사하는 선배와 입주하는 후배를 연결하는 가구 장터','밤에 혼자 귀가할 때 같이 걸어갈 친구를 찾는 앱','팀원들의 시간표를 겹쳐서 회의 시간을 찾아주는 달력','발표 연습을 녹음하면 자주 쓰는 말버릇을 찾아주는 도구','여행 가는 동안 이웃에게 화분을 맡기는 서비스']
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
let zones=config.goldMap?.zones||[[439,111],[772,292]], gold, realGold
function resetGold(){gold={key:randomBytes(6).toString('hex'),moves:[null,new Map(),new Map()],revealed:new Set()}}
resetGold()
const roundNo=()=>config[active]?.gold
const hits=([x,y])=>zones.some(([a,b])=>(x-a)**2+(y-b)**2<=85**2)
const sectors=['온라인 게임 개발','PC방 운영','비디오 대여점','온라인 쇼핑몰']
const sectorIndex=([x,y])=>Number(x>=450)+2*Number(y>=200)
const sectorData=['시장 규모 +23.4%','시장 규모 −6.4%','점포 6,500 → 4,000개','거래액 +26.1%']
const checkChoice=(n,pt)=>n===1?hits(pt):[0,3].includes(sectorIndex(pt))
function goldState(host,id){
 const round=roundNo()
 if(!round)return
 const moves=gold.moves[round],done=gold.revealed.has(round)
 function dot(key){
 const person=people.get(key)||bots.find(b=>b.key===key)
 const pt=moves.get(key)
 return [...pt,done?checkChoice(round,pt):null,person?.name,person?.icon]
 }
 const totals=done?[1,2].slice(0,round).map(n=>{
 const all=[...gold.moves[n].values()]
 return [all.filter(pt=>checkChoice(n,pt)).length,all.length]}):undefined
 return {round,key:gold.key,sectors:round===2?sectors:undefined,
 results:done&&round===2?sectorData:undefined,
 distribution:done&&round===2?sectors.map((_,i)=>[...moves.values()].filter(pt=>sectorIndex(pt)===i).length):undefined,
 zones:done&&round===1?zones:undefined,totals,

 dots:host?[...moves.keys()].map(dot):moves.has(id)?[dot(id)]:[],
 scores:done?[1,2].slice(0,round).map(n=>gold.moves[n].has(id)?checkChoice(n,gold.moves[n].get(id)):null):undefined}
}
const questions=new Map()
function queue(){
 if(!config[active]?.qa)return
 const scope=active+(bots.length?':demo':'')
 if(!questions.has(scope))questions.set(scope,{rows:[],focus:'',serial:0})
 return questions.get(scope)
}
function ask(q,text){
 const key=randomBytes(8).toString('hex')
 q.rows.push({key,text,n:++q.serial})
}
function qaView(host){
 const q=queue()
 if(q)return host?q:{count:q.rows.length}
}
function practice(n){
 if(config[active]?.qa)questions.delete(active+':demo')
 if(n){realGold??=gold;resetGold()}else if(realGold){gold=realGold;realGold=null}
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
 const q=queue()
 if(q){
 const sample=['처음 만든 게임은 어떤 게임이었나요?','좋은 기획자를 뽑을 때 무엇부터 보세요?','팀에서 의견이 갈리면 어떻게 정하나요?','피벗할 때 무엇을 남기셨어요?','스무 살로 돌아가도 같은 선택을 하실 건가요?','개발이 막혔던 순간이 궁금해요.']
 if(q.serial<Math.min(sample.length,bots.length)){ask(q,sample[q.serial]);update()}
 return
 }
 if(feed?.rank){const b=bots[Math.floor(Math.random()*bots.length)];const game=Math.floor(Math.random()*3);if(feed.social){
 for(const bot of bots)if(Math.random()<.24)feed.social.play(bot.key,Math.floor(Math.random()*3))
 const top=feed.social.leader(board().games[game])
 if(top)feed.social.act(b.key,b.name,{game,kind:'clap',order:top.order},board())
 if(Math.random()<.1)feed.social.act(b.key,b.name,{game,kind:'comment',text:['가운데 맞추는 게 은근 어렵네요','노란색에 맞춰 보세요','짧게 여러 번 탭해보세요'][game]},board())
 }submit(b.key,b.name,{key:feed.key,game,score:1+Math.floor(Math.random()*12)});update();return}
 if(roundNo()){
 const m=gold.moves[roundNo()]
 if(!gold.revealed.has(roundNo()))for(const b of bots.filter(b=>!m.has(b.key)).slice(0,Math.ceil(bots.length/15))){
 let x=Math.random()*900,y=Math.random()*400
 m.set(b.key,[x,y])
 }
 update();return
 }
 if(Math.random()<.18){
 const bot=bots[Math.floor(Math.random()*bots.length)]
 if(Math.random()<.35)emit(bot,'chat',['안녕하세요!','저도요!','오 재밌다','준비 완료!'][Math.floor(Math.random()*4)])
 else emit(bot,'react',emoji[Math.floor(Math.random()*emoji.length)])
 }
 for(const bot of bots){
 if(Math.random()<.32)bot.x=Math.max(4,Math.min(96,bot.x+(Math.random()-.5)*11))
 }
 const board=getBoard()
 if(board&&!board.closed&&board.entries.length){
 for(let i=0;i<Math.ceil(bots.length/18);i++){
 const entry=board.entries[Math.floor(Math.random()**1.4*board.entries.length)]
 const bot=bots[Math.floor(Math.random()*bots.length)]
 if(entry.author!==bot.key&&entry.hearts.size<Math.ceil(bots.length*.8))entry.hearts.add(bot.key)
 }
 }
 if(poll.open&&(poll.text||poll.options.length)){
 const pending=bots.filter(b=>!votes.has(b.key))
 for(const b of pending.slice(0,Math.ceil(bots.length/14)))votes.set(b.key,poll.text?poll.topic==='idea'?ideas[bots.indexOf(b)%ideas.length]:(poll.topic==='career'?careers:poll.topic==='job'?jobs:examples)[bots.indexOf(b)%16]:Math.floor(Math.random()*poll.options.length))
 }
 update()
},520)
const boards=new WeakMap()
function getBoard(){
 if(poll.open||poll.topic!=='idea')return
 if(!boards.has(poll))boards.set(poll,{closed:false,entries:[...votes].map(([author,text],index)=>({author,text,index,hearts:new Set()}))})
 return boards.get(poll)
}
function ideaState(id){
 const board=getBoard()
 if(!board)return
 return {closed:board.closed,items:board.entries.map(({author,index,text,hearts})=>({index,text,mine:author===id,liked:hearts.has(id),count:hearts.size}))}
}
const trial=comparison()
function trialSlides(){return Object.values(config).find(v=>Array.isArray(v.compareGames))?.compareGames||[]}
let feed=null
setInterval(()=>{if(feed?.social)update()},2000)
const rankBoards=new Map()
let rankSerial=0
function board(){
 const key=(config[active]?.rankSource||active)+(bots.length?':practice':'')
 if(!rankBoards.has(key))rankBoards.set(key,{games:[new Map(),new Map(),new Map()],latest:0,rev:0})
 return rankBoards.get(key)
}
function submit(id,name,v){
 if(!feed?.rank||v?.key!==feed.key||!Number.isInteger(v.game)||v.game<0||v.game>2||!Number.isSafeInteger(v.score)||v.score<0||v.score>10000)return false
 const b=board(),g=b.games[v.game],old=g.get(id)
 if(!old||old.score<v.score){
  const before=feed.social?.leader(g)
  g.set(id,{name,score:v.score,order:++rankSerial,num:old?.num||rankSerial})
  feed.social?.record(v.game,before,g)
  if(!id.startsWith('bot-')){b.latest=v.game;b.rev=rankSerial}
 }
 return true
}
function ranking(id){
 if(!feed.rank)return
 const b=board()
 return {ab:feed.social?{...ab.view(id),practice:!!bots.length}:undefined,social:feed.social?.state(id,b),leaders:!!config[active]?.rankSource,latest:b.latest,rev:b.rev,games:b.games.map(g=>{
 const sorted=[...g.values()].sort((a,b)=>b.score-a.score||a.order-b.order)
 let rank=0
 return sorted.map((p,i)=>{
 if(!i||p.score!==sorted[i-1].score)rank=i+1
 return {name:p.name,score:p.score,num:p.num,rank,mine:p===g.get(id)}
 })
 })}
}
function feedState(host,id){
 if(!feed)return
 if(!host)return {ranking:ranking(host?"host":id),key:feed.key,seen:feed.users.has(id),games:[...(feed.users.get(id)||[])]}
 const people=[...feed.users.values()]
 return {ranking:ranking(host?"host":id),key:feed.key,stats:[people.length,people.filter(a=>a.size>0).length,people.filter(a=>a.size>1).length]}
}
function state(host,id){
 const {answer,...p}=poll
 const ids=external?[...seen.keys()]:[...new Set([...clients.values()].filter(c=>!c.host&&people.has(c.id)).map(c=>c.id))]
 const me=people.get(id)
 return {qa:qaView(host),abReport:host&&config[active]?.abReport?ab.report():undefined,comparison:host&&config[active]?.compareGames?trial.results():undefined,remaining:host?trial.remaining():undefined,feed:feedState(host,id),ideas:ideaState(id),gold:goldState(host,id),groups:poll.text&&!poll.open&&p.topic!=='idea'?groups(votes.values(),p.topic):undefined,eligible:new Set([...ids,...bots.map(b=>b.key),...votes.keys()]).size,active,chat,events:events.filter(e=>Date.now()-e.at<8000).map(e=>({...e,age:Math.floor((Date.now()-e.at)/1000)*1000})),self:me?.key,bots:bots.length,avatars:bots.concat(ids.map(k=>people.get(k)).filter(Boolean).map(({name,x,icon,key})=>({name,x,icon,key}))),icon:me?.icon,x:me?.x,p,answer:host||!p.open?answer:null,counts:host||!p.open?p.options.map((_,i)=>[...votes.values()].filter(v=>v===i).length):null,total:votes.size,online:external?seen.size:new Set([...clients.values()].filter(c=>!c.host&&people.has(c.id)).map(c=>c.id)).size,mine:votes.get(id),name:people.get(id)?.name,messages:host?messages:undefined,featured,reactions,page,version,url:host?url:undefined}
}
let timer
function update(){timer??=setTimeout(()=>{timer=null;for(const [r,c] of clients)r.write('data: '+JSON.stringify(state(c.host,c.id))+'\n\n')},90)}
setInterval(()=>{for(const r of clients.keys())r.write(':ping\n\n')},15000)
const clean=(s,n)=>typeof s==='string'?s.trim().slice(0,n):''
let pageOf=()=>0
export async function room(req,res,host=true,lookup){
 if(lookup)pageOf=lookup
 const u=new URL(req.url,'http://x'),route=u.pathname.slice(host?5:base.length)
 const send=(data,status=200,type='text/plain; charset=utf-8')=>{res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Frame-Options':'DENY'});res.end(data)}
 const fail=(msg='요청을 확인하세요')=>send(msg,400)
 if(!host&&!u.pathname.startsWith(base+'/'))return send('',404)
 try{
 if(req.method==='GET'){
 if(route==='/answers.js')return send(read('answers.js'),200,'application/javascript')
 if(route==='/flip-social.html')return send(read('flip-social.html'),200,'text/html; charset=utf-8')
 if(route==='/flip-rank.html')return send(read('flip-rank.html'),200,'text/html; charset=utf-8')
 if(route==='/flip.html')return send(read('flip.html'),200,'text/html; charset=utf-8')
 if(route==='/gold.js')return send(read('gold.js'),200,'application/javascript')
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
 if(route==='/history'){
 if(!host&&!validKey(b.secret))return fail()
 return send(JSON.stringify(history(host,b.secret,b.day)),200,'application/json')
 }
 if(route!=='/action')return fail()
 const archive=entry=>{
 if(!bots.length)record({id,secret:b.secret,page:active?(pageOf(active)||page):0,...entry})
 }
 if(host){
 if(action==='qaManage'){
 const q=queue()
 if(!q||id!==active||!q.rows.some(r=>r.key===value?.key))return fail()
 if(value.op==='focus')q.focus=q.focus===value.key?'':value.key
 else if(value.op==='done'){
 q.rows=q.rows.filter(r=>r.key!==value.key)
 if(q.focus===value.key)q.focus=''
 }else return fail()
 }else if(action==='abStart'){
 if(active!==id||!feed?.social||bots.length||ab.running())return fail()
 ab.begin()
 }else if(action==='social'){
 if(id!==active||!feed?.social||value?.key!==feed.key||!feed.social.act('host','강사',value,board()))return fail()
 }else if(action==='trialReset'){
 if(id!==active||!config[id]?.compareGames)return fail()
 trial.reset()
 for(const slide of trialSlides())rankBoards.delete(slide)
 }else if(action==='rankScore'){if(id!==active||!submit('host','강사',value))return fail()}else if(action==='goldReveal'||action==='goldReset'){
 if(id!==active||!roundNo()||value!==gold.key)return fail()
 if(action==='goldReset')resetGold()
 else {if(!bots.length)publish(gold.key,roundNo());gold.revealed.add(roundNo());if(roundNo()===2)gold.revealed.add(1)}
 }else if(action==='bots'){
 if(![0,5,10,20,40,80].includes(value))return fail()
 if(ab.running())ab.finish(true);if(feed?.social)feed.social=community();rankBoards.delete((config[active]?.rankSource||active)+":practice");practice(value)
 }else if(action==='settings'){
 if(!/^[a-zA-Z0-9_-]{1,100}$/.test(id)||!value)return fail()
 if(id==='goldMap'){
 if(!Array.isArray(value.zones)||!value.zones.length||value.zones.length>6||!value.zones.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)&&pt[0]>=85&&pt[0]<=815&&pt[1]>=85&&pt[1]<=315))return fail()
 zones=value.zones;resetGold();realGold=null
 }
 config={...config,[id]:value}
 fs.writeFileSync(settings,JSON.stringify(config,null,2))
 }else if(action==='stage'){
 if(typeof id!=='string'||id.length>100)return fail()
 const options=(value.options||[]).map(x=>clean(x,100)).filter(Boolean),q=clean(value.q,200)
 if(options.length>6)return fail()
 const topic=['career','job','idea'].includes(value.topic)?value.topic:'';const text=value.text===true;if(text)options.length=0;const signature=JSON.stringify([q,options,text,topic])
 if(id!==active&&ab.running())ab.finish()
 if(id!==active){frame=null;page=0;version++}
 if(id!==active||!feed)feed=id&&config[id]?.flip?{key:randomBytes(8).toString('hex'),users:new Map(),social:config[id].social?community():null,rank:config[id].rank}:null
 if(id!==active)trial.stage(trialSlides().indexOf(id))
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
 }else if(action==='finishIdeas'){
 const board=getBoard()
 if(!board||b.round!==poll.id)return fail()
 board.closed=true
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
 if(action==='qaAsk'){
 const q=queue(),text=clean(value?.text,160).replace(/\s+/g,' ')
 if(!q||value?.slide!==active||!text)return fail('현재 질문을 받지 않아요.')
 if(Date.now()-(person.qaAt||0)<2500)return fail('잠시 후 다시 보내세요.')
 if(q.rows.length>=400)return fail('지금은 질문함이 가득 찼어요.')
 person.qaAt=Date.now();ask(q,text)
 }else if(action==='social'){
 if(!feed?.social||value?.key!==feed.key||!Number.isInteger(value.game)||value.game<0||value.game>2)return fail()
 if(value.kind==='opportunity')ab.opportunity(id,value)
 else if(value.kind==='ten')ab.action(id,value.game,'ten')
 else{
 if(!feed.social.act(id,person.name,value,board()))return fail()
 ab.action(id,value.game,value.kind)
 }
 }else if(action==='rankScore'){if(!submit(id,person.name,value))return fail()}else if(action==='flip'){
 if(!feed||value?.key!==feed.key||!Number.isInteger(value.game)||value.game< -1||value.game>2)return fail()
 if(value.game>=0&&feed.social){
 ab.action(id,value.game,'play',feed.social.others(id,value.game))
 feed.social.play(id,value.game)
 }
 trial.enter(id,value.game>=0)
 if(!feed.users.has(id))feed.users.set(id,new Set())
 if(value.game>=0)feed.users.get(id).add(value.game)
 }else if(action==='heart'){
 const board=getBoard(),entry=board?.entries[value?.index]
 if(!board||board.closed||b.round!==poll.id||!Number.isInteger(value?.index)||!entry||entry.author===id||typeof value.on!=='boolean')return fail()
 if(value.on!==entry.hearts.has(id)){
 if(!bots.length)saveHearts(poll.id,entry.author,entry.hearts.size+(value.on?1:-1))
 if(value.on)entry.hearts.add(id)
 else entry.hearts.delete(id)
 }
 }else if(action==='dig'){
 const r=roundNo()
 if(!r||gold.revealed.has(r)||value.key!==gold.key||value.round!==r||gold.moves[r].has(id))return fail('이미 참여했거나 라운드가 끝났어요')
 const {x,y}=value
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>900||y<0||y>400)return fail()
 const pt=[x,y],sector=sectorIndex(pt)
 archive({round:gold.key+'-'+r,game:gold.key,no:r,type:r===1?'금광 찾기':'섹터 선택',
 q:r===1?'딱 한 번, 어디를 파겠어요?':'2005년, 어디에 시간을 투자하시겠어요?',
 answer:r===1?'왼쪽에서 '+Math.round(x/9)+'% · 위에서 '+Math.round(y/4)+'%':sectors[sector],
 result:r===1?(hits(pt)?'금광 발견':'금광 밖'):'2005 → 2006 · '+sectorData[sector]})
 gold.moves[r].set(id,pt)
 }else if(action==='move'){
 if(![-1,1].includes(value)||Date.now()-(person.move||0)<90)return fail()
 person.move=Date.now();person.x=Math.max(4,Math.min(96,person.x+value*5))
 }else if(action==='sentence'){
 const a=clean(value,poll.topic&&poll.topic!=='idea'?24:80).replace(/\s+/g,' ')
 if(!poll.open||!poll.text||b.round!==poll.id||!a)return fail('답변을 확인해 주세요')
 archive({round:poll.id,type:'주관식',q:poll.q,answer:a,likes:poll.topic==='idea'?0:undefined})
 votes.set(id,a)
 }else if(action==='vote'){
 if(poll.text||!poll.open||b.round!==poll.id||!Number.isInteger(value)||!poll.options[value])return fail('투표가 변경되었어요')
 archive({round:poll.id,type:poll.answer>=0?'퀴즈':'투표',q:poll.q,answer:poll.options[value]})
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
