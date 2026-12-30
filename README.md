# 게이트 앞 7kg

AI가 추천한 기내용 캐리어를 내가 탈 항공사의 규격 틀에 넣어 보는 웹입니다. 크기가 맞는지, 빈 가방 무게를 빼면 짐을 몇 kg 담을 수 있는지 알려줍니다.

**[사이트 열기: gate-7kg.vercel.app](https://gate-7kg.vercel.app)**

[![시연 영상 보기](docs/demo/poster.jpg)](docs/demo/gate-7kg-demo.mp4)

GenRank.com 공모전 2027 개발 트랙 출품작입니다. 추천 데이터 출처: GenRank.com

- 질문: [출장이 잦은 사람에게 좋은 기내용 캐리어는?](https://www.genrank.com/ko-kr/q/carry-suitcases-frequent-flyers-ko)
- 분야: [캐리어 및 여행가방](https://www.genrank.com/ko-kr/c/products-fashion-luggage)

## 화면

휴대폰 화면을 먼저 만들었습니다. 폭 320, 360, 390, 768, 1280px에서 가로로 넘치지 않는지 확인했습니다.

| 첫 화면 | 항공편으로 재는 장면 | 3D를 못 불러왔을 때 | 저장과 전날 알림 |
| --- | --- | --- | --- |
| ![휴대폰 첫 화면](docs/screens/phone-home.png) | ![휴대폰에서 편명을 넣고 탑승구에서 가방을 재는 장면](docs/screens/phone-flight.png) | ![휴대폰에서 3D 대신 그림과 다시 불러오기 단추가 나온 화면](docs/screens/phone-fallback.png) | ![휴대폰에서 결과를 저장하고 알림을 만드는 화면](docs/screens/phone-keep.png) |

![넓은 화면](docs/screens/desktop.png)

### 전체 표

[AI가 추천한 캐리어와 항공사의 모든 조합](https://gate-7kg.vercel.app/table)을 한 표에서 봅니다. 숫자는 데이터가 바뀌면 다시 계산됩니다.

![휴대폰에서 본 전체 표](docs/screens/phone-table.png)

### 문제가 생겼을 때

| 상황 | 화면 |
| --- | --- |
| 3D가 늦게 옴 | 치수 그림을 먼저 보여 주고 불러오는 중이라고 알림 |
| 3D를 못 불러옴 | 그림과 판정은 그대로 두고 다시 불러오기 단추 표시 |
| 검색 결과나 편명이 없음 | 없는 이유와 다음에 할 일을 안내 |
| GenRank API 오류나 빈 응답 | 지난 데이터를 유지하고, 측정 주로부터 14일이 넘으면 오래된 데이터라고 표시 |
| 없는 주소 | 첫 화면 검색과 치수 직접 입력으로 안내 |

## 실행

Node.js 24 이상이 필요합니다. 수집된 데이터가 저장소에 들어 있어 API 키 없이 실행됩니다.

```bash
npm ci
npm run dev
```

| 명령 | 하는 일 |
| --- | --- |
| `npm test` | 판정 계산과 데이터 정리 검사 |
| `npm run build` | 전체 페이지 생성 |
| `npm run genrank` | GenRank 최신 주 데이터 수집. `.env.local`에 `GENRANK_API_KEY` 필요 |

## 데이터

| 파일 | 내용 | 출처 |
| --- | --- | --- |
| `data/genrank.json` | 추천에 나온 횟수, AI 이름, 측정 주 | GenRank API |
| `data/bags.json` | 캐리어 치수와 무게 | 제조사 공식 페이지 |
| `data/airlines.json` | 기내 수하물 규정 | 항공사 공식 페이지 |

사용한 GenRank API

- `GET /api/v2/questions/carry-suitcases-frequent-flyers-ko/results`
- `GET /api/v2/runs`

API는 수집할 때만 호출합니다. 방문자의 브라우저에는 키가 전달되지 않습니다. GitHub Actions가 매주 월요일 새 데이터를 받으며, 측정이 끝나지 않았거나 응답이 비어 있으면 지난주 데이터를 유지합니다. 자동 수집을 쓰려면 저장소 비밀 값에 `GENRANK_API_KEY`를 등록하세요.

### 캐리어나 항공사 추가

해당 JSON에 항목을 추가합니다. `source`와 `checkedAt`은 필수입니다. 공식 치수를 찾지 못하면 추정하지 말고 `null`로 두세요. 화면에는 "치수 확인 필요"로 나옵니다. `genrank`에는 GenRank에서 그 제품을 가리키는 이름(slug)을 모두 적습니다. AI 답변에 나오지 않은 캐리어는 빈 배열로 두며, 검색에서 "그 밖의 캐리어"로 나뉩니다. `alias`에는 검색할 때 쓸 다른 이름을 적습니다. 공식 페이지를 직접 열지 못해 검색엔진에 저장된 내용으로 확인했다면 `via`를 `"search"`로 적습니다.

### 항공편 읽기

편명이나 예매 내역을 붙여넣으면 `lib/flight.ts`가 항공사와 기종을 찾습니다. 브라우저 안에서만 읽으며 원문은 저장하거나 보내지 않습니다. 편명만 있으면 기종은 알 수 없어서 직접 고르게 합니다. 실시간 운항 정보는 쓰지 않습니다.

## 판정 방법

- 가방의 세 변과 허용되는 세 변을 긴 순서로 놓고 비교합니다.
- 대한항공처럼 "치수 또는 세 변의 합"인 곳은 하나만 맞으면 통과입니다. 둘 다 요구하는 곳은 모두 맞아야 합니다.
- 추천 횟수는 AI별로 가장 많이 나온 표기 하나만 셉니다. 실제 횟수보다 적을 수는 있어도 부풀려지지 않습니다.
- 3D 가방의 모양은 예시입니다. Tripo로 만들었고 크기만 제조사 치수에 맞췄습니다.

탑승 여부는 공항 직원이 최종 결정합니다.
