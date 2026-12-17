import json, re, uuid, time, sys
INK='#303b34'; ACC='#b64e24'; MUTE='#747d6b'; BG='#fffefa'; SOFT='#f6efe4'; GREEN='#2f6b4f'; DARK='#22302a'
def uid(): return str(uuid.uuid4())
def runs(line, color=None, bold=None):
    out=[]
    for i,part in enumerate(re.split(r'\*\*(.+?)\*\*', line)):
        if not part: continue
        r={'text':part}
        if i%2==1: r['bold']=True; r['color']=ACC
        out.append(r)
    return out or [{'text':''}]
def text(x,y,w,h,lines,size=24,bold=False,color=INK,align='left',bullets=False,**decor):
    if isinstance(lines,str): lines=[lines]
    plain=[re.sub(r'\*\*(.+?)\*\*',r'\1',l) for l in lines]
    it={'id':uid(),'kind':'text','x':x,'y':y,'w':w,'h':h,'text':'\n'.join(plain),'size':size,'bold':bold,'color':color,'align':align,'font':'sans','placeholder':'글을 입력하세요'}
    rich=[{'bullet':bullets and bool(l.strip()),'runs':runs(l)} for l in lines]
    if bullets or any('**' in l for l in lines): it['richText']=rich
    it.update(decor); return it
def shape(x,y,w,h,fill,shape='rect',**k):
    d={'id':uid(),'kind':'shape','shape':shape,'x':x,'y':y,'w':w,'h':h,'fill':fill,'stroke':'none'}; d.update(k); return d
slides=[]
def slide(items,notes='',bg=BG):
    slides.append({'id':uid(),'bg':bg,'speakerNotes':notes,'items':items})
def head(kicker,title):
    return [shape(72,58,6,92,ACC),text(92,52,780,36,kicker,size=16,bold=True,color=ACC),text(92,82,800,70,title,size=32,bold=True)]
def section(step,title,msg,notes):
    slide([text(72,150,816,50,step,size=24,bold=True,color='#e7b48f'),
           text(72,200,816,80,title,size=48,bold=True,color='#fffefa'),
           shape(72,300,120,4,'#e7b48f'),
           text(72,325,816,110,msg,size=24,color='#e8e4da')],notes,bg=DARK)
def cards(y,h,items,size=20,x0=72,total=816,gap=20):
    n=len(items); w=(total-gap*(n-1))//n; out=[]
    for i,(t,body) in enumerate(items):
        x=x0+i*(w+gap)
        out.append(text(x,y,w,h,[f'**{t}**']+body,size=size,fill=SOFT,pad=16,radius=12))
    return out

# 1 cover
slide([text(72,120,816,40,'국민대학교 창업 특강',size=20,bold=True,color=ACC),
       text(72,160,816,175,['AI 시대,','선택받는 창업 아이디어'],size=56,bold=True),
       shape(72,355,120,4,ACC),
       text(72,378,816,60,'만드는 건 쉬워졌고, 선택받는 게 어려워졌다',size=28,color=MUTE)],
 '오늘 강의의 한 문장은 "만드는 건 쉬워졌고, 선택받는 게 어려워졌다"입니다. 게임 업계 사례를 통해, AI로 누구나 만들 수 있는 시대에 어떻게 선택받는 아이디어를 고르고 검증하는지 세 단계로 이야기합니다.')
