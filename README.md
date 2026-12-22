# 타로친구 · 인프라/클라우드 포트폴리오

작은 웹 서비스 하나를 **내 노트북 → Docker → AWS(EC2, RDS, S3, CloudFront, SQS) → Terraform** 순서로 키워 가며 인프라와 클라우드를 공부하는 개인 프로젝트입니다. (수익화 목적 X)

올리는 서비스는 고민을 적고 카드를 뽑으면 AI가 풀이해 주는 타로 웹입니다. 앱은 인프라를 실험하기 위한 짐 역할이라 일부러 작고 단순하게 만들었습니다.

## 인프라 로드맵

| 단계 | 하는 일 | 쓰는 기술 | 보여 주려는 것 | 상태 |
|---|---|---|---|---|
| 1 | 내 노트북에서 실행 | Docker(MySQL 8.4) | 앱과 DB를 나누고 설정은 `.env`로 주입 | ✅ |
| 2 | 앱 컨테이너화 | Docker, Docker Compose | 어디서나 같은 이미지로 실행 | ⬜ |
| 3 | 자동 배포와 HTTPS | EC2, ALB, GitHub Actions, ACM | 푸시하면 배포, `/health` 헬스체크, HTTPS | ⬜ |
| 4 | DB 분리 | RDS for MySQL | 관리형 DB, 프라이빗 서브넷, SSL 접속 | ⬜ |
| 5 | 정적 파일 전달 | S3, CloudFront | 카드 이미지를 서버가 아닌 CDN에서 전달 | ⬜ |
| 6 | 비동기 작업 분리 | SQS, 워커 | 느린 AI 풀이를 큐로 떼어 내 웹 서버 응답을 빠르게 | ⬜ |
| 7 | 확장과 부하 테스트 | EC2 2대 + ALB, 부하 테스트 도구 | 서버를 늘려도 동작하는지, 몇 명까지 버티는지 측정 | ⬜ |
| 8 | 코드로 인프라 관리 | Terraform | 위 구성을 전부 코드로 만들고 지우기 | ⬜ |

- [ ] 1단계 마무리: 운마다 고민 5개씩 넣어 프롬프트 점검

## 아키텍처

### 지금 (1단계)

```mermaid
flowchart LR
  U["브라우저"] --> APP["웹 앱 (Node.js)<br>npm run dev · :3000"]
  APP --> DB[("MySQL 8.4<br>Docker 컨테이너")]
  APP --> AI["Claude API<br>(키가 없으면 연습용 답)"]
  APP --> IMG["카드 이미지<br>public/cards"]
```

### 목표 (3~8단계)

```mermaid
flowchart LR
  U["사용자"] --> CF["CloudFront"]
  CF -- "/cards/*" --> S3[("S3<br>카드 이미지")]
  CF -- 나머지 --> ALB["ALB<br>HTTPS · /health"]
  ALB --> EC2a["EC2 #1<br>앱 컨테이너"]
  ALB --> EC2b["EC2 #2<br>앱 컨테이너"]
  EC2a & EC2b --> RDS[("RDS MySQL<br>프라이빗 서브넷")]
  EC2a & EC2b -- 풀이 요청 --> SQS["SQS"]
  SQS --> W["워커"]
  W --> AI["Claude API"]
  W --> RDS
  TF["Terraform"] -. 전부 코드로 관리 .-> CF & ALB & RDS & SQS
```

### 인프라와 맞닿는 지점

앱은 처음부터 인프라 단계로 넘어가기 쉽게 만들었습니다.

