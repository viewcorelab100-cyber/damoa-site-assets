/* 다모아플라워 근조화환 상세 블록 (v1.0.3, 2026-12-04)
 * 디자인 = 결혼식 블록(detail_wedding.js)과 1:1 같은 구조·같은 class(dw-), 색만 B안 남색·회청(PM 12-04: "디자인은 유지하고 색만 바꾼다").
 *   레이아웃 CSS 는 detail_base.css 공통, 색은 detail_funeral.css 토큰.
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 B200·B203·B205 이고 주소에 need=funeral 이 있을 때만 #sit 위에 9개 섹션.
 *     B204(근조 고급 3단 화환 흰 국화)는 세 가지 옵션에 없는 상품이라 띄우지 않는다.
 *  2) '근조화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조.
 *  3) 세 가지 옵션 카드 → item.php?it_id=X&need=funeral.
 *  4) '쿠폰 받기' → 비회원: /bbs/login.php?provider=kakao&url=이 상품(need=funeral 유지), 가입완료 '돌아가기'에도 need 보탬. 회원: 안내 한 줄.
 *  5) 마감 안내: 한국 시각 저녁 7시까지 남은 시간 / 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md 1장 (F1 가격, F3~F6 마감·접수 후 3시간 내, F9 카톡, F11·F46 사진, F12 리본 확인,
 *            F15 호실, F22 쿠폰, F28 반입 제한, F29 리본, F38 호실 모를 때(S16), F42 증빙, F49 배송비).
 *            '10분 수정' 약속·참고매장 주문 통계 숫자는 쓰지 않는다(PM 12-04). 축하성 이모지(리본·알람시계) 대신 시계·카톡.
 * 배송 사진은 사이트 배송갤러리 원본 주소(저장소에 넣지 않음), 보내는 분 이름·고인 사진 안내 화면은 흐림 판(PM 유지 12-04).
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfFuneralV1) return;
    window.__dmfFuneralV1 = true;

    var RET_KEY = 'dmf_funeral_return_v1'; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var RET_TTL = 30 * 60 * 1000;
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.0/';
    var IMG = BASE + 'img/detail_funeral/';
    var EMO = BASE + 'img/detail_wedding/emoji/'; // 결혼식과 같은 Fluent 3D 이모지(MIT). 시계만 img/detail_funeral/emoji/
    var PRODUCTS = {
      B200: { name: '근조 3단 화환', price: '69,000원' },
      B203: { name: '근조 고급 3단 화환', price: '95,000원' },
      B205: { name: '근조 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 근조 사진(사이트 원본, 630폭). 먼 사진 4장을 3:4 칸에 맞추고, 보내는 분 이름이 적힌 왼쪽 리본·
    // 고인 사진이 나오는 안내 화면은 흐림 처리(b: 칸 기준 % 다각형). 사진 파일은 바꾸지 않음.
    var R = function (l, t, r, btm) { return l + '% ' + t + '%,' + r + '% ' + t + '%,' + r + '% ' + btm + '%,' + l + '% ' + btm + '%'; };
    var GALLERY = [
      { f: 'renewal_default_v1_flower441_060_4974ac534a2e.jpg', w: '100%', l: '0%', t: '-23.81%',
        b: ['35% 26%,44% 26%,37% 72%,27% 72%', R(69, 27, 80, 38), R(79, 27, 100, 61)] },
      { f: 'renewal_default_v1_flower441_009_e123ac8cfce5.jpg', w: '100%', l: '0%', t: '0%',
        b: ['38% 40%,47% 40%,37% 93%,27% 93%'] },
      { f: 'renewal_default_v1_flower441_045_ca1d9b18bb75.jpg', w: '100%', l: '0%', t: '0%',
        b: ['35% 32%,45% 32%,36% 85%,26% 85%', R(89, 20, 100, 33), R(15, 43, 32, 50), R(0, 24, 11, 52)] },
      { f: 'renewal_default_v1_flower441_096_2984a50422a3.jpg', w: '100%', l: '0%', t: '0%',
        b: ['40% 21%,50% 21%,35% 61%,25% 61%', R(8, 28, 28, 38), R(95, 25, 100, 50)] }
    ];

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

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need=funeral 보태기 ---------- */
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
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) {
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=funeral' + (window.__dmfDg && window.__dmfDg.ok(ret.dg, 'funeral') ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(근조화환 3상품 + need=funeral)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var URL_NEED = NR ? NR.urlNeed === 'funeral' : getParam('need') === 'funeral';
    if (!PRODUCTS[itId] || !(NR ? NR.need === 'funeral' : URL_NEED)) return;
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get('funeral') : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=funeral' + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function deadlineHTML(truck) {
      if (window.__dmfArr && truck) return window.__dmfArr.card(truck); // v1.0.28 B안 카드(arrival.js), 아래는 예비 문구
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      var sub = '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      var dow = k.getUTCDay(), weekend = window.__dmfRestDay ? window.__dmfRestDay(k) : (dow === 0 || dow === 6); // F4 평일 / F5 주말·공휴일(v1.0.27 holidays.js)
      if (k.getUTCHours() < 8) { // F21 새벽(자정~아침 8시): '마감까지 18시간' 대신 접수·도착 시각 (PM 12-22)
        return '지금 주문하시면 오늘 아침 8시에 접수되어<br><b>' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 도착' + sub;
      }
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return '오늘 저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b> 남았습니다' + sub;
      }
      return '지금 주문하시면 <b>내일 ' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 배송' + sub;
    }

    function html() {
      var p = PRODUCTS[itId];
      var img = function (f) { return (f.indexOf('emoji/') === 0 && f !== 'emoji/mantelpiece_clock_3d.png' ? EMO + f.slice(6) : IMG + f); };
      /* 상품 사진 = 사이트 원본 1000px을 WebP(품질 82)로 다시 저장한 것 — 720px JPG보다 선명하고 더 가벼움, 관리자 칸 로더가 미리 받음(v1.0.4) */
      var orig = function (f) { return /^[A-Z]\d+_\d\.jpg$/.test(f) ? IMG + f.replace(/\.jpg$/, '.webp') : img(f); };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="dw-gal"><img loading="lazy" decoding="async" alt="근조 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '">';
        for (var j = 0; j < (g.b || []).length; j++) gal += '<i class="dw-blur" style="-webkit-clip-path:polygon(' + g.b[j] + ');clip-path:polygon(' + g.b[j] + ')"></i>';
        gal += '</div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + KID(id) + NQ + '">' +
          (main ? '<span class="dw-pick">추천</span>' : '') + '<img loading="lazy" src="' + orig(id + '_1.jpg') + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">근조화환 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">근조화환,</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  (window.__dmfArr ? window.__dmfArr.hero() : '<p class="dw-body">저녁 7시까지 접수하시면 오늘,<br><b>접수 후 3시간 내</b> 빈소 호실로</p>') +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + orig(itId + '_1.jpg') + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-df-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-df-ring">DAMOA FLOWER · 근조화환 · 다모아 ·</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
  '</div>' +
  '<div class="dw-mock">' +
    '<p class="dw-brush">오늘 <span class="dw-o">빈소로</span> 보내 드립니다</p>' +
    '<div class="dw-kt">' +
      '<div class="dw-kt-status"><span>1:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="dw-kt-top"><span class="dw-kt-back">‹</span><b>다모아플라워</b><span class="dw-kt-ic">⌕ ☰</span></div>' +
      '<div class="dw-kt-room">' +
        '<div class="dw-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="dw-kt-row"><div class="dw-kt-pf">다모아</div><div class="dw-kt-col"><div class="dw-kt-name">다모아플라워</div>' +
          '<div class="dw-kt-msg"><div class="dw-kt-msg-wrap"><div class="dw-kt-band">알림톡 도착</div>' +
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>삼가 고인의 명복을 빕니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 근조 고급 3단 화환<br>■ 장소: ○○장례식장 2층 3호실<br>■ 배송: 12월 4일(금) 접수 후 바로<br><span class="dw-kt-hl">■ 리본: 삼가 고인의 명복을 빕니다 / ○○산업 임직원 일동</span><br><br>장소는 빈소 번호·호실(층)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 1시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="dw-kt-time">오후 1:15</span></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="dw-kt-menu"><span>☰ 채널 메뉴</span><span class="dw-kt-input">메시지 입력</span></div>' +
    '</div>' +
    '<p class="dw-mockcap">카카오톡 알림톡 · 예시 화면 (주문 접수 안내 문안 그대로)</p>' +
  '</div>' +
'</section>' +
/* 2. 고민 */
'<section class="dw-sec dw-s2">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">근조화환,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mantelpiece_clock_3d.png') + '" alt="시계"><span>늦게 본 부고, 오늘 안에 빈소에 도착할까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><span>리본에 보내는 분 이름이 맞게 들어갈까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>빈소 호실을 모르는데 주문해도 될까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('B200_1.jpg') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('B203_1.jpg') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">접수 후 3시간 내<br>빈소 호실로</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 세금계산서</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>접수 후<br>3시간 내</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본 문구</span>' +
  '<h2 class="dw-t">문구가 고민이라면<br><span class="dw-box">누르면 채워집니다</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 자주 쓰는 근조 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + orig('B203_1.jpg') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (조의 문구)</div><div class="dw-fm-in dw-filled">삼가 고인의 명복을 빕니다</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips"><span class="dw-on">삼가 고인의 명복을 빕니다</span><span>삼가 故人의 冥福을 빕니다</span><span>깊은 애도를 표합니다</span><span>삼가 조의를 표합니다</span><span>謹弔</span></div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>삼가 고인의 명복을 빕니다 · 謹弔</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ○○장례식장 2층 3호실에 화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.<br>마음을 잘 전해 드렸기를 바랍니다.</div>' +
    '<div class="dw-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="dw-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="dw-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 것</span></h2>' +
  '<div class="dw-gets">' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/delivery_truck_3d.png') + '" alt="트럭"><div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m dw-brand" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/camera_with_flash_3d.png') + '" alt="카메라"><div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 세금계산서 발행</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">근조화환 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('B200') + card('B203', true) + card('B205') + '</div>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline' + (window.__dmfArr ? ' dw-arr' : '') + '" data-dw="deadline">' + deadlineHTML(img('emoji/delivery_truck_3d.png')) + '</p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">근조화환,<br>알고 주문하세요</h2>' +
  '<div class="dw-faq">' +
    '<div class="dw-fq"><h4><i>Q</i>오늘 안에 도착하나요?</h4><p>저녁 7시까지 접수하시면 접수 후 3시간 내 빈소로 보내 드립니다. 휴일과 일부 외곽 지역은 더 걸릴 수 있습니다. 저녁 7시 이후 접수는 다음 날 오전 중(주말·공휴일은 오후 1시 전후) 배송합니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>받는 곳은 어떻게 적나요? 호실을 몰라요</h4><p>장례식장 이름과 빈소 호실(층), 고인·상주 이름을 적어 주세요. 호실을 모르시면 전화로 함께 확인합니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>장례식장에 3단 화환이 들어가나요? 배송비는요?</h4><p>일부 장례식장은 3단 화환을 받지 않습니다. 해당되면 발주 전에 연락드려 쌀화환 등으로 바꿀지 여쭙니다. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>리본에는 어떻게 적나요?</h4><p>오른쪽 리본에 조의 문구(예: 삼가 고인의 명복을 빕니다), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 세금계산서를 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">저녁 7시 전에 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">7시 전 접수는 오늘, 접수 후 3시간 내 빈소로 보내 드립니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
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
          n.className = n.className.replace(/\s*dmf-fun-focus/g, '');
          void n.offsetWidth; // 다시 누르면 강조를 다시 보여 주기 위함
          n.className += ' dmf-fun-focus';
          setTimeout(function () { n.className = n.className.replace(/\s*dmf-fun-focus/g, ''); }, 2600);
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
      if (URL_NEED) { try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=funeral' + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-funeral')) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      // 붓글씨 글꼴은 이 블록을 띄울 때만 불러옴(Gmarket Sans 는 CSS @font-face, 쓰일 때만 내려받음)
      if (!document.getElementById('dmf-wed-font')) {
        var lk = document.createElement('link');
        lk.id = 'dmf-wed-font';
        lk.rel = 'stylesheet';
        lk.href = 'https://fonts.googleapis.com/css2?family=Nanum+Brush+Script&display=swap';
        (document.head || document.documentElement).appendChild(lk);
      }

      var box = document.createElement('div');
      box.id = 'dmf-funeral';
      box.className = 'dmfw';
      box.setAttribute('data-it', itId);
      if (!(DG && window.__dmfDg.fill(box, html(), DG))) box.innerHTML = html();

      var gi = box.querySelectorAll('.dw-gal img');
      for (var i = 0; i < gi.length; i++) {
        gi[i].onerror = function () { var t = this.parentNode; if (t) t.style.display = 'none'; };
      }
      var buys = box.querySelectorAll('[data-dw="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-dw="cpmsg"]');
      var cp = box.querySelector('[data-dw="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);

      var dl = box.querySelector('[data-dw="deadline"]');
      if (dl) {
        var dlLast = '';
        var t = setInterval(function () {
          if (!document.body.contains(dl)) { clearInterval(t); return; }
          var tr = dl.querySelector('img'), h = deadlineHTML(tr ? tr.getAttribute('src') : '');
          if (h !== dlLast) dl.innerHTML = dlLast = h;
        }, 30000);
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
