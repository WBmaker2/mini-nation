# 마이크로 국가 헌법 놀이터 (Mini Nation)

> 정답 헌법은 없어요. 같은 시민, 다른 헌법을 비교해요.

6명의 가상 시민이 사는 작은 나라의 **헌법 5조**를 카드로 만들고, 30일(6개 에피소드) 동안 사건을 겪으며 시민의 삶이 어떻게 달라지는지 비교하는 정적 웹 앱(PWA)입니다. 서버·계정·AI·외부 요청 없이 브라우저에서만 동작합니다.

- 설계 문서: [`docs/design/mini-nation.md`](docs/design/mini-nation.md)
- 구현 계획: [`docs/plans/mini-nation-implementation-plan.md`](docs/plans/mini-nation-implementation-plan.md)
- 업데이트 내역: [`docs/UPDATELOG.md`](docs/UPDATELOG.md)

## 주요 기능

- **홈**: 시드·나라 이름·한 줄 서문(로컬 전용), 시드별 시민 6명 미리보기, 이어서 하기, 지난 나라 최대 5개, 수업 가이드, 조항 카드 인쇄
- **헌법 5조 빌더**: 기본 카드(권리 8·의사결정 3·책임 5)와 확장 팩(디지털 권리 2·동물·자연 권리 1·미래 세대 권리 1·시민 투표+대표자 위임 1) 중에서 권리 2장, 의사결정 1장, 책임 1장을 고르고 예산 12칸을 나눕니다. 모든 카드에 기대와 부담을 표시하고, 선택 즉시 `우리 헌법 5조` 요약과 헌법 코드를 만듭니다.
- **시나리오 팩 8종**: 기본(작은 나라의 30일), 재난 이후 재건, 새 기술이 온 마을, 인구가 두 배로, 디지털 시민권, 물과 기후, 돌봄 경제, 마을 재개발. 같은 규칙 엔진·같은 계수표를 쓰고 시나리오마다 사건 18개(에피소드별 3개), 모두 144개 사건이 있습니다.
- **30일 시뮬레이션**: 에피소드별 사건 풀 3개 중 시드·시나리오로 하나를 고르고, 공개 계수표(`src/data/balance.ts`)로 시민 필요·4지표·과정 만족을 계산합니다. 에피소드마다 사건, 헌법 작동 설명, 시민 반응, 지표·필요 변화, '왜 이렇게 됐나요?' 계산 근거를 보여 줍니다.
- **30일 결과**: 4지표와 해석, SVG 라인 차트·표, 장면 3개, 에피소드별 모둠 메모, 시민 6명 소회, 잘 작동한 점 2·긴장 2, 성찰 질문 3개(로컬 저장), A4 요약 인쇄, 코드 복사, 비교·재실행
- **에피소드 성찰 메모**: 에피소드마다 ‘가장 만족한 시민 / 가장 불편한 시민 / 한 줄 메모’를 적어 결과 화면과 인쇄 요약에 모아 봄
- **계산 근거**: ‘왜 이렇게 됐나요?’에 필요별 기여도 분해(사건 압력·예산·권리·의무·의사결정) 표 추가
- **헌법 비교**: 같은 시드·시나리오의 다른 헌법과 지표·조항·시민 필요·장면을 표로 비교합니다. 세 번째 헌법 코드를 넣으면 **3개 헌법 비교 보드**(지표 4행·조항 5행 표 + 세 헌법 모두에서 평균이 낮은 ‘공통 빈틈’ 필요)가 나타납니다. 시드나 시나리오가 다르면 경고를 띄우고 지표·조항만 비교하며, 같은 시드·시나리오로 내 헌법을 다시 실행할 수 있습니다.
- **모둠 회의 기록 카드**: “왜 이 조항을 골랐나” 이유 5개, 시작 전 예상, 모둠 역할·발표 메모를 적어 A4 1장으로 인쇄합니다(로컬 저장, 공유 코드 미포함).
- **교사용 조항 편집**: 카드 21장의 제목·설명·기대·부담 문구를 JSON 템플릿으로 내려받아 고치고, 같은 검증 규칙(길이·카드 누락·금칙어)으로 검사한 뒤 로컬에 적용합니다. 효과 계수는 바뀌지 않습니다.
- **인쇄**: 결과 A4 요약(2장 이내, 흑백 대응), 조항 카드 21장(2열×4행, 페이지당 8장, 3페이지), 모둠 회의 기록 카드(1장)
- **수업 가이드 모달**: 40분 흐름, 토론 질문 6개, 모둠 역할 카드 4개, 교사 메모
- **설정**: 언어(한국어/English), 글자 크기 3단계, 테마(시스템/밝게/어둡게), 모션 줄이기, 교사용 도구 링크, 데이터 전체 삭제(2차 확인)
- **PWA/오프라인**: 빌드 산출물 전체를 서비스 워커로 미리 캐시, 새 버전이 준비되면 하단 배너로 새로고침 안내, 프로덕션 빌드에 엄격한 CSP 적용
- **접근성**: 건너뛰기 링크, 실제 `fieldset`/`legend`·`label`·`table`/`caption`/`th scope`, 포커스 이동·가둠, 48px 이상 터치 영역, 320px·200% 확대 대응, `prefers-reduced-motion` 존중

