/* 다모아플라워 축하화환 상세 블록 — 개업(need=opening) · 행사(need=event) (v1.0.5, 2026-12-04, PM 12-04 승인)
 * 디자인 = 결혼식 블록(detail_wedding.js)과 1:1(같은 구조·class dw-·장치), 색도 결혼식 주황 그대로(축하 계열). 바뀌는 건 글뿐.
 *   레이아웃 CSS 는 detail_base.css 공통(#dmf-opening·#dmf-event 범위로 빌드), 색 토큰은 detail_wedding.css 의 축하 토큰을 같이 씀.
 * 하는 일
 *  1) /shop/item.php 에서 it_id 가 C200·C203·C204 이고 need=opening 또는 need=event 일 때만 #sit 위에 9개 섹션.
 *     결혼식(need=wedding)과 같은 상품이며 need 값으로 블록을 구분한다. 상품 사진은 img/detail_wedding/ 것을 그대로 씀.
 *  2) 'OO 화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조.  3) 세 가지 옵션 카드 → item.php?it_id=X&need=(같은 need).
 *  4) '쿠폰 받기' → 비회원: /bbs/login.php?provider=kakao&url=이 상품(need 유지), 가입완료 '돌아가기'에도 need 보탬. 회원: 안내 한 줄.
 *  5) 마감 안내: 한국 시각 저녁 7시까지 남은 시간 / 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md 1장 (F1 가격, F3~F6 마감·접수 후 3시간 내, F8 대표번호, F9 카톡, F11·F46 사진,
 *            F12 리본 확인, F15 층·호실, F22 쿠폰, F29 리본, F42 증빙, F49 배송비) + S17(개업: 받는 곳=가게·사무실 이름·주소·층·호수,
 *            이전은 새 주소, 리본 祝 開業·祝 移轉·사업 번창) · S14(행사: 졸업·전시·공연 / 개업·개관·이전·준공 / 취임·승진·퇴임 / 잔치·기념일,
 *            주최 측 확인).  쓰지 않는 약속: '오픈 날짜에 맞춰'(지정일 도착 — S17 메모상 지정일 발주 확인 전), 10분 수정, 참고매장 숫자.
 *  v1.0.13(PM 12-07): 주소에 need 가 아예 없어도 need_ref.js 가 고른 니즈가 이 블록이면 표시(화면만 — 카드·쿠폰 복귀 주소에 need 안 붙임, 복귀 localStorage 안 씀).
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfChukhaV1) return;
    window.__dmfChukhaV1 = true;

    var RET_TTL = 30 * 60 * 1000;
    function retKey(n) { return 'dmf_' + n + '_return_v1'; } // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.5/';
    var IMG = BASE + 'img/detail_wedding/'; // 결혼식과 같은 축하 상품 사진·이모지(중복 파일 안 만듦)
    var PRODUCTS = {
      C200: { name: '축하 3단 화환', price: '69,000원' },
      C203: { name: '축하 고급 3단 화환', price: '95,000원' },
      C204: { name: '축하 특대 3단 화환', price: '120,000원' }
    };
    // 배송갤러리 축하 3단 사진은 4장뿐이라 결혼식 블록과 같은 사진·자르기를 그대로 씀
    var GALLERY = [
      { f: '1218140434_0y7MuKim_497c84b1b5831a602c708532ffe1d66f959f3515.jpg', w: '100%', l: '0%', t: '0%' },
      { f: '859465_copy_859475_1218140434_KfaId4xN_ecde649f950db625f2522c33810a36e8cca9ed7b.jpg', w: '134.04%', l: '-12.77%', t: '-17.02%' },
      { f: '859469_copy_859479_1218140434_lS87A6GV_b8da271ed9c5656200d60b0cc9dcc34f85c38cb3.jpg', w: '225%', l: '-119.64%', t: '-67.19%' },
      { f: '859473_copy_859483_1218140434_av7QVy2K_fe50da6c5fb85cda73cfc8d67586a06d27961958.jpg', w: '233.33%', l: '-33.33%', t: '-29.44%' }
    ];
    // 상품 사진: 실제 사진(C200·C203·C204)에서 리본 글씨만 니즈에 맞게 바꾼 것(PM 12-04) — 이 블록 안에서는 결혼 리본이 안 보이게
    //   개업 = 祝 開業 / 개업을 축하드립니다(C200), 開業을 祝賀드립니다 / 축 개업(C203·C204), 행사 = 같은 자리에 昇進·승진.
    //   첫 화면·옵션 카드·주문 과정 비교·주문서 예시 사진 모두 이 교체본. 결혼식 블록은 원래 사진 그대로.
    var pic = function (id) { return IMG + id + '_1_' + NEED + '.webp'; };
    var FAQ_SHIP = '기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.';
    var FAQ_TIME = '저녁 7시까지 접수하시면 접수 후 3시간 내 도착합니다. 휴일과 일부 외곽 지역은 더 걸릴 수 있습니다. 저녁 7시 이후 접수는 다음 날 오전 중(주말·공휴일은 오후 1시 전후) 배송합니다.';
    var FAQ_CONTACT = ['주문한 뒤에는 어디로 연락하나요?', '주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a>'];
    var FAQ_PAY = ['결제와 증빙은 어떻게 하나요?', '신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 현금영수증을 발행해 드립니다.'];
    /* 니즈별 글. 레이아웃·색은 결혼식과 같다. */
    var CFG = {
      opening: {
        label: '개업 화환', lead: '개업 축하화환,', cta: '개업 화환 보내기',
        body: '저녁 7시 전 접수는 <b>접수 후 3시간 내</b> 도착,<br>놓인 모습까지 카톡으로 알려 드립니다',
        stamp: 'DAMOA FLOWER · 개업 축하화환 ·',
        ktPlace: '○○카페 1층(○○로 12)', ktWhen: '12월 4일(금) 접수 후 바로', ktRibbon: '祝 開業 / ○○산업 대표 김○○',
        q1: '오늘 오픈인데, 오늘 안에 도착할까?', q2: '리본에 가게·회사 이름이 맞게 들어갈까?',
        row2: '접수 후 3시간 내<br>가게 앞으로',
        sub4: '주문서에서 자주 쓰는 축하 문구를 눌러 고르고,<br>보내는 분은 개인·회사 이름으로 적을 수 있습니다',
        chip: '祝 開業', chips: ['祝 開業', '祝 發展'], left: '○○산업 대표 김○○',
        exR: '祝 開業 · 祝 移轉 · 사업 번창을 기원합니다', exL: '김○○ · ○○산업 대표 김○○',
        t3Place: '○○카페',
        faq: [
          ['오늘 오픈인데 언제 도착하나요?', FAQ_TIME],
          ['받는 곳은 어떻게 적나요? 배송비는요?', '가게·사무실 이름과 주소, 층·호수를 적어 주세요. 이전을 축하할 때는 새 주소를 적어 주세요. ' + FAQ_SHIP],
          ['리본에는 어떻게 적나요?', '오른쪽 리본에 축하 문구(예: 祝 開業, 사업 번창을 기원합니다, 이전이면 祝 移轉), 왼쪽 리본에 보내는 분(예: ○○산업 대표 김○○)을 적습니다. 무료로 인쇄하고 한자도 됩니다.'],
          FAQ_CONTACT, FAQ_PAY
        ]
      },
      event: {
        label: '행사 화환', lead: '행사 축하화환,', cta: '행사 화환 보내기',
        body: '저녁 7시 전 접수는 <b>접수 후 3시간 내</b> 도착,<br>놓인 모습까지 카톡으로 알려 드립니다',
        stamp: 'DAMOA FLOWER · 행사 축하화환 ·',
        ktPlace: '○○빌딩 3층 대회의실', ktWhen: '12월 4일(금) 접수 후 바로', ktRibbon: '祝 就任 / ○○산업 임직원 일동',
        q1: '오늘 행사인데, 시간 안에 도착할까?', q2: '행사에 맞는 리본 문구는 뭘까?',
        row2: '접수 후 3시간 내<br>행사장으로',
        sub4: '주문서에서 자주 쓰는 축하 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다',
        chip: '祝 昇進', chips: ['祝 昇進', '祝 開業', '祝 發展'], left: '○○주식회사 임직원 일동',
        exR: '祝 就任 · 祝 昇進 · 祝 展示會 · 祝 回甲', exL: '○○주식회사 임직원 일동 · ○○산업 대표 김○○',
        t3Place: '○○빌딩 대회의실',
        faq: [
          ['이 행사에 화환을 보내도 될까요?', '행사에 따라 화환을 받지 않거나 놓을 자리가 정해진 곳이 있습니다. 주최 측에 화환을 받을 수 있는지와 놓을 장소를 먼저 확인해 주세요.'],
          ['오늘 행사에 맞춰 도착할까요?', FAQ_TIME + ' 행사 시작 시각이 정해져 있다면 주문 전에 전화(070-5276-7376)로 도착 가능 시간을 확인해 주세요.'],
          ['받는 곳은 어떻게 적나요? 배송비는요?', '행사장 건물 이름과 주소, 층·홀(호실)까지 적어 주세요. ' + FAQ_SHIP],
          ['리본에는 어떻게 적나요?', '오른쪽 리본에 행사에 맞는 문구(예: 취임 祝 就任, 승진 祝 昇進, 전시 祝 展示會, 회갑 祝 回甲), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.'],
          FAQ_CONTACT, FAQ_PAY
        ]
      }
    };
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
    function readRet(n) {
      try {
        var o = JSON.parse(window.localStorage.getItem(retKey(n)) || 'null');
        if (!o || typeof o.ts !== 'number' || Date.now() - o.ts > RET_TTL || !PRODUCTS[o.it]) return null;
        return o;
      } catch (e) { return null; }
    }
    function delRet(n) { try { window.localStorage.removeItem(retKey(n)); } catch (e) { /* 무시 */ } }

    /* ---------- 가입완료 화면: '보던 상품으로 돌아가기'에 need 보태기(개업·행사 각각) ---------- */
    if (path.indexOf('/bbs/register_result.php') !== -1) {
      onReady(function () {
        var n = readRet('opening') ? 'opening' : (readRet('event') ? 'event' : '');
        if (!n) return;
        var ret = readRet(n);
        var tries = 0;
        var timer = setInterval(function () {
          try {
            tries++;
            var a = document.querySelector('#dmf-reg-card a.dmf-reg-btn');
            if (a) {
              clearInterval(timer);
              if (a.getAttribute('href') === '/shop/item.php?it_id=' + ret.it) {
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=' + n + (window.__dmfDg && window.__dmfDg.ok(ret.dg, n) ? '&dg=' + ret.dg : '')); // v1.0.7: 당근(dg) 유지
              }
              delRet(n);
            } else if (tries > 30) clearInterval(timer); // 최대 약 9초
          } catch (e) { clearInterval(timer); }
        }, 300);
      });
      return;
    }

    /* ---------- 상품 페이지(축하 3상품 + need=opening|event)만 ---------- */
    if (path.indexOf('/shop/item.php') === -1) return;
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KID = function (id) { return window.__dmfK ? window.__dmfK.id(id) : id; }; // K 페이지면 카드·복귀 주소도 K 번호
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)
    // v1.0.13(PM 12-07): 주소에 need 가 없으면 need_ref.js(window.__dmfNeed)가 정한 니즈(기억한 광고 니즈 또는 기본값)로 보여 준다 — 화면만.
    //   이때(URL_NEED 거짓) 옵션 카드·쿠폰 복귀 주소에 need·dg 를 붙이지 않고 가입완료 복귀용 localStorage 도 쓰지 않는다(지금과 같은 주소·상태 유지).
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var NEED = NR ? NR.need : getParam('need');
    if (!PRODUCTS[itId] || !CFG.hasOwnProperty(NEED)) return;
    var URL_NEED = NR ? NR.urlNeed === NEED : true;
    var C = CFG[NEED];
    var DG = URL_NEED && window.__dmfDg ? window.__dmfDg.get(NEED) : ''; // v1.0.7: 당근 광고 첫 섹션(detail_daangn.js), 없으면 ''
    var NQ = URL_NEED ? '&amp;need=' + NEED + (DG ? '&amp;dg=' + DG : '') : ''; // 옵션 카드 주소 뒤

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
          '<img loading="lazy" src="' + pic(id) + '" alt="' + q.name + '"><div class="dw-nm">' + q.name + '</div><div class="dw-pr">' + KPR(id, q.price) + '</div></a>';
      };
      var chips = function () {
        var all = C.chips; // 주문서 축하 추천 문구(ux_round2.js CHIPS.chukha) 중 이 니즈에 맞는 것만 — 결혼 문구는 예시에서 뺌
        var s = '';
        for (var k = 0; k < all.length; k++) s += '<span' + (all[k] === C.chip ? ' class="dw-on"' : '') + '>' + all[k] + '</span>';
        return s;
      };
      var faq = function () {
        var s = '';
        for (var k = 0; k < C.faq.length; k++) s += '<div class="dw-fq"><h4><i>Q</i>' + C.faq[k][0] + '</h4><p>' + C.faq[k][1] + '</p></div>';
        return s;
      };
      var cta = function (extra) { return '<a class="dw-cta' + (extra || '') + '" href="#sit_ov" data-dw="buy">' + C.cta + '</a>'; };
      return '' +
