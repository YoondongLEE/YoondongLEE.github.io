# Yoondong.dev

이윤동의 포트폴리오형 기술 블로그. https://yoondonglee.github.io

## 개발

Node.js 22.12 이상 사용.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

Astro 7 / TypeScript / CSS / Markdown·MDX / Pagefind / Decap CMS / GitHub GraphQL / Actions / Pages.
React와 클라이언트 앱 프레임워크 없이 정적 페이지를 생성합니다. 버전은 package-lock.json으로 고정합니다.

## 구조

- src/content/blog: 글, 카테고리, 태그
- src/content/projects: 프로젝트 및 홈 표시 여부
- src/pages: 페이지, RSS, 관리자 공개 설정
- src/components: 프로젝트 카드, 글 목록, GitHub 기여 달력
- src/styles/global.css: 디자인 토큰 및 반응형 스타일
- public/admin: Decap CMS 및 스키마
- scripts/github.mjs: 빌드 시 공개 기여 기록 수집
- auth: 별도 Cloudflare Worker OAuth 서버 (계정 설정 후 배포 필요)
- .github/workflows/deploy.yml: 검사·빌드·배포, 매일 기여 갱신

[운영 및 인증 설정 매뉴얼](docs/OPERATIONS.md)

## 콘텐츠 원칙

검증된 경험만 기재합니다. 사내 데이터, 화면, 서버 식별자, 원본 코드, 인증정보를 저장하지 않습니다. 초안도 공개 저장소의 파일이므로 비밀정보를 넣으면 안 됩니다. MDX는 실행 가능한 코드이므로 신뢰하는 관리자가 작성한 파일만 허용합니다.

## 비용 및 제약

공개 저장소의 GitHub Pages와 Actions를 사용하는 구성입니다. OAuth Worker는 Cloudflare Free 플랜 사용을 전제로 합니다. 유료 플랜·도메인·스토리지는 필요하지 않으며 제공업체의 무료 한도 및 정책은 변경될 수 있습니다. 예약 작업은 지연되거나 장기 미활동 시 중지될 수 있습니다. 기여 수집 실패 시 임의 데이터를 표시하지 않습니다.

Admin의 로그인 및 작성·수정·삭제는 OAuth 앱과 Worker secrets를 설정한 후 실제 계정으로 검증해야 합니다. 소스 및 CMS 스키마 구현만으로 인증 완료를 의미하지 않습니다.

[보안 구성과 점검 범위](docs/SECURITY.md)
