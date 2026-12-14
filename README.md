# 낭만강호

매화 산문에서 첫걸음을 뗀 소협 연우와 함께 백 개의 관문을 돌파해 마교에 맞서는 무협 RPG입니다. 세로형 모바일 화면과 가로 화면을 지원합니다.

[세로 화면으로 플레이](https://nangman-gangho.pages.dev/?portrait=1) · [화면 자동 맞춤](https://nangman-gangho.pages.dev/) · [무공 시연실](https://nangman-gangho.pages.dev/murim/inspection/masters/)

휴대폰에서는 시작 버튼을 누르면 전체 화면을 요청합니다. 게임 중에는 오른쪽 위 메뉴에서 전체 화면을 전환할 수 있습니다. 브라우저가 이 기능을 지원하지 않으면 홈 화면에 추가한 뒤 앱으로 열어 보세요. 전장은 화면을 채우고 조작 버튼은 노치와 홈 인디케이터를 피합니다.

테스트 사이트와 로컬 서버는 진행도를 따로 저장합니다. 같은 기기에서도 브라우저나 접속 주소가 바뀌면 이전 기록이 보이지 않을 수 있습니다.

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

### Cloudflare 테스트 배포

[`main` 배포 워크플로](https://github.com/wisdomproto/nangman-gangho/actions/workflows/deploy.yml)는 푸시마다 게임 테스트를 실행하고 `dist/`를 빌드합니다. 테스트에 통과하면 Wrangler로 기존 `nangman-gangho` Pages 프로젝트에 배포합니다. 마지막 단계에서 실제 주소의 커밋과 타이틀, 전장 배경, 주인공 이미지의 SHA-256을 확인합니다. 같은 화면에서 **Run workflow**로 다시 실행할 수 있습니다.

- GitHub의 `production` 환경은 `main` 브랜치에만 열어 둡니다. 이 환경의 `CLOUDFLARE_ACCOUNT_ID`와 `CLOUDFLARE_API_TOKEN`은 [Cloudflare 배포 단계](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/)에만 전달합니다. 값이 비어 있으면 빌드까지만 진행하고 실행 요약에 배포 보류를 표시합니다.
- Cloudflare Pages의 Production 환경에서 [R2 바인딩](https://developers.cloudflare.com/pages/functions/bindings/#r2-buckets) `GAME_ART`를 `nangman-gangho-assets`에 연결합니다.
- 이미지를 교체했다면 `art/`에 전체 WebP 파일이 있는지 확인합니다. 저장소 루트에서 `node tools/assets.mjs --manifest`로 목록을 갱신하고 변경한 WebP를 버킷 최상위에 올린 다음 목록을 푸시합니다. 배포 워크플로는 R2에 파일을 쓰지 않습니다.
- 수동 배포가 필요할 때는 `node tools/build.mjs`를 실행해 `dist/`의 내용을 올립니다. ZIP 최상위에 `index.html`, `_routes.json`, `_worker.js`, `murim/`이 있어야 합니다.

버킷은 비공개이며 사이트의 `/murim/art/` 경로에서 목록에 등록된 WebP만 공개합니다. 파일 내용이 바뀌면 빌드 시 요청 주소의 버전도 바뀝니다.

## 플레이

- **기본 전장**에서 자동 사냥하거나 드래그로 연우를 이동합니다. 적 150명을 처치하면 전리품 상자가 열립니다. 받은 뒤에는 다음 150명을 새로 셉니다.
- **캐릭터**에서 경험치를 사용해 직접 레벨을 올리고 능력치를 수련합니다. 검·권갑·도 세 계열의 시험을 통과해 전직하고 9단계까지 승급할 수 있습니다.
- **무공** 54종 중 최대 8개를 편성합니다. PC에서는 방향키 또는 WASD로 이동하고 숫자 1~8로 무공을 쓰며 스페이스로 경공을 사용합니다.
- **도전하기**를 누르면 30초 동안 관문 전투를 진행합니다. 각 전장의 다섯 번째 관문에는 중간 보스, 열 번째에는 두목이 등장합니다.

## 테스트

```sh
node --test --test-concurrency=3 "check*.mjs"
node check-growth.mjs --arts
```

전투, 전직 시험, 성장, 임무, 장비, 보상 및 저장 데이터 이전을 브라우저의 플레이 기록과 분리해 검사합니다.

로컬에서는 보상형 광고를 모의 화면으로 테스트합니다. [연동 안내](REWARDED.md)와 [Jua 글꼴 라이선스](OFL.txt)를 참고하세요.
