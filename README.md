# QUOC 코리아 거래처 (quoc.rubisupply.com)

루비서플라이 거래처용 QUOC 원페이지 정적 사이트입니다. quoc.rubiworkshop.com(소비자용)과 같은 디자인 체계(영문 Pretendard · 한글 에스코어 드림, 웨이트 400, 흑백과 얇은 라인, 각진 버튼)를 씁니다.

## 섹션
1. **News** 주요 뉴스 히어로 슬라이드 (quoc.rubiworkshop.com · 루비워크샵 메인 히어로와 같은 구조). `index.html`의 `.rh-slide`와 `.rh-dots` 버튼을 짝으로 추가·삭제합니다. 7초마다 넘어가고, 멈춤 버튼과 스와이프가 있습니다.
2. **2027 Pre-order** 거래처 프리오더 조건, 모델별 공급가, 주문 순서. 기준은 my.rubiworkshop.com 브랜드전략 QUOC '2027 프리오더'와 PRICE MANAGEMENT_QUOC(2026by2026 v5 - my27). 서플라이 순이익률 같은 내부 숫자는 넣지 않습니다.
3. **Dealer Map** my.rubiworkshop.com 전략상황판 › 요헤미티 '거래처 구성'과 같은 구조(지도 + 아코디언). 지역을 누르면 확대되고, 점을 누르면 목록에서 해당 매장이 강조됩니다.

## 딜러 수정
1. `data/dealers.json`을 고칩니다. 좌표는 위도·경도(lat, lon)로 넣으면 지도 좌표로 바뀝니다.
   - `type`: `certified`(QUOC 인증 딜러, 골드 점) · `showroom`(루비서플라이 쇼룸, 루비 사각형) · `carrier`(QUOC 취급 매장, 작은 검정 점)
   - `label`: `always`(항상 이름 표시) · `zoom`(2배 확대부터) · `zoom2`(5배 확대부터, 서울 도심처럼 붙어 있는 곳)
   - `anchor`: `start`(오른쪽) · `end`(왼쪽) · `below`(아래)
   - `recruit`: 2027 신규 딜러 모집 지역(점선 원, `r`은 지도 단위 반지름)
2. `python3 tools/build.py`를 실행하면 `index.html`의 build 표시 사이(요약 숫자, 지도, 목록, 구조화 데이터)와 `sitemap.xml`의 lastmod가 갱신됩니다.

지도 바탕 `assets/korea.svg`와 확대 스크립트 `assets/map.js`는 my.rubiworkshop.com `strategy/`의 것을 옮겨 왔습니다(경계 출처 vuski/admdongkor, Natural Earth).

## 배포
GitHub Pages: Settings → Pages → Deploy from a branch, main / (root). DNS에 `quoc` CNAME을 `sereno-kwon.github.io`로 추가하고 Custom domain에 `quoc.rubisupply.com`을 넣습니다(CNAME 파일 포함). Cloudflare Pages로 올릴 때도 빌드 없이 루트를 그대로 배포하면 됩니다.

## 검색 차단
공급가와 마진이 있는 거래처용 사이트라 모든 페이지에 `noindex,noarchive`를 넣어 구글·네이버 검색에 나오지 않게 합니다(2026-12-30). 새 페이지를 만들 때도 같은 태그를 넣습니다. `robots.txt`로 막으면 검색로봇이 이 태그를 읽지 못하므로 `robots.txt`는 열어 두고, `sitemap.xml`은 이미 잡힌 페이지가 빨리 빠지도록 남겨 둡니다. 주소를 아는 사람은 그대로 볼 수 있습니다.

## 페이지 정보
canonical, description, Open Graph · 트위터 카드(`images/og.jpg`), 구조화 데이터(Organization, WebPage, 인증 딜러 ItemList), 이미지 alt, `sitemap.xml` · `robots.txt`. 슬라이드·표·딜러 목록은 모두 HTML에 들어 있어 자바스크립트 없이도 보입니다.
