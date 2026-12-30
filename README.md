# 우리 가족 앱 (가족 공용 앱 플랫폼) — MVP

가족이 함께 쓰는 앱들을 분류(게임·생활·교육·업무·도구)별 카드로 보여 주고,
카드를 누르면 APK·PWA·EXE 다운로드/열기 버튼이 나오는 정적 PWA입니다.
휴대폰·태블릿·컴퓨터에서 반응형으로 동작하고, 홈 화면에 설치할 수 있습니다.

## 파일

- `index.html` — PIN 게이트·화면·필터·검색·상세·설치 버튼
- `apps.json` — 앱 목록 원본 데이터 (항목 추가는 여기에만 하면 됨, **배포본에는 올리지 않음**)
- `apps.enc.json` — PIN으로 암호화된 목록 (배포 시 생성, 이것만 올림)
- `tools/encrypt.mjs` — 암호화 스크립트 (Node 실행)
- `manifest.webmanifest`, `sw.js` — PWA 설치·오프라인 캐시
- `icons/` — 아이콘 PNG (192/512/maskable)

## PIN 암호화 (가족만 보기)

목록을 PIN 기반 키로 암호화하므로 PIN 없이는 소스를 봐도 앱 목록·링크가 보이지 않습니다.
방식: PBKDF2(SHA-256, 310,000회) → AES-GCM 256bit (브라우저 WebCrypto로 복호화).

```bash
# PIN을 정한 뒤 실행하면 apps.enc.json 생성 + 복호화 검증까지 함
FAMILY_PIN=정한PIN node tools/encrypt.mjs
# 확인만 할 때
FAMILY_PIN=정한PIN node tools/encrypt.mjs --check
```

- PIN을 바꾸려면 새 PIN으로 다시 암호화해서 `apps.enc.json`만 교체하면 됩니다.
- **주의**: PIN이 짧으면 암호문 파일을 받은 사람이 오프라인으로 전수 대입할 수 있습니다.
  4자리 PIN은 PBKDF2를 써도 오래 못 버팁니다. **6자리 이상, 가능하면 숫자+문자**를 권장합니다.
- 기기에서 "PIN 기억하기"를 체크하면 그 기기 브라우저에 PIN이 저장돼 다음부터 바로 열립니다.
  가족 공용 기기에서만 쓰는 것을 권장합니다.
- 로컬에서 `apps.enc.json`이 없으면 평문 `apps.json`으로 열리는 개발 모드입니다.

## 앱 추가 방법

`apps.json`의 `apps` 배열에 항목을 하나 복사해서 값만 바꾸면 됩니다.

```json
{
  "id": "my-app",
  "name": "앱 이름",
  "category": "게임 | 생활 | 교육 | 업무 | 도구",
  "devices": ["안드로이드", "윈도우", "웹·PWA"],
  "icon": "🎮",
  "color": "#2563eb",
  "short": "카드에 보이는 한 줄 설명",
  "description": "상세 화면 설명",
  "version": "v1.0.0",
  "status": "사용 가능 | 확인 필요 | 준비 중",
  "links": [
    {"label": "⬇ 다운로드", "url": "https://...", "primary": true}
  ]
}
```

- 링크가 없으면 `"links": []` 로 두면 "준비 중"으로 표시됩니다.
- Google Drive 파일을 공유할 때는 Drive에서 "링크가 있는 모든 사용자"로 공유한 뒤
  그 링크를 넣으면 됩니다. (비공개 링크는 가족 기기에서 안 열립니다.)

## 로컬에서 보기

```bash
cd family-platform
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000
```

파일을 직접 열면(file://) apps.json을 못 읽으니 꼭 서버로 여세요.

## 호스팅 후보 검토 (2026-12-31 확인, 아직 배포 안 함)

| 후보 | 비용 | 비공개 방식 | 가족 사용성 | 단점 |
|---|---|---|---|---|
| **GitHub Pages + PIN 암호화** (추천) | 무료 | 목록이 암호문이라 PIN 없이는 안 보임 | PIN 하나만 알면 됨, 아이도 키패드로 입력 가능, 계정 불필요 | 저장소·사이트 자체는 공개(껍데기와 암호문만 보임). 짧은 PIN은 오프라인 전수 대입에 약함 |
| Cloudflare Pages + Access | 무료 (Zero Trust 50명까지) | 이메일 일회용 코드 인증, 서버에서 차단 | 어른은 편하지만 아이는 이메일 코드 확인이 번거로움 | Cloudflare 계정·Zero Trust 설정 필요, 무료 플랜도 결제수단 등록 요구, 로그인한 사람마다 좌석 소모 |
| Netlify | 무료 플랜은 비밀번호 보호 불가 (Pro 유료) | PIN 암호화 방식은 그대로 쓸 수 있음 | GitHub Pages와 동일 | 무료로는 자체 비밀번호 기능이 없어 GitHub Pages 대비 이점이 없음 |

**추천: GitHub Pages + PIN 암호화.** 이미 GitHub를 쓰고 있어 추가 계정이 없고,
가족은 PIN 하나만 입력하면 됩니다. 더 강한 차단이 필요해지면 그때 Cloudflare Access로 옮기면 됩니다
(암호화 목록 구조는 그대로 유지 가능).

### 배포 절차 (PIN 확정 후)

1. `FAMILY_PIN=정한PIN node tools/encrypt.mjs` 로 `apps.enc.json` 생성
2. GitHub에 공개 저장소 생성 (예: `family-apps`)
3. 올릴 파일: `index.html`, `apps.enc.json`, `manifest.webmanifest`, `sw.js`, `icons/`
   (**`apps.json` 평문과 `tools/`는 올리지 않음**)
4. 저장소 Settings → Pages → main 브랜치 루트 선택
5. `https://Kimtaeyoun0917.github.io/family-apps/` 접속 → PIN 입력 확인 → 가족 기기에 설치 안내

## 남은 결정

- 플랫폼 이름 (현재 임시: "우리 가족 앱")
- **PIN 값** (6자리 이상 권장) — 정해지면 암호화해서 배포
- Google Drive 링크 공유 방식 (링크 공유로 열지, GitHub 릴리스로 옮길지)
