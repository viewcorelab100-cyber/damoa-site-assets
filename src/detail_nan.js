/* 다모아플라워 승진 축하 난 상세 블록 (v1.0.15, 2026-12-08, PM 12-08 구조 승인)
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 F030·F056·E046 이고 주소에 need=promotion 과 dg=promotion 이 둘 다 있을 때만 #sit 위에 블록.
 *     둘 중 하나라도 없거나 다른 값이면 아무것도 안 함(원래 상품 페이지 그대로). need_ref.js·detail_daangn.js 의 값은 읽지 않는다
 *     (need=promotion 은 이 블록 전용 새 값 — 화환 블록·등급 비교·광고 니즈 기억은 화환 6상품만 봄).
 *  2) 구조 = 화환 당근 페이지(detail_daangn.js D1·D2 + detail_chukha.js 3~9번)와 같은 마크업·class(dw-)·축하 주황 색. 바뀌는 건 글과 사진뿐.
 *     카피 정본 문서대로 1번 섹션 나머지(카톡 3단계·알림톡 예시)와 2번 '고민' 섹션은 없음 → 9묶음(D1·D2·3~9).
 *  3) 옵션 카드(F056·F030·E046)와 쿠폰 받기 로그인 복귀·가입완료 '돌아가기' 주소에 need=promotion&dg=promotion 유지(화환 카드 규칙과 같음).
 * 카피 정본: 기획 저장소 plan/승진_난_상세카피_v2_2026-12-08.md (13장 결정 1 = 무통장 증빙 문장 뺌, 결정 2 = 첫 화면 연출 사진·5번 글만).
 *   문구 바꾸지 말 것. 가격은 12-08 사이트 판매가(사이트 가격이 바뀌면 같이 고침).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다. 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfNanV1) return;
    window.__dmfNanV1 = true;

    var NEED = 'promotion', DG = 'promotion';
    var RET_KEY = 'dmf_nan_promotion_return_v1', RET_TTL = 30 * 60 * 1000; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.15/';
    var EMO = BASE + 'img/detail_wedding/emoji/';
    var IMG = BASE + 'img/detail_nan/'; // 상품 사진 = 사이트 원본 1000px 을 WebP(품질 82)로, 첫 화면 = 연출 사진(PM 승인 promotion_3)
    var PRODUCTS = {
      F056: { name: '무늬 호접란', price: '60,000원' },
      F030: { name: '진핑크 호접란', price: '100,000원' },
      E046: { name: '황룡금 (동양란)', price: '80,000원' }
    };
    var NQ = '&amp;need=' + NEED + '&amp;dg=' + DG;
    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function onReady(fn) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
      else fn();
    }
    function isMember() { return typeof window.g5_is_member !== 'undefined' && !!window.g5_is_member; }
    function readRet() {
      try {
        var o = JSON.parse(window.localStorage.getItem(RET_KEY) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet() { try { window.localStorage.removeItem(RET_KEY); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need·dg 보태기 ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var ret = readRet();
        if (!ret) return;
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=' + NEED + '&dg=' + DG);
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(난 3상품 + need=promotion + dg=promotion)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = getParam('it_id');
    if (!PRODUCTS[itId] || getParam('need') !== NEED || getParam('dg') !== DG) return;

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function html() {
      var pic = function (id) { return IMG + id + '_1.webp'; };
      var emo = function (f) { return EMO + f; };
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + id + NQ + '">' +
          '<img loading="lazy" src="' + pic(id) + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + q.price + '</div></a>';
      };
      var qa = function (f, alt, q, a) {
        return '<div class="dw-get"><img class="dw-emo-m" src="' + emo(f) + '" alt="' + alt + '"><div><b>' + q + '</b><span>' + a + '</span></div></div>';
      };
      var fq = function (q, a) { return '<div class="dw-fq"><h4><i>Q</i>' + q + '</h4><p>' + a + '</p></div>'; };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">승진 축하 난 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* D1. 첫 화면(당근 첫 섹션 틀) */
'<section class="dw-sec dw-s1 dw-dg" data-dg="' + DG + '"><p class="dw-lead">승진 축하 난,</p>' +
  '<h2 class="dw-t">뻔한 스타벅스 쿠폰 대신,<br><span class="dw-box">기억에 남는 난 선물</span></h2>' +
  '<p class="dw-body">원하는 날짜를 골라 보내시면,<br>도착 사진을 보내 드려요</p>' +
  '<div class="dw-hero"><img class="dw-scene" fetchpriority="high" decoding="async" width="1000" height="1000" src="' + IMG + 'promotion_hero.webp" alt="진핑크 호접란"></div>' +
