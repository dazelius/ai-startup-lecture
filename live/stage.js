;(()=>{
 const el=id=>document.getElementById(id)
 const css=document.createElement('style')
 css.textContent=`
 .presenting #canvas .link-item a.link-button{pointer-events:auto}
 #srLayer{position:fixed;z-index:999999;pointer-events:none;width:960px;height:540px;transform-origin:0 0;font:16px -apple-system,BlinkMacSystemFont,sans-serif;color:#16382f}
 #srLayer [hidden],#srLayer[hidden]{display:none!important}
 #srLayer button,#srConfig button{pointer-events:auto;background:#164c3e;color:white;font-weight:600;font-size:15px;border:0;border-radius:12px;padding:11px 17px;cursor:pointer}
 #srQr{position:absolute;top:24px;right:26px;background:white;box-shadow:0 5px 26px #0d332226;padding:4px 4px 13px;border-radius:18px;text-align:center;font-weight:700;pointer-events:auto;cursor:zoom-in}
 #srQr img{display:block;width:172px}
 #srQr.big{inset:25px auto auto 258px;cursor:zoom-out}
 #srQr.big img{width:436px}
 #srBar{position:absolute;right:15px;top:12px;transform:scale(.82);transform-origin:top right;display:flex;gap:14px;align-items:center;background:#282046;color:white;font-weight:600;padding:6px 7px 6px 17px;border-radius:16px;box-shadow:0 4px 24px #1232}
 #srBar button{background:#96ffd4;color:#123e33}
 #srResults{position:absolute;inset:0;background:#fffcf6;padding:42px 76px 100px;display:flex;flex-direction:column;justify-content:center;gap:9px}
 #srResults strong{font-size:29px;line-height:1.25;margin-bottom:10px;word-break:keep-all}
 #srResults div{position:relative;isolation:isolate;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:space-between;background:#e8ebe5;padding:12px 15px;font-size:20px;font-weight:650}
 #srResults i{position:absolute;inset:0 auto 0 0;background:#b7ebaa;z-index:-1;animation:srGrow .6s ease both;transform-origin:left}
 #srResults b{white-space:nowrap}
 @keyframes srGrow{from{transform:scaleX(0)}}
 .srPet{position:absolute;bottom:5px;transform:translateX(-50%);text-align:center;transition:left .23s linear;font-size:31px;line-height:1.18;filter:drop-shadow(0px 2px 2px #143e351f)}
 .srPet span{display:block;background:#282046;color:white;font-size:11px;padding:3px 7px;border-radius:11px;max-width:87px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #srConfig{margin:auto;width:min(460px,96vw);max-height:94vh;overflow:auto;background:#fffefa;padding:24px;border:0;border-radius:20px;color:#153c32;font:15px/1.55 -apple-system,BlinkMacSystemFont,sans-serif}
 #srConfig::backdrop{background:#09271e66}
 #srConfig input:not([type=checkbox]),#srConfig textarea,#srConfig select{display:block;width:100%;box-sizing:border-box;border:1px solid #bbc9c1;border-radius:10px;font:inherit;padding:9px;background:white;color:inherit;margin:8px 0}
 #srConfig label{display:block;margin:12px 0}
 #srConfig footer{display:flex;gap:8px;justify-content:flex-end;margin-top:18px}
 #srConfig a{color:#165c45}
 `
 document.head.append(css)
 const dialog=document.createElement('dialog');dialog.id='srConfig'
 dialog.innerHTML=`<b style="font-size:20px" id="srTitle"></b>
 <label><input id="srShow" type="checkbox"> 발표할 때 참여 QR 표시</label>
 <select id="srMode"><option value="sentence">한 문장 · 버블차트</option><option value="none">투표 없음</option><option value="auto">슬라이드의 질문과 번호 보기로 투표</option><option value="manual">질문과 보기 직접 입력</option></select>
 <div id="srFields"><input id="srQ" maxlength="200" placeholder="질문"><textarea id="srChoices" rows="5" placeholder="보기 한 줄에 하나씩, 2~6개"></textarea></div>
 <small id="srHint"></small>
 <div style="margin-top:18px;padding:14px;background:#eaf1e9;border-radius:14px"><b>봇 테스트</b>
 <select id="srBotN"><option value="5">5명</option><option value="10" selected>10명</option><option value="20">20명</option><option value="40">40명</option><option value="80">80명</option></select>
 <button id="srPractice">현재 페이지부터 연습 시작</button><br><small>저장한 설정으로 시작합니다. 발표를 끝내면 연습 기록이 사라집니다.</small></div><p><a href="/room/" target="_blank">강사 콘솔 열기 ↗</a></p>
 <footer><button id="srCancel" style="background:#ebeee8;color:#153c32">취소</button><button id="srSave">이 페이지에 저장</button></footer>`
 document.body.append(dialog)
 const layer=document.createElement('div');layer.id='srLayer';layer.hidden=true
 layer.innerHTML='<div id="srQr"><img src="/room/qr">스캔하고 참여하기</div><div id="srResults" hidden></div><div id="srPets"></div><div id="srBar"><button id="srBotToggle" style="background:#ffe7a8">봇 테스트</button><button id="srChatToggle">채팅</button><span id="srCount"></span><button id="srReveal">결과 공개</button><button id="srAgain">재투표</button></div>'
 document.body.append(layer)
 const request=async(action,id,value,round)=>{
 const r=await fetch('/room/action',{method:'POST',headers:{'x-live':'1'},body:JSON.stringify({action,id,value,round})})
 if(!r.ok)throw Error(await r.text())
 }
 let config,editing,shown='',data,lastResult='',hiddenResult=false,queued=Promise.resolve()
 let qrSource='/room/qr'
 const source=new Image()
 source.onload=()=>{
 const c=document.createElement('canvas')
 c.width=c.height=876
 const ctx=c.getContext('2d')
 ctx.drawImage(source,0,0,c.width,c.height)
 qrSource=c.toDataURL()
 for(const img of document.querySelectorAll('.srJoinCode'))img.src=qrSource
 }
 fetch('/room/qr').then(r=>r.text()).then(svg=>{
 source.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg width="876" height="876" '))
 })
 function activity(slide){
 if(!slide)return ''
 const conf=config?.[slide.id]||{}
 if(conf.text)return '한 문장';if(conf.auto||conf.q)return '투표'
 if(conf.qr)return 'QR 참여'
 if(slide.items.some(i=>i.kind==='html'))return '체험'
 if(slide.items.some(i=>/^전체 채팅/.test(i.text)))return '채팅'
 return ''
 }
 const display=document.createElement('div')
 display.id='srDisplay'
 display.innerHTML='<div hidden id="srModes"><b>발표 화면 표시</b><button id="srPeople" role="switch">캐릭터 · 이모지</button><button id="srMessages" role="switch">채팅 · 말풍선</button><button id="srQuiet">모두 숨기기</button></div><button id="srExpand" aria-expanded="false" aria-controls="srModes" title="발표 화면 표시 설정">화면 ︿</button>'
 document.body.append(display)
 const promptBar=document.createElement('div')
 promptBar.id='srVoting';promptBar.hidden=true;promptBar.setAttribute('role','status')
 promptBar.innerHTML='<i></i><b>투표 중</b><span>휴대폰으로 투표하세요</span><strong></strong>'
 layer.append(promptBar)
 let showPets=localStorage.getItem('sr.showPets')!=='off',showChat=localStorage.getItem('sr.showChat')!=='off'
 const menu=open=>{
 el('srModes').hidden=!open;el('srExpand').setAttribute('aria-expanded',String(open))
 el('srExpand').textContent=open?'화면  ﹀':'화면  ︿'
 }
 el('srExpand').onclick=()=>menu(el('srModes').hidden)
 document.addEventListener('pointerdown',e=>{if(!display.contains(e.target))menu(false)},true)
 document.addEventListener('keydown',e=>{
 if(!presenting)return
 if(e.key==='Escape'&&!el('srModes').hidden){e.stopImmediatePropagation();e.preventDefault();menu(false)}
 if(display.contains(e.target)&&[' ','Enter'].includes(e.key)){e.preventDefault();e.stopImmediatePropagation();e.target.click();e.target.blur()}
 },true)
 function applyDisplay(){
 localStorage.setItem('sr.showPets',showPets?'on':'off')
 localStorage.setItem('sr.showChat',showChat?'on':'off')
 el('srPeople').setAttribute('aria-checked',String(showPets))
 el('srMessages').setAttribute('aria-checked',String(showChat))
 el('srQuiet').textContent=showPets||showChat?'모두 숨기기':'모두 표시'
 el('srPets').hidden=!showPets
 el('srChatToggle').hidden=!showChat
 layer.classList.toggle('noPets',!showPets)
 layer.classList.toggle('noChat',!showChat)
 if(!showChat)chatPanel.hidden=true
 if(presenting){draw();fit();stage()}
 }
 el('srPeople').onclick=()=>{showPets=!showPets;applyDisplay()}
 el('srMessages').onclick=()=>{showChat=!showChat;applyDisplay()}
 el('srQuiet').onclick=()=>{showPets=showChat=!(showPets||showChat);applyDisplay();menu(false)}
 css.textContent+=`
 #srDisplay{display:none;position:fixed;right:12px;bottom:9px;z-index:1000002;color:white;font:14px -apple-system,BlinkMacSystemFont,sans-serif}
 .presenting #srDisplay{display:block}
 #srDisplay button{color:inherit;cursor:pointer;background:transparent;border:none;font:inherit}
 #srDisplay #srExpand{background:#142941e8;color:white;display:block;border-radius:20px;margin-left:auto;box-shadow:0 1px 7px #0002;font-weight:600;padding:7px 12px;border:1px solid #ffffff40;transition:opacity .2s}
 body:not(.srMoving) #srExpand[aria-expanded=false]:not(:hover){opacity:.45}
 #srModes{padding:16px;background:#10253cf7;border:1px solid #ffffff35;box-shadow:0 5px 22px #0a183933;border-radius:16px;width:215px;margin-bottom:7px}
 #srModes b{display:block;color:#b0c6da;margin-bottom:9px;font-size:13px}
 #srModes button{display:flex;justify-content:space-between;align-items:center;width:100%;padding:10px 0}
 #srModes [role=switch]:after{content:'';width:34px;height:20px;border-radius:12px;background:radial-gradient(circle at 10px 50%,white 6px,transparent 7px),#596c80}
 #srModes [aria-checked=true]:after{background:radial-gradient(circle at 24px 50%,white 6px,transparent 7px),#139675}
 #srModes #srQuiet{margin-top:6px;background:#ffffff18;justify-content:center;border-radius:8px}
 #srLayer.noPets .srEmote,#srLayer.noChat .srTalk{display:none!important}
 #srLayer.noPets .srTalk{bottom:12px!important}
 #srVoting{display:flex;position:absolute;bottom:13px;left:50%;transform:translateX(-50%);align-items:center;gap:11px;padding:10px 19px;background:#103b40;color:white;white-space:nowrap;font-size:16px;border-radius:24px;box-shadow:0 2px 9px #102b3429}
 #srVoting strong{font-variant-numeric:tabular-nums;font-size:14px;border-left:1px solid #ffffff54;padding-left:12px}
 #srVoting b{color:#8dffcf}
 #srVoting i{width:9px;height:9px;background:#66f1ba;border-radius:50%;animation:srPulse 2s ease-out infinite}
 @keyframes srPulse{from{box-shadow:0 0 0 0 #73ffca99}to{box-shadow:0 0 0 8px transparent}}
 .thumb .srBadge{font-size:11px;line-height:18px;white-space:nowrap;flex:none;padding:0 6px;border-radius:5px;font-weight:750;color:#254778;background:#deebfe}
 .thumb .srBadge[data-kind="투표"]{background:#096753;color:white}
 .thumb[data-action="투표"]{box-shadow:inset 3px 0 #0f9c79}
 #heroRoom[data-action="투표"]{background:#096753!important;color:white!important}
 @media(prefers-reduced-motion:reduce){#srVoting i{animation:none}}
 `
 const filter=document.createElement('button')
 filter.id='srOnly';filter.textContent='참여만';filter.title='참여 기능이 있는 페이지만 보기'
 filter.setAttribute('aria-pressed','false')
 el('add-slide-top').before(filter)
 css.textContent+=`
 #srOnly{border:1px solid #c9dad6;border-radius:6px;background:#f4faf8;color:#116950;white-space:nowrap;font-size:11px;font-weight:700;padding:4px 6px;cursor:pointer}
 #srOnly[aria-pressed=true]{background:#096753;color:white}
 #slide-list.srOnly .thumb[data-action=""]{display:none}
 `
 filter.onclick=()=>{
 const on=el('slide-list').classList.toggle('srOnly')
 filter.setAttribute('aria-pressed',String(on))
 filter.textContent=on?'전체 보기':'참여만'
 filter.title=on?'전체 페이지 보기':'참여 기능이 있는 페이지만 보기'
 renderThumbs();paintCodes();fit()
 const active=el('slide-list').querySelector('.thumb.active')
 if(active?.offsetWidth)active.scrollIntoView({block:'nearest'})
 else el('slide-list').scrollTop=0
 }
 function paintCodes(){
 if(!ready||!config)return
 const mount=(parent,id)=>{
 if(!parent)return
 const old=parent.querySelector('.srJoinCode')
 if(!config[id]?.large||!config[id]?.qr){old?.remove();return}
 if(old)return
 const img=document.createElement('img')
 img.src=qrSource;img.alt='슬라이드룸 참여 QR';img.className='srJoinCode'
 img.style.cssText='position:absolute;z-index:100;left:28px;top:33px;width:438px;height:438px;pointer-events:none;border-radius:20px'
 parent.append(img)
 }
 mount(el('canvas'),current()?.id)
 const kind=activity(current())
 el('heroRoom').dataset.action=kind
 el('heroRoom').textContent=kind?'● '+kind+' 설정':'● 페이지 참여'
 const index=new Map(deck.slides.map(s=>[s.id,s]))
 for(const row of document.querySelectorAll('#slide-list .thumb')){
 mount(row.querySelector('.thumb-preview')?.firstElementChild,row.dataset.id)
 const label=activity(index.get(row.dataset.id))
 let badge=row.querySelector('.srBadge')
 row.dataset.action=label
 if(!label){badge?.remove();continue}
 if(!badge){badge=document.createElement('span');badge.className='srBadge';row.querySelector('.thumb-top').append(badge)}
 badge.dataset.kind=label;badge.textContent=(label==='투표'?'▥ ':'')+label
 row.setAttribute('aria-label',row.querySelector('.thumb-index').textContent+'페이지 · '+label)
 }
 }
 const watcher=new MutationObserver(paintCodes)
 for(const id of ['canvas','slide-list'])watcher.observe(el(id),{childList:true})
 const load=async()=>{config=await (await fetch('/room/settings')).json();paintCodes()}
 load()
 const parse=s=>{
 const lines=s.items.filter(i=>i.kind==='text').flatMap(i=>i.text.split('\n')).map(t=>t.trim()).filter(Boolean)
 const mark=/^\d+[.)、]\s*/
 return {q:lines.filter(t=>!mark.test(t)).join(' '),options:lines.filter(t=>mark.test(t)).map(t=>t.replace(mark,''))}
 }
 const spec=s=>config[s.id]?.auto?parse(s):config[s.id]||{}
 const button=el('heroRoom');button.textContent='● 페이지 참여'
 button.onclick=async()=>{
 if(!ready)return;await load();editing=current();const c=config[editing.id]||{}
 el('srTitle').textContent=(deck.slides.indexOf(editing)+1)+'쪽 참여 설정'
 el('srShow').checked=!!c.qr
 el('srMode').value=c.text?'sentence':c.auto?'auto':c.q?'manual':'none'
 el('srQ').value=c.q||'';el('srChoices').value=(c.options||[]).join('\n')
 el('srMode').onchange();dialog.showModal()
 }
 el('srMode').onchange=()=>{
 const mode=el('srMode').value,auto=mode==='auto'
 el('srFields').hidden=mode==='none';el('srChoices').hidden=mode==='sentence';if(mode==='sentence'&&!el('srQ').value)el('srQ').value=parse(editing).q
 if(auto){const v=parse(editing);el('srQ').value=v.q;el('srChoices').value=v.options.join('\n')}
 el('srQ').readOnly=el('srChoices').readOnly=auto
 el('srHint').textContent=mode==='sentence'?'자유 응답을 활동별로 묶어 버블차트로 표시합니다.':auto?'1. 또는 1)로 시작하는 줄을 보기로 읽습니다.':'발표 중 이 페이지에 도착하면 투표가 열립니다.'
 }
 dialog.onkeydown=e=>e.stopPropagation()
 el('srCancel').onclick=()=>dialog.close()
 el('srSave').onclick=async()=>{
 const value={qr:el('srShow').checked,large:!!config[editing.id]?.large},mode=el('srMode').value
 if(mode==='sentence'){value.text=true;value.topic=config[editing.id]?.topic;value.q=el('srQ').value.trim();value.options=[];if(!value.q)return}else if(mode!=='none'){
 const q=el('srQ').value.trim(),options=el('srChoices').value.split('\n').map(x=>x.trim()).filter(Boolean)
 if(!q||q.length>200||options.length<2||options.length>6||options.some(x=>x.length>100)){el('srHint').textContent='질문 200자 이내, 보기 2~6개를 각 100자 이내로 입력하세요.';return}
 if(mode==='auto')value.auto=true
 else Object.assign(value,{q,options})
 }
 try{await request('settings',editing.id,value);config[editing.id]=value;paintCodes();dialog.close();toast('페이지 참여 설정을 저장했어요')}catch(e){el('srHint').textContent=e.message}
 }
 el('srQr').onclick=()=>el('srQr').classList.toggle('big')
 async function simulate(n){
 try{
 await queued
 await request('bots','',n)
 if(!presenting)window.__live.present(true)
 shown='!';stage()
 }catch(e){alert(e.message)}
 }
 el('srPractice').onclick=()=>{dialog.close();simulate(+el('srBotN').value)}
 el('srBotToggle').onclick=()=>simulate(data?.bots?0:10)
 const gauge=document.createElement('progress')
 gauge.id='srGauge';gauge.setAttribute('aria-label','투표 참여 현황');gauge.hidden=true
 el('srBar').append(gauge)
 css.textContent+=`
 #srGauge{position:absolute;bottom:3px;left:4%;width:92%;height:5px;border:none;appearance:none;border-radius:6px;overflow:hidden;background:#504b73}
 #srGauge::-webkit-progress-bar{background:#504b73}
 #srGauge::-webkit-progress-value{background:#86ffcc;transition:width .35s}
 #srGauge::-moz-progress-bar{background:#86ffcc}
 #srBar:has(#srGauge:not([hidden])){padding-bottom:14px}
 `
 const pets=new Map(),playEvents=window.SRArcade.arena(layer,false)
 const pin=document.createElement('div')
 pin.style.cssText='position:absolute;top:16px;left:50%;transform:translateX(-50%);background:#ffe67a;border:2px solid #221c43;color:#221c43;border-radius:12px;padding:10px 16px;font-weight:bold;max-width:65%;overflow-wrap:anywhere'
 layer.append(pin)
 const chatPanel=document.createElement('div')
 chatPanel.id='srChatLog';chatPanel.hidden=true
 chatPanel.style.cssText='position:absolute;left:12px;bottom:90px;max-height:245px;width:255px;overflow:auto;border-radius:14px;background:#201a49eb;color:white;padding:13px;pointer-events:auto;font-size:15px;line-height:1.5;overflow-wrap:anywhere'
 layer.append(chatPanel)
 let chatTimer
 function foldChat(){clearTimeout(chatTimer);chatTimer=setTimeout(()=>{if(!chatPanel.matches(':hover'))chatPanel.hidden=true},6000)}
 chatPanel.onmouseleave=foldChat
 el('srChatToggle').onclick=()=>{chatPanel.hidden=!chatPanel.hidden;chatPanel.scrollTop=chatPanel.scrollHeight;foldChat()}

 function showActivity(panel,d){
 const root=document.createElement('section')
 root.style.cssText='position:absolute;inset:0;background:#faf7ef;color:#193e34;padding:61px 45px 0;text-align:center;font-size:29px;font-weight:750'
 const rows=d.groups||[],peak=rows[0]?.[1]||1
 root.textContent=d.p.q
 panel.append(root)
 const meta=document.createElement('section')
 meta.style.cssText='font:500 17px/2.3 sans-serif;color:#54685d'
 meta.textContent=d.total?d.total+'명 참여   ·   '+(d.p.topic?'같은 답변끼리 묶은 결과':'비슷한 활동끼리 묶은 결과')+(rows.length>10?'   ·   상위 10개 표시':''):'아직 응답이 없습니다.'
 root.append(meta)
 const top=rows.slice(0,10),cols=top.length<=4?top.length:Math.ceil(top.length/2)
 top.forEach(([name,n],i)=>{
 if(name.length>13)name=name.slice(0,12)+"…"
 const count=i<cols?cols:top.length-cols
 const x=480+(i%cols-(count-1)/2)*Math.min(218,878/count)
 const y=top.length<=4?293:i<cols?220:385
 const size=Math.min(top.length<=4?242:149,842/cols)*Math.sqrt(n/peak)
 const cell=document.createElement('section')
 cell.style.cssText='position:absolute;display:grid;place-items:center;left:'+x+'px;top:'+y+'px;transform:translate(-50%,-50%);width:1px;height:1px'
 const ball=document.createElement('span'),label=document.createElement('span')
 ball.style.cssText='position:absolute;width:'+size+'px;height:'+size+'px;background:'+['#155746','#ac4527','#37578d','#825122','#496a67'][i%5]+';border-radius:50%'
 const inside=size>96&&name.length<=6;if(!inside&&size<=96){ball.style.top=(-size/2-20)+'px';label.style.top='0'}
 label.style.cssText='position:absolute;word-break:keep-all;overflow-wrap:anywhere;border-radius:12px;padding:4px;font-weight:700;line-height:1.25;font-size:'+(inside&&name.length<5?22:17)+'px;width:'+(inside?size-5:148)+'px;color:'+(inside?'white':'#193e34;background:#faf7efd9')
 label.append(document.createTextNode(name),document.createElement('br'),document.createTextNode(n+'명'))
 if(!inside&&size<=96){label.style.top=(size/2-17)+'px';label.style.background='transparent';label.textContent=name+' '+n+'명'}cell.append(ball,label);root.append(cell)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ball.animate([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:400,easing:'ease-out'})
 })
 }

 const resultHistory=new Map()
 function showBubbles(panel,record,prior){
 const root=document.createElement('section')
 root.style.cssText='position:absolute;inset:0;background:#faf7ef;color:#202f29;padding:63px 48px 48px;box-sizing:border-box'
 panel.append(root)
 const add=(parent,tag,style,str='')=>{const e=document.createElement(tag);e.style.cssText=style;e.textContent=str;parent.append(e);return e}
 const rows=prior?[prior,record]:[record]
 add(root,'section','font-size:30px;font-weight:750;letter-spacing:-1px',prior?'같은 네 가게, 달라진 선택':record.q)
 const colors=['#165747','#b34329','#36538f','#815227']
 const max=Math.max(.001,...rows.flatMap(r=>r.counts.map(n=>n/(r.total||1))))
 const size=prior?118:173
 const grid='display:grid;grid-template-columns:146px repeat('+record.options.length+',1fr);align-items:center;text-align:center;'
 const labels=add(root,'section',grid+'margin:24px 0 6px;font-size:18px;font-weight:700;word-break:keep-all')
 add(labels,'small','color:#66756d;text-align:left','응답 비중')
 record.options.forEach((x,i)=>add(labels,'span','padding:0 4px;color:'+colors[i],x))
 for(const r of rows){
 const row=add(root,'section',grid+'height:'+(prior?139:234)+'px;border-top:1px solid #ccd4cd')
 const key=add(row,'section','text-align:left;font-size:22px;font-weight:750',r.label)
 add(key,'small','display:block;font-size:16px;font-weight:500;margin-top:6px',r.total+'명 참여')
 r.counts.forEach((n,i)=>{
 const cell=add(row,'section','display:grid;place-items:center;position:relative;height:100%')
 const d=size*Math.sqrt(n/(r.total||1)/max)
 const ball=add(cell,'span','position:absolute;border-radius:50%;width:'+d+'px;height:'+d+'px;background:'+colors[i])
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)ball.animate([{transform:'scale(0)'},{transform:'scale(1)'}],{duration:430,easing:'ease-out'})
 add(cell,'span','position:relative;font-size:20px;font-weight:750;color:'+(d>=74?'white':colors[i])+(d<74?';background:#faf7efed;padding:1px 4px;border-radius:8px':''),n+'표')
 })
 }
 if(!record.total)add(root,'footer','text-align:center;color:#697268','이번 설문에 들어온 표가 없습니다.')
 }

 function draw(){
 if(!shown||!data)return
 const live=data.active===shown&&!!data.p.q,results=live&&!data.p.open
 if(live&&data.p.open)resultHistory.delete(shown)
 el('srBotToggle').textContent=data.bots?'연습 '+data.bots+'명 · 종료':'봇 테스트'
 el('srBar').style.top=live&&!results?'auto':'12px'
 el('srBar').style.bottom=live&&!results?'84px':'auto'
 el('srCount').textContent=live?data.total+'명 참여 · '+data.online+'명 접속':data.online+'명 접속'
 gauge.hidden=!live||results
 gauge.max=Math.max(1,data.eligible??(data.online+data.bots),data.total)
 gauge.value=data.total
 track.hidden=gauge.hidden
 track.firstChild.style.width=(100*gauge.value/gauge.max)+'%'
 el('srReveal').hidden=!live
 el('srAgain').hidden=!results
 el('srReveal').textContent=results?(hiddenResult?'결과 보기':'원본 보기'):'결과 공개'
 const panel=el('srResults');panel.hidden=!results||hiddenResult
 if(results&&lastResult!==data.p.id){
 lastResult=data.p.id;panel.replaceChildren()
 const mode=current()?.bubblePoll
 if(data.p.text)showActivity(panel,data)
 else if(mode&&data.p.options.length<=4){
 const record={q:data.p.q,options:data.p.options,counts:data.counts,total:data.total,label:mode.label,bots:data.bots}
 const prior=resultHistory.get(mode.compare)
 resultHistory.set(shown,record)
 showBubbles(panel,record,prior&&prior.bots===record.bots&&JSON.stringify(prior.options)===JSON.stringify(record.options)?prior:null)
 }else{
 const title=document.createElement('strong');title.textContent=data.p.q;panel.append(title)
 data.p.options.forEach((x,i)=>{
 const row=document.createElement('div'),bar=document.createElement('i'),label=document.createElement('span'),num=document.createElement('b')
 const n=data.counts[i],pct=Math.round(n*1000/(data.total||1))/10
 bar.style.width=pct+'%';label.textContent=x;num.textContent=n+'표 · '+pct+'%'
 row.append(bar,label,num);panel.append(row)
 })
 }
 }
 promptBar.querySelector('b').textContent=data.p.text?'한 문장':'투표 중'
 promptBar.querySelector('span').textContent=data.p.text?'휴대폰으로 자유롭게 답해 주세요':'휴대폰으로 투표하세요'
 el('srAgain').textContent=data.p.text?'다시 받기':'재투표'
 promptBar.hidden=!live||results
 promptBar.querySelector('strong').textContent=data.total+'명 참여'
 pin.hidden=!showChat||!data.featured;pin.textContent=data.featured
 const avatars=(data.avatars||[]).map(a=>({...a})).sort((a,b)=>a.x-b.x)
 if(avatars.length<=16){
 let edge=0
 for(const a of avatars){a.x=Math.max(edge+4,a.x);edge=a.x}
 edge=100
 for(const a of avatars.reverse()){a.x=Math.min(edge-4,a.x);edge=a.x}
 }
 const lane=showPets&&!!avatars.length
 if(roomActive!==lane){roomActive=lane;fit()}
 playEvents(data.events,avatars)
 for(const bubble of layer.querySelectorAll('.srTalk,.srEmote')){
 if(bubble.classList.contains('srEmote')){
 if(!bubble.dataset.lowered){
 bubble.dataset.lowered='yes';bubble.style.bottom='-40px';bubble.style.fontSize='23px'
 for(const a of bubble.getAnimations())a.effect.setKeyframes([{translate:'0 0',opacity:0},{translate:'0 -12px',opacity:1,offset:.22},{translate:'8px -23px',opacity:1,offset:.72},{translate:'6px -40px',opacity:0}])
 }
 }else{bubble.style.bottom='-7px';bubble.style.maxHeight='32px';bubble.style.fontSize='12px'}
 }
 const chats=data.chat||[]
 if(chatPanel.dataset.last!==String(chats.at(-1)?.seq)){
 chatPanel.dataset.last=String(chats.at(-1)?.seq)
 el('srChatToggle').textContent='채팅 '+chats.length
 chatPanel.textContent=chats.length?'':'아직 전체 채팅이 없습니다.'
 for(const c of chats){const line=document.createElement('div'),nick=document.createElement('b');nick.style.color='#ffe278';nick.textContent=c.name+'　';line.append(nick,document.createTextNode(c.text));chatPanel.append(line)}
 chatPanel.scrollTop=chatPanel.scrollHeight
 }
 for(const [k,node] of pets)if(!avatars.some(a=>a.key===k)){node.remove();pets.delete(k)}
 avatars.forEach((a,i)=>{
 let node=pets.get(a.key)
 if(!node){node=document.createElement('div');node.className='srPet';node.append(window.SRArcade.sprite(a.icon),document.createElement('span'));node.lastChild.textContent=a.name;el('srPets').append(node);pets.set(a.key,node)}
 if(node.style.left!==a.x+'%'){node.style.left=a.x+'%';node.animate([{translate:'0 0'},{translate:'0 -3px'},{translate:'0 0'}],{duration:270})}
 node.style.bottom=(avatars.length>16?1+i%2*17:1)+'px'
 node.style.fontSize=avatars.length>16?'14px':'18px';node.lastChild.style.display=avatars.length>16?'none':'block'
 })
 }
 el('srReveal').onclick=async()=>{if(data.p.open)await request('close','',null,data.p.id);else{hiddenResult=!hiddenResult;draw()}}
 el('srAgain').onclick=()=>{if(confirm('기존 응답을 비우고 다시 받을까요?'))request('stage',shown,{...spec(current()),reset:true})}
 const stream=new EventSource('/room/events')
 stream.onmessage=e=>{data=JSON.parse(e.data);draw()}
 const stage=()=>{
 if(!config||!ready)return
 const s=presenting?current():null,id=s?.id||''
 if(id!==shown){
 if(!s){resultHistory.clear();lastResult=""}menu(false);chatPanel.hidden=true;shown=id;layer.hidden=!s;hiddenResult=false;el('srQr').classList.remove('big')
 el('srQr').hidden=!config[id]?.qr||config[id]?.large
 const value=s?spec(s):{}
 queued=queued.then(()=>request('stage',id,value)).catch(()=>{shown='?';el('srCount').textContent='연결 재시도 중'})
 draw()
 }
 if(s){
 const r=el('canvas').getBoundingClientRect()
 Object.assign(layer.style,{left:r.left+'px',top:r.top+'px',transform:'scale('+r.width/960+')'})
 }
 }
 css.textContent+=`
 body.presenting .editor-area{padding:0!important;background:#121325;overflow:hidden}
 body.presenting .stage-wrap{flex-shrink:0;background:transparent}
 body.presenting #present-nav{top:10px;bottom:auto;left:12px;transform:none;z-index:1000000}
 body.presenting #present-nav,body.presenting #srBar{transition:opacity .18s}
 body.presenting:not(.srMoving) #present-nav:not(:hover),body.presenting:not(.srMoving) #srBar:not(:hover){opacity:0;pointer-events:none}
 body.presenting:not(.srMoving) #srBar:not(:hover) button{pointer-events:none}
 #srLayer #srBar{bottom:auto!important;top:9px!important}
 #srLayer #srPets{position:absolute;left:0;right:0;top:540px;height:46px}
 #srLayer #srPets .srPet span{font-size:9px;padding:1px 5px}
 #srLayer .srTalk{font-size:13px;max-width:205px;max-height:51px;overflow:hidden;padding:5px 9px}
 #srLayer #srChatLog{bottom:16px!important;left:auto!important;right:12px}
 #srLayer #srGauge{position:absolute;bottom:3px}
 #srLayer #srTrack{position:absolute;left:32%;bottom:2px;width:36%;height:4px;background:#8987ad66;overflow:hidden;border-radius:6px}
 #srTrack div{height:100%;background:#54d9ac;transition:width .35s}
 `
 const track=document.createElement('div');track.id='srTrack';track.hidden=true;track.append(document.createElement('div'));layer.append(track)
 const oldFit=fit
 let roomActive=false,hideTimer,full=false
 fit=function(){
 if(!presenting)return oldFit()
 const area=el('editor-area'),wrap=el('stage-wrap'),lane=roomActive?46:0
 scale=Math.min(area.clientWidth/960,area.clientHeight/(540+lane))
 wrap.style.width=960*scale+'px';wrap.style.height=(540+lane)*scale+'px'
 el('canvas').style.transform='scale('+scale+')'
 }
 const controls=()=>{if(!presenting)return;document.body.classList.add('srMoving');clearTimeout(hideTimer);hideTimer=setTimeout(()=>document.body.classList.remove('srMoving'),2100)}
 window.addEventListener('pointermove',controls)
 window.addEventListener('pointerdown',controls,true)
 document.addEventListener('fullscreenchange',()=>{if(full&&!document.fullscreenElement&&presenting)presentation(false);fit()})
 const originalPresent=presentation;presentation=function(on){
 const result=originalPresent(on)
 if(on){
 if(navigator.userActivation?.isActive&&!document.fullscreenElement&&document.documentElement.requestFullscreen){
 document.documentElement.requestFullscreen().then(()=>{full=true;fit()}).catch(()=>{})
 }
 controls()
 }else{
 chatPanel.hidden=true
 if(full&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 full=false
 }
 stage();return result
 }
 applyDisplay()
 window.addEventListener('focus',()=>load().catch(()=>{}))
 setInterval(stage,100)
 window.addEventListener('pagehide',()=>{if(shown)fetch('/room/action',{method:'POST',keepalive:true,headers:{'x-live':'1'},body:JSON.stringify({action:'stage',id:'',value:{}})})})
})()
