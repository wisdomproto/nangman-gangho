# 낭만강호

매화 산문에서 첫걸음을 뗀 소협 연우와 함께 백 개의 관문을 돌파해 마교에 맞서는 무협 RPG입니다. 세로형 모바일 화면과 가로 화면을 지원합니다.

[세로 화면으로 플레이](https://nangman-gangho.pages.dev/?portrait=1) · [화면 자동 맞춤](https://nangman-gangho.pages.dev/) · [무공 시연실](https://nangman-gangho.pages.dev/murim/inspection/masters/)

**게임 시작** 또는 **강호 이어하기**를 누르면 전장과 무공 준비 진행률이 표시됩니다. 이전에 받은 이미지가 브라우저 캐시에 남아 있으면 재사용합니다. 새로고침 후에는 캐시된 이미지도 화면에 그릴 수 있도록 준비하는 시간이 걸립니다.

휴대폰에서는 시작 버튼을 누르면 전체 화면을 요청합니다. 게임 중에는 오른쪽 위 메뉴에서 전체 화면을 전환할 수 있습니다. 브라우저가 이 기능을 지원하지 않으면 홈 화면에 추가한 뒤 앱으로 열어 보세요. 전장은 화면을 채우고 조작 버튼은 노치와 홈 인디케이터를 피합니다.

진행도와 초보자 안내 기록은 각 기기의 브라우저 저장소에 보관합니다. 다른 기기나 브라우저와 동기화되지 않습니다. 같은 기기에서도 테스트 사이트와 로컬 서버의 기록은 별개이며 사이트 데이터를 삭제하면 해당 기록이 사라집니다.

## 로컬 실행

Node.js 22 이상에서 실행합니다. 별도 패키지 설치나 빌드 없이 시작할 수 있습니다.

```sh
git clone https://github.com/wisdomproto/nangman-gangho.git
cd nangman-gangho
node tools/assets.mjs
node server.cjs
```

- [세로 화면으로 시작](http://127.0.0.1:8879/murim/?portrait=1)
- [창 크기에 맞춰 시작](http://127.0.0.1:8879/murim/)
- [무공 시연실](http://127.0.0.1:8879/murim/inspection/masters/)에서 무공별 동작을 느리게 재생하거나 시간 막대를 움직여 봅니다.

다른 포트를 쓰려면 `node server.cjs 8880`처럼 지정합니다. 진행도는 브라우저의 로컬 저장소에 보관되므로 같은 브라우저와 주소, 포트로 접속해야 이어서 플레이할 수 있습니다.

### 게임 이미지

원화와 스프라이트는 Cloudflare R2에 보관합니다. `node tools/assets.mjs`는 [파일 목록](art/manifest.json)을 기준으로 누락되거나 변경된 WebP만 테스트 사이트에서 내려받고 크기와 SHA-256을 검사합니다. 모든 이미지가 `art/`에 있으면 오프라인으로 검사할 수 있습니다. 다른 이미지 서버를 쓰려면 `ASSET_BASE_URL`에 해당 폴더의 HTTPS 주소를 지정합니다.

### 변경한 이미지 배포

이미지 작업용 PC에서 `art/` 바로 아래에 WebP를 저장합니다. 파일 이름에는 영문, 숫자, 밑줄, 하이픈을 쓸 수 있습니다. 확장자는 `.webp`이며 파일당 최대 16 MiB입니다.

- **코드와 이미지를 함께 수정**했다면 평소처럼 코드를 커밋하고 `git push origin main`을 실행합니다. 커밋할 때 이미지 목록도 함께 갱신됩니다.
- **이미지만 수정**했다면 `git art-push` 한 번으로 목록을 커밋하고 `main`을 푸시합니다. 다른 작업을 스테이징해 뒀어도 이미지 목록만 커밋합니다. 이미 만든 로컬 커밋도 함께 푸시됩니다.
- **새 PC에서 이미지 작업을 시작**할 때만 `node tools/art-push.mjs install`을 실행합니다. [Git 훅](https://git-scm.com/docs/githooks)과 이 저장소 전용 명령을 설치합니다. 새 공개 키가 추가되면 이미지를 수정하기 전에 `tools/art-keys.json`만 커밋하고 `main`에 푸시해 배포를 마칩니다. 개인 키는 Windows의 `%LOCALAPPDATA%\NangmanGangho` 또는 `~/.config/NangmanGangho`에 보관합니다. PC의 업로드 권한을 해제하려면 해당 공개 키를 목록에서 제거하고 배포합니다.

`main` 푸시 직전에 이 PC에서 이전 커밋과 새 커밋의 SHA-256 목록을 비교합니다. 추가·변경된 파일 중 R2에 같은 내용이 없는 경우에만 서명해서 전송합니다. [R2에 새 버전을 저장](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)하고 크기와 해시를 확인한 후 푸시를 진행합니다. 기존 버전은 유지하고 Pages 배포가 성공하면 새 이미지로 전환합니다. 로컬에서 지워도 원격 파일과 목록은 자동으로 삭제되지 않습니다.

업로드가 중단되면 `git push`로 다시 시도합니다. 훅을 건너뛰어 배포 전 검사에서 이미지 누락이 발견되면 원본이 있는 PC에서 `node tools/art-push.mjs repair`를 실행한 뒤 실패한 배포를 다시 실행합니다. 다른 PC의 변경 사항을 받은 뒤에는 `node tools/assets.mjs`로 로컬 이미지도 갱신합니다. 이 명령은 아직 커밋하지 않은 이미지 수정을 덮어쓰기 전에 중단합니다.

### Cloudflare 테스트 배포

[`main` 배포 워크플로](https://github.com/wisdomproto/nangman-gangho/actions/workflows/deploy.yml)는 푸시마다 게임 테스트를 실행하고 `dist/`를 빌드합니다. R2에서 새 버전이 확인되면 Wrangler로 기존 `nangman-gangho` Pages 프로젝트에 배포합니다. 마지막 단계에서 실제 주소의 커밋과 타이틀, 전장 배경, 주인공, 변경된 이미지의 SHA-256을 확인합니다. 같은 화면에서 **Run workflow**로 다시 실행할 수 있습니다.

- GitHub의 `production` 환경은 `main` 브랜치에만 열어 둡니다. 이 환경의 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`은 [Cloudflare 배포 단계](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)에만 전달합니다. 값이 비어 있으면 빌드까지만 진행하고 실행 요약에 배포 보류를 표시합니다.
- Cloudflare Pages의 Production 환경에서 [R2 바인딩](https://developers.cloudflare.com/pages/functions/bindings/#r2-buckets) `GAME_ART`를 `nangman-gangho-assets`에 연결합니다.
- 수동 배포가 필요할 때는 `node tools/build.mjs`를 실행해 `dist/`의 내용을 올립니다. ZIP 최상위에 `index.html`, `_routes.json`, `_worker.js`, `murim/`이 있어야 합니다.

버킷은 비공개이며 사이트의 `/murim/art/` 경로에서 목록에 등록된 WebP만 공개합니다. 파일 내용이 바뀌면 빌드 시 요청 주소의 버전도 바뀝니다.

## 플레이

- 처음 만나는 임무에서는 밝게 표시된 버튼이나 손가락을 눌러 진행합니다. 임무를 완료하면 오른쪽 **보상 받기**를 누르세요. 오른쪽 위 **게임 메뉴 → 초보자 안내**에서 손가락 안내를 끌 수 있습니다.
- **사냥 경험치**는 처치 즉시 들어오며 관문을 돌파할 때마다 한도가 올라갑니다. 1회차 1-1은 Lv.3, 2-1은 Lv.15, 3-1은 Lv.27까지입니다. 기본 전장과 관문 처치, 미사용 경험치와 전리품 보너스를 합쳐 계산합니다. 임무와 연무탑 보상으로는 한도를 넘어 성장할 수 있습니다.
- **전리품 상자**는 기본 전장에서 적 150명을 처치하면 열립니다. 사냥한 금화와 강화석, 최대 12시간 쌓이는 보너스 경험치 등은 직접 받습니다. 받은 뒤에는 다음 150명을 새로 셉니다.
- **임무**와 **연무탑**에서 후반 레벨업에 필요한 경험치를 얻습니다. Lv.40 이후에는 필요 경험치가 빠르게 늘어납니다. 받을 경험치가 있으면 강호 메뉴에 빨간 점이 표시됩니다.
- **황금전**에서 수련비를 모읍니다. 30초 안에 도적 36명을 쓰러뜨리세요. 층마다 적이 강해지고 5층마다 강적이 나옵니다. 첫 돌파 시 일반 층은 소탕의 2배, 강적 층은 3배를 받습니다. 실패하면 열쇠가 유지되므로 직전 층을 소탕해 수련한 뒤 다시 도전할 수 있습니다.
- **캐릭터**에서 경험치를 사용해 직접 레벨을 올리고 능력치를 수련합니다. 검·권갑·도 세 계열의 시험을 통과해 전직하고 9단계까지 승급할 수 있습니다.
- **무공** 54종 중 처음에는 2개를 편성합니다. Lv.3, 6, 10, 20, 30, 40에 한 칸씩 열려 최대 8개까지 쓸 수 있습니다. PC에서는 방향키 또는 WASD로 이동하고 숫자 1~8로 무공을 쓰며 스페이스로 경공을 사용합니다.
- **도전하기**를 누르면 30초 동안 관문 전투를 진행합니다. 각 전장의 다섯 번째 관문에는 중간 보스, 열 번째에는 두목이 등장합니다.

## 테스트

```sh
node --test --test-concurrency=3 "check*.mjs"
node check-growth.mjs --arts
```

전투, 전직 시험, 성장, 임무, 장비, 보상 및 저장 데이터 이전을 브라우저의 플레이 기록과 분리해 검사합니다.

로컬에서는 보상형 광고를 모의 화면으로 테스트합니다. [연동 안내](REWARDED.md)와 [Jua 글꼴 라이선스](OFL.txt)를 참고하세요.
