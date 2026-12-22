# 타로친구 with next.js

나의 고민을 적고 카드를 뽑으면 AI가 앞으로의 흐름을 풀이하고, 1:1 채팅으로 이어서 물어볼 수 있는 웹입니다.
Next.js 및 인프라 과정을 공부하는 목적으로 만들었습니다. (수익화 목적 X)

## 화면과 기능

| 1. 메인                                                         | 2. 고민 쓰기                                                             | 3. 카드 고르기                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| <img src="docs/images/01-home.png" width="260" alt="메인 화면"> | <img src="docs/images/02-question.png" width="260" alt="고민 쓰기 화면"> | <img src="docs/images/03-pick.png" width="260" alt="카드 고르기 화면"> |

| 4. 결과                                                           | 5. 이어서 보기 (채팅)                                           |
| ----------------------------------------------------------------- | --------------------------------------------------------------- |
| <img src="docs/images/04-result.png" width="260" alt="결과 화면"> | <img src="docs/images/05-chat.png" width="260" alt="채팅 화면"> |

> 캡처는 AI 키 없이 찍어서 **연습용 풀이**가 보입니다. ([진짜 AI 풀이 켜기](#진짜-ai-풀이-켜기) 참고)

| 화면           | 주소           | 기능                                                                  | 파일                               |
| -------------- | -------------- | --------------------------------------------------------------------- | ---------------------------------- |
| 1. 메인        | `/`            | 78장 중 3장을 들어올 때마다 무작위로 보여 줌                          | `src/app/page.tsx`                 |
| 2. 고민 쓰기   | `/tarot`       | 운(취업·금전·재회·연애)을 고르고 고민을 300자까지 적음                | `src/app/tarot/page.tsx`           |
| 3. 카드 고르기 | `/tarot`       | 뒷면 카드 5장 중 3장을 고름. 고른 순서대로 번호가 붙음                | `src/app/tarot/page.tsx`           |
| 4. 결과        | `/r/:id`       | 자리별 카드와 풀이, 조언 카드 1장, 할 일, 링크 복사, 삭제             | `src/components/ReadingScreen.tsx` |
| 5. 이어서 보기 | `/r/:id/chat`  | 뽑은 카드를 바탕으로 AI에게 10번까지 더 물어봄. 답이 글자 단위로 나옴 | `src/components/ChatScreen.tsx`    |
| 공통           | 메인 빼고 전부 | 왼쪽 위 **← 메인으로** 버튼                                           | `src/components/HomeBanner.tsx`    |

## 기술 스택

| 기술                       | 하는 일                                        | 들어 있는 곳                                                     |
| -------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- |
| **Next.js 16**             | 화면과 서버(API)를 한 프로젝트에서 만드는 틀   | `src/app` 전체 ([아래에서 자세히](#nextjs가-들어간-곳))          |
| **React 19**               | 화면을 부품(컴포넌트)으로 나눠 그림            | `src/app/**/page.tsx`, `src/components`                          |
| **TypeScript**             | 자료형을 검사해 실수를 미리 잡음               | 모든 `.ts`, `.tsx` 파일                                          |
| **Tailwind CSS 4**         | `className="rounded-lg ..."`처럼 클래스로 꾸밈 | `src/app/globals.css`(색, 버튼 스타일), `postcss.config.mjs`     |
| **MySQL 8.4** (Docker)     | 풀이, 채팅, 하루 사용량 저장                   | `db/schema.sql`, `scripts/db-init.ts`                            |
| **mysql2**                 | Node.js에서 MySQL에 접속                       | `src/lib/db.ts`와 이를 쓰는 `readings.ts`, `chat.ts`, `usage.ts` |
| **Anthropic SDK** (Claude) | AI 풀이와 채팅 답                              | `src/lib/ai.ts`(AI를 부르는 유일한 파일), `src/lib/prompt.ts`    |
| **Node test + tsx**        | 카드 뽑기·형식 검사 테스트                     | `tests/tarot.test.ts`                                            |

### 구조도

```mermaid
flowchart LR
  subgraph Browser["브라우저 (React 화면)"]
    P1["/ 메인<br>page.tsx"]
    P2["/tarot 고민·카드 고르기<br>tarot/page.tsx"]
    P3["/r/:id 결과<br>ReadingScreen.tsx"]
    P4["/r/:id/chat 채팅<br>ChatScreen.tsx"]
  end

  subgraph Server["Next.js 서버 (src/app/api)"]
    A1["POST /api/readings<br>카드 뽑고 저장"]
    A2["GET /api/readings/:id<br>풀이 상태 확인"]
    A3["GET·POST /api/readings/:id/messages<br>채팅 (스트리밍)"]
  end

  subgraph Lib["src/lib (서버 로직)"]
    L1["draw.ts<br>78장 섞기"]
    L2["readings.ts · chat.ts · usage.ts"]
    L3["ai.ts · prompt.ts"]
    L4["db.ts (mysql2)"]
  end

  DB[("MySQL 8.4<br>Docker 컨테이너<br>tarot-mysql")]
  AI["Claude API<br>(키가 없으면 연습용 답)"]

  P2 -- 고민 + 고른 카드 --> A1
  P3 -- 2초마다 확인 --> A2
  P4 -- 질문 --> A3
  A1 --> L1 & L2
  A1 -. 응답 후 뒤에서 풀이 .-> L3
  A2 --> L2
  A3 --> L2 & L3
  L2 --> L4 --> DB
  L3 --> AI
```

### 폴더 구조

```
tarot-web/
├─ src/
│  ├─ app/                         ← Next.js App Router: 폴더 = 주소
│  │  ├─ layout.tsx                  모든 화면의 공통 틀 (글꼴, ← 메인으로 버튼)
│  │  ├─ page.tsx                    /            메인
│  │  ├─ globals.css                 Tailwind 설정, 색, 버튼 스타일
│  │  ├─ tarot/page.tsx              /tarot       고민 쓰기 → 카드 고르기
│  │  ├─ r/[id]/page.tsx             /r/:id       결과
│  │  ├─ r/[id]/chat/page.tsx        /r/:id/chat  이어서 보기
│  │  ├─ api/readings/route.ts               POST   풀이 만들기
│  │  ├─ api/readings/[id]/route.ts          GET    풀이 보기 / DELETE 지우기
│  │  ├─ api/readings/[id]/retry/route.ts    POST   실패한 풀이 다시 쓰기
│  │  ├─ api/readings/[id]/messages/route.ts GET·POST 채팅
│  │  └─ health/route.ts             /health      서버가 살아 있는지 (나중에 ALB가 확인)
│  ├─ components/                  ← React 화면 부품
│  │  ├─ CardFace.tsx                카드 앞면·뒷면 이미지
│  │  ├─ HomeBanner.tsx              ← 메인으로 버튼
│  │  ├─ ReadingScreen.tsx           결과 화면
│  │  └─ ChatScreen.tsx              채팅 화면
│  └─ lib/                         ← 서버 로직 (화면 없음)
│     ├─ cards.ts                    78장 이름과 뜻
│     ├─ spreads.ts                  운별 자리 이름, 화면 카드 수(5), 채팅 횟수(10)
│     ├─ draw.ts                     섞기와 고른 카드 검사
│     ├─ readings.ts · chat.ts       풀이·채팅 DB 저장/조회
│     ├─ usage.ts                    하루 사용량 제한
│     ├─ owner.ts                    로그인 대신 쓰는 본인 확인 쿠키
│     ├─ ai.ts · prompt.ts           Claude 호출과 프롬프트
│     ├─ safety.ts                   위험 신호 안내
│     └─ db.ts                       MySQL 연결
├─ public/cards/                   ← 카드 이미지 (주소 /cards/...로 바로 열림)
│  ├─ major-arcana/                  메이저 22장
│  ├─ minor-arcana/                  마이너 56장 (wands, cups, swords, pentacles)
│  └─ etc/card-back.jpg              카드 뒷면
├─ db/schema.sql                   ← 테이블 3개 (readings, messages, daily_usage)
├─ scripts/                        ← db-init(테이블 만들기), db-cleanup(7일 지난 기록 지우기)
├─ tests/                          ← 테스트
└─ docs/images/                    ← 이 README의 화면 캡처
```

## Next.js가 들어간 곳

Next.js는 **화면(프론트엔드)과 서버(백엔드)를 한 프로젝트에서** 만들게 해 주는 틀입니다. 이 프로젝트에서 Next.js가 맡는 일은 아래와 같습니다.

| Next.js 기능                 | 하는 일                                                          | 이 프로젝트에서                                                           |
| ---------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **App Router** (폴더 = 주소) | `src/app` 안의 폴더 이름이 그대로 주소가 됨. `[id]`는 바뀌는 값  | `app/tarot/page.tsx` → `/tarot`, `app/r/[id]/page.tsx` → `/r/123...`      |
| **layout.tsx**               | 모든 화면을 감싸는 공통 틀                                       | `app/layout.tsx`: 글꼴, 화면 폭, `HomeBanner`                             |
| **metadata**                 | 브라우저 탭 제목, 검색 노출 설정                                 | `layout.tsx`(제목), `r/[id]/page.tsx`(결과는 검색에 안 걸리게)            |
| **Route Handler** (API)      | `route.ts`에 `GET`, `POST` 함수를 쓰면 API가 됨                  | `app/api/readings/**/route.ts`, `app/health/route.ts`                     |
| **after()**                  | 응답을 먼저 보내고 남은 일을 뒤에서 처리                         | `api/readings/route.ts`: id부터 돌려주고 AI 풀이는 뒤에서 씀              |
| **cookies()**                | 서버에서 쿠키 읽기·쓰기                                          | `lib/owner.ts`: 본인 확인 키                                              |
| **force-dynamic**            | 화면을 미리 만들어 두지 않고 요청마다 새로 그림                  | `app/page.tsx`: 들어올 때마다 카드 3장을 새로 뽑으려고                    |
| **"use client"**             | 버튼 클릭처럼 브라우저에서 움직이는 화면 표시                    | `tarot/page.tsx`, `ReadingScreen.tsx`, `ChatScreen.tsx`, `HomeBanner.tsx` |
| **next/link**                | 새로고침 없이 화면 이동                                          | 메인으로, 이어서 보기, 풀이 보기 링크                                     |
| **next/navigation**          | 코드로 화면 이동, 지금 주소 알기                                 | `useRouter`(결과로 이동), `usePathname`(메인에서는 배너 숨김)             |
| **next/image**               | 이미지를 화면 크기에 맞게 줄여서 보냄 (700KB → 30KB 안팎)        | `components/CardFace.tsx`                                                 |
| **public 폴더**              | 안의 파일이 주소로 바로 열림                                     | `public/cards/...`                                                        |
| **개발 도구**                | `npm run dev`일 때 왼쪽 아래 **N** 버튼. 에러와 페이지 정보 표시 | 배포용 화면에는 안 나옴                                                   |

> `AGENTS.md`는 `npm run dev`가 자동으로 만드는 AI 도구용 안내 파일입니다.

## 처음 실행하기

준비물: [Node.js](https://nodejs.org) 22 이상, [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
npm install
```

카드 이미지는 GitHub에 올리지 않습니다(`.gitignore`). 따로 받은 카드 사진을 아래처럼 넣어야 카드가 보입니다. 파일 이름 규칙은 `src/components/CardFace.tsx`에 있습니다.

```
public/cards/major-arcana/00-fool.jpg ... 21-world.jpg
public/cards/minor-arcana/{wands,cups,swords,pentacles}/{suit}-ace.jpg, -02 ~ -10, -page, -knight, -queen, -king.jpg
public/cards/etc/card-back.jpg
```

`.env.example`을 복사해 `.env`를 만들고 `DB_PASSWORD`에 비밀번호를 적습니다.

```bash
copy .env.example .env     # Windows
cp .env.example .env       # Mac, Linux
```

Docker Desktop을 켜고 MySQL 8.4를 띄웁니다. `비밀번호`는 `.env`의 `DB_PASSWORD`와 같게 씁니다. 처음 한 번만 하면 되고, 이후에는 Docker Desktop을 켜면 자동으로 켜집니다.

```bash
docker run -d --name tarot-mysql --restart unless-stopped -e MYSQL_ROOT_PASSWORD=비밀번호 -p 127.0.0.1:3306:3306 -v tarot-mysql-data:/var/lib/mysql mysql:8.4
```

DB와 테이블을 만들고 실행합니다.

```bash
npm run db:init
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

> `.env`의 `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`는 내 노트북의 Docker MySQL 8.4에 접속하려고 켠 설정입니다. 4단계(RDS)에서는 지우고 SSL로 접속합니다.

## 진짜 AI 풀이 켜기

`.env`의 `ANTHROPIC_API_KEY`가 비어 있으면 **연습용 풀이**가 나옵니다. 채팅도 `[연습용 답]`으로 시작하는 정해진 문장만 나오고 질문 내용은 읽지 않습니다. 요금이 들지 않으니 화면을 만들 때는 이대로 두세요.

진짜 풀이를 보려면 [Claude Console](https://platform.claude.com)에서 API 키를 만들어 넣고 서버를 다시 켭니다. API는 쓴 만큼 요금이 나오므로 Console에서 월 한도부터 정하세요. 키는 `.env`에만 두고 GitHub에 올리지 않습니다.

## 자주 쓰는 명령

| 명령                       | 하는 일                      |
| -------------------------- | ---------------------------- |
| `npm run dev`              | 개발용으로 실행              |
| `npm test`                 | 카드 뽑기와 형식 검사 테스트 |
| `npm run build`            | 배포용으로 빌드              |
| `npm run db:cleanup`       | 7일 지난 풀이와 대화 삭제    |
| `docker start tarot-mysql` | MySQL이 꺼져 있을 때 켜기    |

## 어디를 고치면 되나

| 바꾸고 싶은 것                                                       | 파일                                                                                   |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 카드 뜻                                                              | `src/lib/cards.ts`                                                                     |
| 운별 자리 이름(지금 3자리), 화면에 놓는 카드 수(지금 5장), 채팅 횟수 | `src/lib/spreads.ts`                                                                   |
| 리딩 말투와 규칙                                                     | `src/lib/prompt.ts`                                                                    |
| AI 회사나 모델                                                       | `src/lib/ai.ts`, `.env`의 `AI_MODEL`                                                   |
| 위험 신호 안내                                                       | `src/lib/safety.ts`                                                                    |
| 카드 그림                                                            | `public/cards/` (GitHub에는 안 올라감. 파일 이름 규칙은 `src/components/CardFace.tsx`) |
| 카드 뒷면                                                            | `public/cards/etc/card-back.jpg`                                                       |
| ← 메인으로 버튼                                                      | `src/components/HomeBanner.tsx`                                                        |
| 화면                                                                 | `src/app`, `src/components`                                                            |
| 색과 버튼 모양                                                       | `src/app/globals.css`                                                                  |
| DB 테이블                                                            | `db/schema.sql`                                                                        |

## 요청이 흐르는 순서

1. `/tarot`에서 운, 고민, 고른 카드(화면의 5장 중 3장)를 `POST /api/readings`로 보냅니다.
2. 서버가 78장을 섞고(`draw.ts`), 고른 자리에 놓인 카드 3장과 조언 카드 1장을 저장한 뒤 바로 id를 돌려줍니다.
3. 풀이는 응답을 보낸 뒤에 뒤에서 씁니다(`generateReading`). 결과 화면은 2초마다 상태를 확인합니다.
4. `/r/:id/chat`의 답은 글자가 나오는 대로 보여 줍니다(스트리밍).

## 개인정보

- 고민과 대화는 7일 뒤부터 보이지 않고, `npm run db:cleanup`을 실행할 때 DB에서 지워집니다. 공개하기 전에 하루 한 번 자동으로 실행되게 만들어야 합니다.
- 공유 링크에는 카드와 풀이만 보입니다. 고민과 채팅은 풀이를 본 브라우저에서만 열립니다.
- `.env`에 키를 넣으면 고민과 대화가 외부 AI로 전달됩니다. 공개할 때 개인정보 처리방침에 적어야 합니다.

## 다음 단계

- [x] 1단계: 내 노트북에서 실행 (MySQL은 Docker로)
- [x] 화면 다듬기: 카드 5장 중 3장 고르기, 카드 이미지, 메인으로 버튼
- [ ] 1단계 마무리: 운마다 고민 5개씩 넣어 프롬프트 점검
- [ ] 2단계: Docker
- [ ] 3단계: EC2 자동 배포와 HTTPS (본인 확인 쿠키 때문에 HTTPS가 꼭 필요합니다)
- [ ] 4단계: RDS 분리
- [ ] 5단계: S3와 CloudFront로 카드 그림 전달
- [ ] 6단계: SQS로 풀이 작업 분리
- [ ] 7단계: 서버 두 대와 부하 테스트
- [ ] 8단계: Terraform
