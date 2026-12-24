/* 다모아플라워 결혼식 화환 상세 블록 (v1, 2026-12-04, 디자인 B안 v4 — PM 12-04 승인)
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 C200·C203·C204 이고 주소에 need=wedding 이 있을 때만,
 *     원래 상품 영역(#sit) 바로 위에 9개 섹션을 넣는다. 그 밖의 페이지·상품에서는 아무것도 하지 않는다.
 *  2) '결혼식 화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조(바로구매는 손님이 직접 누름).
 *  3) 세 가지 옵션 카드 → item.php?it_id=X&need=wedding.
 *  4) '쿠폰 받기' → 비회원: 주문 로그인 화면과 같은 카카오 로그인(/bbs/login.php?provider=kakao&url=이 상품).
 *     가입완료 화면에서 '보던 상품으로 돌아가기'가 이 상품이면 need=wedding 을 붙여 이 화면으로 돌아오게 함
 *     (주문 로그인 화면 개선 v5e 의 돌아가기 동작은 그대로, 주소만 보탬). 회원: 쿠폰 쓰는 곳 안내 한 줄.
 *  5) 마감 안내: 한국 시각 기준 저녁 7시까지 남은 시간, 7시가 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md (F1 가격, F3~F5 마감, F7 결혼식 도착, F9 카톡, F12 리본 문구 확인(10분 수정 약속은 쓰지 않음 — 밤 주문은 수정 확인이 오전 8시라 맞지 않음, 12-04),
 *            F11·F46 사진, F22 쿠폰, F49 배송비).
 * v1.0.3(12-04): 첫 화면 문구 교체(PM), 아이콘 3개 줄 → 카톡 3단계 타임라인, 사진 섹션 '배송 예시' 표기, '10분 안 수정' 표현 삭제.
 *            결혼식 접수 가능 시간 숫자는 넣지 않음(PM 미결).
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfWeddingV1) return;
    window.__dmfWeddingV1 = true;

    var RET_KEY = 'dmf_wedding_return_v1'; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var RET_TTL = 30 * 60 * 1000;
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.0/';
    var IMG = BASE + 'img/detail_wedding/';
    var PRODUCTS = {
      C200: { name: '축하 3단 화환', price: '69,000원' },
      C203: { name: '축하 고급 3단 화환', price: '95,000원' },
      C204: { name: '축하 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 원본(사이트에 이미 있는 사진) + 디자인 v4와 같은 자르기 (원본 630폭 기준, 3:4 칸에 맞춤)
    var GALLERY = [
      { f: '1218140434_0y7MuKim_497c84b1b5831a602c708532ffe1d66f959f3515.jpg', w: '100%', l: '0%', t: '0%' },
      { f: '859465_copy_859475_1218140434_KfaId4xN_ecde649f950db625f2522c33810a36e8cca9ed7b.jpg', w: '134.04%', l: '-12.77%', t: '-17.02%' },
      { f: '859469_copy_859479_1218140434_lS87A6GV_b8da271ed9c5656200d60b0cc9dcc34f85c38cb3.jpg', w: '225%', l: '-119.64%', t: '-67.19%' },
      { f: '859473_copy_859483_1218140434_av7QVy2K_fe50da6c5fb85cda73cfc8d67586a06d27961958.jpg', w: '233.33%', l: '-33.33%', t: '-29.44%' }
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

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need=wedding 보태기 ---------- */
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
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=wedding' + (window.__dmfDg && window.__dmfDg.ok(ret.dg, 'wedding') ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet();
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(결혼식 화환 3상품 + need=wedding)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var URL_NEED = NR ? NR.urlNeed === 'wedding' : getParam('need') === 'wedding';
    if (!PRODUCTS[itId] || !(NR ? NR.need === 'wedding' : URL_NEED)) return;
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get('wedding') : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=wedding' + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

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
      var img = function (f) { return IMG + f; };
      /* 상품 사진 = 사이트 원본 1000px을 WebP(품질 82)로 다시 저장한 것 — 720px JPG보다 선명하고 더 가벼움, 관리자 칸 로더가 미리 받음(v1.0.4) */
      var orig = function (f) { return /^[A-Z]\d+_\d\.jpg$/.test(f) ? IMG + f.replace(/\.jpg$/, '.webp') : img(f); };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="dw-gal"><img loading="lazy" decoding="async" alt="축하 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '"></div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="dw-card' + (main ? ' dw-main' : '') + '" href="/shop/item.php?it_id=' + KID(id) + NQ + '">' +
          '<img loading="lazy" src="' + orig(id + '_1.jpg') + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">결혼식 화환 보내기</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">결혼식 축하화환,</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  '<p class="dw-body dw-arr-hero"><b class="dw-arr-big">예식 30분~1시간 전 도착</b><span class="dw-arr-sub">놓인 모습까지 카톡으로 알려 드립니다</span></p>' +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + orig(itId + '_1.jpg') + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-dw-ring" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-dw-ring">DAMOA FLOWER · 결혼식 축하화환 ·</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
  '</div>' +
  '<div class="dw-mock">' +
    '<p class="dw-brush">주문하면 <span class="dw-o">바로</span> 와요!</p>' +
    '<div class="dw-kt">' +
      '<div class="dw-kt-status"><span>3:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="dw-kt-top"><span class="dw-kt-back">‹</span><b>다모아플라워</b><span class="dw-kt-ic">⌕ ☰</span></div>' +
      '<div class="dw-kt-room">' +
        '<div class="dw-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="dw-kt-row"><div class="dw-kt-pf">다모아</div><div class="dw-kt-col"><div class="dw-kt-name">다모아플라워</div>' +
          '<div class="dw-kt-msg"><div class="dw-kt-msg-wrap"><div class="dw-kt-band">알림톡 도착</div>' +
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>좋은 날 함께 축하드립니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 축하 고급 3단 화환<br>■ 장소: ○○웨딩홀 3층 그랜드홀<br>■ 배송: 12월 6일(토) 오전 11시<br><span class="dw-kt-hl">■ 리본: 축 결혼 / ○○산업 대표 김○○</span><br><br>장소는 건물 이름·층·홀(호실)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 3시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="dw-kt-time">오후 3:15</span></div>' +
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
  '<h2 class="dw-t">결혼식 화환,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/alarm_clock_3d.png') + '" alt="알람시계"><span>오늘 예식인데, 시작 전에 도착할까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/ribbon_3d.png') + '" alt="리본"><span>리본에 회사 이름이 맞게 들어갈까?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>주문하고 나서 연락이 안 되면?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('C200_2.jpg') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + orig('C203_2.jpg') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">예식 시작<br>30분~1시간 전</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 현금영수증</div></div>' +
  '</div>' +
  '<div class="dw-bars"><h3 class="dw-t">주문부터 도착까지</h3>' +
    '<div class="dw-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="dw-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>예식 30분~<br>1시간 전</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 */
