/* 다모아플라워 상세 블록 '보여 줄 니즈' 정하기 (v1.0.13, 2026-12-07, PM 12-07)
 * 하는 일 (상품 페이지 /shop/item.php 에서만, 화면은 직접 바꾸지 않고 window.__dmfNeed 만 정의)
 *  1) 처음 들어온 광고 기억: 주소에 이 상품에 맞는 need 가 있으면(축하 C200·C203·C204 = wedding·opening·event, 근조 B200·B203·B205 = funeral)
 *     sessionStorage 'dmf_need_ref' 에 {need, dg, ts} 를 적는다(탭 하나의 방문 동안, 2시간 지나면 안 씀). dg 는 짝이 맞을 때만(__dmfDg).
 *     need 없는 주소·이벤트 페이지(ev_id)·다른 상품은 기억을 만들지 않는다.
 *  2) 주소에 need 가 아예 없을 때 상세 블록이 보여 줄 니즈:
 *     축하 3상품 = 기억한 축하 니즈(wedding·opening·event)가 있으면 그것, 없으면 wedding.
 *     근조 3상품 = funeral(축하 기억은 근조에 쓰지 않음, 반대도 같음).
 *     주소에 need 가 있으면 지금과 같다(맞는 값이면 그 니즈, 안 맞는 값이면 상세 블록 없음).
 *  ※ 기억·기본값은 '화면에 무엇을 보여 줄지'에만 쓴다. 상세 블록은 이때(urlNeed 가 비었을 때) 옵션 카드·쿠폰 복귀 주소에 need·dg 를
 *     붙이지 않고, 가입완료 복귀용 localStorage(dmf_*_return_v1)도 쓰지 않는다. 주소는 바꾸지 않는다. 주문서(신랑측·신부측)는 이 값을 읽지 않는다.
 * 오류가 나면 __dmfNeed 를 만들지 않는다 → 각 블록은 예전처럼 주소의 need 만 본다.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfNeed) return;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    var KEY = 'dmf_need_ref', TTL = 2 * 60 * 60 * 1000;
    var FAM = { C200: 'C', C203: 'C', C204: 'C', B200: 'B', B203: 'B', B205: 'B' };
    var NEEDS = { C: ['wedding', 'opening', 'event'], B: ['funeral'] }; // 첫 값 = 기본값
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function readRef() {
      try {
        var o = JSON.parse(window.sessionStorage.getItem(KEY) || 'null');
        if (!o || typeof o.need !== 'string' || typeof o.ts !== 'number' || Date.now() - o.ts > TTL || Date.now() < o.ts) return null;
        return o;
      } catch (e) { return null; }
    }
    var itId = window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id'), fam = FAM.hasOwnProperty(itId) ? FAM[itId] : '';
    var raw = getParam('need');
    var urlNeed = fam && raw && NEEDS[fam].indexOf(raw) !== -1 ? raw : '';

    // 1) 기억(이 상품에 맞는 need 가 주소에 있을 때만)
    if (urlNeed) {
      var dg = window.__dmfDg ? window.__dmfDg.get(urlNeed) : '';
      try { window.sessionStorage.setItem(KEY, JSON.stringify({ need: urlNeed, dg: dg, ts: Date.now() })); } catch (e) { /* 무시 */ }
    }

    // 2) 보여 줄 니즈
    var eff = '', from = '';
    if (fam) {
      if (raw) { eff = urlNeed; from = urlNeed ? 'url' : ''; }
      else {
        var ref = readRef();
        if (ref && NEEDS[fam].indexOf(ref.need) !== -1) { eff = ref.need; from = 'memory'; }
        else { eff = NEEDS[fam][0]; from = 'default'; }
      }
    }
    window.__dmfNeed = {
      itId: itId,
      urlNeed: urlNeed, // 주소의 need(이 상품에 맞을 때만) — need·dg 를 링크·복귀 주소에 붙일지는 이것만 봄
      need: eff,        // 상세 블록·등급 비교가 보여 줄 니즈('' = 상세 블록 없음)
      from: from        // 'url' | 'memory' | 'default' | ''
    };
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
