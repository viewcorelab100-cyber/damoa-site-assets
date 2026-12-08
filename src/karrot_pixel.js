/* 다모아플라워 당근 전환 추적 코드(당근 픽셀) (v1.0.14, PM 12-08 '당근 픽셀 설치')
 * 픽셀: 당근비즈니스 전문가모드 > 광고 도구 > 전환 추적 관리 '다모아플라워' (코드 ID 아래 PIXEL_ID, 공개 값)
 * 하는 일
 *  1) 모든 사이트 화면: 당근 공식 기본 코드(stub + karrot-pixel.js 비동기) → init(PIXEL_ID) → ViewPage.
 *  2) 상품 페이지 /shop/item.php?it_id=… : ViewContent { id, products:[{id,name,quantity,price}] } (가격 = #it_price).
 *  3) AddToCart { products:[{id,name,quantity,price}] }:
 *     - 장바구니: 테마가 ajax(theme/…/ajax.cartupdate.php)로 담음 → jQuery ajaxSuccess 에서 응답 status 'success' 일 때만.
 *     - 바로구매: 테마 검사(fitem_submit) 통과해 실제 제출될 때만(막힌 제출은 안 셈). 아래 고정 바로구매 바도 원래 버튼을 누르므로 같이 잡힘.
 *     픽셀 파일이 아직 안 받아져(stub) 화면이 넘어가면 사라지므로, 그때는 sessionStorage 에 맡겨 다음 화면에서 보냄.
 *  4) 주문서 /shop/orderform.php : 결제 버튼(pay_approval·forderform_check)을 누를 때 금액·상품을 sessionStorage 에 적어 둠(보내지 않음).
 *     금액 = 화면 '총 주문금액'(#od_tot_price) 숫자, 없으면 od_price + od_send_cost + od_send_cost2 - od_send_coupon.
 *  5) 주문 완료 /shop/orderinquiryview.php?od_id=… : Purchase { total_price, total_quantity, products }.
 *     - 같은 주문번호는 한 번만(localStorage 'dmf_kp_buy' 최근 30건 + sessionStorage). 주문번호는 당근에 보내지 않음(문서에 칸 없음).
 *     - 마이페이지에서 옛 주문을 다시 볼 때 세지 않도록: 3시간 안 주문서 기록이 있거나, 이전 화면이 우리 사이트의
 *       주문서가 아닌 곳(카드사 등 외부)·주문서일 때만 보냄. 우리 사이트 다른 화면(주문조회 목록 등)에서 온 건 안 보냄.
 *     - 금액: 주문서 기록 우선, 없으면 완료 화면에서 '결제금액·주문총액·총계' 칸 숫자. 둘 다 없으면 금액 없이 보냄.
 * 손님 화면은 바꾸지 않는다. 오류가 나면 아무것도 안 함(다른 블록·주문에 영향 없음). 관리자(/adm) 화면에서는 안 돎.
 * 시험용: window.__dmfKpLog 에 보낸 이벤트를 쌓는다(화면 영향 없음).
 */
