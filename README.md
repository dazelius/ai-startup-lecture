# AI 시대, 무엇을 만들 것인가?

20년 차 게임 개발자가 이야기하는 기회, 아이디어 그리고 제품

본문 155장과 부록 130장으로 구성된 4시간 강의입니다. 실시간 투표와 Q&A를 사용하려면 `npm run live`로 서버를 실행하고 [강의 편집기](http://127.0.0.1:4788/)를 여세요. 기존 실행 경로와 호환되도록 저장 파일명은 유지했습니다.

- `deck/AI시대-선택받는-창업아이디어.html`: 메모장에서 바로 열리는 문서 (`#document`)
- `deck/AI시대-선택받는-창업아이디어.memo.json`: 메모장 백업 파일 (`파일 저장 → 백업 불러오기`)
- `source/강의자료-원문.md`: Claude 문서 "강의 자료 보관함: AI 시대 선택받는 창업 아이디어"의 사본
- `tools/build_deck.py`: 슬라이드 JSON 생성 스크립트
- `tools/make_html.py`: 메모장 HTML에 문서를 넣어 단독 HTML을 만듭니다
- `tools/render_slides.js`: 페이지별 미리보기 렌더링 (puppeteer-core)

대본에 `[작가님 경험]`은 경험을 넣을 자리, `[확인 필요]`는 출처를 더 확인해야 하는 사례입니다.

## 실시간 공동 편집

```
npm run live          # 또는 node live/server.mjs
```

`http://localhost:4777`을 브라우저로 열면 용사메모장 편집 화면이 뜨고, 오른쪽 아래 패널에 누가 어느 페이지를 고치는지 보입니다. 에이전트는 같은 서버의 `/api`로 페이지를 잠그고 고칩니다. 규칙과 API는 [AGENTS.md](AGENTS.md)에 있습니다. 브라우저에서 직접 고친 내용도 서버로 바로 저장됩니다.

변경은 `deck/*.memo.json`과 `deck/*.html`에 바로 저장되니, 원하는 시점에 커밋하면 됩니다.

## 수정 흐름 (서버 없이)

`tools/build_deck.py`를 고친 뒤 아래 순서로 다시 만듭니다. 문서 ID는 고정되어 있어 메모장 보관함 링크가 유지됩니다.

```
python3 tools/build_deck.py deck/AI시대-선택받는-창업아이디어.memo.json
python3 tools/make_html.py tools/슬라이드-메모장.html deck/AI시대-선택받는-창업아이디어.memo.json deck/AI시대-선택받는-창업아이디어.html
```

생성된 HTML은 브라우저 자동 저장본보다 파일이 더 새로우면 파일 내용을 보여줍니다. 열어 둔 창에서 새로고침하면 최신 버전이 보입니다.