'<section class="dw-sec dw-pad dw-gray dw-s4">' +
  '<span class="dw-label">리본 문구</span>' +
  '<h2 class="dw-t">문구가 고민이라면<br><span class="dw-box">누르면 채워집니다</span></h2>' +
  '<p class="dw-body dw-sub">주문서에서 자주 쓰는 결혼식 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + orig('C203_1.jpg') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (축하 문구)</div><div class="dw-fm-in dw-filled">결혼을 축하드립니다</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips"><span class="dw-on">결혼을 축하드립니다</span><span>祝 結婚</span><span>祝 華婚</span><span>祝 開業</span><span>祝 發展</span><span>祝 昇進</span></div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>결혼을 축하드립니다 · 祝 結婚 · 祝 華婚</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ○○웨딩홀에 축하화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.</div>' +
    '<div class="dw-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="dw-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="dw-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="dw-sec dw-pad dw-gray dw-s6">' +
  '<h2 class="dw-t">주문하시면<br><span class="dw-box">챙겨 드리는 혜택</span></h2>' +
  '<div class="dw-gets">' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/delivery_truck_3d.png') + '" alt="트럭"><div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡"><div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/camera_with_flash_3d.png') + '" alt="카메라"><div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 현금영수증 발행</span></div></div>' +
    '<div class="dw-get"><img class="dw-emo-m" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="dw-sec dw-pad dw-s7">' +
  '<h3 class="dw-t">결혼식 화환 <span class="dw-box">세 가지 옵션</span></h3>' +
  '<div class="dw-cards">' + card('C200') + card('C203', true) + card('C204') + '</div>' +
  '<div class="dw-ticket"><div class="dw-tk-main"><span class="dw-tk-cap">신규 회원 쿠폰</span><b class="dw-tk-amt">5,000<small>원</small></b><span class="dw-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="dw-tk-stub" href="#" data-dw="coupon"><img class="dw-tk-emo" src="' + img('emoji/ticket_3d.png') + '" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="dw-cp-msg" data-dw="cpmsg" role="status" hidden></p>' +
  '<p class="dw-deadline' + (window.__dmfArr ? ' dw-arr' : '') + '" data-dw="deadline">' + deadlineHTML(img('emoji/delivery_truck_3d.png')) + '</p>' +
  cta(' dw-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="dw-sec dw-pad dw-s8">' +
  '<span class="dw-label">주문 전 Check</span>' +
  '<h2 class="dw-t">결혼식 화환,<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    '<div class="dw-fq"><h4><i>Q</i>웨딩홀에 3단 화환이 들어가나요? 배송비는요?</h4><p>일부 예식장은 3단 화환을 받지 않습니다. 해당되면 발주 전에 연락드려 쌀화환 등으로 바꿀지 여쭙니다. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>리본에는 어떻게 적나요?</h4><p>오른쪽 리본에 축하 문구(예: 결혼을 축하드립니다), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.</p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="dw-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="dw-sec dw-pad dw-gray dw-final dw-s9">' +
  '<p class="dw-brush">저녁 7시 전에 <span class="dw-o">주문하세요</span></p>' +
  '<p class="dw-body">7시 전 접수는 오늘 배송합니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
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
          void n.offsetWidth; // 다시 누르면 강조를 다시 보여 주기 위함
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
      if (URL_NEED) { try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=wedding' + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-wedding')) return;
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
      box.id = 'dmf-wedding';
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
