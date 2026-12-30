// 편집 서버 실행 후 node live/add-video-mvp.mjs [포트]
import {randomUUID} from 'node:crypto'
const url = 'http://127.0.0.1:' + Number(process.argv[2] || process.env.LIVE_PORT || 4788) + '/api/slides'
async function api(path='',method='GET',body) {
  const r=await fetch(url+path,{method,headers:{'Content-Type':'application/json','X-Agent':'video-mvp'},body:JSON.stringify(body)})
  if(!r.ok) throw Error(await r.text())
  return r.json()
}

const anchor='e29eca5e-fd8e-4c1c-ac81-5782dfa11317'
const ink='#10233D',green='#087568'
const t=(text,x,y,w,size,color=ink,bold=true)=>({id:randomUUID(),kind:'text',text,x,y,w,h:size+24,size,color,bold,align:'left',font:'sans',valign:'middle',pad:0})
const video=(name,key,x,y,w,h)=>({id:randomUUID(),kind:'video',name,url:'https://www.youtube.com/watch?v='+key,x,y,w,h})
const slides=[
 {items:[
 t('아이디어 실행   /   영상으로 수요 확인하기',56,28,850,20,green),
 t('만들기 전에, 어떤 장면을 보여 줄까요?',54,86,870,40),
 ...[
 ['01','한 장면을 고른다','사용자가 문제를 해결하는 순간'],
 ['02','짧은 영상으로 공개한다','시연 영상이나 콘셉트 쇼츠'],
 ['03','다음 행동을 확인한다','체험 신청, 찜, 데모 실행']
 ].flatMap(([n,a,b],i)=>[t(n,56,194+74*i,55,24,green),t(a,124,194+74*i,338,24),t(b,480,194+74*i,448,24,ink,false)]),
 t('“재밌어 보인다”에서 “직접 써 볼래요”까지 몇 명이 움직였나요?',55,447,870,24,green)
 ],speakerNotes:`아이디어를 다듬으려면 무엇부터 실행할까요? 먼저 사람들이 원할 만한 순간 하나를 골라 봅니다. 구현 전이라면 콘셉트 연출이라고 표시하고, 작동하는 버전이 있다면 그 화면을 녹화합니다. 유튜브에 올리기 전에 신청 페이지를 준비하세요. 영상마다 다른 링크를 쓰면 어떤 장면을 본 사람이 신청했는지 비교하기 좋습니다.`},
 {items:[
 t('아이디어 실행   /   Dropbox · Video MVP',54,25,865,20,green),
 t('파일 하나를 옮기면, 다른 컴퓨터에서도 보인다',52,73,890,32),
 video('DropBox Demo · 2008','7QmCUDHpNzE',52,163,560,315),
 t('영상을 보기 전에',642,166,300,20,green),
 t('두 컴퓨터 사이에서',642,208,305,24),
 t('파일을 어떻게 옮기세요?',642,245,308,24),
 t('영상을 본 뒤에',642,323,300,20,green),
 t('지금 베타 신청 버튼이',642,365,308,24),
 t('있다면 누르시겠어요?',642,402,308,24)
 ],speakerNotes:`과제를 집에서 작성하고 학교 컴퓨터에서 이어서 해야 한다고 생각해 보세요. 파일을 스스로에게 메일로 보내 본 적 있나요? 영상에서 같은 파일이 다른 컴퓨터에 나타나는 순간에 멈춰 보세요. 동기화라는 기술 용어를 몰라도 어떤 수고가 줄었는지 보입니다. 드롭박스는 초기 제품 시연으로 베타 대기자를 모았습니다. 화면에 보이는 것은 초기 데모 영상이며 특정 캠페인의 전환 수치를 이 업로드에 귀속하지 않습니다.
https://www.youtube.com/watch?v=7QmCUDHpNzE
https://entrepreneurship.ieee.org/wp-content/uploads/2026/04/The-Lean-Startup-Erick-Ries.pdf#page=99`},
 {items:[
 t('아이디어 실행   /   Moonbrella · 출시 전 쇼츠',52,33,590,20,green),
 t('점프 버튼 없이',50,102,570,40),
 t('우산으로 달까지 간다면?',50,157,595,40),
 t('이런 플레이, 직접 해 보고 싶나요?',52,247,596,28,green),
 t('조회수',52,325,145,24),t('이 장면을 얼마나 봤을까?',208,325,425,24,ink,false),
 t('찜',52,380,145,24),t('출시를 기다릴까?',208,380,425,24,ink,false),
 t('데모 실행',52,435,145,24),t('직접 플레이해 봤을까?',208,435,425,24,ink,false),
 video('Moonbrella demo speedruns are crazy · Jett Williams Dev','5D6D-GZpiis',650,22,279,496)
 ],speakerNotes:`먼저 쇼츠를 보여 주고 물어보세요. “보는 것만으로 충분하신 분? 직접 우산을 조작해 보고 싶은 분?” 정식 출시 전 개발자 Jett Williams가 공개한 실제 데모 스피드런입니다. 당시 데모는 이미 공개돼 있었습니다. 이 영상의 조회수만으로 구매나 재미를 판단할 수는 없습니다. 개발자는 별도 개발일지에서 쇼츠와 찜의 관계도 다뤘습니다. 우리라면 게시 전후의 찜과 데모 실행 변화를 확인하고, 실제로 한 판 더 하는지도 보겠습니다. 이제 제가 떠올린 아이디어로 돌아가 볼게요.
https://www.youtube.com/shorts/5D6D-GZpiis
https://store.steampowered.com/app/3433800/Moonbrella/
https://store.steampowered.com/app/3581860/
https://www.youtube.com/watch?v=GqJcfNAVIvM`}
]
let prev=anchor
for(const slide of slides){
  const {pages}=await api()
  const at=pages.findIndex(p=>p.id===prev)
  if(at<0) throw Error('삽입 위치 확인 필요')
  const existing=pages.find(p=>p.title===slide.items[0].text)
  if(existing){
    if(existing.id!==pages[at+1]?.id) throw Error('기존 장표 위치 확인 필요')
    prev=existing.id
    continue
  }
  const r=await api('','POST',{after:at+1,slide:{...slide,bg:'#FFFEFA'},note:slide.items[0].text})
  prev=r.id
  await api('/'+prev+'/claim','DELETE')
  console.log(r.page, r.slide.items[0].text)
}
