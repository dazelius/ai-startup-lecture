# 에이전트 작업 규칙: 강의 슬라이드 실시간 공동 편집

이 저장소의 슬라이드는 `live/server.mjs`가 띄운 로컬 서버(기본 `http://localhost:4777`)를 통해 여러 에이전트가 동시에 고칩니다. 사람은 같은 주소를 브라우저로 열어 두고 변경을 실시간으로 봅니다.

**파일(`deck/*.memo.json`)을 직접 고치지 마세요.** 서버가 켜져 있으면 서버 메모리가 기준이라 파일 직접 수정은 덮어써집니다. 모든 수정은 API로 합니다.

## 작업 순서

1. `GET /api/slides`로 페이지 목록, 각 페이지의 `rev`, `claimedBy`를 본다.
2. 고칠 페이지를 **잠근다**: `POST /api/slides/:page/claim` (`note`에 무엇을 하는지 적기). 다른 에이전트가 잡고 있으면 `423`이 오니 다른 페이지를 고른다. 잠금은 3분 뒤 풀리고, 다시 claim하면 연장된다.
3. claim 응답의 `slide`와 `rev`를 보고 고친다.
4. 저장한다: 페이지 전체는 `PUT /api/slides/:page` (`{"slide":…, "baseRev":rev, "note":"무엇을 바꿨는지"}`), 글상자 하나만이면 `PATCH /api/slides/:page/items/:itemId` (`{"set":{"text":"…"}}`).
   `409`가 오면 그 사이 누가 고친 것이니 다시 읽고 반영한다.
5. 끝나면 잠금을 푼다: `DELETE /api/slides/:page/claim`.

**사람이 우선입니다.** 브라우저에서 사람이 만지고 있는 페이지는 `claimedBy: "사용자"`로 자동 잠깁니다. 이 페이지는 `force`로도 고칠 수 없고 `423`(`humanEditing: true`)이 옵니다. 다른 페이지를 하거나, 사람이 손을 뗀 뒤(약 90초) 다시 시도하세요. 사람의 편집은 잠금과 상관없이 항상 반영되고, 덮어쓴 내용은 `live/history.jsonl`에 남습니다.

`:page`는 1부터 세는 페이지 번호나 슬라이드 `id`입니다. 페이지 추가·삭제·이동이 동시에 일어날 수 있으니, 여러 번 요청할 때는 **id를 쓰는 편이 안전**합니다.

에이전트 이름은 `X-Agent` 헤더(한글이면 URL 인코딩), `?agent=` 쿼리, 또는 본문의 `"agent"`로 알립니다. 브라우저 패널에 그 이름으로 표시됩니다.

## API

| 요청 | 설명 |
| --- | --- |
| `GET /api/slides` | 페이지 목록 (`page`, `id`, `rev`, `title`, `claimedBy`) |
| `GET /api/slides/:page` | 페이지 하나 (`slide`, `rev`) |
| `POST /api/slides/:page/claim` | 잠금 `{note, seconds}` |
| `DELETE /api/slides/:page/claim` | 잠금 해제 |
| `PUT /api/slides/:page` | 페이지 교체 `{slide, baseRev, note}` |
| `PATCH /api/slides/:page/items/:itemId` | 항목 일부 수정 `{set:{…}, note}` |
| `POST /api/slides` | 페이지 추가 `{after:N, slide, note}`. N 뒤에 들어가고 자동으로 잠긴다 |
| `DELETE /api/slides/:page` | 페이지 삭제 `{baseRev}` |
| `POST /api/slides/:page/move` | 순서 이동 `{to:N}` |
| `GET /api/activity` | 최근 변경 기록 |
| `GET /api/history?slide=ID` | 페이지별 변경 전·후 기록 (되살리기용) |
| `POST /api/assets` | 이미지 올리기 `{path:"assets/x.png", name, width, height}` 또는 `{data:"data:image/png;base64,…"}`, HTML은 `{kind:"html", code, name}`. 응답의 `assetId`를 항목에 쓴다 |

```bash
A='-H content-type:application/json -H X-Agent:writer-1'
curl -s localhost:4777/api/slides
curl -s -X POST $A localhost:4777/api/slides/5/claim -d '{"note":"사례 문장 다듬기"}'
curl -s -X PATCH $A localhost:4777/api/slides/5/items/ITEM_ID -d '{"set":{"text":"새 문장"},"note":"제목 축약"}'
curl -s -X DELETE $A localhost:4777/api/slides/5/claim
```

## 슬라이드 구조

캔버스는 960×540입니다. 슬라이드는 `{id, bg, speakerNotes, items:[…]}`이고, `speakerNotes`가 발표 대본입니다.

