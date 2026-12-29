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
 layer.innerHTML='<div id="srQr"><img src="/room/qr">스캔하고 참여하기</div><div id="srResults" hidden></div><div id="srPets"></div><div id="srBar"><button id="srRejoin" title="Q">QR</button><button hidden id="digClear">초기화</button><button hidden id="digCompare">다른 판</button><button id="srBotToggle" style="background:#ffe7a8">봇 테스트</button><button id="srChatToggle">채팅</button><span id="srCount"></span><button id="srReveal">결과 공개</button><button id="srAgain">재투표</button></div>'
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
 if(conf.qa)return 'Q&A'
 if(conf.flip)return '게임 체험'
 if(conf.gold)return '금광 찾기'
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
 const book=document.createElement('button')
 book.className='button';book.textContent='응답 기록';book.id='srBook'
 book.onclick=()=>window.open('/room/#answers','_blank','noopener')
 el('heroRoom').after(book)
 const button=el('heroRoom');button.textContent='● 페이지 참여'
 button.onclick=async()=>{
 if(!ready)return;await load();editing=current();const c=config[editing.id]||{}
 if(c.qa)return toast('발표를 시작하면 휴대폰에 공개 질문 입력창이 열립니다.')
 if(c.flip)return toast('발표 시 휴대폰에 세 게임이 바로 열립니다.')
 if(c.gold===2)return toast('2005년 산업 선택 · 발표 중 결과 공개를 눌러 주세요')
 if(c.gold)return editGold()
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
 el('srHint').textContent=mode==='sentence'&&config[editing.id]?.topic==='idea'?'아이디어를 익명으로 공개하고 실시간으로 좋아요 순위를 매깁니다.':mode==='sentence'?'자유 응답을 활동별로 묶어 버블차트로 표시합니다.':auto?'1. 또는 1)로 시작하는 줄을 보기로 읽습니다.':'발표 중 이 페이지에 도착하면 투표가 열립니다.'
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
 const qr=el('srQr')
 qr.style.zIndex=10
 function toggleQR(){
 const open=qr.hidden||!qr.classList.contains('big')
 qr.hidden=!open&&(!config[shown]?.qr||config[shown]?.large)
 qr.classList.toggle('big',open)
 }
 qr.onclick=el('srRejoin').onclick=toggleQR
 document.addEventListener('keydown',e=>{
 if(!presenting||e.metaKey||e.ctrlKey||e.altKey||e.code!=='KeyQ'||e.repeat||e.target.closest('input,textarea,[contenteditable=true]'))return
 e.preventDefault();e.stopImmediatePropagation();toggleQR()
 },true)
 const board=document.createElement('div')
 board.style.cssText='position:absolute;inset:0;background:#10243d;color:#fffefa;padding:32px 30px 0;box-sizing:border-box'
 layer.prepend(board);board.hidden=true
 const reveal=document.createElement('button')
 reveal.id='digReveal';reveal.hidden=true;reveal.textContent='결과 공개'
 reveal.style.cssText='position:absolute;right:30px;bottom:8px;padding:8px 22px;background:#ffca54;color:#10233d;border-radius:8px;font-weight:800'
 layer.append(reveal)
 function showGold(g){
 board.hidden=!g
 el("srPets").style.visibility=(g||config?.[shown]?.flip)?"hidden":""
 el('digReveal').hidden=!g||!!g.totals
 el('digClear').hidden=!g
 el('digCompare').hidden=!g?.totals
 if(!g)return
 const r=g.round,done=g.totals
 el('srCount').textContent=g.dots.length+'명 참여'
 const first=r===1,n=g.dots.length,success=done?.[0]?.[0]||0
 const title=first?(done?(success?success+'명이 금광을 찾았습니다':n?'아쉽게도 모두 빗나갔어요':'금광은 여기 있었습니다'):'딱 한 번, 어디를 파겠어요?'):(done?'1년 뒤, 어느 시장이 커졌을까요?':'여러분은 어디에 시간을 투자하시겠어요?')
 const caption=first?(done?'성공 '+success+'명　·　실패 '+(n-success)+'명':'휴대폰에서 한 곳을 찍어 주세요'):(done?'2005 → 2006  ·  국내 기준':'2005년, 스무 살이라면')
 const key=JSON.stringify(g),session=g.key+':'+r
 if(board.dataset.key===key)return
 const same=board.dataset.session===session,previous=same?Number(board.dataset.n):0
 const opening=same&&done&&board.dataset.open==='false'
 Object.assign(board.dataset,{key,session,n,open:String(!!done)})
 const foot=done?(first?'금광 안에 찍힌 초록색 점이 성공입니다.':'같은 게임 업계에서도 게임 개발과 PC방 운영의 흐름은 달랐습니다.'):'참여 '+n+'명'
 board.innerHTML='<div style="height:58px;display:flex;align-items:center;gap:15px"><img width="38" height="38" style="image-rendering:pixelated" src="'+mineIcon(first&&done?'gold':'pick')+'"><b style="font-size:28px;letter-spacing:-1px">'+title+'</b><b style="margin-left:auto;font-size:17px;color:#ffda79">'+caption+'</b></div><div style="outline:2px solid #56708a;border-radius:8px;overflow:hidden">'+goldMap(g,false,done?n:previous)+'</div><div style="height:50px;display:flex;align-items:center;gap:16px;font-weight:700;font-size:16px"><b style="color:#ffda79">ROUND 0'+r+'</b>'+foot+(done?'':'<div style="flex:1;margin-right:145px;background:#324860;border-radius:6px;height:7px;overflow:hidden"><div style="height:100%;background:#ffcf55;width:'+Math.min(100,100*n/Math.max(1,data.online+data.bots,n))+'%"></div></div>')+'</div>'
 if(opening)mineReveal(board,r)
 }
 el('digReveal').onclick=()=>{if(data.gold&&data.active===shown)request('goldReveal',shown,data.gold.key)}
 el('digClear').onclick=()=>{if(data.gold&&confirm('두 라운드의 점을 모두 지울까요?'))request('goldReset',shown,data.gold.key)}
 el('digCompare').onclick=()=>{
 const id=Object.keys(config).find(k=>config[k].gold===3-data.gold.round)
 const i=deck.slides.findIndex(a=>a.id===id)
 if(i>=0)el(data.gold.round===2?'prev-present':'next-present').click()
 }
 function editGold(){
 const d=document.createElement('dialog')
 d.style.cssText='width:min(780px,90vw);padding:24px;border:0;border-radius:16px;color:#10233d'
 let zones=[...(config.goldMap?.zones||[[439,111],[772,292]])]
 d.innerHTML='<h2>금광 숨기기 · 첫 번째 판</h2><p>지도를 눌러 금광을 추가하거나 금광을 눌러 지우세요. 최대 6개까지 가능해요.</p><div style="cursor:crosshair"></div><p>저장하면 두 판의 참여 기록이 초기화됩니다.</p><button>취소</button>　<button>금광 저장</button>'
 const map=d.querySelector('div'),[cancel,save]=d.querySelectorAll('button')
 function paint(){
 map.innerHTML=goldMap({round:1,zones});save.disabled=!zones.length
 }
 map.onclick=e=>{
 const b=map.getBoundingClientRect(),x=(e.clientX-b.left)*900/b.width,y=(e.clientY-b.top)*400/b.height
 const i=zones.findIndex(([a,b])=>Math.hypot(x-a,y-b)<=85)
 if(i>=0)zones.splice(i,1)
 else if(zones.length<6)zones.push([Math.max(85,Math.min(815,Math.round(x))),Math.max(85,Math.min(315,Math.round(y)))])
 paint()
 }
 cancel.onclick=()=>d.close()
 save.onclick=async()=>{await request('settings','goldMap',{zones});config.goldMap={zones};d.close()}
 d.onclose=()=>d.remove();document.body.append(d);paint();d.showModal()
 }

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

 function showIdeas(panel,d){
 const root=document.createElement('section'),head=document.createElement('section'),list=document.createElement('section'),foot=document.createElement('section')
 root.style.cssText='position:absolute;inset:0;background:#113f37;color:#fffefa;padding:53px 48px 0'
 head.style.cssText='height:61px;display:flex;justify-content:space-between;align-items:center'
 list.style.cssText='position:relative;height:364px;overflow:hidden'
 foot.style.cssText='display:flex;height:52px;align-items:center;justify-content:center;gap:12px;font-size:16px'
 root.append(head,list,foot);panel.append(root)
 const title=document.createElement('span'),sum=document.createElement('span')
 title.style.cssText='font-size:28px;font-weight:800'
 sum.style.cssText='font-size:20px;color:#ffcf69;font-weight:700'
 head.append(title,sum)
 const nodes=new Map(),reduce=matchMedia('(prefers-reduced-motion:reduce)').matches
 let page=0,board=d.ideas,signature=''
 const pages=Math.ceil((board?.items.length||0)/4)
 function btn(text,fn){
 const x=document.createElement('button');x.textContent=text;x.onclick=fn
 x.style.cssText='background:#286253;color:white;padding:8px 15px;font-size:15px'
 foot.append(x);return x
 }
 const prev=btn('이전',()=>{page--;render()})
 const counter=document.createElement('span');foot.append(counter)
 const next=btn('다음',()=>{page++;render()})
 const top=btn('선두 보기',()=>{page=0;render()})
 const finish=btn('좋아요 마감',()=>request('finishIdeas',shown,null,d.p.id))
 finish.style.cssText='margin-left:auto;background:#ffcf69;color:#143b35;padding:9px 18px'
 function render(){
 const sorted=board.items.slice().sort((a,b)=>b.count-a.count||a.index-b.index)
 title.textContent=board.closed?'우리의 한 문장 아이디어 · 최종 순위':'실시간 아이디어 순위'
 sum.textContent='아이디어 '+sorted.length+'개　♥ '+sorted.reduce((a,x)=>a+x.count,0)
 finish.hidden=board.closed||!sorted.length
 prev.hidden=next.hidden=counter.hidden=pages<=1
 prev.disabled=!page;next.disabled=page>=pages-1;top.hidden=!page
 counter.textContent=(page+1)+' / '+pages
 if(!sorted.length){list.textContent='아직 제출된 아이디어가 없어요.';return}
 const visible=sorted.slice(page*4,page*4+4)
 for(const [key,node] of nodes)if(!visible.some(x=>x.index===key)){node.remove();nodes.delete(key)}
 visible.forEach((item,i)=>{
 const rank=sorted.findIndex(x=>x.count===item.count)+1
 let line=nodes.get(item.index),fresh=!line
 if(fresh){
 line=document.createElement('section')
 line.style.cssText='position:absolute;left:0;right:0;height:84px;display:flex;align-items:center;gap:15px;border-radius:14px;overflow:hidden;padding:0 18px;color:#15372f'
 line.innerHTML='<span style="position:absolute;inset:auto auto 0 0;height:5px;background:#dd5870;transition:width .5s"></span><span style="min-width:48px;text-align:center;font-size:23px;font-weight:850"></span><span style="position:relative;flex:1;line-height:1.26;font-weight:700;overflow-wrap:anywhere"></span><span style="min-width:82px;text-align:right;color:#b7244d;font-weight:850;font-size:24px"></span>'
 nodes.set(item.index,line);list.append(line)
 }
 const [bar,place,body,hearts]=line.children
 const y=i*91,oldY=fresh?y+44:line.getBoundingClientRect().top-list.getBoundingClientRect().top
 const scale=list.getBoundingClientRect().height/364||1
 const offset=fresh?44:oldY/scale-y
 const grew=Number(line.dataset.likes??0)<item.count
 line.dataset.likes=item.count
 line.style.background=rank===1&&item.count?'#ffe4a1':'#fffefa'
 line.style.top=y+'px';line.style.zIndex=String(10-i)
 place.textContent=item.count?rank+'위':'—'
 body.textContent=item.text
 for(let size=22;size>=15;size--){body.style.fontSize=size+'px';if(body.offsetHeight<=76)break}
 hearts.textContent='♥ '+item.count
 bar.style.width=100*item.count/Math.max(1,sorted[0].count)+'%'
 if(!reduce){
 if(Math.abs(offset)>1){
 line.getAnimations().forEach(a=>a.cancel())
 line.animate([{transform:'translateY('+offset+'px)',opacity:fresh?.15:1},{transform:'translateY(0)',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.8,.25,1)'})
 }
 if(grew)hearts.animate([{transform:'scale(1)'},{transform:'scale(1.28)',color:'#ff305d'},{transform:'scale(1)'}],{duration:430})
 }
 })
 }
 panel.updateIdeas=nextBoard=>{
 if(!nextBoard)return
 const key=JSON.stringify([nextBoard.closed,nextBoard.items.map(x=>x.count)])
 if(key===signature)return
 if(nextBoard.closed&&!board.closed)page=0
 board=nextBoard;signature=key;render()
 }
 panel.updateIdeas(board)
 }
 function showActivity(panel,d){
 if(d.p.topic==="idea")return showIdeas(panel,d)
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

 function gameFrame(){return el('canvas').querySelector('.html-item iframe')}
 const gameClock=document.createElement('div')
 gameClock.style.cssText='position:fixed;bottom:12px;left:12px;z-index:99999;background:#111823e8;border:1px solid #ffffff24;border-radius:11px;padding:8px 12px;font:600 15px system-ui;color:#9affd0;pointer-events:none;font-variant-numeric:tabular-nums'
 gameClock.hidden=true;document.body.append(gameClock)
 let deadline=0
 function clockTick(){
 const t=Math.max(0,Math.ceil((deadline-Date.now())/1000))
 gameClock.textContent=t?'측정 중  '+Math.floor(t/60)+':'+String(t%60).padStart(2,'0'):'5분 측정 완료'
 }
 setInterval(()=>{if(!gameClock.hidden)clockTick()},300)
 function gameStats(){
 if(presenting&&data?.active===shown&&data?.abReport)gameFrame()?.contentWindow?.postMessage({abReport:data.abReport},'*')
 gameClock.hidden=!presenting||data?.active!==shown||data?.remaining==null
 if(!gameClock.hidden){deadline=Date.now()+data.remaining;clockTick()}
 if(presenting&&data?.active===shown&&data?.comparison)gameFrame()?.contentWindow?.postMessage({report:data.comparison},'*')
 if(!presenting||!data?.feed||data.active!==shown)return
 gameFrame()?.contentWindow?.postMessage({stats:data.feed.stats,ranking:data.feed.ranking},'*')
 }
 window.addEventListener('message',e=>{
 if(!presenting||!(config?.[shown]?.flip||config?.[shown]?.compareGames||config?.[shown]?.abReport)||!e.source||e.source!==gameFrame()?.contentWindow)return
 if(e.data?.flip==='abStart'&&config[shown]?.social)request('abStart',shown)
 if(e.data?.flip==='trialReset'&&config[shown].compareGames&&confirm('이전 측정값과 게임 순위를 지우고 새로 측정할까요?'))request('trialReset',shown)
 if(e.data?.flip==='social'&&data?.feed?.ranking?.social&&data.active===shown){
 const {kind,game,order,text}=e.data
 const ack=ok=>{if(kind==='comment')e.source.postMessage({commentAck:ok,game},'*')}
 request('social',shown,{kind,game,order,text,key:data.feed.key}).then(()=>ack(true),()=>ack(false))
 }
 if(e.data?.flip==='register'&&data?.feed?.ranking&&data.active===shown){
 const ack=ok=>e.source.postMessage({ack:e.data.token,ok},'*')
 request('rankScore',shown,{key:data.feed.key,game:e.data.game,score:e.data.score}).then(()=>ack(true),()=>ack(false))
 }
 if(e.data?.flip==='ready')gameStats()
 if(e.data?.flipKey==='ArrowRight')el('next-present').click()
 if(e.data?.flipKey==='ArrowLeft')el('prev-present').click()
 if(e.data?.flipKey==='KeyQ')toggleQR()
 if(e.data?.flipKey==='Escape')el('exit-present').click()
 })
 const wall=document.createElement('div')
 wall.id='qaWall';wall.hidden=true
 wall.innerHTML='<aside><i></i><h1>Q&A</h1><p>휴대폰에서 질문을<br>보내주세요.</p><img src="/room/qr" alt="학생 입장 QR"><small>익명으로 공개됩니다</small></aside><section><b></b><div id="qaRows" role="log"></div></section>'
 layer.prepend(wall)
 css.textContent+=`
 #qaWall{position:absolute;inset:0;background:#10233D;color:white;display:flex;padding:74px 43px 34px;gap:22px;pointer-events:auto;box-sizing:border-box}
 #srLayer #qaWall aside{display:block!important;position:static;width:219px;flex:none;background:none;padding:0;border:0;color:white;overflow:visible}
 #qaWall aside i{display:block;width:55px;height:5px;background:#ffbb69}
 #qaWall h1{font-size:66px;letter-spacing:-3px;line-height:1.1;margin:17px 0}
 #qaWall aside p{font-size:21px;line-height:1.42;font-weight:600;color:#eef4ff;margin:12px 0 21px}
 #qaWall aside img{width:165px;border-radius:7px;display:block;cursor:zoom-in}
 #qaWall small{font-size:15px;display:block;color:#b6cde0;margin-top:11px}
 #qaWall section{flex:1;min-width:0;display:flex;flex-direction:column;gap:13px}
 #qaWall section>b{font-size:20px;color:#a6f3d6}
 #qaRows{flex:1;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;display:flex;flex-direction:column;gap:10px;padding-right:5px}
 #qaRows:empty::before{content:'첫 질문을 기다리고 있어요.';font-size:26px;margin:auto;color:#bfcee1}
 #qaRows article{display:flex;flex:none;align-items:center;border-radius:12px;background:#f9f8f3;color:#10233D;padding:14px;gap:12px;min-height:73px;box-sizing:border-box}
 #qaRows article.focus{background:#aeefdb;position:sticky;top:0;z-index:1}
 #qaRows article>span{font-size:16px;color:#406456;font-weight:700}
 #srLayer #qaRows button{background:transparent;font:650 22px/1.38 -apple-system,BlinkMacSystemFont,sans-serif;color:inherit;text-align:left;padding:0;flex:1;overflow-wrap:anywhere;white-space:normal}
 #srLayer #qaRows button:last-child{font-size:14px;flex:none;background:#123a3520;padding:8px 10px;border-radius:8px}
 #srLayer #qaRows button:last-child:hover{background:#153930;color:white}
 #srLayer.qaMode :is(#srPets,.srTalk,.srEmote){display:none!important}
 `
 wall.querySelector('img').onclick=toggleQR
 let qaLast=''
 function drawQuestions(q){
 wall.hidden=!q;layer.classList.toggle('qaMode',!!q)
 if(!q){qaLast='';return}
 const list=el('qaRows')
 const sig=q.focus+'|'+q.rows.map(a=>a.key).join()
 if(sig===qaLast)return
 qaLast=sig
 wall.querySelector('section>b').textContent='대기 질문  '+q.rows.length
 const old=new Map(Array.from(list.children,n=>[n.dataset.key,n]))
 const y=list.scrollTop,positions=new Map(Array.from(old,([k,n])=>[k,n.offsetTop]))
 const rows=q.rows.slice().reverse().sort((a,b)=>Number(b.key===q.focus)-Number(a.key===q.focus))
 const fragment=document.createDocumentFragment()
 for(const {key,text,n} of rows){
 let item=old.get(key)
 if(!item){
 item=document.createElement('article');item.dataset.key=key
 const num=document.createElement('span');num.textContent=String(n).padStart(2,'0')
 item.append(num)
 for(const op of ['focus','done']){
 const btn=document.createElement('button')
 btn.textContent=op==='focus'?text:'완료'
 btn.title=op==='focus'?'질문 고정 · 해제':'목록에서 내리기'
 btn.onclick=()=>request('qaManage',shown,{op,key}).catch(()=>toast('질문 상태를 확인해 주세요.'))
 item.append(btn)
 }
 }
 item.classList.toggle('focus',q.focus===key)
 item.querySelector('button').setAttribute('aria-pressed',String(key===q.focus))
 fragment.append(item)
 }
 list.replaceChildren(fragment)
 list.scrollTop=y>15?y:0
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)for(const item of list.children){
 const pos=positions.get(item.dataset.key),dy=pos===undefined?-16:pos-item.offsetTop
 if(dy)item.animate([{opacity:pos===undefined?0:1,transform:'translateY('+dy+'px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'})
 }
 }

 function draw(){
 gameStats()
 if(!shown||!data)return
 drawQuestions(data.active===shown?data.qa:null)
 const live=data.active===shown&&!!data.p.q,results=live&&!data.p.open
 if(live&&data.p.open)resultHistory.delete(shown)
 el('srBotToggle').textContent=data.bots?'연습 '+data.bots+'명 · 종료':'봇 테스트'
 el('srBar').style.top=live&&!results?'auto':'12px'
 el('srBar').style.bottom=live&&!results?'84px':'auto'
 el('srCount').textContent=live?data.total+'명 참여 · '+data.online+'명 접속':data.online+'명 접속'
 showGold(data.active===shown?data.gold:null)
 gauge.hidden=!live||results
 gauge.max=Math.max(1,data.eligible??(data.online+data.bots),data.total)
 gauge.value=data.total
 track.hidden=gauge.hidden
 track.firstChild.style.width=(100*gauge.value/gauge.max)+'%'
 el('srReveal').hidden=!live
 el('srAgain').hidden=!results
 el('srReveal').textContent=results?(hiddenResult?'결과 보기':'원본 보기'):data.p.topic==='idea'?'좋아요 시작':'결과 공개'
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
 if(results&&data.p.topic==='idea')panel.updateIdeas?.(data.ideas)
 promptBar.querySelector('b').textContent=data.p.text?'한 문장':'투표 중'
 promptBar.querySelector('span').textContent=data.p.topic==='idea'?'제출 후 서로의 아이디어에 좋아요를 눌러요':data.p.text?'휴대폰으로 자유롭게 답해 주세요':'휴대폰으로 투표하세요'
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
 const lane=wall.hidden&&showPets&&!!avatars.length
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
 stream.onopen=()=>{if(presenting){shown='!';stage()}}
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