'<div class="dw-wrap">' +
/* 1. 첫 화면 */
'<section class="dw-sec dw-s1">' +
  '<p class="dw-lead">' + C.lead + '</p>' +
  '<h2 class="dw-t">몇천 원 아끼다 깜깜무소식 대신,<br><span class="dw-box">도착 사진까지 확인</span>하세요</h2>' +
  (window.__dmfArr ? window.__dmfArr.hero('놓인 모습까지 카톡으로 알려 드립니다') : '<p class="dw-body">' + C.body + '</p>') +
  '<div class="dw-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="dw-tl-cap"><img class="dw-tl-emo" src="' + img('emoji/kakaotalk_tile_3d.png') + '" alt="카카오톡">카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="dw-hero"><img fetchpriority="high" decoding="async" width="1000" height="1000" src="' + pic(itId) + '" alt="' + p.name + '">' +
    '<svg class="dw-stamp" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="dmf-dw-ring-' + NEED + '" d="M60 60 m-44 0 a44 44 0 1 1 88 0 a44 44 0 1 1 -88 0"/></defs><circle cx="60" cy="60" r="56" fill="rgba(255,255,255,.55)" stroke="currentColor" stroke-width="1.5"/><circle cx="60" cy="60" r="34" fill="none" stroke="currentColor" stroke-width="1"/><text font-size="10.5" fill="currentColor" letter-spacing="2.2"><textPath href="#dmf-dw-ring-' + NEED + '">' + C.stamp + '</textPath></text><text class="dw-st-b" x="60" y="57" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">다모아</text><text class="dw-st-b" x="60" y="73" text-anchor="middle" font-size="13" font-weight="700" fill="currentColor">플라워</text></svg>' +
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
            '<div class="dw-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>좋은 날 함께 축하드립니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 축하 고급 3단 화환<br>■ 장소: ' + C.ktPlace + '<br>■ 배송: ' + C.ktWhen + '<br><span class="dw-kt-hl">■ 리본: ' + C.ktRibbon + '</span><br><br>장소는 건물 이름·층·홀(호실)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 3시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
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
  '<h2 class="dw-t">' + C.label + ',<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="dw-qpanel">' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/alarm_clock_3d.png') + '" alt="알람시계"><span>' + C.q1 + '</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/ribbon_3d.png') + '" alt="리본"><span>' + C.q2 + '</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/mobile_phone_3d.png') + '" alt="휴대폰"><span>주문하고 나서 연락이 안 되면?</span></div>' +
    '<div class="dw-q"><img class="dw-emo" src="' + img('emoji/receipt_3d.png') + '" alt="영수증"><span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="dw-sec dw-s3">' +
  '<div class="dw-slogan"><p class="dw-body">주문 뒤에도 확인할 수 있게</p><p class="dw-brush">다모아는 <span class="dw-o">이렇게</span> 보냅니다</p></div>' +
  '<div class="dw-vs"><div class="dw-bg"></div>' +
    '<div class="dw-col dw-them"><h4>일반적인<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('C200') + '" alt=""></div>' +
      '<div class="dw-row" data-k="문구">주문서에 입력</div><div class="dw-row" data-k="시간">희망 배송 시간 입력</div><div class="dw-row" data-k="확인">배송 완료</div><div class="dw-row" data-k="증빙">결제</div></div>' +
    '<div class="dw-col dw-us"><h4>다모아<br>주문 과정</h4><div class="dw-ph"><img loading="lazy" src="' + pic('C203') + '" alt=""></div>' +
      '<div class="dw-row">리본 문구를<br>카톡으로 다시 확인</div><div class="dw-row">' + C.row2 + '</div><div class="dw-row">도착하면 사진 전송<span class="dw-tag">사진으로 확인</span></div><div class="dw-row">카드 영수증 /<br>무통장 현금영수증</div></div>' +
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
  '<p class="dw-body dw-sub">' + C.sub4 + '</p>' +
  '<div class="dw-formmock"><div class="dw-bar"><i></i></div><div class="dw-fm"><div class="dw-fm-box">' +
    '<div class="dw-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="dw-fm-item"><img loading="lazy" src="' + pic('C203') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="dw-fm-lab">오른쪽 리본 (축하 문구)</div><div class="dw-fm-in dw-filled">' + C.chip + '</div>' +
    '<div class="dw-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="dw-fm-chips">' + chips() + '</div>' +
    '<div class="dw-fm-lab">왼쪽 리본 (보내는 분)</div><div class="dw-fm-in">' + C.left + '</div>' +
  '</div></div></div>' +
  '<p class="dw-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="dw-ex"><div><b>오른쪽</b>' + C.exR + '</div><div><b>왼쪽</b>' + C.exL + '</div></div>' +
  '<p class="dw-body" style="margin-top:12px">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="dw-sec dw-pad dw-s5">' +
  '<h2 class="dw-t">배송 완료되면<br><span class="dw-box">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="dw-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="dw-body dw-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="dw-t3"><div class="dw-kt-band">알림톡 도착</div>' +
    '<div class="dw-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ' + C.t3Place + '에 축하화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.</div>' +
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
  '<h3 class="dw-t">' + C.label + ' <span class="dw-box">세 가지 옵션</span></h3>' +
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
  '<h2 class="dw-t">' + C.label + ',<br>알고 주문하세요!</h2>' +
  '<div class="dw-faq">' +
    faq() +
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
      if (URL_NEED) { try { window.localStorage.setItem(retKey(NEED), JSON.stringify({ it: itId, ts: Date.now(), dg: DG })); } catch (e) { /* 무시 */ } }
      var back = '/shop/item.php?it_id=' + KID(itId) + (URL_NEED ? '&need=' + NEED + (DG ? '&dg=' + DG : '') : '');
      // 주문 로그인 화면(v5e)의 카카오 버튼과 같은 주소 형식: /bbs/login.php?provider=kakao&url=...
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-dw-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-' + NEED)) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet(NEED);

      // 붓글씨 글꼴은 이 블록을 띄울 때만 불러옴(Gmarket Sans 는 CSS @font-face, 쓰일 때만 내려받음)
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