# 1b instructor
tl=['**2026 –** 크래프톤 라이징윙스 · 레벨 디자인','**2023–26** 파나나스튜디오 · 콘텐츠 디자인','**2018–23** 엔픽셀 · 기획 실장 · 그랑사가','**2017** 하운드13 · 전투 디자인 · 헌드레드 소울','**2015–17** 넥슨 · 레벨 디자인 · 메이플스토리2','**2012–15** 아이덴티티 · 레벨 디자인 · 던전스트라이커','**2010–12** 시리우스엔 · 콘텐츠 · 라임 오디세이']
slide(head('강사 소개','이두형 · 16년차 게임 디자이너')+[
 text(72,180,300,200,['**지금 하는 일**','크래프톤 라이징윙스','PUBG IP 기반 신작','레벨 디자이너'],size=24,fill=SOFT,pad=18,radius=12),
 text(72,395,300,110,['**관심사**','AI 활용 · 자동화 · 작은 팀'],size=20,fill='#eef0ea',pad=16,radius=12),
 text(396,180,500,290,tl,size=20,bullets=True),
 text(396,470,500,40,'“남에게 부끄럽지 않은 게임을 만들고 싶은 게임 디자이너”',size=16,color=MUTE)],
 '레벨 디자인, 전투 디자인, 콘텐츠 디자인을 거쳐 기획 실장까지 해 봤고, 지금은 다시 레벨 디자이너로 PUBG IP 기반 신작을 만들고 있습니다.\n그랑사가: 2021년 1월 런칭, 사전예약 500만, 초반 DAU 85만, 런칭 2주차 일 매출 30억(양 스토어 2위), 2022년 일본 런칭.\n파나나스튜디오: 2023년 4월 설립된 스타트업에 스타팅 멤버로 합류해 Project Sailor(수집형 RPG)를 개발했습니다. 초기 개발 프로세스를 처음부터 만들어 본 경험이 오늘 이야기의 바탕입니다. ChatGPT 등 AI로 업무 자동화 도구를 만들어 써 왔습니다.\n대형 MMORPG부터 작은 스타트업까지 경험했고, 작은 팀의 빠른 의사결정을 좋아합니다.')
# 2 three changes
slide(head('오프닝','AI 시대, 세 가지가 바뀌었다')+cards(190,240,[
 ('1. 공급 폭발',['만드는 사람은 폭발했고','사람들의 주목은 그대로다']),
 ('2. 첫날부터 홍보',['다 만들고 알리는 게 아니라','만들면서 팬을 모은다']),
 ('3. 초개인의 시대',['무난한 것은 기억되지 않는다','뾰족한 한 사람을 정한다'])],size=20),
 '세 가지 변화를 차례로 보겠습니다. 각 변화가 오늘의 STEP 1~3과 하나씩 연결됩니다.')
# 3 supply numbers
def stat(x,y,num,label,src):
    return [text(x,y,256,64,num,size=48,bold=True,color=ACC),text(x,y+70,256,90,label,size=16),text(x,y+165,256,30,src,size=16,color=MUTE)]
slide(head('변화 1','공급은 폭발했고, 주목은 그대로다')+stat(72,190,'19,008개','2025년 스팀 출시작\n그중 9,269개는 리뷰 10개 이하','SteamDB · GamingOnLinux')+
      stat(352,190,'50%+','Deezer 하루 업로드 중 AI 곡\n실제로 듣는 비중은 1~3%','DJ Mag · Consequence')+
      stat(632,190,'2배 vs 2%','2026 상반기 신규 앱 수 vs\n다운로드 증가율','9to5Mac')+
      [text(72,430,816,50,'**만드는 비용은 0에 가까워졌지만, 선택받는 비용은 오히려 올랐다**',size=24)],
 '스팀: SteamDB 집계로 2025년 출시작 19,008개(2024년 18,558개, 2023년 14,111개). 그중 9,269개가 리뷰 10개 이하.\n음악: 2026년 7월 Deezer 하루 약 9만 곡이 AI 생성, 전체 업로드의 절반 이상. 4월 기준 업로드의 44%였지만 실제 청취는 1~3%.\n앱: 2026년 상반기 신규 앱은 전년 대비 두 배, 다운로드는 2% 증가.\n게임 개발자: GDC 2026 설문(약 2,300명) 40%가 생성형 AI 사용, 55%는 업계에 부정적(2년 전 18%).\n\n출처: GamingOnLinux, DJ Mag, Consequence, 9to5Mac, TechSpot, GamesRadar')
