/* 다모아플라워 상품 페이지 쿠폰 안내 (v5d, 2026-12-02, PM 지시 — 상품 페이지 표시는 카카오 노랑, v5c와 같음)
 * 설치 위치: 관리자 > 기본환경설정 > 추가 script, css (모든 페이지 <head>)
 * 하는 일: /shop/item.php 에서 로그인 안 한 손님에게만
 *   1) 상품 사진 위(사이트 머리 바로 아래)에 얇은 띠 한 줄: [쿠폰] 카카오로 가입하면 5,000원 할인쿠폰 바로 지급
 *      (예전 '가격 아래 한 줄'은 없앰 — 안내는 하나만)
 *   2) 원래 '바로구매' 버튼 테두리 위에 작은 꼬리표: 카카오 가입 시 5,000원 할인
 *      (버튼이 하는 일·누르는 자리는 그대로. 꼬리표는 눌러지지 않음. 휴대폰에서 버튼이 좁으면 꼬리표가 왼쪽 버튼 테두리 위까지 살짝 걸침)
 *   ※ 화면 아래 고정 바로구매 바의 꼬리표는 'UX 2차' 스크립트가 바를 만들 때 같이 붙임.
 *   근거: 신규회원 쿠폰 F22(5,000원·최소 주문 없음·30일), 소셜(네이버) 가입 회원 자동 지급 기록 12-02 확인.
 *         카카오 가입도 같은 경로로 지급된다고 봄 [추정].
 * 회원(g5_is_member 값 있음)에게는 아무것도 보이지 않음. 두 번 실행되어도 한 번만 적용.
 * 지우는 법: 추가 script 에서 '[다모아] 상품 쿠폰 안내 시작'~'끝' 줄까지 지우면 원래대로.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfCouponNoticeV5) return;
    window.__dmfCouponNoticeV5 = true;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    if (window.__dmfKarrot && window.__dmfKarrot.is()) return; // v1.0.18: 당근 손님에게는 카카오 가입 쿠폰 안내를 만들지 않음(PM 12-09)

    var CSS = [
      '#dmf-coupon-top{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin:0;padding:8px 16px;background:#FFF7B8;border-bottom:1px solid #F2DF5C;color:#191919;font-size:14px;font-weight:700;line-height:1.35;letter-spacing:-.2px;text-align:center;word-break:keep-all}',
      '#dmf-coupon-top .dmf-cp-tag{flex:0 0 auto;padding:2px 8px;border-radius:10px;background:#FEE500;color:#191919;border:1px solid #191919;font-size:12px;font-weight:700;line-height:1.4}',
      '#sit_ov_btn .sit_btn_buy.dmf-has-tail{position:relative;overflow:visible}',
      '.dmf-buy-tail{position:absolute;top:-11px;right:-2px;z-index:2;display:inline-block;max-width:none;padding:2px 8px;border-radius:10px;background:#FEE500;color:#191919 !important;box-shadow:0 1px 3px rgba(0,0,0,.18);font-size:11px;font-weight:700;line-height:1.4;letter-spacing:-.2px;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.15);pointer-events:none;text-indent:0}'
    ].join('\n');

    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function addStyle() {
      if (document.getElementById('dmf-coupon-style')) return;
      var st = document.createElement('style');
      st.id = 'dmf-coupon-style';
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    function span(cls, text) { var n = document.createElement('span'); n.className = cls; n.textContent = text; return n; }

    function topStrip() {
      if (document.getElementById('dmf-coupon-top')) return;
      var anchor = document.getElementById('sit') || document.getElementById('sit_ov_from');
      if (!anchor || !anchor.parentNode) return;
      var bar = document.createElement('div');
      bar.id = 'dmf-coupon-top';
      bar.setAttribute('role', 'note');
      bar.appendChild(span('dmf-cp-tag', '쿠폰'));
      bar.appendChild(span('dmf-cp-text', '카카오로 가입하면 5,000원 할인쿠폰 바로 지급'));
      anchor.parentNode.insertBefore(bar, anchor);
    }

    function buyTail() {
      var form = document.forms.fitem;
      var btn = form && form.querySelector('#sit_ov_btn .sit_btn_buy, button.sit_btn_buy');
      if (!btn || btn.querySelector('.dmf-buy-tail')) return;
      btn.className += ' dmf-has-tail';
      var t = span('dmf-buy-tail', '카카오 가입 시 5,000원 할인');
      t.setAttribute('aria-hidden', 'true'); // 버튼 이름은 '바로구매' 그대로(읽기 프로그램용)
      btn.appendChild(t);
    }

    function run() {
      try {
        if (isMember()) return; // 회원에게는 안 보임
        // 예전 판(가격 아래 한 줄)이 남아 있으면 지움 — 안내는 하나만
        var old = document.getElementById('dmf-coupon-line');
        if (old && old.parentNode) old.parentNode.removeChild(old);
        addStyle();
        try { topStrip(); } catch (e) { /* 이 부분만 건너뜀 */ }
        try { buyTail(); } catch (e) { /* 이 부분만 건너뜀 */ }
      } catch (e) { /* 무시 */ }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  } catch (e) { /* 페이지를 깨뜨리지 않음 */ }
})();