| 앱에서 | 지금 | 인프라 단계에서 |
|---|---|---|
| 서버 상태를 들고 있지 않음 (본인 확인은 쿠키, 데이터는 전부 DB) | 서버 1대 | **7단계** 서버를 늘려도 그대로 동작 |
| 설정은 모두 환경 변수 (`.env.example`) | `.env` 파일 | **2~4단계** 컨테이너 환경 변수, RDS 주소로 교체 |
| `/health` 주소 | 있음 | **3단계** ALB 헬스체크 |
| 본인 확인 쿠키는 배포 환경에서 HTTPS 전용 | 개발 중에는 HTTP | **3단계** ACM 인증서로 HTTPS |
| DB 접속 시 공개키 요청 허용 (`DB_ALLOW_PUBLIC_KEY_RETRIEVAL`) | 노트북 Docker용 | **4단계** 지우고 SSL로 RDS 접속 |
| 카드 이미지 (`public/cards`) | 앱 서버가 전달 | **5단계** S3 + CloudFront |
| AI 풀이를 응답 뒤에 처리 (`generateReading`) | 같은 서버 안에서 처리 | **6단계** SQS + 워커로 분리 |
| 하루 사용량 제한 (`daily_usage` 테이블) | 있음 | **7단계** 부하 테스트 중 AI 요금 보호 |
| 7일 지난 기록 삭제 (`npm run db:cleanup`) | 손으로 실행 | 하루 한 번 자동 실행 (cron, EventBridge 등) |

## 애플리케이션

| 1. 메인 | 2. 고민 쓰기 | 3. 카드 고르기 | 4. 결과 | 5. 이어서 보기 |
|---|---|---|---|---|
| <img src="docs/images/01-home.png" width="150" alt="메인 화면"> | <img src="docs/images/02-question.png" width="150" alt="고민 쓰기 화면"> | <img src="docs/images/03-pick.png" width="150" alt="카드 고르기 화면"> | <img src="docs/images/04-result.png" width="150" alt="결과 화면"> | <img src="docs/images/05-chat.png" width="150" alt="채팅 화면"> |

운(취업·금전·재회·연애)과 고민을 적고, 뒷면 카드 5장 중 3장을 고르면 AI가 풀이합니다. 결과를 본 뒤 같은 카드로 10번까지 더 물어볼 수 있습니다. 캡처는 AI 키 없이 찍어서 연습용 풀이가 보입니다.

### 기술 스택

| 구분 | 기술 | 위치 |
|---|---|---|
| 웹 앱 | Next.js 16 (React 19, TypeScript, Tailwind CSS 4) | `src/app`, `src/components` |
| 서버 로직 | 순수 TypeScript (프레임워크와 무관) | `src/lib` |
| DB | MySQL 8.4, mysql2 | `db/schema.sql`, `src/lib/db.ts` |
| AI | Claude API (Anthropic SDK) | `src/lib/ai.ts` (AI를 부르는 유일한 파일) |
| 테스트 | Node test + tsx | `tests/` |

Next.js는 화면과 API 주소를 맡는 바깥 층으로만 씁니다. 카드 뽑기, DB, AI 같은 핵심 로직은 `src/lib`에 있어서 프레임워크를 바꿔도 그대로 쓸 수 있습니다. Next.js를 쓰는 곳은 아래와 같습니다.

| 쓰는 곳 | Next.js 기능 |
|---|---|
| `src/app/**/page.tsx`, `layout.tsx` | 폴더 = 주소 규칙, 공통 틀 |
| `src/app/api/**/route.ts`, `src/app/health/route.ts` | API 주소 (Route Handler) |
| `src/app/api/readings/route.ts` | `after()`: 응답을 보낸 뒤 풀이 처리 (6단계에서 SQS로 교체) |
| `src/lib/owner.ts` | `cookies()`: 본인 확인 쿠키 |
| `src/components/*` | `next/link`, `next/navigation`, `next/image` |

### 요청 흐름

1. `/tarot`에서 운, 고민, 고른 카드를 `POST /api/readings`로 보냅니다.
2. 서버가 78장을 섞고(`draw.ts`) 카드 3장과 조언 카드 1장을 DB에 저장한 뒤 바로 id를 돌려줍니다.
3. AI 풀이는 응답을 보낸 뒤에 처리합니다(`generateReading`). 결과 화면은 2초마다 상태를 확인합니다.
4. `/r/:id/chat`의 답은 글자가 나오는 대로 보여 줍니다(스트리밍).

### 폴더 구조

