/* 다모아플라워 주문서 위쪽 요약(배송비·총계)을 아래쪽 실제 금액과 맞추기 (v1.0.19, PM 12-09 "고쳐줘")
 * 배경: 주문서(/shop/orderform.php)에서 받는 분 주소를 넣어 추가 배송비(도서산간 등)가 붙으면, 테마는 아래쪽 결제 정보
 *       '추가배송비'(#od_send_cost2)와 '총 주문금액'(#od_tot_price)만 바꾸고, 상품 카드 아래 위쪽 요약
 *       (휴대폰 #m_sod_bsk_tot / PC #sod_bsk_tot 의 '배송비'·'총계' #ct_tot_price)은 처음 값(배송비 0원·총계 95,000원)으로 남겼다.
 *       손님이 위아래 금액이 달라 헷갈리므로, 위쪽 요약의 글자만 아래쪽 실제 값과 같게 바꾼다.
 * 하는 일
 *  - 위쪽 '총계' 숫자 = 아래쪽 '총 주문금액' 표시 숫자 그대로(쿠폰 할인·추가 배송비가 이미 들어간 테마 계산 결과를 읽기만 함).
 *  - 위쪽 '배송비' 숫자 = 처음 화면에 찍힌 위쪽 배송비(서버가 계산한 기본 배송비) + 숨은 칸 od_send_cost2(테마가 받은 추가 배송비).
 *  - 숫자 부분만 바꾸고 '원'·'점' 같은 글자, 글꼴·색·자리 등 디자인은 기존 칸 그대로 둔다.
 * 감시 방식 = MutationObserver(아래쪽 두 칸 + 위쪽 두 칸의 글자 변화). 이유:
 *  - 테마 함수(calculate_sendcost·calculate_order_price·쿠폰 적용) 뒤에 붙이는 방식은 테마 전역 함수를 바꿔 끼워야 하고,
 *    우리 코드에 오류가 나면 결제 금액 계산 자체를 멈출 수 있다. 감시 방식은 테마 함수를 건드리지 않는다.
 *  - 주소 찾기·우편번호 직접 입력·쿠폰·우리 되살리기(checkout_choice·karrot_pay 의 calculate_sendcost) 어느 경로든
 *    아래쪽 글자가 바뀌기만 하면 따라간다. 테마가 상품 쿠폰 적용 때 위쪽 총계를 다시 쓰면 위쪽 감시로 다시 맞춘다.
 *  - 바꿀 값이 이미 같으면 쓰지 않으므로 감시가 되풀이되지 않는다.
 * 절대 안 하는 것: od_price·od_send_cost2·good_mny 등 숨은 입력값과 실제 결제 금액은 바꾸지 않는다(화면 글자만).
 * 요소를 못 찾거나 숫자를 못 읽으면 아무것도 하지 않는다(원래 화면 그대로). 두 번 실행되어도 한 번만.
 * 시험용 기록: window.__dmfOssLog (맞춘 횟수·마지막 값)
 */
(function () {
  'use strict';
  try {
    if (window.__dmfOss) return;
    var path = (location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/orderform.php') === -1) return;
    var f = document.forms.forderform;
    if (!f || !f.od_send_cost2 || typeof window.MutationObserver !== 'function') return;

    var top = document.getElementById('m_sod_bsk_tot') || document.getElementById('sod_bsk_tot');
    var topTot = document.getElementById('ct_tot_price');
    var topDvr = top && top.querySelector('.sod_bsk_dvr strong');
    var botTotBox = document.getElementById('od_tot_price');
    var botTot = botTotBox && (botTotBox.querySelector('.print_price') || botTotBox);
    var botSend2 = document.getElementById('od_send_cost2');
    if (!top || !topTot || !topDvr || !botTot || !top.contains(topTot)) return;

    var numOf = function (s) {
      var m = /\d[\d,]*/.exec(s || '');
      return m ? parseInt(m[0].replace(/,/g, ''), 10) : NaN;
    };
    var fmt = function (n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); };
    // 칸 안 첫 숫자 글자만 바꿈(뒤 '원' 등은 그대로). 이미 같으면 쓰지 않음.
    var setNum = function (el, n) {
      var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), t;
      while ((t = w.nextNode())) {
        var m = /\d[\d,]*/.exec(t.nodeValue);
        if (!m) continue;
        var s = fmt(n);
        if (m[0] === s) return false;
        t.nodeValue = t.nodeValue.slice(0, m.index) + s + t.nodeValue.slice(m.index + m[0].length);
        return true;
      }
      return false;
    };

    var baseDvr = numOf(topDvr.textContent); // 처음 화면의 위쪽 배송비(기본 배송비)
    if (isNaN(baseDvr) || isNaN(numOf(topTot.textContent))) return;
    window.__dmfOss = true;
    var log = window.__dmfOssLog = { base: baseDvr, n: 0, last: null };

    var sync = function () {
      try {
        var send2 = parseInt(f.od_send_cost2.value, 10);
        var tot = numOf(botTot.textContent);
        if (isNaN(send2) || send2 < 0 || isNaN(tot) || tot < 0) return;
        var a = setNum(topDvr, baseDvr + send2);
        var b = setNum(topTot, tot);
        if (a || b) { log.n++; log.last = { dvr: baseDvr + send2, tot: tot }; }
      } catch (e) { /* 원래 화면 그대로 */ }
    };

    var mo = new MutationObserver(sync);
    var opt = { childList: true, characterData: true, subtree: true };
    mo.observe(botTotBox, opt);
    if (botSend2) mo.observe(botSend2, opt);
    mo.observe(topTot, opt);
    mo.observe(topDvr, opt);
    sync(); // 처음(되살리기 등으로 이미 바뀐 경우 대비)
  } catch (e) { /* 원래 화면 그대로 */ }
})();
