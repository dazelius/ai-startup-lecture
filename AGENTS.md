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

## 디자인 규칙

- 색: 글자 `#303b34`, 강조 `#b64e24`, 보조 `#747d6b`, 배경 `#fffefa`, 카드 `#f6efe4`/`#eef0ea`, 섹션 표지 배경 `#22302a`.
- 페이지 상단: 왼쪽 세로 막대(`#b64e24`, x72 y58 6×92) + 작은 라벨(16, 굵게, 강조색) + 제목(32, 굵게).
- 본문은 20~24, 한 페이지에 핵심 한 가지. 자세한 수치와 출처는 `speakerNotes`로 보냅니다.
- 글이 상자를 넘치지 않게 `h`를 넉넉히 잡습니다(줄 높이는 글자 크기의 약 1.42배).
- 확인되지 않은 사실은 슬라이드에 단정하지 말고 대본에 `[확인 필요]`로 남깁니다. 강사 경험이 들어갈 자리는 `[작가님 경험]`으로 표시합니다.

## 원문

강의 내용의 근거는 `source/강의자료-원문.md`입니다.
