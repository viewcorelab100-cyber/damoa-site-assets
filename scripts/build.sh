#!/usr/bin/env bash
# dist/site.js · dist/site.css 를 src/ 에서 다시 만든다. 사용: scripts/build.sh v1.0.0
# dist 는 손으로 고치지 않는다(다음 빌드 때 덮어써짐).
set -euo pipefail
cd "$(dirname "$0")/.."
VER="${1:?버전을 주세요. 예: scripts/build.sh v1.0.0}"

# 순서 = 예전 '추가 script' 안의 블록 순서(주문 로그인 → 로그인·가입 화면 카카오 위·네이버 아래 작게(v1.0.15) → 상품 쿠폰 → UX 2차) + 주문서 결혼식 신랑측·신부측 + 당근 첫 섹션 도우미(상세 블록보다 먼저, 화면은 안 바꿈) + 보여 줄 니즈 정하기(need 없는 주소·처음 들어온 광고 기억, v1.0.13) + 결혼식·근조·개업·행사 상세 + 승진 축하 난 상세(v1.0.15, need=promotion&dg=promotion, F030·F056·E046만) + 등급 비교(v1.0.13: 상세 블록 7번 섹션 안, 이동 링크 없음 — grade_jump 뺌) + 상품 페이지 '주문 안내' 당일 마감 문구(v1.0.12) + 당근 채팅 주문 미리 채운 주문서(v1.0.16, kc 토큰 — 픽셀보다 먼저 주소에서 kc 를 지움) + 당근 전환 추적 코드(v1.0.14, 화면 안 바꿈)
# v1.0.18: 맨 앞 당근 손님 기억(karrot_ref — 다른 블록이 __dmfKarrot 을 봄), 픽셀 앞에 주문서 카카오 가입/비회원 고르기(checkout_choice — 결제 버튼 막을 때 픽셀 기록보다 먼저). CSS 맨 끝 = 고르기 블록 → 당근 손님 숨김(마지막에 둬서 이김)
# v1.0.19: 주문서 위쪽 요약(배송비·총계)을 아래쪽 실제 금액과 맞추기(order_summary_sync — 글자 감시라 순서 무관, 되살리기·당근 결제가 배송비를 다시 계산하기 전에 감시를 켜 둠)
# v1.0.20: CSS 만 — PC 주문서 결제 영역이 왼쪽 칸을 덮지 않게(order_pc_layout), 휴대폰 입력 칸 글자 16px(mobile_input_16, 아이폰 자동 확대 막기). JS 는 그대로
# v1.0.21: 주문 완료 화면 무통장 입금 전 안내(bank_wait — 제목·안내 상자·계좌번호/금액 복사·주문 취소 숨김, 무통장+미입금만, PM 12-10). 화면 글자로만 판정해 순서 무관
# v1.0.22: 주문서 핸드폰 2칸·상세주소에 다른 필수 칸과 같은 '*'(테마 class required → require.png)와 숨은 '필수' 글자(required_mark, PM 12-10). 필수 검사 규칙은 그대로, CSS 는 그대로
# v1.0.23: 입금 대기 안내를 화면 위로 — 주문번호 상자 아래 '입금 안내' 카드(주황 줄·입금 금액·입금 계좌·입금자명, 복사 버튼은 카드 안에만), 아래 표 안 상자·버튼 없앰 (PM 12-10 3차)
# v1.0.24: 맨 앞 첫 유입 경로 기억(first_touch — 다른 블록이 주소를 고치기 전에 읽음, 주문 완료 때 클러리티 태그·이벤트, 화면 안 바꿈, PM 12-10). CSS 는 그대로
# v1.0.25: 주문상세 '영수증 출력'(카드 매출전표) 버튼을 팝업(window.open) 대신 일반 링크(href·새 탭)로 — 앱 안 브라우저·팝업 차단에서 반응 없던 문제(receipt_link, PM 12-17). 주소는 버튼 onclick 에서만 읽음, CSS 는 그대로
JS_BLOCKS=(first_touch karrot_ref login_fix sns_kakao_first coupon_notice ux_round2 wedding_side holidays arrival detail_daangn need_ref detail_wedding detail_funeral detail_chukha detail_nan detail_grade notice_cutoff order_summary_sync room_ask karrot_pay checkout_choice bank_wait receipt_link required_mark karrot_pixel)
# v1.0.26: 070 전화 주문 미리 채운 주문서(karrot_pay 의 po 채널 — 탭 기록 dmf_po_v1 24시간, /karrot/po/, K 상품 이동·결제수단 고르기 없음) + first_touch 가 주문 완료 때 /ft 에 전화 주문 토큰(po)을 같이 보냄·경로 'phone_link'(PM 12-18). 블록 순서·CSS 는 그대로
# v1.0.26 (추가): 상세 블록 마감 줄이 자정~아침 8시에는 '오늘 아침 8시에 접수되어 오전 중(토·일 오후 1시 전후) 도착'으로 나옴(detail_wedding·funeral·chukha, PM 12-22)
# v1.0.27: 상세 블록 마감 줄이 공휴일(2026~2027 목록, holidays.js)도 토·일과 같은 문구로 나옴(PM 12-22). CSS 는 그대로
# v1.0.28: 도착 안내 디자인 — 주문 버튼 위 카드(B안)·첫 화면 글(E안, 접속 시각에 맞게)(arrival.js + detail_base.css .dw-arr*, PM 12-22)
# v1.0.29: 전화 주문 링크 주문서에서 층·호실·홀 따로 묻기(room_ask — karrot_pay 가 부름, PM 12-24)
# v1.0.30: 상세 블록(결혼식·근조·개업·행사) 증빙 문구 '무통장 세금계산서' → '무통장 현금영수증'(사실표 F42, PM 12-24). CSS 는 그대로
# v1.0.31: 당근 검색 광고(dg=s_…) 손님은 특별가 K 상품 없이 일반 손님 화면(karrot_ref + 로더 dg 판정식, PM 12-24). CSS 는 그대로
# CSS 순서 = 깜빡임 방지 → 회원 화면 휴대폰 보정 → 별점 숨김 → 상세 글꼴 → 상세 공통(결혼식·근조·개업·행사) → 니즈별 색 → 당근 첫 섹션 → 등급 비교 → 주문서 쿠폰 창
CSS_BLOCKS=(early member_mobile sns_kakao_first hide_stars detail_fonts detail_base@wedding detail_base@funeral detail_base@opening detail_base@event detail_base@promotion detail_base@gcc detail_base@gcf detail_wedding detail_funeral detail_daangn@wedding detail_daangn@funeral detail_daangn@opening detail_daangn@event detail_daangn@promotion detail_nan detail_grade@gcc detail_grade@gcf coupon_popup checkout_choice order_pc_layout mobile_input_16 bank_wait karrot_ref)
# 등급 비교 틀 #dmf-gcc(축하)·#dmf-gcf(근조)도 공통 레이아웃을 한 벌씩 받음(상세 블록 id 와 겹치지 않게).
# 'detail_base@니즈' = 상세 블록 공통 레이아웃을 #dmf-<니즈> 범위로 한 벌 넣음(파일 안 '#dmf-need' 를 바꿈). 색은 detail_<니즈>.css 가 정함.