# 4 promo day one
slide(head('변화 2','홍보는 첫날부터 한다')+[
 text(72,185,380,250,['**예전**','다 만든다 → 출시한다 → 마케팅한다'],size=24,fill='#eef0ea',pad=18,radius=12),
 text(472,185,416,250,['**지금**','만드는 과정을 보여주며 출시 전에 팬을 모은다 (Build in Public)','','개발 일지 영상 · 디스코드 · 스팀 위시리스트'],size=22,fill=SOFT,pad=18,radius=12),
 text(72,450,816,50,'“출시일은 처음 알리는 날이 아니라, 기다려 온 사람들을 만나는 날이다.”',size=24,bold=True,color=ACC)],
 '게임 개발자들은 개발 일지 영상, 디스코드 커뮤니티, 스팀 위시리스트를 출시 몇 년 전부터 쌓습니다.')
# 5 hyper-individual
slide(head('변화 3','대중의 시대에서 초개인의 시대로')+[
 text(72,185,816,170,['예전에는 최대한 많은 사람을 잡으려고 무난한 선택을 했다','지금은 콘텐츠가 넘쳐서 **무난한 것은 기억되지 않는다**','자기 말투와 취향을 밀고 가서 강한 팬덤을 만든 크리에이터들','케빈 켈리의 **“1,000명의 진짜 팬”**'],size=24,bullets=True),
 text(72,400,816,70,'“모두를 위한 서비스는 아무도 위하지 않는다.”',size=32,bold=True,color=ACC,align='center')],
 '사례: 유튜버 침착맨처럼 자기 말투와 취향을 밀고 가서 강한 팬덤을 만든 경우. 개념: 케빈 켈리의 1,000명의 진짜 팬.')
# 6 roadmap
slide(head('오늘의 세 단계','변화가 바뀌었으니, 하는 일도 바뀐다')+cards(185,230,[
 ('STEP 1',['고객 가설 하나 고르기','','← 초개인의 시대','뾰족한 한 사람을 정한다']),
 ('STEP 2',['AI로 홍보물 만들기','','← 첫날부터 홍보','완성 전에 첫 고객을 만난다']),
 ('STEP 3',['반응을 읽을 기준 정하기','','← 선택받기의 어려움','만들기 전에 반응으로 확인한다'])],size=20)+
 [text(72,440,816,60,'승부는 누구를 위해 만드는지 아는 사람, 그리고 그 사람을 먼저 만나는 사람이 가져간다',size=20,bold=True,color=ACC,align='center')],
 '마무리 문장: "승부는 누구를 위해 만드는지 아는 사람, 그리고 그 사람을 먼저 만나는 사람이 가져갑니다."\n\n[작가님 경험] 기획 의도와 플레이어 반응이 달랐던 순간을 여기에서 이야기하면 좋습니다.')
# STEP1
section('STEP 1','고객 가설 하나 고르기','좋은 아이디어는 한 방에 나오지 않는다.\n잘 피벗하는 팀이 이긴다.','첫 가설은 틀리기 쉬우니, 하나를 골라 빨리 검증하고 틀리면 방향을 바꾸는 것이 실력이라는 흐름으로 갑니다.')
slide(head('대표 사례','디스코드와 슬랙은 게임 회사에서 나왔다')+cards(185,230,[
 ('디스코드',['모바일 게임 Fates Forever는 호평에도 이용자가 따라오지 않았다','→ 게이머용 음성 채팅으로 방향을 바꿨다']),
 ('슬랙',['온라인 게임 Glitch 팀이','내부에서 쓰던 협업 도구에서 시작했다'])],size=22)+
 [text(72,440,816,60,'첫 가설이 틀렸을 때, 그 곁에 **진짜 고객과 진짜 문제**가 있을 수 있다',size=24)],
 '디스코드: Hammer & Chisel의 Fates Forever. 대표 제이슨 시트런은 돈을 신중하게 쓰고 마케팅에 많이 쓰지 않아서, 방향을 바꿀 여력이 있었다고 설명했습니다. 피벗은 자원이 남아 있을 때 가능합니다. 투자자에게 지표를 투명하게 공유한 것도 피벗을 쉽게 만들었습니다. (GamesBeat, Discord, TechCrunch)\n\n[확인 필요] 슬랙(Glitch) 유래는 별도 출처 확인이 필요합니다.')
