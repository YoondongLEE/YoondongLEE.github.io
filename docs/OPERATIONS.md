# Yoondong.dev 운영 매뉴얼

## 평소 글 작성

1. https://yoondonglee.github.io/admin/ 에 접속합니다.
2. 최초 인증 설정 완료 후 GitHub 계정으로 로그인합니다.
3. 게시글 또는 프로젝트 → 새 항목을 선택합니다.
4. 제목, 설명, 날짜, 카테고리/태그, 본문을 입력합니다. 프로젝트에는 기간과 역할을 입력합니다.
5. 초안이 켜져 있으면 웹사이트 및 검색·RSS에서 제외됩니다. 공개 저장소에는 초안 파일도 보이므로 비밀정보를 넣지 마세요.
6. 공개할 때 초안을 끄고 저장합니다. master 커밋으로 Actions가 실행됩니다.
7. 저장소 Actions의 Build and deploy가 성공한 후 사이트를 확인합니다.
8. 수정은 기존 항목을 열어 저장합니다. 삭제는 항목 메뉴에서 삭제하며, Git 기록으로 복원할 수 있습니다.

Markdown 편집은 관리 도구에서 가능하며 MDX의 코드 컴포넌트를 편집할 때는 저장소에서 작업하세요. 이미지는 public/uploads에 저장됩니다. About의 경력·자격증은 src/pages/about.astro에서 관리합니다.

## 최초 관리자 인증 설정 (사용자 계정 작업 필요)

GitHub Pages는 정적 호스팅이므로 OAuth secret을 처리할 수 없습니다. 동봉한 auth/worker.mjs를 별도 Cloudflare Worker로 배포합니다. 아직 이 인증 서버는 계정에 배포되지 않았습니다.

1. Cloudflare 계정에서 Workers Free 플랜을 사용합니다. 유료 플랜은 선택하지 않습니다.
2. 로컬 저장소에서 `cd auth` 후 `npx wrangler login`, `npx wrangler deploy`를 실행합니다. 표시된 Worker 주소를 기록합니다. Secrets 설정 전에는 503 응답이 정상입니다.
3. GitHub Settings → Developer settings → OAuth Apps → New OAuth App으로 이동합니다.
   - Application name: Yoondong.dev CMS
   - Homepage URL: https://yoondonglee.github.io
   - Authorization callback URL: 실제 Worker 주소 뒤에 `/callback`
4. 앱의 Client ID와 Client Secret을 다음 명령의 숨김 입력에 입력합니다. 채팅·소스코드·Actions 변수에 Client Secret을 입력하지 마세요.
   - `npx wrangler secret put GITHUB_CLIENT_ID`
   - `npx wrangler secret put GITHUB_CLIENT_SECRET`
5. 블로그 저장소 Settings → Secrets and variables → Actions → Variables → New repository variable에서 `CMS_AUTH_URL`을 실제 Worker의 HTTPS 기본 주소로 저장합니다. 끝에 `/auth`를 붙이지 않습니다. URL 자체는 공개 설정입니다.
6. Actions → Build and deploy → Run workflow → master로 다시 배포합니다.
7. /admin/에서 로그인합니다. OAuth의 public_repo는 해당 계정의 공개 저장소에 대한 권한입니다. GitHub 권한 화면을 확인하고 직접 승인하세요. Worker는 YoondongLEE 로그인만 허용하며, 토큰 전달 대상은 블로그 원점으로 고정됩니다.
8. 임시 초안 작성 → 수정 → 삭제 후 GitHub 커밋과 Actions 성공을 각각 확인합니다. 이 단계 전에는 CMS CRUD가 검증 완료된 상태가 아닙니다.

Decap CMS가 GitHub API로 파일을 저장하려면 브라우저의 인증 세션에 OAuth access token이 필요합니다. Client Secret과 Actions GITHUB_TOKEN은 브라우저에 포함하지 않습니다. 공용 컴퓨터에서는 로그아웃하고 사이트 데이터를 삭제하세요.

## 배포와 잔디

Settings → Pages → Source는 GitHub Actions입니다. master 변경과 수동 실행, 매일 06:17 KST 예약 실행이 빌드·배포를 수행합니다. 예약 실행 시간은 GitHub 상황에 따라 지연될 수 있습니다.
기여 기록은 자동 발급 GITHUB_TOKEN으로 GraphQL에서 가져옵니다. 별도의 개인 토큰을 만들 필요가 없습니다. 방문자에게 전달하는 것은 공개 달력 데이터뿐입니다. 비공개 저장소 이름과 활동 상세는 수집하지 않습니다.

## 장애 대응

- 빌드 실패: Actions의 build 로그에서 필수 frontmatter 누락과 타입 오류를 확인합니다. 기존 성공 배포는 유지됩니다.
- 검색이 안 됨: `npm run build`에 Pagefind 단계가 포함돼야 합니다. 개발 서버에서는 검색 인덱스가 없으며 배포 빌드에서 확인합니다.
- 잔디 누락: Actions 로그의 GitHub activity 메시지와 GitHub API 상태를 확인하고 다시 실행합니다.
- 로그인 실패: callback URL, Worker secrets, CMS_AUTH_URL과 브라우저 팝업 차단을 확인합니다.
- 되돌리기: 잘못된 커밋을 revert하여 master에 반영하면 재배포됩니다. 비밀키를 올렸다면 먼저 키를 폐기·교체해야 합니다.

## 공개 전 검토

수치와 기간의 근거, 회사 내부 정보 포함 여부, 이미지 공개 권한, 모바일 읽기, 링크, 검색 결과를 확인합니다. 콘텐츠는 코드와 함께 버전 관리됩니다. npm 의존성 업데이트 시 check/build를 다시 실행하세요.


## 보안 보강 후 운영

- 관리자 도구는 같은 사이트의 `/admin/vendor/decap-cms.js`에서 실행합니다. 빌드와 브라우저가 각각 SHA-384를 검증합니다. 버전 변경 시 `scripts/prepare-cms.mjs`와 `public/admin/init.js`의 해시를 함께 검토·갱신합니다.
- 관리자 CSP는 외부 스크립트와 인라인 스크립트를 금지합니다. 임의 스크립트를 삽입하지 마세요.
- OAuth는 PKCE와 호스트 한정 보안 쿠키를 사용합니다. 10분 넘게 열린 로그인 창은 닫고 다시 로그인하세요.
- Worker 코드 변경은 별도 Cloudflare 배포가 필요합니다. GitHub Pages 배포는 Worker 코드를 배포하지 않습니다.
- Cloudflare Worker 설정의 호출 로그 포함은 꺼둡니다. 코드에서도 URL, 인증 코드, 토큰, 비밀키를 로그에 남기지 않습니다.
- GitHub/Cloudflare 2단계 인증 또는 패스키는 계정 소유자가 직접 설정합니다. OAuth 토큰은 `public_repo` 범위이며 블로그 저장소 하나에만 제한되지 않습니다.
- 의존성에 high 이상 권고가 생기면 CI가 배포를 중단합니다. 수정 버전을 확인하고 업데이트한 뒤 다시 검사합니다.