## 실행 방법

```bash
npm install
npm run dev          # 개발 서버
npm run validate:content
npm run report:balance  # 계수표 15,840개 조합 균형 회귀 리포트 검사
npm run test         # Vitest 단위 테스트 (10개 파일 74개)
npm run build        # 타입 검사 + 프로덕션 빌드 (dist/)
npm run preview      # 빌드 결과 미리보기
npm run check        # 콘텐츠 검증 + 밸런스 리포트 + 단위 테스트 + 빌드
npm run test:e2e     # Playwright E2E 명세 (별도 브라우저 설치 필요)
```

- 요구 환경: Node.js 20.19+ (개발은 Node 24에서 확인)
- `npm run test:e2e`는 `npx playwright install chromium`으로 브라우저를 설치한 뒤 실행합니다. `main` 푸시 시 GitHub Actions(`.github/workflows/e2e.yml`)에서 Playwright E2E 13개 명세(새 수업 도구·영어 모드·axe 접근성 검사 포함)가 실제 Chromium으로 실행되며, 로컬 화면 QA는 저장소 규칙에 따라 ego lite 브라우저로 진행했습니다.
- `npm run report:balance`는 15,840개 조합의 지표 분포를 `docs/balance-report.md`와 비교해 계수표 변경을 감지합니다. 계수를 바꾼 뒤에는 `npm run report:balance -- --write`로 리포트를 갱신합니다.

## 헌법 코드

```
기본: #n=1.<seed>.<rightA>.<rightB>.<decision>.<living>-<educationCulture>-<safetyEnvironment>.<duty>
예:   #n=1.4821.expression.education.majority.4-6-2.neighbor
시나리오 팩: #n=2.<seed>...<duty>.<scenario>
예:   #n=2.4821.future.connection.delegation.4-4-4.tax.rebuild
```

- 버전 1(기본 시나리오)과 버전 2(시나리오 팩, 끝에 `rebuild`·`newtech`·`growth`), 시드 0~999999, 권리 2개(서로 다름), 의사결정·의무 허용 목록, 예산 각 0~12 정수·합 12, 120자 이내만 허용합니다. 기본 시나리오의 버전 1 코드는 이전 버전과 똑같은 시민·사건·결과를 냅니다.
- 코드에는 **조항 카드 ID·예산·시드만** 들어가며 나라 이름·서문·성찰 답은 들어가지 않습니다.
- `#n=...` 링크를 열면 같은 시드·헌법으로 새 나라가 시작됩니다. 잘못된 코드는 상태를 만들지 않고 홈에서 안내합니다.

## 폴더 구조

```
├── index.html
├── public/ (favicon, PWA 아이콘)
├── scripts/validate-content.mjs
├── src/
│   ├── main.ts
│   ├── i18n/ (index.ts, en.json — 영어 UI 번역 사전)
│   ├── app/ (store, router, dialog, toast, clipboard, dom)
│   ├── domain/ (types, rng, citizens, constitution, simulator, ending, compare, content-check, card-pack)
│   ├── data/ (cards, citizens, events, scenario-events, scenarios, balance, guide, labels)
│   ├── ui/ (home, builder, episode-view, result-view, compare-view, cards-view, settings, meeting-card, teacher, class-mode, worksheet, class-charter, lesson-kit, shell, guide, charts, print-summary)
│   ├── storage/local.ts
│   └── styles/ (main.css, print.css)
├── tests/unit/ (10개 파일, 74개 테스트)
├── tests/e2e/mini-nation.spec.ts (13개 명세)
└── docs/ (design, plans, UPDATELOG.md)
```

