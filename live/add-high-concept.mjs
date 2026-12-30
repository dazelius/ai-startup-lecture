// 편집 서버 실행 후 node live/add-high-concept.mjs [포트]
import {randomUUID} from 'node:crypto'
const url = 'http://127.0.0.1:' + Number(process.argv[2] || process.env.LIVE_PORT || 4788) + '/api/slides'
async function api(path='',method='GET',body) {
  const r=await fetch(url+path,{method,headers:{'Content-Type':'application/json','X-Agent':'high-concept'},body:JSON.stringify(body)})
  if(!r.ok) throw Error(await r.text())
  return r.json()
}
const label='하이컨셉(키컨셉)   /   High Concept'
const {pages}=await api()
const items=[]
const ink='#10233D', green='#087568'
function line(text,x,y,w,size,color=ink,bold=true){
  items.push({id:randomUUID(),kind:'text',text,x,y,w,h:size+24,size,color,bold,align:'left',font:'sans',valign:'middle',pad:0})
}
line("01   "+label,58,26,850,20,green)
line('이 제품에서 어떤 경험을 할 수 있나요?',56,78,860,40)
line('카테고리',60,166,240,20,green)
line('한 문장으로 그려지는 경험',318,166,580,20,green)
const rows=[
 ['게임  ·  액션','달리는 열차로 동굴 벽을 뚫어 탈출한다.'],
 ['유튜브  ·  게임 개발','AI로 게임 하나를 만드는 전 과정을 본다.'],
 ['당근  ·  중고거래','오늘 퇴근길에 동네 이웃과 직거래한다.']
]
rows.forEach(([category,promise],i)=>{
  const y=218+i*70
  items.push({kind:'shape',id:randomUUID(),shape:'rect',x:60,y,w:838,h:2,fill:'#DCE8E1',stroke:'none',strokeWidth:0})
  line(category,60,y+11,250,20)
  line(promise,318,y+10,590,24,ink,false)
})
line('여러분의 제품을 쓰는 장면도 한 문장으로 그려 볼까요?',58,451,850,24,green)
const speakerNotes=`방금 본 게임 중 하나를 친구에게 한 문장으로 소개한다면 어떻게 말하시겠어요? 저는 핵심 경험이 한 문장으로 그려지는 걸 하이컨셉이라고 설명합니다.

제가 액션 게임을 만든다고 하면 다들 다른 게임을 떠올리실 거예요. 그런데 달리는 열차로 동굴 벽을 뚫고 탈출한다고 하면 어떤 장면이 보이세요?

유튜브도 카테고리가 출발점이에요. 게임 개발 채널 중에서도 제 채널을 구독하면 다음에 어떤 영상이 올라올지 예상할 수 있어야 하죠.

당신의 근처, 당근을 떠올려 보세요. 중고거래에 ‘동네’가 붙으니 퇴근길에 집 앞에서 만나는 장면까지 보입니다.

여러분의 제품도 한 문장으로 말해 보세요. 이제 당근에 전국 인기 매물 순위를 넣자는 제안이 들어왔다고 해볼게요. 이게 동네 이웃과 거래하는 데 얼마나 도움이 될까요? 이런 제안을 판단하려면 팀이 함께 지킬 기준이 필요합니다. 그 기준을 게임에서는 게임 필러라고 부릅니다.`

const [anchor,...ids]=[
  "ea49138d-61c4-4f97-96b9-b08179ecf76d",
  "7b111674-53ea-463b-a13f-e807a94f46d8",
  "cd28bc40-93c2-44ca-99a3-fb44958cb6e2",
  "3009f668-7ffc-47f8-a456-7302d15e4fc9",
  "e9e627b6-18c3-4e62-8c2f-66e49c74a94d",
  "0e645a53-31a7-4a46-83b2-66a15336f651",
  "d0baabb6-fd6d-40b6-9a00-574450abecc4",
  "a8f224b8-08a0-4225-bc13-27dfae334ebe",
  "0d26a60a-136c-48a6-9a48-cec8234af424",
  "c3b28273-91b6-41ff-bf67-93daeb4de7ed",
  "9f102ed0-4f6b-40f7-b377-62c855c0d37c",
  "99cb5937-688a-41fc-b7a9-56361be8fe74",
  "8835e9ff-5786-4274-a232-5d524d8e5b88"
]
const start=pages.findIndex(p=>p.id===anchor)+1
const old=pages.find(p=>p.title.includes('하이컨셉'))
const block=pages.slice(start,start+ids.length+Number(!!old))
if(!start || !ids.every(id=>block.some(p=>p.id===id)) || block.some(p=>p.claimedBy) ||
   (old && !block.includes(old))) throw Error('대상 구간 변경 또는 편집 중')
const held=[]
try {
  for(const {id} of block){
    await api('/'+id+'/claim','POST',{note:'게임 디자인 순서 정리'})
    held.push(id)
  }
  let concept=old?.id
  if(!concept){
    concept=(await api('','POST',{after:start,slide:{bg:'#FFFEFA',items,speakerNotes},note:'하이컨셉 추가'})).id
    held.push(concept)
  }
  const order=[concept,...ids.slice(5),...ids.slice(0,5)]
  for(const [i,id] of order.entries()){
    const path='/'+id
    const {slide,page,rev}=await api(path)
    const before=JSON.stringify(slide)
    const heading=slide.items[0]
    const num=i===0?'01':i<=4?'02':i<=7?'03':i<=9?'04':'05'
    if(heading.text?.includes('하이컨셉') && !heading.text.startsWith('01')) heading.text='01   '+heading.text
    if(heading.text) heading.text=heading.text.replace(/^0[1-5]   /,num+'   ')
    if(!i && slide.speakerNotes?.startsWith('앞 장에서는 3초')) slide.speakerNotes=speakerNotes
    const bridge={
      4:'그 기준에 비춰 보니 첫 화면에서 빼도 될 기능은 무엇인가요?',
      7:'덜어낸 뒤 처음 보는 사람이 3초 안에 무엇을 할지 알아볼 수 있을까요?',
      9:'이렇게 간결하게 만든 첫 화면에 좋은 기능을 하나씩 더하면 어떻게 될까요?'
    }[i]
    if(bridge && !slide.speakerNotes?.includes(bridge)) slide.speakerNotes=[slide.speakerNotes,bridge].filter(Boolean).join('\n\n')
    if(JSON.stringify(slide)!==before) await api(path,'PUT',{slide,baseRev:rev,note:'소제목 번호와 연결 대본 정리'})
    if(page!==start+i+1) await api(path+'/move','POST',{to:start+i+1})
  }
  const result=await api()
  if(!order.every((id,i)=>result.pages[start+i].id===id)) throw Error('순서 확인 필요')
  console.log('게임 디자인 순서 확인 완료')
} finally {
  await Promise.all(held.map(id=>api('/'+id+'/claim','DELETE')))
}
