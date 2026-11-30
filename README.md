# oss-week8-packages-v2

**Week 8 · Managing Dependencies Using GitHub Packages** 실습 과제 저장소입니다.
강의 자료(week8_github_packages.pdf) 31p의 TASK 01~04를 이 저장소 하나에서 수행했습니다.

| TASK | 내용 | 결과 |
|---|---|---|
| [01](#task-01-npm-패키지-퍼블리싱) | npm 패키지를 GitHub Packages에 배포하고 버전 업데이트(1.0.0 → 1.0.1) | ✅ |
| [02](#task-02-docker-이미지-자동-빌드) | Docker 이미지를 ghcr.io에 자동 빌드/푸시하고 로컬 실행 검증 | ✅ |
| [03](#task-03-dependabot-설정) | Dependabot 정책(스케줄/그룹/자동머지 조건) 설정, patch 자동머지 | ✅ |
| [04](#task-04-보안-스캔-자동화) | npm audit + Snyk 보안 스캔 → Issue/리포트 자동화 → 조치 | ✅ |

### 과제 요구사항 대응표

| 과제 요구사항 | 수행 결과 | 위치 |
|---|---|---|
| npm 패키지를 GitHub Packages에 배포 | `@lee12sen/oss-week8-packages-v2` 1.0.0 로컬 퍼블리시 | [TASK 01](#task-01-npm-패키지-퍼블리싱) |
| 버전 업데이트(1.0.0 → 1.0.1) | `npm version patch` 후 1.0.1 재배포, 다른 폴더에서 설치·동작 확인 | [TASK 01](#task-01-npm-패키지-퍼블리싱) |
| Docker 이미지 자동 빌드/푸시 | main push 시 GitHub Actions가 ghcr.io로 빌드/푸시 | [TASK 02](#task-02-docker-이미지-자동-빌드) |
| 로컬 실행 검증 | ghcr.io 이미지를 `docker run` / `docker compose`로 실행해 `/health` 응답 확인 | [TASK 02](#task-02-docker-이미지-자동-빌드) |
| Dependabot 정책: **스케줄** | npm 매주 월요일 09:00 KST, docker·github-actions 매주 | [TASK 03](#의존성-업데이트-정책) |
| Dependabot 정책: **그룹** | 개발 의존성 minor/patch를 PR 하나로 묶음 (실제 그룹 PR #6) | [TASK 03](#의존성-업데이트-정책) |
| Dependabot 정책: **자동머지 조건** | Dependabot PR + patch 업데이트 + CI `test` 통과 → 자동 squash 머지 (실제 PR #8) | [TASK 03](#자동머지-조건) |
| npm audit / Snyk 보안 스캔 | CI에서 npm audit + Snyk 실행, 결과를 Security 탭에 업로드 | [TASK 04](#task-04-보안-스캔-자동화) |
| 결과를 **이슈 또는 리포트로 자동화** | 리포트(Actions Summary + Artifact)와 Issue 자동 생성·갱신·종료 (실제 Issue #10) | [TASK 04](#결과-탐지--리포트--조치--자동-종료) |

> 증빙은 공개 링크(PR, Issue, Actions 실행 기록, 코드)를 우선 사용했고, 외부에서 볼 수 없는 화면(로컬 터미널, Private 패키지, 저장소 설정, Security 탭)만 스크린샷으로 첨부했습니다.

---

## 저장소 구성

```
.
├── index.js                     # npm으로 배포한 유틸리티 라이브러리 (greet, add)
├── server.js                    # Docker 이미지로 실행하는 express 서버 (/, /health)
├── test/index.test.js           # node:test 단위 테스트
├── package.json                 # @scope, publishConfig 설정
├── .npmrc                       # @lee12sen 스코프 → GitHub 레지스트리 연결
├── Dockerfile / .dockerignore
├── docker-compose.yml
└── .github/
    ├── dependabot.yml
    ├── scripts/security-report.js        # 보안 스캔 결과 → Markdown 리포트
    └── workflows/
        ├── ci.yml                        # 테스트 (자동머지 필수 체크)
        ├── docker-publish.yml            # ghcr.io 빌드/푸시
        ├── dependabot-auto-merge.yml     # Dependabot patch 자동머지
        └── security-scan.yml             # npm audit + Snyk → Issue
```

---

## TASK 01. npm 패키지 퍼블리싱

> PDF 8~12p · 간단한 유틸리티 라이브러리 생성, package.json 설정(@scope, registry), 로컬 퍼블리시, patch 버전 업데이트 후 재배포

### 수행 내용

1. **`npm init --scope=@lee12sen`** 으로 라이브러리를 만들고 [`package.json`](package.json)에 세 가지를 설정했습니다.
   - `"name": "@lee12sen/oss-week8-packages-v2"`: GitHub 사용자명 scope
   - `"repository"`: 패키지를 이 저장소와 연결
   - `"publishConfig": { "registry": "https://npm.pkg.github.com" }`: npmjs.com 대신 GitHub Packages로 배포
2. [`.npmrc`](.npmrc)에 `@lee12sen:registry=https://npm.pkg.github.com`을 설정했습니다. 인증 토큰은 프로젝트 파일에 쓰지 않고 `npm login`(PAT 사용)으로 홈 디렉토리 `.npmrc`에 저장했습니다(PDF 9p 보안 주의사항).
3. **로컬 퍼블리싱 (PDF 10p)**
   ```bash
   npm login --scope=@lee12sen --auth-type=legacy --registry=https://npm.pkg.github.com
   npm publish                    # → 1.0.0
   # fix: add 함수가 문자열 숫자도 처리하도록 수정
   npm version patch              # 1.0.0 → 1.0.1, 커밋 + v1.0.1 태그 생성
   npm publish                    # → 1.0.1
   git push --follow-tags
   ```
4. 별도 폴더에서 패키지를 설치해 동작을 확인했습니다(PDF 12p).

### 증빙

| 항목 | 링크 |
|---|---|
| 1.0.0 소스 (태그) | [`v1.0.0`](https://github.com/lee12sen/oss-week8-packages-v2/tree/v1.0.0) |
| 1.0.1 소스 (태그) | [`v1.0.1`](https://github.com/lee12sen/oss-week8-packages-v2/tree/v1.0.1) |
| 1.0.0 → 1.0.1 변경 내역 | [Compare v1.0.0...v1.0.1](https://github.com/lee12sen/oss-week8-packages-v2/compare/v1.0.0...v1.0.1) |

npm 패키지는 Private이라 외부에서 페이지를 열 수 없어서 스크린샷으로 첨부합니다.

**GitHub Packages에 배포된 버전 (1.0.0, 1.0.1)**

<img src="docs/images/task1-npm-versions.png" width="600" alt="npm 패키지 버전 목록">

**저장소에 연결된 패키지 (npm + 컨테이너)**

<img src="docs/images/task1-packages-list.png" width="600" alt="Packages 목록">

**다른 폴더에서 설치 후 사용**: 1.0.1의 수정 사항(`add('1', 2)` → `3`)이 반영된 것을 확인

<img src="docs/images/task1-install-test.png" width="600" alt="패키지 설치 및 사용">

---

## TASK 02. Docker 이미지 자동 빌드

> PDF 14~16p · 최적화된 Dockerfile 작성, docker-publish.yml 작성, ghcr.io 푸시 후 로컬 docker run 테스트

### 수행 내용

1. **[`Dockerfile`](Dockerfile)** (PDF 14p)
   - `node:22-alpine`: 작은 base image로 크기와 공격 표면 축소
   - `package*.json`을 먼저 복사하고 `npm ci` 실행: 의존성 레이어 캐싱
   - `npm ci --omit=dev`: 운영 의존성만 설치 (PDF의 `--only=production`과 같은 뜻의 최신 옵션)
   - [`.dockerignore`](.dockerignore)로 `node_modules`, `.git`, `test` 등 제외
2. **[`docker-publish.yml`](.github/workflows/docker-publish.yml)** (PDF 15p)
   - main push 시 실행, `permissions: packages: write`
   - `docker/login-action` + `GITHUB_TOKEN`으로 ghcr.io 로그인 (별도 토큰 불필요)
   - `latest` 태그와 커밋 SHA 태그로 푸시
3. **로컬 실행 검증** (PDF 16p): PAT로 `docker login ghcr.io` 후 `docker run`, [`docker-compose.yml`](docker-compose.yml)로 실행

### 증빙

| 항목 | 링크 |
|---|---|
| ghcr.io 이미지 | [ghcr.io/lee12sen/oss-week8-packages-v2](https://github.com/users/lee12sen/packages/container/package/oss-week8-packages-v2) |
| 첫 자동 빌드/푸시 실행 | [Docker Publish #1](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46367807532) |
| 이후 push마다 자동 재빌드 | [Docker Publish 실행 기록](https://github.com/lee12sen/oss-week8-packages-v2/actions/workflows/docker-publish.yml) |

**ghcr.io 이미지로 로컬 실행** (`docker ps` → `curl.exe /health` → `docker logs`)

<img src="docs/images/task2-docker-run.png" width="700" alt="docker run 결과">

**docker compose로 실행**

<img src="docs/images/task2-compose-ps.png" width="700" alt="docker compose ps 결과">

---

## TASK 03. Dependabot 설정

> PDF 18~21p · dependabot.yml 작성 및 주간 업데이트 설정, PR 자동 생성 확인 및 Changelog 검토, Patch 버전 자동 머지

### 의존성 업데이트 정책

| 정책 | 설정 |
|---|---|
| 대상 | npm, docker, github-actions ([`dependabot.yml`](.github/dependabot.yml)) |
| 스케줄 | npm: 매주 월요일 09:00 (Asia/Seoul) / docker, github-actions: 매주 (`interval: weekly`) |
| PR 개수 제한 | `open-pull-requests-limit: 5` |
| 무시 | express, lodash의 **major** 업데이트 |
| 그룹 | 개발 의존성(`development-dependencies`)의 minor/patch를 PR 하나로 묶음 |
| 버전 범위 | `versioning-strategy: increase` (package.json 범위도 함께 올림) |
| **patch** | 아래 조건을 만족하면 **자동 머지** |
| **minor / major** | Changelog 검토 후 사람이 수동 머지 |

> 그룹 대상이던 개발 의존성(nodemon)은 TASK 04의 보안 조치로 제거했습니다. 그룹 설정은 이후 추가될 개발 의존성을 위해 유지합니다.

### 자동머지 조건

[`dependabot-auto-merge.yml`](.github/workflows/dependabot-auto-merge.yml)이 다음 조건을 **모두** 만족할 때만 `gh pr merge --auto --squash`를 실행합니다.

1. PR 작성자가 `dependabot[bot]`
2. **patch 업데이트**: `dependabot/fetch-metadata`의 `update-type`이 `semver-patch`이거나, 이전/새 버전을 비교해 major·minor가 같고 patch만 다를 때 ([트러블슈팅 1](#1-dependabot이-patch-업데이트를-minor로-분류해-자동머지가-실행되지-않음))
3. **필수 상태 체크 `test` 통과** ([`ci.yml`](.github/workflows/ci.yml)): `--auto`는 체크가 통과할 때까지 기다렸다가 머지

이를 위해 저장소를 다음과 같이 설정했습니다.
- **Allow auto-merge** 활성화
- main 브랜치 보호 규칙: 필수 상태 체크 `test`
- Dependabot alerts / security updates 활성화

### 결과

| PR | 업데이트 | 종류 | 처리 |
|---|---|---|---|
| [#8](https://github.com/lee12sen/oss-week8-packages-v2/pull/8) | lodash 4.18.0 → 4.18.1 | patch | 🤖 **github-actions가 자동 머지** |
| [#5](https://github.com/lee12sen/oss-week8-packages-v2/pull/5) | express 5.1.0 → 5.3.0 | minor | 👤 Changelog 검토 코멘트 후 수동 머지 |
| [#6](https://github.com/lee12sen/oss-week8-packages-v2/pull/6) | nodemon (development-dependencies 그룹) | minor | 👤 그룹 PR 검토 후 수동 머지 |
| [#1](https://github.com/lee12sen/oss-week8-packages-v2/pull/1)~[#4](https://github.com/lee12sen/oss-week8-packages-v2/pull/4), [#7](https://github.com/lee12sen/oss-week8-packages-v2/pull/7), [#9](https://github.com/lee12sen/oss-week8-packages-v2/pull/9) | GitHub Actions, node 이미지 | major | ⏸ 리뷰 대상으로 보류 |

### 증빙

| 항목 | 링크 |
|---|---|
| Dependabot이 만든 PR 전체 | [PR 목록 (author: dependabot)](https://github.com/lee12sen/oss-week8-packages-v2/pulls?q=is%3Apr+author%3Aapp%2Fdependabot) |
| patch 자동머지된 PR | [#8 lodash 4.18.0 → 4.18.1](https://github.com/lee12sen/oss-week8-packages-v2/pull/8) |
| 자동머지 실행 로그 (patch 판정 → `gh pr merge --auto`) | [Dependabot Auto-Merge 실행](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46373169384) |
| minor는 자동머지하지 않은 로그 | [express PR의 Auto-Merge 실행](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46373462658) |
| Changelog 검토 코멘트 | [#5 express](https://github.com/lee12sen/oss-week8-packages-v2/pull/5) |

저장소 소유자만 볼 수 있는 화면이라 스크린샷으로 첨부합니다.

**Dependabot 업데이트 대상 (Insights → Dependency graph → Dependabot)**

<img src="docs/images/task3-dependabot-jobs.png" width="700" alt="Dependabot 업데이트 대상">

**Dependabot alerts / security updates 설정**

<img src="docs/images/task3-code-security-settings.png" width="600" alt="Code security 설정">

---

## TASK 04. 보안 스캔 자동화

> PDF 22~25p · CI 파이프라인에 npm audit 통합, Snyk 연동, Security 탭에서 취약점 확인 및 Issue 리포트 생성

### 파이프라인 ([`security-scan.yml`](.github/workflows/security-scan.yml))

```
트리거: main push · pull_request · 매주 월요일 09:00 (schedule) · 수동 실행
  ├─ 1. npm audit --audit-level=moderate        (기본 검사)
  ├─ 2. Snyk test (SNYK_TOKEN 시크릿)           (심층 검사, 개발 의존성 포함)
  ├─ 3. SARIF 업로드 → Security 탭 Code scanning
  ├─ 4. 리포트 생성 → Actions Summary + Artifact  (.github/scripts/security-report.js)
  └─ 5. Issue 자동 처리
         취약점 있음 → [Security] 이슈 생성 (이미 열려 있으면 댓글로 갱신)
         취약점 0건 → 열린 이슈 자동 종료
```

### 결과: 탐지 → 리포트 → 조치 → 자동 종료

| 단계 | 내용 | 링크 |
|---|---|---|
| ① 탐지 | npm audit 2건 + Snyk 2건 (minimatch, picomatch) | [Security Scan 실행 (4건)](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46380095632) |
| ② 리포트 | `[Security] 보안 스캔 리포트` 이슈 자동 생성 | [Issue #10](https://github.com/lee12sen/oss-week8-packages-v2/issues/10) |
| ③ 조치 | 취약점 경로였던 nodemon 제거, `node --watch`로 대체 | [커밋 aad0eae](https://github.com/lee12sen/oss-week8-packages-v2/commit/aad0eae) |
| ④ 재스캔 | npm audit 0건, Snyk 0건 | [Security Scan 실행 (0건)](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46380624244) |
| ⑤ 종료 | 이슈 자동 Close, Security 탭 경고 모두 fixed | [Issue #10](https://github.com/lee12sen/oss-week8-packages-v2/issues/10) |

- **npm audit과 Snyk의 차이**: npm audit은 `minimatch`만 찾았고, Snyk는 `picomatch`(nodemon → chokidar → readdirp → picomatch)까지 찾았습니다. 두 도구가 다른 취약점 DB를 쓰기 때문에, PDF 25p의 "이중 보안 검사"가 실제로 효과가 있었습니다.
- **Security 탭 결과**: Dependabot alerts 5건(lodash 4, minimatch 1)과 Code scanning(Snyk) 2건이 모두 **fixed** 상태입니다. lodash 4건은 TASK 03의 Dependabot 업데이트로 해결됐습니다.

**Security 탭: Dependabot alerts (Closed)**

<img src="docs/images/task4-security-dependabot.png" width="700" alt="Dependabot alerts">

**Security 탭: Code scanning (Snyk, Closed)**

<img src="docs/images/task4-security-code-scanning.png" width="700" alt="Code scanning alerts">

---

## 트러블슈팅

### 1. Dependabot이 patch 업데이트를 minor로 분류해 자동머지가 실행되지 않음
- **현상**: lodash `4.18.0 → 4.18.1` PR인데 `dependabot/fetch-metadata`의 `update-type`이 `semver-minor`로 나옴. PR을 `@dependabot recreate`로 다시 만들어도 같았음.
- **원인**: fetch-metadata는 Dependabot이 커밋 메시지에 기록한 분류를 그대로 전달함. 이 분류가 실제 버전 변화와 달랐음.
- **해결**: `previous-version`과 `new-version`을 직접 비교하는 단계(`Determine semver change`)를 추가해, major/minor가 같고 patch만 다르면 patch로 판정하도록 보강함. → [수정 후 자동머지 성공 로그](https://github.com/lee12sen/oss-week8-packages-v2/actions/runs/46373169384)

### 2. 수정 버전이 없는 간접 의존성 취약점 (picomatch)
- **현상**: `minimatch`는 11.0.1에서 수정됐지만, `picomatch`(GHSA-xf29-59h2-f9gj)는 수정 버전이 없음. `npm audit fix --force`는 nodemon을 오히려 다운그레이드하려 했고, Dependabot 보안 업데이트도 실패함.
- **해결**: 두 취약점이 모두 개발용 도구인 nodemon을 통해 들어온다는 것을 확인함. Node 22 내장 기능 `node --watch`로 대체하고 nodemon을 제거해 **의존성 자체를 줄임**.

---

## PDF 코드와 다르게 적용한 부분

| PDF | 적용 | 이유 |
|---|---|---|
| 20p `dependabot.yml`의 `auto-merge: enabled` | 삭제 | Dependabot에 없는 옵션이라 설정 오류가 남. 자동머지는 21p 워크플로가 담당 |
| 20p `ignore: express versions ["5.x"]` | express **major** 업데이트만 무시 | 이미 express 5.x를 사용 중이라 5.x를 무시하면 모든 업데이트가 막힘 |
| 21p minor/patch 자동머지 | **patch만** 자동머지 | 31p 과제 요구사항이 "Patch 버전 자동 머지" |
| 25p Snyk `--severity-threshold=high` | `--dev --severity-threshold=medium` | 실제로 발견된 취약점이 개발 의존성의 medium 등급이라, PDF 설정으로는 탐지되지 않음 |
| `actions/*@v3`, Node 18 | 최신 메이저 버전, Node 22 | 구버전은 지원이 종료됨 |
| 9p 프로젝트 `.npmrc`의 `_authToken` | 홈 디렉토리 `.npmrc`(npm login) | 프로젝트 `.npmrc`에 넣으면 환경변수가 없는 CI에서 `npm ci`가 실패함 |
| (없음) | `ci.yml` 추가 | 자동머지가 "테스트 통과 후 머지"로 동작하려면 필수 체크가 필요함 |

---

## 사용 방법

### npm 패키지
```bash
echo "@lee12sen:registry=https://npm.pkg.github.com" >> .npmrc
npm install @lee12sen/oss-week8-packages-v2
```
```js
const { greet, add } = require('@lee12sen/oss-week8-packages-v2');
greet('OSS');   // 'Hello, OSS!'
add('1', 2);    // 3
```
> GitHub Packages의 npm 패키지는 설치할 때 `read:packages` 권한의 토큰이 필요합니다.

### Docker 이미지
```bash
docker run -d -p 3000:3000 ghcr.io/lee12sen/oss-week8-packages-v2:latest
curl http://localhost:3000/health    # {"status":"ok","version":"1.0.1"}
```
