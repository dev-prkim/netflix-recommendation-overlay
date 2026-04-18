# CLAUDE.md

## ABSOLUTE RULES

- **NEVER commit secret files.** `.env`, `*.key`, `credentials.json`, `*.pem`, `*secret*`, `*password*` 등 민감 정보가 담긴 파일은 어떠한 경우에도 커밋하지 않는다.
- **main 브랜치에 직접 push 금지.** 모든 변경은 반드시 별도 브랜치에서 PR을 통해 머지한다.
- **PR 전 테스트 필수.** `gh pr create` 전에 반드시 아래 두 명령을 순서대로 실행하고, 모두 통과한 경우에만 PR을 생성한다. 하나라도 실패하면 PR을 생성하지 않는다.
  1. `npm test` — 유닛 테스트 (mock 기반, 커버리지 80% 이상)
  2. `npm run test:integration` — TMDB API Key 실제 통신 검증
- **PR 필수.** push 후에는 반드시 `gh pr create`로 PR을 생성한다.

## Project

Netflix hover 시 TMDB 평점/정보를 오버레이로 표시하는 **크롬 확장프로그램**.

## Tech Stack

- TypeScript + Vite (번들링)
- Chrome Extension Manifest V3
- TMDB API (API key는 `.env`의 `VITE_TMDB_API_KEY`)
- `vite-plugin-web-extension`

## Commands

```bash
# 의존성 설치
npm install

# 개발 모드 (파일 변경 감지 + 자동 빌드)
npm run dev

# 프로덕션 빌드 → dist/ 폴더 생성
npm run build

# 유닛 테스트 (mock 기반, PR 전 필수)
npm test

# 커버리지 리포트 (기준: 80%)
npm run test:coverage

# 통합 테스트 — 실제 TMDB API key 유효성 검증 (PR 전 필수)
npm run test:integration

# 유닛 + 통합 테스트 한 번에
npm run test:all
```

## 크롬에 로드하는 법

1. `npm run build` 실행
2. Chrome → `chrome://extensions` → 개발자 모드 ON
3. "압축해제된 확장 프로그램을 로드합니다" → `dist/` 폴더 선택

## Architecture

```
src/
├── background.ts     # Service Worker — TMDB API 호출 (CORS 우회), 설정 저장
├── content.ts        # Netflix DOM MutationObserver + hover 이벤트 감지
├── overlay.ts        # 오버레이 렌더링 + 강조 이펙트 로직
├── overlay.css       # 오버레이 스타일 (Netflix 스타일 다크 테마)
├── selectors.ts      # Netflix DOM 셀렉터 버전 관리
├── types.ts          # 공유 타입 + DEFAULT_SETTINGS
├── vite-env.d.ts     # import.meta.env 타입 선언
└── popup/
    ├── popup.html    # 설정 UI
    └── popup.ts      # 설정 로드/저장 로직 (parseFormValues, applySettingsToForm export)
```

**흐름:** Netflix hover (400ms debounce) → content.ts가 타이틀 추출 → background.ts에 메시지 → TMDB API 검색+상세조회 → overlay.ts 렌더링

**강조 조건:** 평점 ≥ minRating AND 투표수 ≥ minVoteCount → 골드 테두리 + 글로우 + "★ 추천" 배지

**설정:** `chrome.storage.sync`에 저장 — 기기 간 동기화됨

## Netflix DOM 셀렉터 버전 관리

셀렉터는 [selectors.ts](src/selectors.ts)에서 버전별로 관리한다.

Netflix 업데이트로 오버레이가 동작하지 않으면:
1. `CURRENT_VERSION`을 새 버전 문자열로 올린다 (e.g. `"2025-06"`)
2. `CURRENT_CONFIG.cardSelectors` / `titleSelectors`를 실제 DOM에 맞게 수정한다
3. `SELECTOR_HISTORY`에 이전 버전을 기록한다

콘솔 경고 `[Netflix TMDB] 셀렉터 버전 X이 카드를 찾지 못했습니다`가 뜨면 셀렉터 업데이트 신호.

## Tests

- 프레임워크: Vitest + jsdom
- 커버리지 기준: 라인/함수/브랜치/구문 모두 **80% 이상**
- 테스트 파일: `tests/` 디렉토리

```
tests/
├── setup.ts                        # chrome API 전역 mock
├── overlay.test.ts                 # 렌더링, 헬퍼 함수
├── background.test.ts              # TMDB fetch, storage
├── content.test.ts                 # DOM 감지, hover 이벤트
├── selectors.test.ts               # 버전 관리, 타이틀 추출
├── popup.test.ts                   # 설정 파싱, 폼 반영
└── integration/
    └── tmdb-api.test.ts            # 실제 TMDB API key 유효성 + 엔드포인트 검증
```

**유닛 테스트** (`npm test`): jsdom + chrome mock, 네트워크 없음, 빠름
**통합 테스트** (`npm run test:integration`): 실제 TMDB API 호출, `.env`의 키 사용, 느림 (3~5초)

## Configuration

- TMDB API key: `.env` 파일의 `VITE_TMDB_API_KEY` (절대 커밋 금지)
- 기본 강조 기준: 평점 7.0 이상 + 투표수 1,000 이상 (팝업에서 커스텀 가능)