slide(head('보조 사례','포트나이트: 틀렸다는 신호가 오면 빨리 바꾼다')+[
 text(72,185,816,200,['2017년 7월, 협동 PvE **Save the World**로 유료 얼리액세스 출시','배틀로얄이 뜨자 모드를 붙였고, **약 2개월 만에** 9월 26일 출시','유료 게임 안의 모드로 계획했다가, 출시 2주 전 **무료로 분리** 결정','2011년부터 쌓은 자산과 건설 메커닉을 재사용'],size=24,bullets=True),
 text(72,400,816,95,'피벗은 처음부터 다시 만드는 일이 아니라, 가진 자산을 새 고객 가설에 맞게 다시 배치하는 일이다',size=22,bold=True,color=ACC,fill=SOFT,pad=14,radius=12)],
 '사업 모델 결정(유료→무료)도 피벗의 일부라는 점을 강조합니다. 출처: PC Gamer, Sportskeeda')
slide(head('보조 사례','닌텐도 Wii: 뾰족한 가설이 제품 형태를 정한다')+[
 text(72,185,816,220,['경쟁사는 그래픽 성능으로 코어 게이머를 두고 싸웠다','닌텐도는 **“게임을 안 하던 가족이 거실에서 함께”**라는 고객을 골랐다','가장 위험한 가정: 비게이머가 컨트롤러를 잡을까?','그래서 **TV 리모컨처럼 생긴 컨트롤러**가 나왔다'],size=24,bullets=True),
 text(72,430,816,50,'고객을 정하면, 제품의 모양이 따라온다',size=28,bold=True,color=ACC)],
 '오프닝의 초개인 메시지와 이어지는 사례입니다.\n[확인 필요] 기억에 의존한 사례라 슬라이드 전 출처 확인 권장.')
slide(head('매칭 플랫폼 팀을 위해','빈 서버 문제')+[
 text(72,185,816,120,['대전 게임은 사람이 없으면 매칭이 안 되고, 매칭이 안 되면 사람이 떠난다','공연 매칭 · 시니어 재능 매칭 · 스포츠 매칭 팀도 똑같이 겪는 문제다'],size=24,bullets=True),
 text(72,330,816,110,['**초반에는 운영자가 직접 상대편이 되어라**','사람이 모일 때까지 한쪽을 손으로 채운다'],size=26,fill=SOFT,pad=18,radius=12,align='center')],
 '게임업계가 초기 매칭에 봇을 채운다는 이야기는 출처를 확인하지 못했으므로 단정하지 않습니다. 초반에는 운영자가 직접 봇 역할을 하라는 이야기로 연결합니다.')
slide(head('STEP 1 정리','학생에게 남길 세 문장')+[
 text(72,190,816,90,'누가, 어떤 상황에서, 왜 쓸까?',size=40,bold=True,color=ACC,align='center',fill=SOFT,pad=18,radius=12),
 text(72,310,816,180,['가설은 위 질문에 답하는 **한 문장**으로 쓴다','그중 **틀리면 계획이 바뀌는 가정 하나**만 먼저 검증한다','피벗은 감이 아니라 **STEP 3의 기준**에 따라 한다'],size=24,bullets=True)],
 '[작가님 경험] "이런 사람이 할 거야"라 생각했는데 실제 유저는 달랐던 경험, 피벗을 겪은 경험을 여기에서 이야기합니다.')