```
tarot-web/
├─ src/
│  ├─ app/                 화면과 API 주소 (Next.js)
│  │  ├─ api/readings/       풀이 만들기·보기·지우기·다시 쓰기, 채팅
│  │  └─ health/             헬스체크
│  ├─ components/          화면 부품 (카드, 결과, 채팅, 메인으로 버튼)
│  └─ lib/                 서버 로직: 카드, 섞기, DB, AI, 사용량 제한, 안전장치
├─ db/schema.sql           테이블 3개 (readings, messages, daily_usage)
├─ scripts/                db-init(테이블 만들기), db-cleanup(만료 기록 삭제)
├─ public/cards/           카드 이미지 (GitHub에는 안 올림)
├─ tests/                  테스트
└─ docs/images/            README 캡처
```

## 로컬에서 실행하기

준비물: [Node.js](https://nodejs.org) 22 이상, [Docker Desktop](https://www.docker.com/products/docker-desktop/)

```bash
npm install
copy .env.example .env     # Windows (Mac, Linux는 cp)
```

`.env`의 `DB_PASSWORD`에 비밀번호를 적고, 같은 비밀번호로 MySQL을 띄웁니다. 처음 한 번만 하면 되고, 이후에는 Docker Desktop을 켜면 같이 켜집니다.

```bash
docker run -d --name tarot-mysql --restart unless-stopped -e MYSQL_ROOT_PASSWORD=비밀번호 -p 127.0.0.1:3306:3306 -v tarot-mysql-data:/var/lib/mysql mysql:8.4
npm run db:init
npm run dev
```

http://localhost:3000 을 엽니다.

**카드 이미지:** GitHub에 올리지 않으므로(`.gitignore`) 따로 받은 사진을 아래처럼 넣어야 카드가 보입니다. 파일 이름 규칙은 `src/components/CardFace.tsx`에 있습니다.

```
public/cards/major-arcana/00-fool.jpg ... 21-world.jpg
public/cards/minor-arcana/{wands,cups,swords,pentacles}/{suit}-ace.jpg, -02 ~ -10, -page, -knight, -queen, -king.jpg
public/cards/etc/card-back.jpg
```

**AI 풀이:** `.env`의 `ANTHROPIC_API_KEY`가 비어 있으면 요금이 들지 않는 **연습용 풀이**가 나옵니다. 채팅도 질문을 읽지 않고 정해진 문장만 답합니다. 진짜 풀이를 보려면 [Claude Console](https://platform.claude.com)에서 월 한도를 정한 뒤 API 키를 만들어 넣고 서버를 다시 켭니다. 키는 `.env`에만 둡니다.

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 개발용으로 실행 |
| `npm run build` / `npm start` | 배포용으로 빌드 / 실행 |
| `npm test` | 카드 뽑기와 형식 검사 테스트 |
| `npm run db:cleanup` | 7일 지난 풀이와 대화 삭제 |
| `docker start tarot-mysql` | MySQL이 꺼져 있을 때 켜기 |

## 어디를 고치면 되나

| 바꾸고 싶은 것 | 파일 |
|---|---|
| 카드 뜻 | `src/lib/cards.ts` |
| 운별 자리 이름(3자리), 화면 카드 수(5장), 채팅 횟수 | `src/lib/spreads.ts` |
| 리딩 말투와 규칙 | `src/lib/prompt.ts` |
| AI 회사나 모델 | `src/lib/ai.ts`, `.env`의 `AI_MODEL` |
| 하루 사용 한도 | `.env`의 `DAILY_READINGS_PER_USER`, `DAILY_AI_CALLS_TOTAL` |
| 위험 신호 안내 | `src/lib/safety.ts` |
| 화면, 색과 버튼 모양 | `src/app`, `src/components`, `src/app/globals.css` |
| DB 테이블 | `db/schema.sql` |

## 개인정보

- 고민과 대화는 7일 뒤부터 보이지 않고, `npm run db:cleanup`을 실행할 때 DB에서 지워집니다. 공개하기 전에 하루 한 번 자동으로 실행되게 만들어야 합니다.
- 공유 링크에는 카드와 풀이만 보입니다. 고민과 채팅은 풀이를 본 브라우저에서만 열립니다.
- `.env`에 키를 넣으면 고민과 대화가 외부 AI로 전달됩니다. 공개할 때 개인정보 처리방침에 적어야 합니다.
