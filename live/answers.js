;(()=>{
const open=document.createElement('button')
open.id='answerOpen'
open.textContent=host?'응답 모아보기':'내 답변'
$('ask').after(open)
const d=document.createElement('dialog')
d.id='answerBook'
d.innerHTML=`<div class="abHead"><strong>${host?'우리 강의 한눈에 보기':'나의 참여 기록'}</strong><button id="abClose">닫기</button></div>
<div class="abRow"><select id="abDay" aria-label="강의 날짜"></select><button id="abRefresh">새로고침</button><button id="abCsv">CSV 저장</button></div>
<div id="abCount"></div><div class="abRow" id="abFilters"><select id="abPerson" aria-label="참여 번호"></select><input id="abSearch" type="search" placeholder="질문이나 답변 검색"></div>
<div id="abList"></div><p>한국 시간 기준 · 한 회차에 답을 바꾸면 마지막 답만 남아요. 재투표는 별도로 기록해요.</p>`
document.body.append(d)
const style=document.createElement('style')
style.textContent=`
#answerOpen{background:#e4fff4;color:#164e40;font-weight:750;padding:7px 10px;font-size:13px;border-radius:9px;white-space:nowrap}
.phone nav{gap:5px;padding-inline:10px}
.phone #answerOpen{font-size:12px;padding:5px 8px}
@media(max-width:440px){.phone nav:has(#ask:not([hidden])) b{font-size:0;gap:0}.phone nav #status{font-size:11px}}
#answerBook{background:#f2f5f3;color:#183831;position:fixed;inset:0;margin:auto;border:0;padding:19px;border-radius:20px;width:min(730px,96vw);max-width:96vw;max-height:90dvh;overflow:auto;overscroll-behavior:contain;line-height:1.5;box-shadow:0 18px 70px #071c2730;font-size:15px}
#answerBook::backdrop{background:#071c27a6}
#answerBook .abHead,#answerBook .abRow{display:flex;align-items:center;gap:7px;margin-bottom:14px;flex-wrap:wrap}
#answerBook .abHead{justify-content:space-between;font-size:21px}
#answerBook button,#answerBook select,#answerBook input{width:auto;min-width:0;flex:none;line-height:1.35;font:600 13px system-ui;background:white;color:#17483e;border:1px solid #d3dfda;border-radius:9px;padding:9px;cursor:pointer;box-shadow:none}
#answerBook #abSearch{flex:1;min-width:130px}
#answerBook #abCsv{background:#155344;color:white;margin-left:auto}
#answerBook button:disabled{opacity:.5}
#answerBook #abCount{margin:10px 0;font-weight:bold}
#answerBook article{padding:15px;background:white;border-radius:13px;margin:9px 0;overflow-wrap:anywhere;text-align:left}
#answerBook article strong{display:block;font-size:17px;margin:5px 0 10px}
#answerBook article div{padding:6px 9px;margin:4px 0;background:#f2f6f4;border-radius:6px;font-size:15px}
#answerBook p,#answerBook small{color:#516d66;font-size:12px;margin:5px 0}
#answerBook{width:min(1140px,98vw);max-height:96dvh;padding:clamp(14px,2vw,30px);background:#f2f5f8;color:#182e46;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo",sans-serif;letter-spacing:-.03em}
#answerBook .abHead{font-size:25px;letter-spacing:-1px;gap:8px}
#answerBook .abHead>strong{font-size:inherit}
#answerBook .abHead #abClose{order:2}
#answerBook .abHead .abRow{justify-content:flex-end}
@media(max-width:650px){#answerBook .abHead .abRow{order:3;flex-basis:100%;justify-content:flex-start}#answerBook .abHead #abClose{order:1}}
#answerBook #abCsv{background:transparent;color:#526580;border:1px solid #cdd7df}
#answerBook #abCount{display:flex;flex-wrap:wrap;align-items:center;gap:16px 36px;background:#132b46;color:white;border-radius:18px;padding:20px 26px;margin:14px 0 18px}
#answerBook #abCount b{display:block;font-size:30px;line-height:1.12;letter-spacing:-1px;font-variant-numeric:tabular-nums}
#answerBook #abCount small{display:block;color:#c0d6e7;font-size:13px}
#answerBook #abCount summary{color:#ffdb86;font-size:14px;list-style:none}
#answerBook .abTrend{flex:1;min-width:145px;max-width:420px;margin-left:auto}
#answerBook .abTrend span{display:flex;align-items:end;gap:4px;height:35px}
#answerBook .abTrend i{display:block;flex:1;background:#65d6bb;border-radius:4px 4px 0 0;min-width:2px;max-width:36px}
#answerBook #abList{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,425px),1fr));gap:16px;align-items:start}
#answerBook article{border:1px solid #e1e7ee;margin:0;padding:20px 22px;min-width:0;box-shadow:0 3px 8px #20385a05;border-radius:18px}
#answerBook article strong{font-size:20px;line-height:1.35;margin:9px 0 18px}
#answerBook article small{font-size:13px;color:#536881;font-weight:600}
#answerBook article div{padding:0;background:none;margin:0}
#answerBook .abLabel{display:flex;justify-content:space-between;gap:12px;margin:11px 0 6px;font-weight:650}
#answerBook .abLabel b{white-space:nowrap;font-variant-numeric:tabular-nums}
#answerBook .abTrack{height:13px;border-radius:6px;background:#eff2f6;overflow:hidden}
#answerBook .abTrack i{display:block;height:100%;border-radius:6px}
#answerBook .abBubbles{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:4px 0 12px}
#answerBook .abBubbles span{display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:50%;text-align:center;font-size:14px;font-weight:700;line-height:1.22;word-break:break-all;padding:6px}
#answerBook .abBubbles b{font-size:16px;margin-top:5px}
#answerBook article details{padding:0;border:0;background:none;margin:12px 0 0}
#answerBook article summary{color:#3c6288;font-size:13px;cursor:pointer;font-weight:650}
#answerBook article p{font-size:14px;padding:6px 0;border-bottom:1px solid #e3eaf0;color:#435874}
#answerBook .abRing{display:flex;align-items:center;gap:20px}
#answerBook .abRing aside{position:relative;display:grid;place-content:center;width:38%;max-width:165px;aspect-ratio:1;border-radius:50%;font-size:19px;font-weight:800}
#answerBook .abRing aside:before{content:'';position:absolute;inset:18%;background:white;border-radius:50%}
#answerBook .abRing aside b{position:relative}
#answerBook .abRing section{flex:1;margin:0;padding:0;border:0}
#answerBook .abRing section div{display:flex;gap:7px;align-items:center;padding:7px 0;font-size:14px}
#answerBook .abRing section i{width:10px;height:10px;border-radius:3px;flex:none}
#answerBook .abRing section b{margin-left:auto;white-space:nowrap}
#answerBook .abMap{display:block;width:100%;border-radius:12px;background:#142c46}
#answerBook .abQuote{background:#e5f5ef;color:#134f44;border-left:4px solid #229579;border-radius:4px 12px 12px 4px;padding:14px;font-size:20px;font-weight:700}
#answerBook .abQuote small{display:block;margin:6px 0 0}
#answerBook .abPreview{color:#865213;background:#fff0c8;border-radius:10px;padding:10px 14px;margin-bottom:12px;font-size:14px;font-weight:650}
@media(max-width:570px){#answerBook #abCount{padding:14px;gap:12px 22px}#answerBook #abCount b{font-size:24px}#answerBook article{padding:15px}#answerBook .abRing{gap:9px}#answerBook .abRing section div{font-size:12px}#answerBook .abTrend{display:none}#answerBook .abHead{font-size:21px}}
`
document.head.append(style)
let data,shown=[],seq=0
const node=(parent,t,v)=>{const el=document.createElement(t);el.textContent=v;parent.append(el);return el}
const who=$('abPerson'),day=$('abDay'),query=$('abSearch'),list=$('abList')
who.hidden=!host
const colors=['#147e70','#476dcc','#dd8838','#9961ad','#367e99','#ab5667']
const add=(parent,tag,cls,text='')=>{const n=node(parent,tag,text);n.className=cls;return n}
const block=(parent,cls,text)=>add(parent,'div',cls,text)
const tools=day.parentElement
tools.style.margin='0 0 0 auto'
$('abClose').before(tools)
const preview=block(d,'abPreview','예시 데이터 · 80명으로 구성한 미리보기입니다. 실제 응답이 들어오면 자동으로 전환됩니다.')
$('abCount').before(preview)
function sample(){
 const out=[]
 const questions=[
 ['투표','첫 직업을 고를 때 가장 중요한 건 뭘까요?',4,['좋아하는 일','높은 보수','산업의 성장 가능성','직업 안정성','잘하는 일'],[27,20,14,11,8]],
 ['주관식','시간 가는 줄 모르고 해본 일은?',8,['게임','영상 편집','독서','운동','그림','코딩','요리','여행'],[18,13,11,9,7,6,5,4]],
 ['금광 찾기','딱 한 번, 어디를 파겠어요?',19,[''],[77]],
 ['섹터 선택','2005년, 어디에 시간을 투자하시겠어요?',20,['온라인 게임 개발','PC방 운영','비디오 대여점','온라인 쇼핑몰'],[30,12,5,28]]]
 let seed=41
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 questions.forEach(([type,q,page,opts,counts],j)=>{
 let k=0
 counts.forEach((n,i)=>{for(let t=0;t<n;t++){
 const x=Math.floor(100*rand()),y=Math.floor(100*rand()),gold=j===2
 const hit=[[439,111],[772,292]].some(([a,b])=>Math.hypot(x*9-a,y*4-b)<=85)
 out.push({q,page,type,round:j+1,person:(k++*31+j*7)%80+1,time:'',answer:gold?'왼쪽에서 '+x+'% · 위에서 '+y+'%':opts[i],result:gold?(hit?'금광 발견':'금광 밖'):''})
 }})
 })
 return out
}
const demo=host?sample():[]
function chart(card,rows,individual){
 const a=rows[0],n=rows.length,counts=new Map()
 for(const r of rows)counts.set(r.answer,(counts.get(r.answer)||0)+1)
 const sorted=[...counts].sort((x,y)=>y[1]-x[1])
 const pct=v=>Math.round(v*100/n)+'%'
 if(a.type==='금광 찾기'){
 const canvas=add(card,'canvas','abMap')
 canvas.width=900;canvas.height=340
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#38516c'
 for(let x=25;x<900;x+=50)for(let y=20;y<340;y+=50)ctx.fillRect(x,y,3,3)
 let hits=0,hidden=0
 for(const r of rows){
 const xy=r.answer.match(/\d+(?:\.\d+)?/g)
 if(!xy||xy.length<2)continue
 const ok=r.result==='금광 발견',pending=r.result==='미공개'
 if(ok)hits++
 if(pending)hidden++
 const x=20+Number(xy[0])*8.6,y=20+Number(xy[1])*3
 ctx.beginPath();ctx.arc(x,y,individual?16:ok?10:7,0,Math.PI*2)
 ctx.fillStyle=pending?'#b0d5ff':ok?'#ffd467':'#869cb4';ctx.fill()
 ctx.strokeStyle='#142c46';ctx.lineWidth=2;ctx.stroke()
 }
 const legend=hidden?'● 선택 위치 · 결과 공개 전':individual?a.result:'🟡 금광 발견 '+hits+'명　 ·　 금광 밖 '+(n-hits)+'명'
 node(card,'p',legend)
 canvas.setAttribute('aria-label',legend)
 return
 }
 if(a.likes!=null){
 for(const item of rows.slice().sort((a,b)=>b.likes-a.likes)){
 const line=block(card,'abLabel')
 node(line,'span',item.answer);node(line,'b','♥ '+item.likes)
 node(block(card,'abTrack'),'i','').style.cssText='background:#da5270;width:'+100*item.likes/Math.max(1,...rows.map(x=>x.likes))+'%'
 }
 return
 }
 if(individual){
 const quote=block(card,'abQuote',a.answer)
 if(a.result)node(quote,'small',a.result)
 return
 }
 if(a.type==='주관식'){
 const cloud=block(card,'abBubbles')
 const palette=['#bceadd','#cadbff','#ffe1ac','#edd6f5','#c2e6f4','#ffd9c9']
 for(const [v,num] of sorted.slice(0,8)){
 const size=Math.round(53+62*Math.sqrt(num/sorted[0][1]))
 const bubble=add(cloud,'span','',Array.from(v).length>10?Array.from(v).slice(0,9).join('')+'…':v)
 bubble.title=v
 bubble.style.cssText='background:'+palette[cloud.childElementCount%6]+';width:'+size+'px;height:'+size+'px;font-size:'+(size<92?12:14)+'px'
 node(bubble,'b',num+'명')
 }
 const more=node(card,'details','')
 node(more,'summary','응답 원문 '+n+'개 보기')
 for(const x of rows)node(more,'p','#'+x.person+'　'+x.answer)
 return
 }
 if(a.type==='섹터 선택'){
 const wrap=block(card,'abRing'),ring=node(wrap,'aside',''),legend=node(wrap,'section','')
 node(ring,'b',n+'명')
 let start=0,parts=[]
 const sectors=['온라인 게임 개발','PC방 운영','비디오 대여점','온라인 쇼핑몰']
 for(const [i,v] of [...new Set([...sectors,...counts.keys()])].entries()){
 const num=counts.get(v)||0,c=colors[i%6],end=start+360*num/n
 parts.push(c+' '+start+'deg '+end+'deg');start=end
 const row=node(legend,'div','');node(row,'i','').style.background=c
 node(row,'span',v);node(row,'b',num+'명 · '+pct(num))
 }
 ring.style.background='conic-gradient('+parts.join(',')+')'
 return
 }
 sorted.forEach(([v,num],i)=>{
 const line=block(card,'abLabel');node(line,'span',v);node(line,'b',num+'명　'+pct(num))
 node(block(card,'abTrack'),'i','').style.cssText='width:'+(100*num/n)+'%;background:'+colors[i%6]
 })
}
function draw(){
 const example=host&&!data.answers.length
 preview.hidden=!example
 $('abCsv').hidden=example||!data.answers.length
 const filter=query.value.trim().toLowerCase()
 shown=(example?demo:data.answers).filter(a=>(!who.value||String(a.person)===who.value)&&[a.q,a.answer,a.result].join(' ').toLowerCase().includes(filter))
 const groups=new Map()
 for(const a of shown){if(!groups.has(a.round))groups.set(a.round,[]);groups.get(a.round).push(a)}
 const count=new Set(shown.map(a=>a.person)).size,head=$('abCount')
 head.replaceChildren()
 function metric(key,v){const wrap=node(head,'span','');node(wrap,'small',key);node(wrap,'b',v)}
 if(host)metric('참여자',count+'명')
 metric('질문',groups.size+'개')
 metric('응답',shown.length+'개')
 if(host&&!who.value&&groups.size>1){
 const trend=block(head,'abTrend');node(trend,'small','질문별 응답 수')
 const bars=node(trend,'span','')
 if(groups.size<=8)bars.style.height='46px'
 for(const rows of groups.values()){
 const bar=node(bars,'i','')
 bar.style.height=100*rows.length/count+'%';if(groups.size<=8){bar.textContent=rows.length;bar.style.cssText+=';display:grid;place-items:center;color:#112b43;font:700 13px system-ui;min-height:18px'}
 bar.title=rows[0].q+' · '+rows.length+'명'
 }
 }
 list.replaceChildren()
 $('abCsv').disabled=example||!shown.length
 if(!shown.length)node(list,'article',filter?'조건에 맞는 답변이 없습니다.':'첫 응답을 제출하면 여기에 내 기록이 쌓여요.')
 for(const rows of groups.values()){
 const a=rows[0],card=node(list,'article','')
 node(card,'small',[a.page?a.page+'쪽':'',a.type,a.time.slice(0,5),host?rows.length+'명':''].filter(Boolean).join('　·　'))
 node(card,'strong',a.q)
 chart(card,rows,!host||!!who.value)
 }
}
async function load(reset=false,quiet=false){
 if(!quiet){preview.hidden=true}
 const n=++seq
 if(!quiet)$('abCsv').disabled=true
 if(!quiet)$('abCount').textContent='불러오는 중…'
 try{
 const r=await fetch('history',{method:'POST',headers:{'x-live':'1'},body:JSON.stringify({secret:host?undefined:answerKey,day:day.value})})
 if(!r.ok)throw Error()
 const payload=await r.json()
 if(n!==seq)return
 if(quiet&&JSON.stringify(data)===JSON.stringify(payload))return
 if(data&&!data.answers.length&&payload.answers.length)reset=true
 data=payload
 day.replaceChildren(...data.days.map(t=>new Option(t,t)))
 day.value=data.day||''
 day.hidden=!data.days.length
 const prev=reset?'':who.value
 who.replaceChildren(new Option('전체 참여자',''))
 if(host)for(const i of new Set((data.answers.length?data.answers:demo).map(a=>a.person)))who.add(new Option('참여자 #'+i,i))
 who.value=prev
 if(reset)query.value=''
 draw()
 }catch{if(quiet)return;list.replaceChildren();$('abCount').textContent='연결을 확인하고 새로고침을 눌러 주세요.'}
}
setInterval(()=>{if(d.open&&!document.hidden&&data&&(!data.day||day.value===data.days[0]))load(false,true)},4000)
open.onclick=()=>{d.showModal();load(true)}
$('abClose').onclick=()=>d.close()
$('abRefresh').onclick=()=>load()
day.onchange=()=>load(true)
who.onchange=query.oninput=()=>{if(data)draw()}
$('abCsv').onclick=()=>{
 if(!data?.answers.length)return
 const fields=['day','time',...(host?['person']:[]),'page','round','type','q','answer','result','likes']
 const rows=[['날짜','시간',...(host?['참여 번호']:[]),'쪽','질문 순번','유형','질문','최종 답변','공개 결과','좋아요'],...shown.map(a=>fields.map(k=>k==='day'?data.day:a[k]))]
 const cell=v=>{const s=String(v??'');return '"'+(/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'}
 const file=new Blob(['\ufeff',rows.map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'})
 const link=document.createElement('a')
 link.href=URL.createObjectURL(file);link.download=(host?'강의응답-':'내답변-')+data.day+'.csv';link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
if(host&&location.hash==='#answers')open.click()
})()
