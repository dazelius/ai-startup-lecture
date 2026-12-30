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
const anchor=pages.find(p=>p.id==='cd28bc40-93c2-44ca-99a3-fb44958cb6e2')
if(!anchor) throw Error('컴팩트함 장표를 찾지 못했습니다.')
if(pages.some(p=>p.title.includes('하이컨셉'))){ console.log('이미 추가된 장표입니다.'); process.exit(0) }
const items=[]
const ink='#10233D', green='#087568'
function line(text,x,y,w,size,color=ink,bold=true){
  items.push({id:randomUUID(),kind:'text',text,x,y,w,h:size+24,size,color,bold,align:'left',font:'sans',valign:'middle',pad:0})
}
line(label,58,26,850,20,green)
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
const speakerNotes=`앞 장에서는 3초 안에 전달하는 이야기를 했죠. 그럼 그 3초에 뭘 전할까요? 저는 핵심 경험이 한 문장으로 그려지는 걸 하이컨셉이라고 설명합니다.

제가 액션 게임을 만든다고 하면 다들 다른 게임을 떠올리실 거예요. 그런데 달리는 열차로 동굴 벽을 뚫고 탈출한다고 하면 어떤 장면이 보이세요?

유튜브도 카테고리가 출발점이에요. 게임 개발 채널 중에서도 제 채널을 구독하면 다음에 어떤 영상이 올라올지 예상할 수 있어야 하죠.

당신의 근처, 당근을 떠올려 보세요. 중고거래에 ‘동네’가 붙으니 퇴근길에 집 앞에서 만나는 장면까지 보입니다.

여러분의 제품도 한 문장으로 말해 보세요. 이제 당근에 전국 인기 매물 순위를 넣자는 제안이 들어왔다고 해볼게요. 이게 동네 이웃과 거래하는 데 얼마나 도움이 될까요? 이렇게 기능을 하나씩 더하다 보면 다음 문제가 생깁니다.`
const added=await api('','POST',{after:anchor.page,slide:{bg:'#FFFEFA',items,speakerNotes},note:'컴팩트함 다음에 하이컨셉 사례 추가'})
await api('/'+added.id+'/claim','DELETE')
console.log(added.page+'쪽 하이컨셉 추가 완료')