## 저장소 키 (모두 localStorage)

| 키 | 내용 |
| --- | --- |
| `mini-nation:v1:state` | 진행 중·완료 `NationState` (로컬 이름·서문·성찰 포함) |
| `mini-nation:v1:runs` | 완료 요약 최신 5개 |
| `mini-nation:v1:settings` | 글자 크기·테마·모션 줄이기 |
| `mini-nation:v1:draft` | 빌더 작성 중 초안(시나리오·조항 팩 포함, 새로고침 보존용) |
| `mini-nation:v1:meeting` | 모둠 회의 기록 카드 메모(모둠 이름·이유 5개·역할 메모) |
| `mini-nation:v1:custom-cards` | 교사용 조항 편집 JSON(적용 중인 문구) |
| `mini-nation:v1:class-charter` | 우리 반 헌법 활동지 입력 |
| `mini-nation:v1:lesson` | 수업 진행 모드(타이머·완료 단계·역할 이름) |

localStorage를 쓸 수 없는 환경에서는 메모리 저장으로 대체합니다. 외부 전송은 없습니다.

## 시뮬레이션 투명성

모든 계수는 `src/data/balance.ts` 한 파일에 있습니다. 사건의 부정 압력은 예산이 클수록 완화되고(계수 `1.3 − 0.7 × budgetFit`), 긍정 효과는 예산이 클수록 커집니다(`0.5 + 1.0 × budgetFit`). 지표는 시민 필요 가중 평균에 권리·의사결정·의무·예산·과정 보정을 더해 계산합니다. 단일 합산 점수·등수·승패는 만들지 않습니다.

## 배포

- 운영 주소: https://wbmaker2.github.io/mini-nation/
- `main` 브랜치에 푸시하면 `.github/workflows/deploy.yml`이 콘텐츠 검증·테스트·빌드를 거쳐 GitHub Pages로 자동 배포하고, `.github/workflows/e2e.yml`이 Playwright E2E를 실행합니다.

`npm run check` 통과 후 `dist/`를 GitHub Pages 등 HTTPS 정적 호스팅에 올리면 됩니다. 저장소 이름 하위 경로 배포를 위해 Vite `base`는 `./`이며, 프로덕션 `index.html`에는 다음 CSP가 자동 주입됩니다.

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'
```

## 구현 범위 메모

- 설계 문서의 **Phase 1~4**와 개선 단계(`docs/plans/mini-nation-improvement-plan.md`)를 구현했습니다. 시나리오는 8종, 사건은 144개입니다.
- 추가 시민 팩은 기본 6명 고정 원칙과 사건·문장·테스트 전제를 유지하기 위해 넣지 않았고, 효과 계수 편집은 허용하지 않습니다(문구만 편집).
- 영어 UI는 설정의 언어를 English로 바꾸면 적용됩니다. 영어 사전은 동적 import로 지연 로딩해 한국어 사용자의 초기 전송량을 낮췄습니다(초기 JS+CSS 약 106KB gzip). 화면과 콘텐츠를 자동 초벌 번역한 문구가 포함되어 있어 일부 표현이 자연스럽지 않을 수 있으며, 원문은 `src/i18n/en.json`과 `scripts/i18n-overrides.json`에서 다듬을 수 있습니다.
- 교사용 조항 편집은 카드의 **문구만** 바꾸며, 시뮬레이션 효과 계수(`balance.ts`)는 바꾸지 않습니다.
- 권리 `environment`와 책임 `environment`는 설계 문서의 ID가 같으므로, 카드 조회는 종류(`kind`)를 함께 키로 써서 충돌을 피합니다.
- 면책: 가상의 나라·시민을 다루는 시민교육 시뮬레이션 · 현실 정치·국가를 평가하지 않습니다.
