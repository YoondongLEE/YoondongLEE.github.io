# 보안 구성과 점검 범위

## 2026-12-03 보강

- Astro 및 공식 통합 패키지를 수정된 최신 버전으로 갱신하고 정확한 버전과 lockfile을 저장했습니다.
- 관리자 CMS 번들은 3.8.3 버전 고정, 빌드 시 SHA-384 검증, 같은 사이트에서 제공, 브라우저 SRI 검증을 적용했습니다. CDN 다운로드가 변경되면 빌드가 실패합니다.
- 관리자 CSP에 외부/인라인 스크립트와 객체 삽입 금지, 연결 대상 제한, no-referrer, iframe에서의 CMS 초기화 차단을 적용했습니다. GitHub Pages는 사용자 정의 HTTP 보안 헤더를 지원하지 않아 meta CSP와 프레임 내부 실행 차단을 사용합니다. HTTP frame-ancestors와 동등한 보호는 아닙니다. CMS 스타일에는 호환성을 위해 inline style을 허용합니다.
- OAuth 서버에 PKCE S256, __Host- 쿠키, 고정 콜백 주소, GitHub 숫자 계정 ID 확인, 반환 토큰 scope 검사를 적용했습니다.
- 인증 서버 응답에 캐시 금지, Referrer-Policy, CSP, X-Frame-Options를 적용하고 콜백 성공 시 주소창의 인증 코드와 state를 제거합니다.
- 토큰은 정확한 사이트 원점·opener·메시지 형식을 검사한 후 전달합니다. 비밀키와 원본 API 응답을 로그에 남기지 않습니다.
- Actions를 커밋 SHA로 고정했습니다. 빌드는 contents:read만, 배포 작업만 pages:write/id-token:write를 사용합니다. 체크아웃 자격증명 저장을 끄고 GITHUB_TOKEN을 활동 수집 단계에만 전달합니다.
- npm 설치 스크립트를 차단하고 high 이상 npm audit 권고에서 배포를 중단합니다. OAuth 보안 테스트를 배포 전에 실행합니다.

## 점검 결과와 한계

- 업데이트 전 npm audit: 6개 패키지 (critical 1, high 3, low 2). 업데이트 후 프로젝트 lockfile 대상 npm audit: 0건.
- 이는 정적 사이트에 해당 취약점이 실제 악용됐다는 의미가 아닙니다. 침해 정황을 확인한 것은 아닙니다.
- 현재 Git 이력의 객체 70개 및 초기화용 압축 소스 2개에 대해 GitHub 토큰, 개인키, AWS 키, 직접 할당된 Client Secret 패턴을 검사했습니다. 해당 패턴 탐지는 0건입니다. 모든 종류의 비밀정보 유출을 배제하는 전문 감사는 아닙니다.
- 별도 제공하는 Decap 사전 빌드 번들은 프로젝트 npm audit의 의존성 그래프에 포함되지 않습니다. 해시 검증은 변조 감지이며 번들 내부의 모든 취약점을 검사했다는 뜻이 아닙니다.
- public_repo OAuth 범위는 블로그 하나에 한정되지 않습니다. 관리자 브라우저의 토큰을 탈취당하면 다른 접근 가능한 공개 저장소에도 영향이 있을 수 있습니다. 저장소별 제한에는 GitHub App 기반 인증 구조 변경이 필요합니다.
- GitHub와 Cloudflare 계정의 2단계 인증/패스키 적용 여부는 확인하지 않았습니다. 계정 소유자가 직접 확인해야 합니다.
- 공개 저장소의 초안·삭제된 파일은 Git 이력에 남을 수 있습니다. 민감정보는 초안에도 입력하지 마세요.
- 취약점 0건은 조회 시점의 알려진 npm 권고 기준입니다. CDN 및 GitHub/Cloudflare 계정과 브라우저 확장 프로그램의 안전성을 보증하지 않습니다.

## 사고 대응

의심스러운 접근이 있으면 GitHub Settings → Applications에서 Yoondong.dev CMS 승인을 취소하고 GitHub·Cloudflare의 로그인 기록을 확인합니다. Client Secret 노출이 의심되면 앱 secret을 재발급하고 Worker secret을 교체합니다. 토큰은 파일을 삭제하는 것만으로 무효화되지 않습니다.
