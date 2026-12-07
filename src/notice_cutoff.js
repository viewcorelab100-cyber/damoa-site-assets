/* 다모아플라워 상품 페이지 '주문 안내' 당일 마감 문구 (v1.0.12, PM 결정 — 당일 배송 마감 저녁 7시)
 * 하는 일
 *  - /shop/item.php 의 테마 고정 '주문 안내'(.gt-notice, 호스팅 업체가 박아 둔 것이라 관리자 칸 없음) 중
 *    제목(.gt-notice__tit)에 '9시'가 들어 있는 줄 하나만 글을 바꾼다. 다른 줄·아이콘·디자인(<b> 굵게 방식)은 그대로.
 *      제목: <b>저녁 7시</b> 이후 주문은 <b>다음 날 배송</b>됩니다.
 *      설명: 평일 저녁 7시 이후 주문은 다음 날 오전 중, 주말·공휴일은 다음 날 오후 1시 전후에 배송됩니다.
 *  - 근거: 사실표 당일 마감 저녁 7시, 19시 이후 평일 다음 날 오전 중 / 주말·공휴일 다음 날 오후 1시 전후(PM 확정).
 *  - 깜빡임: 이 안내는 상품정보 탭 안 아래쪽(첫 화면 밖)이라 숨김 CSS 를 쓰지 않는다 → 스크립트가 실패해도 원래 글이 그대로 보임.
 *  - 휴대폰·PC 같은 마크업. 두 번 실행되어도 한 번만 바뀜('9시'가 없어지므로).
 * 오류가 나면 아무것도 하지 않는다(테마 원래 글 그대로).
 */
(function () {
  'use strict';
  try {
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    var TIT = '<b>저녁 7시</b> 이후 주문은 <b>다음 날 배송</b>됩니다.';
    var DSC = '평일 저녁 7시 이후 주문은 다음 날 오전 중, 주말·공휴일은 다음 날 오후 1시 전후에 배송됩니다.';
    var tits = document.querySelectorAll('.gt-notice .gt-notice__row .gt-notice__tit');
    for (var i = 0; i < tits.length; i++) {
      var t = tits[i];
      if ((t.textContent || '').indexOf('9시') === -1) continue;
      var row = t.closest ? t.closest('.gt-notice__row') : t.parentNode && t.parentNode.parentNode;
      if (!row) continue;
      t.innerHTML = TIT;
      var d = row.querySelector('.gt-notice__dsc');
      if (d) d.textContent = DSC;
      row.setAttribute('data-dmf-notice', 'cutoff7');
    }
  } catch (e) { /* 무시 — 원래 글 그대로 */ }
})();