- **text**: `{kind:"text", x,y,w,h, text, size, bold, color, align:"left|center|right", font:"sans|serif"}`
  - `size`는 16, 20, 24, 28, 32, 40, 48, 56, 64, 80 중 하나여야 합니다.
  - 부분 강조나 불릿은 `richText`를 씁니다: `[{bullet:true, runs:[{text:"…"}, {text:"강조", bold:true, color:"#b64e24"}]}]`. 문단(`\n`으로 나눈 줄)마다 하나씩이고, 모든 run의 text를 이으면 `text`와 정확히 같아야 합니다. 다르면 서식이 무시됩니다.
  - 상자 꾸미기: `fill`, `stroke`, `radius`, `pad`, `valign:"top|middle|bottom"`.
- **shape**: `{kind:"shape", shape:"rect|round|ellipse|line|arrow|taper", fill, stroke}`
- **markdown**: `{kind:"markdown", text, size}`. 표나 목록을 빠르게 넣을 때 씁니다.
- **link**: `{kind:"link", url, name}`
- **image**: `{kind:"image", assetId, x,y,w,h}`. 먼저 `POST /api/assets`로 올려 `assetId`를 받는다. `w:h`는 원본 비율에 맞춘다.
- **html**: `{kind:"html", assetId}`. 슬라이드 안에서 실행되는 인터랙티브 요소(퀴즈, 시뮬레이터). 이미지·CSS·스크립트를 한 파일에 넣는다.
- 이미지 파일은 `assets/` 폴더에 두고 출처를 `assets/SOURCES.md`와 해당 페이지 대본에 적는다. 게임 화면은 공식 스토어·보도자료 페이지의 이미지를 쓴다.

## 발표 효과 (fx)

항목과 슬라이드에 `fx`를 붙이면 발표 보기에서 동작합니다. 편집 화면 오른쪽 "효과" 패널에서도 같은 값을 고칩니다.

- 항목 `fx`: `build`(1부터, n번째 클릭에 등장), `effect`(`fade` `rise` `zoom` `left` `right` `blur` `type` `count`), `dur`(ms), `key`(앞뒤 페이지에서 같은 key면 매직 무브로 이어짐), `radius`, `shadow`, `textShadow`
  - 이미지 전용: `fit:"cover"`(꽉 채우기), `filter`(`gray` `dark` `warm` `blur`), `slowZoom:true`(발표 중 천천히 확대)
  - `count`는 글 속 숫자를 0부터 세어 올립니다. 큰 숫자 한 개짜리 글상자에 씁니다.
- 슬라이드 `fx`: `transition`(`fade` `push` `zoom` `magic`), `gradient:[색1, 색2, 각도]`, `bgAsset`(배경 이미지 assetId), `overlay`(0~0.8, 배경 위를 어둡게)
- 빌드는 한 페이지에 3~4단계 이하로. 모든 요소에 효과를 걸지 말고, 말할 순서대로 드러낼 것만 겁니다.

### 꾸미기 (디자인 엔진, 2026-12)

글꼴은 자동으로 **Pretendard**(고딕), `font:"serif"`면 **Noto Serif KR 굵게**로 나옵니다. 글자 크기에 따라 굵기·자간·줄 간격이 자동으로 맞춰지고(큰 글자일수록 굵고 촘촘하게), 한글은 단어 단위로 줄바꿈됩니다. 그래서 굵기를 일일이 정할 필요가 없습니다.

- 항목 `fx`
  - `card`: `elevated`(떠 있는 흰 카드, 그림자) `tint`(베이지) `outline`(얇은 테두리) `dark`(짙은 녹색) `accent`(주황) `glass`(어두운 배경·사진 위 반투명 유리). 회색 상자 대신 이걸 씁니다.
  - `gradientText:[색1, 색2, 각도]`: 큰 글자 한 곳에만. 예 `["#e8a15a","#b64e24",100]`
  - `weight`(300~900), `tracking`(em, 예 -0.04): 자동값을 바꿀 때만
  - `shadow`: `soft` `deep` `glow`
  - `opacity`, `rotate`(도)
  - 이미지: `frame:"browser"`(게임·웹 화면 캡처), `"phone"`(모바일 화면), `"polaroid"`(사진, `rotate`와 함께), `mask:"bottom|right|left|edge"`(가장자리를 배경으로 녹이기)
  - 도형: `gradient:[색1, 색2, 각도]`
- 슬라이드 `fx`: `grain:true`(필름 질감), `glow:[색, x%, y%]`(은은한 빛 번짐), `vignette:true`(가장자리 어둡게). 어두운 페이지에 `grain`+`glow`를 같이 쓰면 깊이가 생깁니다.


## 디자인 규칙 (2026-12 개편)

목표는 "AI가 만든 템플릿"처럼 보이지 않는 것입니다. 잡지·키노트처럼 **큰 글자 한 줄, 큰 그림 한 장, 큰 숫자 하나**로 말합니다.