# STEP2
section('STEP 2','AI로 첫 고객을 만날 홍보물 만들기','완성 전에 보여주고,\n공감할 장면 하나와 행동 하나로 승부한다.','')
slide(head('대표 사례','어몽어스, 출시 2년 뒤에 터진 게임')+[
 text(72,180,520,280,['**2018** 출시, 동시 접속 1,000명 미만','**2018 말** 한국·브라질 스트리머가 플레이','**2020.6** 한국 스트리머 방송, 시청자 2만','**2020.7** 대형 스트리머 Sodapoppin','**2020.9** 동시 접속 최대 350만 명'],size=22,bullets=True),
 text(612,180,276,280,['사람들이 퍼뜨린 건 게임 설명이 아니라','','**“친구가 거짓말하다 들키는 장면”**'],size=22,fill=SOFT,pad=18,radius=12)],
 '개발사는 Twitch 계획이 없었습니다. Twitch 인기 덕에 어떤 세일보다 50배 많은 판매가 나왔고, 후속작 계획을 취소하고 기존 게임에 집중했습니다. 반응이 온 곳에 집중한 것도 피벗입니다. 3명이 만든 작은 팀의 게임입니다.\n교훈: 홍보물에는 기능 설명이 아니라 고객이 공감하고 공유하고 싶은 장면이 있어야 합니다.\n출처: Kotaku, SVG, Streams Charts, CNBC, Manila Bulletin, PC Gamer')
slide(head('보조 사례','행동은 딱 하나: 위시리스트')+[
 text(72,185,816,150,['인디 게임은 출시 전 스팀 페이지를 먼저 열고, 모든 홍보를 **“위시리스트에 추가”** 버튼 하나로 모은다','기준 예시: 출시 전 위시리스트 **7,000개 안팎** (Chris Zukowski)','Dave the Diver: 스팀 페이지 → 데모 공개 → 얼리액세스 → 정식 출시'],size=22,bullets=True),
 text(72,360,816,120,['**우리 팀의 위시리스트 버튼은?**','샘플 써보기 · 인터뷰 신청 · 대기자 명단 · 뉴스레터 구독'],size=24,fill=SOFT,pad=18,radius=12,align='center')],
 '2025년 출시작 중 리뷰 1,000개를 넘긴 게임은 608개로 약 3%라는 집계도 있습니다(presskit.gg). 출시 전에 기다리는 사람이 몇 명인지 숫자로 세는 습관을 알려줍니다.\n스타듀 밸리: 혼자 개발한 에릭 바론은 출시 몇 년 전부터 개발 과정을 커뮤니티에 공유하며 팬을 모았습니다. [확인 필요]\n출처: How To Market A Game, Game Developer')
slide(head('AI 연결','가설 없는 프롬프트는 아무에게도 꽂히지 않는다')+[
 text(72,185,390,200,['**가설 없이**','“우리 앱 홍보 문구 써줘”','','→ 누구에게나 맞는 평균적인 문구'],size=22,fill='#eef0ea',pad=18,radius=12),
 text(482,185,406,200,['**가설 한 문장을 넣고**','“주말마다 혼자 공연 보러 가는 20대 직장인을 위한…”','','→ 한 사람에게 꽂히는 장면'],size=22,fill=SOFT,pad=18,radius=12),
 text(72,410,816,80,'AI로 트레일러 콘셉트, 스토어 문구, 이미지 시안을 여러 개 빠르게 만들어 비교한다',size=22,color=MUTE)],
 '강사 시연: 고객 가설 한 문장을 넣은 프롬프트와 넣지 않은 프롬프트의 결과를 나란히 비교합니다.\n[작가님 경험] 출시 전 홍보, 스토어 페이지, 트레일러에서 반응이 갈렸던 경험.')
