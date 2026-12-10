# damoa-site-assets

다모아플라워 쇼핑몰(영카트)에 붙이는 **화면 보정 스크립트·스타일 묶음**입니다.
쇼핑몰 관리자 > 기본환경설정 > '추가 script, css' 칸에는 짧은 불러오기 코드만 두고, 실제 내용은 이 저장소의 태그 버전을 jsDelivr로 받아 씁니다.
(이 저장소는 공개입니다. 비밀번호·키·주문/손님 정보는 절대 넣지 않습니다.)

## 들어 있는 것

| 파일 | 하는 일 |
|---|---|
| `src/login_fix.js` | 주문 경로 로그인 화면 정리(카카오·네이버·비회원), 가입완료 쿠폰 카드, 가입 뒤 주문 이어가기 |
| `src/coupon_notice.js` | 상품 페이지 비회원 쿠폰 안내 띠·바로구매 꼬리표 |
| `src/ux_round2.js` | 카톡 말풍선 접기, 상품 페이지 아래 고정 바로구매 바, 주문서 리본 도우미 등 |
| `src/wedding_side.js` | 주문서: 장바구니에 축하 상품(`it_id` 가 C…, 또는 상품명에 '축하')이 있으면 받으시는 분 이름 위에 [신랑측]·[신부측]·[결혼식 아님] 필수 선택. 고르기 전 결제 버튼은 막고 안내, 신랑측·신부측은 받는 분 이름 앞에 붙임. 근조만 있으면 안 보임(스타일은 스크립트 안) |
| `src/member_mobile.css` | 회원 화면 휴대폰 폭 보정 |
| `src/hide_stars.css` | 별점 표시 숨김 |
| `src/early.css` | 깜빡임 방지(불러오기 코드가 붙이는 표시와 짝) |
| `src/detail_wedding.js` / `.css` | 결혼식 화환 상세 블록 — `item.php?it_id=C200·C203·C204&need=wedding` 에서만 표시 |
| `src/detail_base.css` · `detail_fonts.css` | 상세 블록 공통 레이아웃(결혼식·근조 같음)·글꼴. 빌드 때 `#dmf-need` 를 `#dmf-wedding`·`#dmf-funeral` 두 벌로 넣음. 니즈별 `detail_*.css` 는 **색 토큰만** |
| `src/detail_chukha.js` | 개업·행사 상세 블록 — `item.php?it_id=C200·C203·C204&need=opening` / `need=event`. 결혼식과 디자인·색 같음(글만 다름), 사진은 `img/detail_wedding/` 재사용 |
| `src/detail_funeral.js` / `.css` | 근조화환 상세 블록 — `item.php?it_id=B200·B203·B205&need=funeral` 에서만 표시(B204 흰 국화는 제외) |
| `src/detail_daangn.js` / `.css` | 당근 광고 전용 첫 섹션 — 위 상세 블록 주소에 `dg=opening·promotion·exhibition·wedding·funeral` 이 같이 있으면(짝: promotion·exhibition→need=event) 1번 섹션 머리를 현장 사진 첫 화면 + '주문 전 Check' 망설임 섹션으로 바꿈. 상세 블록보다 먼저 실행되어 `window.__dmfDg` 만 정의, 옵션 카드·쿠폰 로그인 복귀·가입완료 돌아가기에 dg 유지. dg 없거나 짝이 안 맞으면 그대로 |
| `src/detail_grade.js` / `.css` | 등급 비교 블록(v1.0.10~v1.0.13) — 축하 `C200·C203·C204`(주황 `#dmf-gcc`)·근조 `B200·B203·B205`(남색 `#dmf-gcf`)에서만. 상세 블록이 뜨면(need 있음 또는 need 없음 → need_ref 니즈) **7번 섹션 카드 뒤·쿠폰 앞**에 사진 카드 없이, 상세 블록이 없으면(need 가 안 맞는 값) 상품정보 탭 머리(`#sit_tab`) 바로 위에 사진 카드 포함. **블록 안 이동(링크·보기 버튼) 없음**(v1.0.13, v1.0.11 의 `#dmf-buy`·`grade_jump.js` 는 뺌). 고급 강조·'추천'은 늘 고급, 현재 상품만 '지금 보고 계신 상품'. 축하 고급 줄 장소 낱말은 니즈 따라(식장·매장·행사장) |
| `src/need_ref.js` | (v1.0.13) 상품 페이지에서 `window.__dmfNeed` 만 정의(화면은 안 바꿈). 주소에 이 상품에 맞는 need 가 있으면 탭 sessionStorage `dmf_need_ref`(need·dg·시각, 2시간)에 기억. 주소에 need 가 없으면 축하 3상품 = 기억한 축하 니즈 또는 wedding, 근조 3상품 = funeral 로 상세 블록·등급 비교를 보여 줌(화면만 — 카드·쿠폰 복귀 주소에 need·dg 안 붙임, 복귀 localStorage 안 씀, 주소 안 바꿈). need 가 안 맞는 값이면 지금처럼 상세 블록 없음 |
| `src/notice_cutoff.js` | (v1.0.12) 상품 페이지(`/shop/item.php`) 아래 테마 고정 '주문 안내'에서 제목에 '9시'가 든 줄 하나만 글 교체 — 제목 `<b>저녁 7시</b> 이후 주문은 <b>다음 날 배송</b>됩니다.`, 설명 '평일 저녁 7시 이후 주문은 다음 날 오전 중, 주말·공휴일은 다음 날 오후 1시 전후에 배송됩니다.'(PM 확정 사실: 당일 마감 저녁 7시). 다른 줄·디자인 그대로. 첫 화면 밖이라 숨김 CSS 없음 → 실패해도 원래 글 그대로 |
| `src/first_touch.js` | (v1.0.24) 첫 유입 경로 → 주문 잇기(화면 안 바꿈, 관리자 `/adm` 제외, 빌드 맨 앞). 들어올 때 주소·referrer 의 유입 표시(네이버 광고 `NaPm` 의 ct·ci·hk·tr, 당근 `kmckid`·`kmctc`·`dg`, 당근 채팅 결제 kc 여부, 블로그 `pc`, `src`·`utm_*`, 외부 referrer 호스트 — 결제사·로그인 화면에서 돌아온 것 제외)를 localStorage `dmf_ft` 하나에 저장: `first`(30일 지나면 다음 유입이 새로 씀)·`last`·최근 3개 `touches`·보낸 주문번호 `sent`. 내부 이동·직접 방문·새로고침은 안 셈, 입력값(이름·전화·주소)은 안 읽음. 주문 완료(`orderinquiryview.php?od_id=`, 당근 픽셀과 같은 '방금 주문' 판정, 같은 주문번호 1번)에 클러리티 태그 `dmf_od`·`ft_src`·`ft_at`·`ft_id`·`ft_lp`·`ft_ct`·`ft_days`·`lt_*`·`ft_path`·`ft_ver` + 이벤트 `dmf_purchase`·`dmf_ft_<구분>`·`dmf_lt_<구분>`. 시험용 기록 `window.__dmfFtLog` |
| `src/karrot_pixel.js` | (v1.0.14) 당근 전환 추적 코드(픽셀 '다모아플라워', ID `1796696734972862001`) — 모든 화면 ViewPage, 상품 페이지 ViewContent(상품코드·가격), 장바구니·바로구매 제출 AddToCart, 주문서 결제 버튼 때 금액 기록 → 주문 완료(`orderinquiryview.php?od_id=`) Purchase(총 결제금액, 같은 주문번호 1번만). 화면은 안 바꿈. 시험용 기록 `window.__dmfKpLog` |
| `src/karrot_pay.js` | (v1.0.16) 당근 채팅 주문 결제 링크 — 상품 페이지 주소에 `kc=<토큰>`(문자로 받은 주소)이 있으면 kc 를 탭 sessionStorage 에 맡기고 주소에서 지운 뒤, 우리 서버 `GET https://kakao-bot.viewcorelab.com/karrot/order/<토큰>`(읽기 전용, 사이트 출처만 CORS)에서 주문 내용을 받아 원래 바로구매를 한 번 누름 → 로그인 화면은 카카오 가입 블록을 숨기고 비회원 안내 한 줄 → 주문서에서 상품이 같을 때만 희망배송일·시간·리본·받는 분(결혼식은 신랑측·신부측 버튼)·주소·주문자(빈 칸만)·신용카드를 채우고 추가 배송비 계산. 비밀번호·이메일·동의·결제는 손님. 만료·결제됨이면 안내 한 줄. 손님 정보는 저장 안 함(토큰·상품코드만). 당근 픽셀보다 먼저 실행 |
| `src/karrot_ref.js` / `.css` | (v1.0.18) 당근 손님 기억(`dg=`·`kc` → 탭 sessionStorage `dmf_karrot_ref` 2시간, `window.__dmfKarrot`) + 당근 특별가 K 상품(B200K·B203K·B205K·C200K·C203K·C204K) 처리: K 페이지 가격 빗금·안내 한 줄·옵션 카드 K 링크, 메인 진열·목록·검색·관련 상품·이전/다음 상품의 K 카드와 메뉴 '당근전용'(h0) 숨김(관리자 칸 로더 인라인 CSS 가 먼저, 여기는 `:has()` 안 되는 브라우저 대비). 당근 손님은 카카오 쿠폰 숨김·당근 채팅 버튼 |
| `src/checkout_choice.js` / `.css` | (v1.0.18) 주문서 맨 아래 '카카오 가입 / 비회원 구매' 고르기 블록 — 카카오로 갈 때 주문서 칸 저장·돌아오면 되살리기(비밀번호는 저장 안 함), 비회원 비밀번호 = 휴대폰 뒤 4자리 자동(손님이 고치면 그대로). 비회원 로그인 화면 건너뛰기는 관리자 칸 로더 인라인 |
| `src/order_summary_sync.js` | (v1.0.19) 주문서(`/shop/orderform.php`, 휴대폰·PC, 회원·비회원) 위쪽 요약(휴대폰 `#m_sod_bsk_tot` / PC `#sod_bsk_tot`)의 '배송비'·'총계'(`#ct_tot_price`) 글자를 아래쪽 실제 값과 맞춤 — 총계 = 아래 '총 주문금액'(`#od_tot_price`) 숫자 그대로, 배송비 = 처음 위쪽 배송비 + 숨은 칸 `od_send_cost2`. 아래쪽 글자 변화를 MutationObserver 로 따라감(테마 함수는 안 건드림). 숨은 입력값·결제 금액은 안 바꿈, 못 찾으면 그대로 |
| `src/order_pc_layout.css` | (v1.0.20) PC 주문서(`#sod_frm.sod_frm_pc`)만 — 오른쪽 결제 영역을 늘 370px 로 두고 왼쪽 단(최대 1000px)이 줄어들게. 테마는 화면 폭 약 1530px 미만에서 결제 영역만 줄였다가, 스크롤로 따라다닐 때(fixed)·바닥에 멈출 때(absolute) 370px 로 돌아가 왼쪽 입력 칸 오른쪽 위 필수 '*'·'주소 검색' 버튼·고르기 블록 오른쪽을 덮었다(1280 화면 250px, 1440 화면 90px). 좁아진 왼쪽 단에서 '영수증 요청' 고르기는 낱말 단위로 다음 줄. 1530px 이상 화면은 그대로 |
| `src/mobile_input_16.css` | (v1.0.20) 휴대폰·태블릿(폭 767px 이하 또는 터치 화면) 사이트 전체 글자 입력·선택·글상자 글자 16px — 아이폰 사파리가 16px 미만 칸을 누르면 화면을 확대하던 것 막음(주문서 칸이 모두 14px 였음). viewport 는 그대로(손가락 확대 가능) |
| `img/daangn/` | 당근 첫 섹션 현장 사진 5장(AI 연출 이미지, 1000px WebP q82, 화면에 '연출 이미지' 표시) |
| `img/detail_funeral/` | 근조 블록 상품 사진 3장 + 시계 이모지(Fluent 3D, MIT). 나머지 이모지는 `img/detail_wedding/emoji/` 를 같이 씀 |
| `img/detail_wedding/` | 결혼식 블록 이미지(상품 사진, Fluent 3D 이모지 — MIT, `emoji/LICENSE.txt`) |
| `dist/site.js`, `dist/site.css` | **사이트가 실제로 받는 파일**(src 를 이어 붙인 빌드 결과) |