(function () {
  'use strict';
  try {
    var PIXEL_ID = '1796696734972862001';
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/adm') === 0) return;
    if (window.__dmfKpDone) return;
    window.__dmfKpDone = true;
    var log = window.__dmfKpLog = window.__dmfKpLog || [];
    var SS = null, LS = null;
    try { SS = window.sessionStorage; } catch (e) { /* 없음 */ }
    try { LS = window.localStorage; } catch (e) { /* 없음 */ }

    /* ---- 당근 공식 기본 코드(전환 추적 관리 화면의 코드 그대로) ---- */
    (function (w, d) {
      if (w.karrotPixel) return;
      var k = { stub: true, queue: [] };
      k.init = function () { k.queue.push(['init', arguments, Date.now()]); };
      k.track = function () { k.queue.push(['track', arguments, Date.now()]); };
      w.karrotPixel = k;
      var s = d.createElement('script');
      s.async = true;
      s.src = 'https://karrot-pixel.business.daangn.com/karrot-pixel.js';
      var f = d.getElementsByTagName('script')[0];
      f && f.parentNode ? f.parentNode.insertBefore(s, f) : d.head.appendChild(s);
    })(window, document);

    function track(name, payload) {
      try {
        if (payload) window.karrotPixel.track(name, payload); else window.karrotPixel.track(name);
        log.push([name, payload || null]);
      } catch (e) { /* 무시 */ }
    }
    function num(s) { var n = parseInt(String(s == null ? '' : s).replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; }
    function txt(el) { return el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function ssGet(k) { try { return SS ? JSON.parse(SS.getItem(k) || 'null') : null; } catch (e) { return null; } }
    function ssSet(k, v) { try { if (SS) { if (v == null) SS.removeItem(k); else SS.setItem(k, JSON.stringify(v)); } } catch (e) { /* 무시 */ } }

    window.karrotPixel.init(PIXEL_ID);
    track('ViewPage');

    // 앞 화면에서 맡겨 둔 AddToCart(픽셀 파일이 받아지기 전에 화면이 넘어간 경우)
    var pend = ssGet('dmf_kp_pending');
    if (pend && pend.ev && Date.now() - (pend.ts || 0) < 10 * 60 * 1000) track(pend.ev, pend.pl);
    if (pend) ssSet('dmf_kp_pending', null);

    /* ---- 상품 페이지 ---- */
    if (path.indexOf('/shop/item.php') !== -1) {
      var form = document.forms.fitem;
      var itId = (form && form.querySelector('input[name="it_id[]"]') || {}).value || getParam('it_id');
      if (itId) {
        var pe = document.getElementById('it_price');
        var price = num(pe && pe.value);
        var tEl = document.getElementById('sit_title'), name = '';
        if (tEl) for (var tn = 0; tn < tEl.childNodes.length; tn++) if (tEl.childNodes[tn].nodeType === 3) name += tEl.childNodes[tn].nodeValue;
        name = name.replace(/\s+/g, ' ').trim(); // 제목 글자만(안 보이는 '[C203] 요약정보 및 구매' 등 빼고)
        var prod = { id: String(itId), name: name, quantity: '1', price: price };
        track('ViewContent', { id: String(itId), products: [prod] });
        var cartPl = function () {
          var qty = 0;
          var qs = form ? form.querySelectorAll('input[name^="ct_qty"]') : [];
          for (var i = 0; i < qs.length; i++) qty += num(qs[i].value);
          if (!qty) qty = 1;
          return { products: [{ id: String(itId), name: name, quantity: String(qty), price: price * qty }] };
        };
        // 바로구매: 테마 검사(fitem_submit)를 통과해 실제로 제출될 때만(막힌 제출 = defaultPrevented 는 세지 않음)
        if (form) {
          document.addEventListener('submit', function (e) {
            try {
              if (e.target !== form || e.defaultPrevented) return;
              if (form.sw_direct && String(form.sw_direct.value) !== '1') return;
              var pl = cartPl();
              if (window.karrotPixel && window.karrotPixel.stub) ssSet('dmf_kp_pending', { ev: 'AddToCart', pl: pl, ts: Date.now() });
              else track('AddToCart', pl);
            } catch (e2) { /* 무시 */ }
          }, false);
        }
        // 장바구니: 테마가 화면 이동 없이 ajax.cartupdate.php 로 담음 → 응답 status 'success' 일 때만
        var jq = window.jQuery;
        if (jq && jq(document).ajaxSuccess) {
          jq(document).ajaxSuccess(function (ev, xhr, settings) {
            try {
              if (!settings || !/ajax\.cartupdate\.php/.test(settings.url || '')) return;
              var r = xhr && xhr.responseJSON;
              if (!r) { try { r = JSON.parse(xhr.responseText); } catch (e3) { r = null; } }
              if (r && r.status === 'success') track('AddToCart', cartPl());
            } catch (e2) { /* 무시 */ }
          });
        }
      }
    }

    /* ---- 주문서: 결제 버튼 누를 때 금액 기록 ---- */
    if (path.indexOf('/shop/orderform.php') !== -1) {
      var snap = function () {
        try {
          var f = document.forms.forderform;
          if (!f) return;
          var tot = num(txt(document.getElementById('od_tot_price')));
          if (!tot) {
            var v = function (n) { return f[n] ? num(f[n].value) : 0; };
            tot = v('od_price') + v('od_send_cost') + v('od_send_cost2') - v('od_send_coupon');
          }
          var prods = [], tq = 0;
          for (var i = 0; i < 50; i++) {
            var idEl = f['it_id[' + i + ']'];
            if (!idEl) break;
            var nm = f['it_name[' + i + ']'], pr = f['it_price[' + i + ']'];
            prods.push({ id: String(idEl.value), name: nm ? String(nm.value) : '', quantity: '1', price: pr ? num(pr.value) : 0 });
            tq += 1;
          }
          ssSet('dmf_kp_checkout', { total: tot, qty: tq, products: prods, ts: Date.now() });
        } catch (e) { /* 무시 */ }
      };
      // window 캡처: 주문서 신랑측·신부측 블록(document 캡처)이 결제 버튼을 막아도 기록은 남김(다시 누를 때 덮어씀)
      window.addEventListener('click', function (e) {
        var t = e.target;
        var b = t && t.closest ? t.closest('[onclick*="pay_approval"], [onclick*="forderform_check"]') : null;
        if (b) snap();
      }, true);
      window.addEventListener('submit', function (e) { if (e.target && e.target.name === 'forderform') snap(); }, true);
    }

    /* ---- 주문 완료 ---- */
    if (path.indexOf('/orderinquiryview.php') !== -1) {
      var odId = getParam('od_id');
      if (odId) {
        var done = [];
        try { done = JSON.parse((LS && LS.getItem('dmf_kp_buy')) || '[]') || []; } catch (e) { done = []; }
        var ssDone = ssGet('dmf_kp_buy_s') || [];
        if (done.indexOf(odId) === -1 && ssDone.indexOf(odId) === -1) {
          var ck = ssGet('dmf_kp_checkout');
          if (ck && Date.now() - (ck.ts || 0) > 3 * 60 * 60 * 1000) ck = null;
          var ref = document.referrer || '', refOwn = false, refHost = '';
          try { var ru = new URL(ref); refHost = ru.host; refOwn = ru.host === location.host; } catch (e) { /* 없음 */ }
          var fromOrder = refOwn && /orderform/i.test(ref);
          var fromOutside = !!refHost && !refOwn; // 카드사·간편결제 화면에서 돌아옴
          if (ck || fromOrder || fromOutside) {
            var total = ck ? ck.total : 0, src = ck ? 'checkout' : '';
            if (!total) {
              // 완료 화면에서 금액 칸 찾기(표 th/td, dt/dd, li 안 span/strong)
              var LABELS = ['총 결제금액', '총결제금액', '결제금액', '결제액', '주문총액', '주문 총액', '총 주문금액', '총계'];
              var cells = document.querySelectorAll('th, dt, .sod_bsk_cnt span, li > span');
              for (var li = 0; li < LABELS.length && !total; li++) {
                for (var ci = 0; ci < cells.length; ci++) {
                  if (txt(cells[ci]) !== LABELS[li]) continue;
                  var val = cells[ci].nextElementSibling;
                  var n = num(txt(val));
                  if (n > 0) { total = n; src = 'page:' + LABELS[li]; break; }
                }
              }
            }
            var pl = {};
            if (total) pl.total_price = String(total);
            if (ck && ck.qty) pl.total_quantity = String(ck.qty);
            if (ck && ck.products && ck.products.length) pl.products = ck.products;
            track('Purchase', pl);
            window.__dmfKpPurchaseSrc = src || 'none';
            done.push(odId); if (done.length > 30) done = done.slice(-30);
            try { if (LS) LS.setItem('dmf_kp_buy', JSON.stringify(done)); } catch (e) { /* 무시 */ }
            ssDone.push(odId); ssSet('dmf_kp_buy_s', ssDone.slice(-30));
            ssSet('dmf_kp_checkout', null);
          }
        }
      }
    }
  } catch (e) { /* 무시 — 화면·주문 영향 없음 */ }
})();