# STEP3
section('STEP 3','반응을 읽을 기준 정하기','만든 사람은 설명하지 않는다.\n기준은 결과를 보기 전에 정한다.','STEP 1의 피벗이 감이 아니라 이 기준에서 나온다는 점을 연결합니다.')
slide(head('대표 사례','슈퍼셀, 지표가 안 나오면 접는다')+stat(72,190,'30개+ 접고','출시에 성공한 건 5개\n(2023년 CEO 발언)','Game World Observer')+[
 text(352,185,536,260,['일부 국가에 먼저 출시(소프트런칭)해 반응을 보고, 기준에 못 미치면 접는다','접는 게임에 **샴페인**: 실패가 아니라 용기와 교훈을 축하','Hay Day Pop: “우리가 계속 사랑할 수 있는 일인가?”','200만 달러 광고 캠페인도 돈을 쓰기 전에 취소'],size=20,bullets=True),
 text(72,460,816,40,'숫자 기준을 미리 정하면, 아깝다는 감정 대신 데이터로 결정할 수 있다',size=22,bold=True,color=ACC)],
 'Everdale, Clash Quest는 소프트런칭 뒤 종료, Clash Mini는 2년 넘게 소프트런칭 후 Clash Royale 안으로 흡수. 학생 팀의 Go/No-go 기준과 그대로 연결됩니다.\n출처: Game World Observer, PocketGamer.biz')
slide(head('대표 사례 2','만들기 전에 광고부터: CPI 테스트')+[
 text(72,185,816,190,['하이퍼캐주얼 업계는 **게임을 만들기 전에** 가상의 영상 광고부터 집행한다','클릭률(CTR)과 설치당 비용(CPI)이 기준을 넘으면 그때 개발한다','MAG Interactive: Wordzee는 완성 9개월 전에 광고 테스트','Kwalee: CPI 테스트 → 통과하면 풀 프로토타입 테스트'],size=22,bullets=True),
 text(72,395,816,95,['**학생 팀에 대입: 가짜 문(Fake Door) 테스트**','홍보 카드를 먼저 노출하고, 클릭과 신청 수로 개발 여부를 정한다'],size=22,fill=SOFT,pad=16,radius=12)],
 '성공 사례: Bazooka Boy는 마케팅 테스트 CPI 0.15달러, 이후 LTV 1달러 이상(Supersonic).\n주의: 게임마다 기준이 달라 임계값을 업계 표준처럼 쓰지 않습니다. 작가님이 현장에서 본 기준을 말씀하시면 가장 설득력이 있습니다.\n출처: Failory, MAG Interactive, Kwalee, Supersonic')
slide(head('보강 사례','작게 열고, 약속하고, 반응으로 고친다')+cards(185,250,[
 ('Vampire Survivors',['솔로 개발자, 첫 버전 비용 약 1,100파운드','2021.12 얼리액세스','몇 달 만에 100만 장','2026년 플레이어 2,700만+']),
 ('Dave the Diver',['2022.10 얼리액세스','커뮤니티와 소통하며 개선','정식 출시 전 동접 하루 700명 안팎','반년 만에 300만 장'])],size=20)+
 [text(72,455,816,40,'얼리액세스는 돈을 받는 플레이테스트다',size=24,bold=True,color=ACC)],
 'Vampire Survivors 개발자는 스팀 페이지의 얼리액세스 안내문을 커뮤니티와의 약속으로 받아들였습니다.\n학생 팀에는 개발 과정을 SNS에 공개하며 반응을 받는 방식으로 연결합니다.\n출처: Wikiwand, NME, PC Gamer, GamesRadar, GamesBeat, Game Developer')