'</section>' +
/* D2. 주문 전 Check — 망설임 → 답 */
'<section class="dw-sec dw-s2 dw-gray dw-dg"><span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">승진 축하 난,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-gets">' +
    qa('alarm_clock_3d.png', '알람시계', '원하는 날에 받을 수 있을까?', '주문서에서 <em>원하는 날짜</em>를 골라요') +
    qa('ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '리본이나 카드에 원하는 문구, <em>무료</em>로 넣어 드려요') +
    qa('camera_with_flash_3d.png', '카메라', '잘 도착했을까?', '<em>도착 사진</em>을 보내 드려요') +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('F056') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('F030') + '" alt=""></div>' +
      '<div class="dw-row">리본 또는 축하카드<br>문구 무료</div><div class="dw-row">오늘부터 7일 뒤까지<br>날짜 골라 예약</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>날짜 지정</div><div>준비·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>희망일 선택</span><span>지정일에 맞춰</span><span>사진으로 확인</span></div>' +
  '</div>' +
'</section>' +
/* 4. 리본·카드 문구 (화환판의 '자주 쓰는 문구' 칩 줄은 뺌 — 난 주문서엔 추천 칩 없음) */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본·카드 문구</span>' +
  '<h2 class="dw-t">리본이나 카드에,<br><span class="dw-box">원하는 문구를 무료로</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 리본 메시지와 축하카드 메시지 중 하나를 고르고,<br>보내는 분은 개인·회사 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + pic('F030') + '" alt=""><div><p><i></i>리본 메세지</p><p><i class="dw-off"></i>축하카드 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (문구)</div><div class="dw-fm-in dw-filled">승진을 축하드립니다</div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>승진을 축하드립니다 · 축 승진</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본과 카드 문구는 따로 비용 없이 넣어 드립니다</p>' +
  cta() +
'</section>' +
/* 5. 도착 사진 (결정 2: 사진 없이 글만) */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송이 끝나면<br><span class="dw-box">도착 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-body dw-sub">몇천 원 아끼고 갔는지도 모르는 선물보다,<br>도착 사진까지 확인하세요</p>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 혜택</span></h2>' +
  '<div class="dw-gets">' +
    qa('delivery_truck_3d.png', '트럭', '배송비 <em>무료</em>', '일부 도서산간 지역만 추가 배송비가 있습니다') +
    qa('ribbon_3d.png', '리본', '리본·카드 문구 <em>무료</em>', '리본 또는 축하카드 중 골라 적으실 수 있습니다') +
    qa('camera_with_flash_3d.png', '카메라', '도착 사진', '도착하면 사진을 보내 드립니다') +
    qa('receipt_3d.png', '영수증', '증빙', '카드 결제는 카드 영수증') +
    qa('ticket_3d.png', '쿠폰', '카카오 가입 <em>5,000원</em> 쿠폰', '최소 주문금액 없음 · 가입 후 30일') +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 날짜 안내 (등급 비교 블록 없음) */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">승진 축하 난 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('F056') + card('F030', true) + card('E046') + '</div>' +
  '<p class="dw-ex-note">※ 동양란은 품종마다 꽃 피는 시기가 달라 꽃대가 없을 수 있습니다.</p>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + emo('ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline">희망 배송일은 주문서에서 오늘부터 7일 뒤까지 고를 수 있습니다<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small></p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">승진 축하 난,<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    fq('원하는 날에 받을 수 있나요?', '주문서에서 희망 배송일(오늘부터 7일 뒤까지)과 시간을 고를 수 있습니다. 사진과 최대한 비슷한 난을 원하시면 2일 전에 미리 예약하시기를 권합니다.') +
    fq('받는 곳은 어떻게 적나요? 배송비는요?', '받는 분 회사(건물) 이름과 주소, 층·호실까지 적어 주세요. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.') +
    fq('리본이나 카드에는 어떻게 적나요?', '주문서에서 리본 메시지와 축하카드 메시지 중 하나를 고릅니다. 리본은 오른쪽에 축하 문구(예: 승진을 축하드립니다), 왼쪽에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 문구는 따로 비용 없이 넣어 드립니다.') +
    fq('사진과 똑같은 난이 가나요?', '계절과 지역 사정에 따라 같은 품종이 없거나 화분·장식이 바뀔 수 있습니다. 동양란은 품종마다 꽃 피는 시기가 달라 꽃대가 없을 수 있습니다.') +
    fq('주문한 뒤에는 어디로 연락하나요?', '카카오톡 채널 채팅으로 적어 주세요. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a>') +
    fq('결제와 증빙은 어떻게 하나요?', '신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 준비합니다. 카드 결제는 카드 영수증을 드립니다.') +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">원하는 날짜로 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">희망 배송일은 오늘부터 7일 뒤까지 고를 수 있습니다.<br>고르기 어려우시면 카톡으로 물어보세요.</p>' +
  cta() +
'</section>' +
'</div>';
    }

    function goBuy(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var target = document.getElementById('sit_ov') || document.getElementById('sit_ov_btn') || document.getElementById('sit');
      if (!target) return;
      var off = 12;
      var hd = document.querySelector('#header_compact, .site_header_bar');
      try {
        var pos = hd ? window.getComputedStyle(hd).position : '';
        if (pos === 'fixed' || pos === 'sticky') off += hd.offsetHeight;
      } catch (e) { /* 무시 */ }
      var y = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop || 0) - off;
      try { window.scrollTo({ top: y, behavior: 'smooth' }); } catch (e) { window.scrollTo(0, y); }
      var hl = [document.getElementById('sit_sel_option'), document.getElementById('sit_ov_btn')];
      for (var i = 0; i < hl.length; i++) {
        (function (n) {
          if (!n) return;
          n.className = n.className.replace(/\s*dmf-wed-focus/g, '');
          void n.offsetWidth;
          n.className += ' dmf-wed-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-wed-focus/g, ''); }, 2600);
        })(hl[i]);
      }
    }

    function onCoupon(ev, msg) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (isMember()) {
        msg.textContent = '로그인되어 있습니다. 신규 회원 쿠폰은 주문서(결제 화면)의 \'쿠폰적용\'에서 쓰실 수 있습니다.';
        msg.hidden = false;
        return;
      }
      try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now() })); } catch (e) { /* 무시 */ }
      var back = '/shop/item.php?it_id=' + itId + '&need=' + NEED + '&dg=' + DG;
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-' + NEED)) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-' + NEED;
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      box.setAttribute('data-dg', DG);
      box.innerHTML = html();

      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
