# ORE Pricer — USD/VND FX Forward & VND 국채 평가 웹 앱

Open Source Risk Engine (ORE) 서버 바이너리를 그대로 활용하면서, XML을 직접 편집하지 않고 **폼 입력 + 시나리오 테스트 + 동적 결과 대시보드**로 USD/VND 선물환(FX Forward) 및 VND 고정금리 국채(Bond)를 평가하는 웹 애플리케이션입니다.

## 주요 기능

- **포트폴리오 관리**: 다건의 `FxForward` 및 `VND Fixed Bond` 거래를 추가·복제·활성/비활성화하여 한 번에 평가
- **자동 XML / Market 생성**: 평가기준일(`asofDate`), 거래 내역, 시장데이터, 커브 설정(`curveconfig.xml`, `todaysmarket.xml`, `conventions.xml`, `pricingengine.xml`)을 실시간 생성 및 동기화
- **시장데이터 & 시나리오 쇼크**: USD/VND Spot·Forward Points, USD SOFR OIS 커브, VND 국채 제로 커브 편집, 엑셀 붙여넣기(`Tenor [Tab] 값`), 병렬 쇼크(FX %, bp) 테스트 및 직전 결과 대비 `Δ NPV` 비교
- **동적 결과 대시보드**: 거래별/포트폴리오 NPV, 채권 Clean/Dirty Price·경과이자, FX Forward 이론 선물환율 비교, 현금흐름 스케줄(테이블/차트/CSV), 부트스트랩 커브 차트(Zero Rate % / Discount Factor)
- **생성 XML & ORE 로그 뷰어**: 내부 생성 입력 파일과 서버 `log.txt` / 원본 CSV를 언제든 확인 및 다운로드

## 로컬 실행

```bash
npm install
npm run dev
```

로컬에서 `ore-sample/backend` 서버를 함께 띄운 경우 기본 Vite 프록시(`/api -> http://localhost:8080`)로 연결됩니다. 운영 서버(`https://api.no-1.top/ore/api`)에 연결하려면 우측 상단 설정 아이콘에서 API URL을 선택하세요.

## 테스트 및 빌드

```bash
npm run test
npm run build
```

## 배포 태그 규칙

`master` 푸시만으로는 자동 배포되지 않으며, 아래 태그를 푸시하면 GitHub Actions 워크플로가 실행됩니다.

- **프론트엔드 (Netlify → `https://ore.no-1.top/`)**: `fe-v*` 태그 푸시 (`.github/workflows/frontend-netlify.yml`)
  ```bash
  git tag fe-v1.0.5
  git push origin fe-v1.0.5
  ```
- **백엔드 (운영 서버 → `https://api.no-1.top/ore/api`)**: `be-v*` 태그 푸시 (`.github/workflows/deploy-backend.yml`)
  ```bash
  git tag be-v1.1.0
  git push origin be-v1.1.0
  ```

> 백엔드에는 Stateless v2 엔드포인트(`GET /api/v2/health`, `POST /api/v2/valuate`)가 필요합니다.