slide(head('반응 읽는 법','말이 아니라 행동을 센다')+cards(185,270,[
 ('설명하지 말고 관찰',['플레이테스트에서 개발자는 옆에서 돕지 않는다','어디서 막히는지만 본다']),
 ('말보다 데이터',['슬레이 더 스파이어: 실제 카드 선택과 승률로 밸런스 조정','“재밌어요”보다 정확하다']),
 ('허상 지표 주의',['위시리스트 대비 첫 주 판매는 1.5%~100%+','숫자 하나로 안심하지 않는다'])],size=20)+
 [text(72,470,816,40,'좋아요·조회수 대신 **신청 · 재방문 · 소개하기**를 본다',size=22)],
 '"다른 팀에 시안을 보여주고 어떤 서비스로 이해했는지 들어보기"가 관찰 원칙입니다.\n[작가님 경험] 플레이테스트에서 의도와 다르게 플레이하는 걸 본 경험이 들어가기 가장 좋은 지점입니다.\n[확인 필요] 슬레이 더 스파이어 GDC 발표 내용.\n출처: Game Developer')
slide(head('주의 사례','가짜 문 테스트는 하되, 솔직하게')+[
 text(72,185,816,170,['영국 광고심의기구(ASA)는 2020년 Playrix의 핀 퍼즐 광고를 실제 게임과 달라 게재 금지','2026년에도 King, Scopely 등의 광고를 같은 이유로 금지','“실제 게임 화면이 아님” 문구를 붙여도 면책되지 않았다'],size=22,bullets=True),
 text(72,380,816,90,'수요 확인에는 효과적이지만, 고객을 속이면 신뢰를 잃는다',size=26,bold=True,color=ACC,fill=SOFT,pad=18,radius=12,align='center',valign='middle')],
 '출처: Game Developer, PocketGamer.biz')
slide(head('STEP 3 정리','기준은 결과를 보기 전에, 숫자로')+[
 text(72,190,816,130,['“100명에게 노출해 신청 5명 이상이면 다음 단계,','아니면 가설 수정”'],size=32,bold=True,color=ACC,align='center',fill=SOFT,pad=18,radius=12,valign='middle'),
 text(72,350,816,130,['기준 숫자는 **결과를 보기 전에** 정한다','좋아요와 조회수가 아니라 **신청 · 클릭 · 재방문** 같은 행동을 센다'],size=24,bullets=True)],
 '[작가님 경험] 지표 때문에 방향을 바꾼 경험.')
# Familiar + hook
section('보너스','아이디어에 매몰되지 않기','독창성은 필수 조건이 아니다.\n익숙한 것에 한 겹 더하기.','시장이 이미 이해하는 틀 위에 작은 변주를 얹은 게임이 큰 성공을 거둔 사례가 많습니다. STEP 1과 함께 쓰거나 오프닝 뒤 독립 파트로 둘 수 있습니다.')
slide(head('개념','앵커와 훅')+[
 text(72,185,398,170,['**훅 (Hook)**','새롭고 눈길을 끄는 요소','→ 사람들이 들어오는 이유'],size=24,fill=SOFT,pad=18,radius=12),
 text(490,185,398,170,['**앵커 (Anchor)**','익숙한 장르와 핵심 재미','→ 팬으로 남는 이유'],size=24,fill='#eef0ea',pad=18,radius=12),
 text(72,380,816,110,['구매자에게 게임을 보여주면 첫 반응은 “독특하다”가 아니라 **“무엇과 비슷하다”**였다','사람들은 혁신을 원한다고 말하지만, 막상 살 때는 익숙한 장르로 돌아간다'],size=20,bullets=True)],
 'Akupara Games의 훅과 앵커 개념(Game Developer). Chris Zukowski는 스팀 구매자 대부분이 모험적이지 않고 장르 취향이 뚜렷하다고 봅니다. 대형 히트작은 검증된 기술 약 2/3에 새 기술 약 1/3을 쓴다는 칼럼도 있습니다(O\'Reilly, 기술 기준).')