- JS 블록은 하나씩 `try/catch` 로 감싸 한 블록 오류가 다른 블록을 멈추지 않습니다.
- 실행 시점: 예전처럼 `DOMContentLoaded` 때 모든 블록을 실행합니다(테마 스크립트와 순서 유지). `<head>` 에서 바로 해야 했던 깜빡임 방지 두 가지만 불러오기 코드(인라인)가 먼저 처리합니다.
- 배송 사진(결혼식·근조 각 4장)은 이 저장소에 넣지 않고 사이트 배송갤러리 원본 주소를 그대로 쓰며, 화면에서만 잘라 보여 줍니다.

## 새 버전 내보내기
1. `src/` 를 고칩니다(`dist/` 는 직접 고치지 않음).
2. `scripts/build.sh v1.0.1` → `dist/` 다시 만들기.
3. 커밋 → `git tag v1.0.1` → `git push && git push --tags`.
4. 확인: `https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.1/dist/site.js` 가 200·새 내용인지.
5. 관리자 '추가 script' 의 주소 두 곳(`@v1.0.0` → `@v1.0.1`)과 주석의 버전을 바꿔 저장(저장은 PM).

태그 주소는 한 번 받으면 바뀌지 않습니다(jsDelivr 영구 캐시). 같은 태그를 다시 쓰지 말고 항상 새 번호를 씁니다. 브랜치 주소(`@main`)는 12시간 캐시라 쓰지 않습니다.

## 되돌리기
- **이전 버전으로:** '추가 script' 의 `@vX.Y.Z` 를 이전 태그로 바꿔 저장.
- **외부 파일 전체를 끄기:** '추가 script' 에서 `[다모아] 외부 파일 … 시작` ~ `끝` 줄을 지우고, 기획 저장소의 `assets/site_fix/backup_cf_add_script_2026-12-04_before_external.txt` 에서 `[다모아]` 블록들을 그 자리에 다시 붙여 저장(전환 전 상태 그대로).

## jsDelivr 가 안 될 때
불러오기에 실패하면 사이트는 **원래 테마 그대로** 동작합니다(쿠폰 띠·고정 바·로그인 화면 정리·결혼식 블록 같은 보정만 빠짐). 주문·결제는 테마 기능이라 영향 없습니다.
CSS 는 `<head>` 에서 받는 일반 스타일시트라 jsDelivr 가 매우 느리면 첫 화면 표시가 늦어질 수 있습니다(실패하면 바로 건너뜀).