### 색과 글자
- 색: 글자 `#303b34`, 강조 `#b64e24`(한 페이지에 한 곳만), 보조 `#747d6b`, 밝은 배경 `#fffefa`, 카드 `#f6efe4`/`#eef0ea`, 어두운 배경 `#22302a`(그 위 글자 `#fffefa`).
- 한 페이지 글자 수는 **40자 안팎**. 본문 문단·불릿 목록 금지(불릿은 최대 3개, 각 15자 이내). 나머지는 전부 `speakerNotes`.
- 크기는 위계가 확실하게: 핵심 문장 48~64, 큰 숫자 80, 설명 24, 출처·캡션 16(보조색). 28·32만 줄줄이 쓰지 않는다.
- 핵심 문장은 `font:"serif"`도 써 본다. 강조 단어 하나만 `richText`로 강조색.
- 여백: 바깥 여백 72px 이상. 화면의 1/3 이상은 비워 둔다.

### 레이아웃 6종 (모든 페이지는 이 중 하나)
1. **섹션 표지**: 어두운 배경 또는 `bgAsset` 이미지 + `overlay` 0.55, 왼쪽 아래 큰 번호("01", 80, 강조색) + 제목 56. `slowZoom`.
2. **한 문장**: 흰 배경 가운데 또는 왼쪽에 48~64 문장 하나. 위아래로 넓은 여백. 작은 라벨 하나는 있어도 된다.
3. **큰 숫자**: 80 굵은 숫자(`effect:"count"`) + 24 설명 한 줄 + 16 출처. 숫자 2~3개면 가로로 나란히, `build` 1·2·3.
4. **풀블리드 이미지**: 이미지 `fit:"cover"`로 960×540 전체, `overlay` 또는 아래쪽 어두운 그라디언트 도형, 왼쪽 아래 흰 글씨 32~40 한 줄(`textShadow`).
5. **이미지 + 한 줄**: 왼쪽 55~60%에 이미지(라운드 16, 그림자), 오른쪽에 제목 40 + 설명 24 한 줄.
6. **비교/흐름 인포그래픽**: 카드 2~4개(라운드 16, 카드색) 또는 화살표 흐름. 카드마다 큰 키워드 32 + 짧은 설명 20. 말하는 순서대로 `build`.

- 예전의 "왼쪽 세로 막대 + 라벨 + 제목" 머리말을 모든 페이지에 반복하지 않는다. 섹션 안 첫 페이지 정도에만 쓴다.
- 같은 레이아웃이 3페이지 넘게 연달아 나오지 않게 섞는다.

### 꽉 차게, 크게 (2차 개편에서 고칠 점)
- 내용이 왼쪽 위에 작게 몰리지 않게 한다. 캔버스 960×540을 쓴다: 차트·이미지는 화면 면적의 50~70%, 제목은 48 이상.
- 차트 페이지는 차트를 거의 전체 화면(예 x72 y120 w816 h380)으로, 위에 한 줄 결론만.
- 회색 납작 상자(`fill:#eef0ea`만 있는 글상자)는 와이어프레임처럼 보인다. `fx.card`(elevated·tint·dark·accent)를 쓰고, 카드 안 키워드는 32~40.
- 16 크기 글자는 한 페이지에 한 개(출처나 라벨)까지.
- 어두운 페이지에는 `grain`+`glow`, 사진이 있으면 `bgAsset`+`overlay`.
- 게임 화면 캡처는 `frame:"browser"`, 여러 장이면 크기를 다르게 겹쳐 배치(하나는 크게, 하나는 `polaroid`로 살짝 기울여).

### 이미지·인포그래픽을 많이
- 사례(게임, 회사, 서비스)가 나오는 페이지에는 **반드시 그림**을 넣는다: 공식 스토어·보도자료 이미지, 로고, 스크린샷. 출처는 `assets/SOURCES.md`와 대본에.
- 숫자가 나오면 글 대신 **차트·도표**로: `assets/chart-*.png`를 쓰거나, 새로 만들 땐 HTML/SVG로 그려 PNG(1600×900, Noto Sans KR)로 올린다. 축·단위·출처를 차트 안에 적는다.
- 개념(흐름, 단계, 비교)은 도형·화살표·카드로 그린 인포그래픽으로. 글만 있는 개념 페이지는 만들지 않는다.
- 상호작용이 어울리면 `assets/interactive-*.html`처럼 HTML 항목을 쓴다.

### 효과
- 페이지 전환은 기본 `fade`, 이어지는 두 페이지는 `magic` + 같은 `key`.
- 빌드는 3단계 이하, 말할 순서대로만.

### 기타
- 글이 상자를 넘치지 않게 `h`를 넉넉히(줄 높이는 글자 크기의 약 1.42배).
- 확인되지 않은 사실은 슬라이드에 단정하지 말고 대본에 `[확인 필요]`로 남긴다. 강사 경험 자리는 `[작가님 경험]`.

## 원문

강의 내용의 근거는 `source/강의자료-원문.md`입니다.