slide(head('사례','익숙한 것 + 한 겹')+cards(185,260,[
 ('Vampire Survivors',['모바일 게임 Magic Survival','+ 캐슬바니아풍 외형','+ 끝없이 늘어나는 몬스터','→ “생존자류” 장르 대표작']),
 ('Balatro',['포커 핸드 규칙','+ 로그라이크 한 겹','휴가 몇 주로 시작한 작은 프로젝트','→ 500만 장']),
 ('Palworld',['Ark의 컨셉','+ Rust의 생존 메커닉','이전작 Craftopia 위에 쌓음','→ 출시 직후 수백만 장'])],size=20)+
 [text(72,465,816,40,'한 줄로 설명되는 앵커와 트위스트의 조합이 곧 홍보 문장이 된다',size=22,bold=True,color=ACC)],
 'Balatro 개발자 LocalThunk는 포커를 하지 않으며, 영감은 Big Two와 Luck Be a Landlord였습니다. 포트나이트 배틀로얄(PUBG 영감), 어몽어스(마피아류 숨은 역할 게임)도 같은 흐름입니다.\n품질과 취향: Vampire Survivors 첫 버전은 배경과 점 몇 개 수준이었고, 어몽어스는 3명의 팀이었습니다. 완성도를 높이기 전에 누구의 취향에 맞는지부터 확인합니다.\n출처: PC Gamer, The Xbox Hub, GamesRadar, Windows Central, Wikipedia, HotHardware')
slide(head('주의','한 겹 더하기의 위험')+cards(185,230,[
 ('섞기는 어렵다',['두 장르를 섞으면 두 배가 아니라 훨씬 어려워진다']),
 ('복제와 분쟁',['Vampire Survivors는 출시 직후 복제본','Palworld는 법적 분쟁']),
 ('너무 평범하면 묻힌다',['설정 · 그래픽 · 플레이 중 하나는 새로워야 한다'])],size=20)+
 [text(72,440,816,60,'한 겹 더하기는 구조와 경험을 재해석하는 것이지, 남의 자산을 가져다 쓰는 것이 아니다',size=20,bold=True,color=ACC,align='center')],
 '출처: How To Market A Game, GamesRadar, Game Developer')
slide(head('실습','우리 팀의 한 줄 문장 만들기')+[
 text(72,175,816,70,'“이미 ○○처럼 쓰이는 방식에, 우리 고객에게 맞는 △△ 한 겹을 더한다.”',size=24,bold=True,color=ACC,align='center',fill=SOFT,pad=14,radius=12,valign='middle'),
 text(72,265,816,215,['**공연 매칭:** 지인에게 공연장 소개받기 + 동네 공연장과 뮤지션 일정 맞추기','**노점 대기열:** 식당 줄서기 앱 + 종이 QR만으로 쓰는 단순 버전','**스포츠 매칭:** 동호회 단체 채팅방 + 한 동네, 한 종목만 모집','','이 문장을 STEP 1의 가설로 쓰고, STEP 3의 기준으로 검증한다'],size=22,bullets=False)],
 '위 예시는 설명용이며 실제 사례가 아닙니다. 팀별로 5분 동안 한 줄 문장을 쓰고 발표하게 합니다.')
slide([text(72,160,816,60,'오늘의 한 문장',size=24,bold=True,color='#e7b48f'),
       text(72,215,816,160,['승부는 누구를 위해 만드는지 아는 사람,','그리고 그 사람을 먼저 만나는 사람이 가져간다.'],size=32,bold=True,color='#fffefa'),
       text(72,400,816,40,'STEP 1 가설 고르기 → STEP 2 먼저 보여주기 → STEP 3 기준으로 판단하기',size=20,color='#e8e4da')],'감사합니다. 질의응답.',bg=DARK)

doc_id='2a1a0fcc-4319-4f29-b70e-29cde679b034'  # keep stable: registered in 슬라이드-메모장.html
doc={'version':1,'id':doc_id,'title':'AI 시대, 선택받는 창업 아이디어 · 국민대 강의','activeId':slides[0]['id'],'slides':slides}
backup={'version':1,'savedAt':int(time.time()*1000),'document':doc,'assets':{}}
json.dump(backup,open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False,indent=1)
print(doc_id,len(slides))