mkdir -p dist
{
  echo "/* 다모아플라워 사이트 보정 묶음 ${VER} — 빌드 파일(직접 고치지 말 것). 원본: src/*.js, 만들기: scripts/build.sh */"
  echo "(function () {"
  echo "  var cs = document.currentScript;"
  echo "  if (cs && cs.src && !window.__DMF_ASSET_BASE) window.__DMF_ASSET_BASE = cs.src.replace(/dist\/site\.js(\?.*)?\$/, '');"
  echo "  window.__DMF_SITE_VER = '${VER}';"
  echo "  var blocks = [];"
  echo "  function add(name, fn) { blocks.push([name, fn]); }"
  for b in "${JS_BLOCKS[@]}"; do
    echo ""
    echo "  /* ===== src/${b}.js ===== */"
    echo "  add('${b}', function () {"
    cat "src/${b}.js"
    echo ""
    echo "  });"
  done
  cat <<'EOF'

  /* 실행 시점: 예전에는 <head> 안에서 바로 실행되며 DOMContentLoaded 때 화면을 고쳤다.
     defer 로 받은 이 파일은 그보다 앞서(문서 다 읽은 직후) 실행되므로, 테마 스크립트(jQuery ready 등)와 순서를 예전과
     맞추려고 블록 전체를 DOMContentLoaded 에 실행한다. 블록 하나가 오류 나도 다른 블록은 실행된다. */
  var ran = false;
  function runAll() {
    if (ran) return;
    ran = true;
    for (var i = 0; i < blocks.length; i++) {
      try { blocks[i][1](); } catch (e) { try { console.warn('[다모아] ' + blocks[i][0] + ' 건너뜀', e); } catch (e2) { /* 무시 */ } }
    }
  }
  if (window.__dmfDCL || document.readyState === 'complete') runAll();
  else {
    document.addEventListener('DOMContentLoaded', runAll);
    window.addEventListener('load', runAll); // 이미 DOMContentLoaded 가 지난 경우 대비
  }
})();
EOF
} > dist/site.js

{
  echo "/* 다모아플라워 사이트 보정 묶음 ${VER} — 빌드 파일(직접 고치지 말 것). 원본: src/*.css, 만들기: scripts/build.sh */"
  for b in "${CSS_BLOCKS[@]}"; do
    echo ""
    if [[ "$b" == *@* ]]; then
      echo "/* ===== src/${b%@*}.css → #dmf-${b#*@} ===== */"
      sed "s/#dmf-need/#dmf-${b#*@}/g" "src/${b%@*}.css"
    else
      echo "/* ===== src/${b}.css ===== */"
      cat "src/${b}.css"
    fi
  done
} > dist/site.css

node --check dist/site.js
echo "built ${VER}: dist/site.js $(wc -c < dist/site.js) bytes, dist/site.css $(wc -c < dist/site.css) bytes"
