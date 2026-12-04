/* 다모아플라워 근조화환 상세 블록 (v1, 2026-12-04, 디자인 B안 남색·회청 — PM 12-04 승인)
 * 하는 일 (결혼식 블록 detail_wedding.js 와 같은 틀, 근조에 맞게 문구·톤만 바꿈)
 *  1) /shop/item.php 에서 it_id 가 B200·B203·B205 이고 주소에 need=funeral 이 있을 때만,
 *     원래 상품 영역(#sit) 바로 위에 9개 섹션을 넣는다. 그 밖의 페이지·상품에서는 아무것도 하지 않는다.
 *     B204(근조 고급 3단 화환 흰 국화)는 세 가지 옵션에 없는 상품이라 블록을 띄우지 않는다.
 *  2) '근조화환 보내기' → 이 상품의 옵션·구매 영역으로 내려가 잠깐 강조(바로구매는 손님이 직접 누름).
 *  3) 세 가지 옵션 카드 → item.php?it_id=X&need=funeral.
 *  4) '쿠폰 받기' → 비회원: 카카오 로그인(/bbs/login.php?provider=kakao&url=이 상품, need=funeral 유지).
 *     가입완료 화면의 '보던 상품으로 돌아가기'가 이 상품이면 need=funeral 을 붙인다. 회원: 쿠폰 쓰는 곳 안내 한 줄.
 *  5) 마감 안내: 한국 시각 기준 저녁 7시까지 남은 시간, 7시가 지나면 다음 날 배송 문구(F3·F4·F5).
 * 사실 기준: 기획 저장소 plan/손님안내문구_목록.md 1장 (F1 가격, F3~F6 마감·3시간 내, F9 카톡, F12 리본 문구 확인(10분 수정 약속은 쓰지 않음 — 밤 주문은 수정 확인이 오전 8시라 맞지 않음, 12-04),
 *            F11·F46 사진, F15 호실, F22 쿠폰, F28 반입 제한, F29 리본, F38 호실 모를 때(S16), F42 증빙, F49 배송비).
 *            참고매장 주문 통계(건수·비율)는 우리 실적이 아니므로 쓰지 않는다(PM 12-04).
 * 근조 톤: 붓글씨·도장·축하성 이모지 없음, 이모지는 채도를 낮춰 씀.
 * 배송 사진은 사이트 배송갤러리 원본 주소를 그대로 쓴다(저장소에 넣지 않음). 리본의 보내는 분 이름이 작게 보이는 먼 사진만.
 * 요소를 못 찾거나 오류가 나면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfFuneralV1) return;
    window.__dmfFuneralV1 = true;

    var NEED = 'funeral';
    var RET_KEY = 'dmf_funeral_return_v1'; // localStorage, 쿠폰 받기로 가입하러 간 상품(30분)
    var RET_TTL = 30 * 60 * 1000;
    var KAKAO_HOME = 'https://pf.kakao.com/_pvYmX'; // 채널 홈(/chat 금지, PM 12-02)
    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.3/';
    var IMG = BASE + 'img/detail_funeral/';
    var EMO = BASE + 'img/detail_wedding/emoji/'; // 결혼식 블록과 같은 Fluent 3D 이모지(MIT)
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
                a.setAttribute('href', '/shop/item.php?it_id=' + ret.it + '&need=' + NEED);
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
    var itId = getParam('it_id');
    if (!PRODUCTS[itId] || getParam('need') !== NEED) return;

    onReady(function () {
      try { build(); } catch (e) { /* 원래 상품 페이지 그대로 */ }
    });

    function deadlineHTML() {
      var k = new Date(Date.now() + 9 * 60 * 60 * 1000); // 한국 시각(UTC+9)
      var mins = 19 * 60 - (k.getUTCHours() * 60 + k.getUTCMinutes());
      var sub = '<small>기본 배송비 무료 · 일부 도서산간 지역만 추가</small>';
      if (mins > 0) {
        var h = Math.floor(mins / 60), m = mins % 60;
        return '오늘 저녁 7시 마감까지 <b>' + (h ? h + '시간 ' : '') + m + '분</b> 남았습니다' + sub;
      }
      var dow = k.getUTCDay(), weekend = (dow === 0 || dow === 6); // F4 평일 / F5 주말(공휴일은 알 수 없어 평일 문구)
      return '지금 주문하시면 <b>내일 ' + (weekend ? '오후 1시 전후' : '오전 중') + '</b> 배송' + sub;
    }

    function html() {
      var p = PRODUCTS[itId];
      var img = function (f) { return IMG + f; };
      var emo = function (f, alt, cls) { return '<img class="' + cls + '" src="' + EMO + f + '" alt="' + alt + '">'; };
      var clock = function (cls) { return '<img class="' + cls + '" src="' + IMG + 'emoji/mantelpiece_clock_3d.png" alt="시계">'; };
      var gal = '';
      for (var i = 0; i < GALLERY.length; i++) {
        var g = GALLERY[i];
        gal += '<div class="df-gal"><img loading="lazy" decoding="async" alt="근조 3단 화환" src="' +
          (window.g5_url || '') + '/data/file/delivery_gallery/' + g.f + '" style="width:' + g.w + ';left:' + g.l + ';top:' + g.t + '">';
        for (var j = 0; j < (g.b || []).length; j++) gal += '<i class="df-blur" style="-webkit-clip-path:polygon(' + g.b[j] + ');clip-path:polygon(' + g.b[j] + ')"></i>';
        gal += '</div>';
      }
      var card = function (id, main) {
        var q = PRODUCTS[id];
        return '<a class="df-card' + (main ? ' df-main' : '') + '" href="/shop/item.php?it_id=' + id + '&amp;need=' + NEED + '">' +
          (main ? '<span class="df-pick">추천</span>' : '') +
          '<img loading="lazy" src="' + img(id + '_1.jpg') + '" alt="' + q.name + '"><div class="df-nm">' + q.name + '</div><div class="df-pr">' + q.price + '</div></a>';
      };
      var cta = function (extra) { return '<a class="df-cta' + (extra || '') + '" href="#sit_ov" data-df="buy">근조화환 보내기</a>'; };
      return '' +
'<div class="df-wrap">' +
/* 1. 첫 화면 */
'<section class="df-sec df-s1">' +
  '<p class="df-lead">근조화환,</p>' +
  '<h2 class="df-t df-hero-t">잘 갔을까 걱정하는 대신,<br><span class="df-hl">빈소에 놓인 사진</span>을 받아 보세요</h2>' +
  '<p class="df-body">저녁 7시까지 접수하시면 오늘,<br><b>접수 후 3시간 내</b> 빈소 호실로</p>' +
  '<div class="df-tl" aria-label="카카오톡 안내 순서">' +
    '<p class="df-tl-cap">' + emo('kakaotalk_tile_3d.png', '카카오톡', 'df-tl-emo') + '카카오톡으로 알려 드립니다</p>' +
    '<ol><li><i>1</i><b>접수 확인</b><span>접수되면 바로</span></li>' +
    '<li><i>2</i><b>리본 문구 확인</b><span>카톡으로 다시 안내</span></li>' +
    '<li><i>3</i><b>도착 사진</b><span>도착하면 전송</span></li></ol>' +
  '</div>' +
  '<div class="df-hero"><img src="' + img(itId + '_1.jpg') + '" alt="' + p.name + '"></div>' +
  '<div class="df-mock">' +
    '<p class="df-t df-mock-t">주문하면 이렇게 확인해 드립니다</p>' +
    '<div class="df-kt">' +
      '<div class="df-kt-status"><span>1:15</span><i></i><span>LTE ▮▮▮</span></div>' +
      '<div class="df-kt-top"><span class="df-kt-back">‹</span><b>다모아플라워</b><span class="df-kt-ic">⌕ ☰</span></div>' +
      '<div class="df-kt-room">' +
        '<div class="df-kt-date">2026년 12월 4일 금요일</div>' +
        '<div class="df-kt-row"><div class="df-kt-pf">다모아</div><div class="df-kt-col"><div class="df-kt-name">다모아플라워</div>' +
          '<div class="df-kt-msg"><div class="df-kt-msg-wrap"><div class="df-kt-band">알림톡 도착</div>' +
            '<div class="df-kt-body">[다모아플라워] 주문 접수 안내<br><br>김○○님, 주문이 접수되었습니다.<br>삼가 고인의 명복을 빕니다.<br><br>배송 준비가 시작되면 내용을 바꾸기 어렵습니다.<br>아래 내용을 지금 한 번 확인해 주세요.<br><br>■ 상품: 근조 고급 3단 화환<br>■ 장소: ○○장례식장 2층 3호실<br>■ 배송: 12월 4일(금) 접수 후 바로<br><span class="df-kt-hl">■ 리본: 삼가 고인의 명복을 빕니다 / ○○산업 임직원 일동</span><br><br>장소는 빈소 번호·호실(층)까지 꼭 확인해 주세요.<br>잘못 배송되는 일이 가장 많은 부분입니다.<br><br>틀린 곳이 있으면 오후 1시 25분까지 이 채팅방에 바로 적어 주세요. 아래 [채널 메뉴] → [주문수정]을 누르면 수정 양식이 나옵니다.<br>그 뒤에는 배송 준비가 시작되어 변경·취소가 어렵습니다.<br><br>도착하면 놓인 모습을 사진으로 보내 드립니다.</div>' +
          '</div><span class="df-kt-time">오후 1:15</span></div>' +
        '</div></div>' +
      '</div>' +
      '<div class="df-kt-menu"><span>☰ 채널 메뉴</span><span class="df-kt-input">메시지 입력</span></div>' +
    '</div>' +
    '<p class="df-mockcap">카카오톡 알림톡 · 예시 화면 (주문 접수 안내 문안 그대로)</p>' +
  '</div>' +
'</section>' +
/* 2. 고민 */
'<section class="df-sec df-s2">' +
  '<span class="df-label">주문 전 Check</span>' +
  '<h2 class="df-t">근조화환,<br>이것 때문에 망설이셨나요?</h2>' +
  '<div class="df-qpanel">' +
    '<div class="df-q">' + clock('df-emo') + '<span>늦게 본 부고, 오늘 안에 빈소에 도착할까?</span></div>' +
    '<div class="df-q">' + emo('kakaotalk_tile_3d.png', '카카오톡', 'df-emo df-brand') + '<span>리본에 보내는 분 이름이 맞게 들어갈까?</span></div>' +
    '<div class="df-q">' + emo('mobile_phone_3d.png', '휴대폰', 'df-emo') + '<span>빈소 호실을 모르는데 주문해도 될까?</span></div>' +
    '<div class="df-q">' + emo('receipt_3d.png', '영수증', 'df-emo') + '<span>회사 비용 처리 증빙은?</span></div>' +
  '</div>' +
'</section>' +
/* 3. 주문 과정 비교 */
'<section class="df-sec df-s3">' +
  '<div class="df-slogan"><p class="df-body">주문 뒤에도 확인할 수 있게</p><p class="df-t df-slogan-t">다모아는 <span class="df-hl">이렇게</span> 보냅니다</p></div>' +
  '<div class="df-vs"><div class="df-bg"></div>' +
    '<div class="df-col df-them"><h4>일반적인<br>주문 과정</h4><div class="df-ph"><img loading="lazy" src="' + img('B200_1.jpg') + '" alt=""></div>' +
      '<div class="df-row" data-k="문구">주문서에 입력</div><div class="df-row" data-k="시간">희망 배송 시간 입력</div><div class="df-row" data-k="확인">배송 완료</div><div class="df-row" data-k="증빙">결제</div></div>' +
    '<div class="df-col df-us"><h4>다모아<br>주문 과정</h4><div class="df-ph"><img loading="lazy" src="' + img('B203_1.jpg') + '" alt=""></div>' +
      '<div class="df-row">리본 문구를<br>카톡으로 다시 확인</div><div class="df-row">접수 후 3시간 내<br>빈소 호실로</div><div class="df-row">도착하면 사진 전송<span class="df-tag">사진으로 확인</span></div><div class="df-row">카드 영수증 /<br>무통장 세금계산서</div></div>' +
  '</div>' +
  '<div class="df-bars"><h3 class="df-t">주문부터 도착까지</h3>' +
    '<div class="df-seg"><div>주문 접수</div><div>문구 확인</div><div>제작·배송</div><div>도착</div></div>' +
    '<div class="df-lbl"><span>사이트 주문</span><span>카톡으로 확인</span><span>확인 뒤</span><span>접수 후<br>3시간 내</span></div>' +
  '</div>' +
'</section>' +
/* 4. 주문서 리본 문구 + 받는 곳 */
'<section class="df-sec df-pad df-gray df-s4">' +
  '<span class="df-label">리본 문구</span>' +
  '<h2 class="df-t">문구가 고민이라면<br><span class="df-hl">누르면 채워집니다</span></h2>' +
  '<p class="df-body df-sub">주문서에서 자주 쓰는 근조 문구를 눌러 고르고,<br>보내는 분은 회사·단체 이름으로 적을 수 있습니다</p>' +
  '<div class="df-formmock"><div class="df-bar"><i></i></div><div class="df-fm"><div class="df-fm-box">' +
    '<div class="df-fm-head"><b>리본 문구 1</b><span>리본 문구보기</span></div>' +
    '<div class="df-fm-item"><img loading="lazy" src="' + img('B203_1.jpg') + '" alt=""><div><p><i></i>리본 메세지</p></div></div>' +
    '<div class="df-fm-lab">오른쪽 리본 (경조사어)</div><div class="df-fm-in df-filled">삼가 고인의 명복을 빕니다</div>' +
    '<div class="df-fm-ct">자주 쓰는 문구 (누르면 채워집니다)</div>' +
    '<div class="df-fm-chips"><span class="df-on">삼가 고인의 명복을 빕니다</span><span>삼가 故人의 冥福을 빕니다</span><span>깊은 애도를 표합니다</span><span>삼가 조의를 표합니다</span><span>謹弔</span></div>' +
    '<div class="df-fm-lab">왼쪽 리본 (보내는 분)</div><div class="df-fm-in">○○주식회사 임직원 일동</div>' +
  '</div></div></div>' +
  '<p class="df-mockcap">주문서 리본 칸 · 예시 화면</p>' +
  '<div class="df-ex"><div><b>오른쪽</b>삼가 고인의 명복을 빕니다 · 謹弔</div><div><b>왼쪽</b>○○주식회사 임직원 일동 · ○○산업 대표 김○○</div></div>' +
  '<p class="df-body df-sub2">리본 글씨는 무료로 인쇄하고, 한자도 넣을 수 있습니다</p>' +
  '<div class="df-where"><h3 class="df-t">받는 곳은 이렇게 적어 주세요</h3>' +
    '<ul><li><b>장례식장 · 빈소 호실</b><span>층·호실까지 적어 주세요</span></li>' +
    '<li><b>고인 · 상주 이름</b><span>빈소를 찾을 때 씁니다</span></li>' +
    '<li><b>호실을 모르시면</b><span>전화로 함께 확인합니다</span></li></ul>' +
  '</div>' +
  cta() +
'</section>' +
/* 5. 사진 */
'<section class="df-sec df-pad df-s5">' +
  '<h2 class="df-t">배송 완료되면<br><span class="df-hl">이런 사진을 보내 드립니다</span></h2>' +
  '<p class="df-ex-note">사진은 배송 예시입니다</p>' +
  '<p class="df-body df-sub">도착하면 배송완료 알림톡으로<br>놓인 모습 사진을 보내 드립니다</p>' +
  '<div class="df-t3"><div class="df-kt-band">알림톡 도착</div>' +
    '<div class="df-kt-body">[다모아플라워] 배송 완료 안내<br><br>김○○님, ○○장례식장 2층 3호실에 화환이 도착했습니다.<br>놓인 모습은 아래 [배송사진] 버튼으로 보실 수 있습니다.<br>마음을 잘 전해 드렸기를 바랍니다.</div>' +
    '<div class="df-kt-btns"><span>채널 추가</span><span>배송사진</span></div></div>' +
  '<p class="df-mockcap">배송완료 알림톡 일부 · 예시 화면</p>' +
  '<div class="df-grid4">' + gal + '</div>' +
'</section>' +
/* 6. 혜택 */
'<section class="df-sec df-pad df-gray df-s6">' +
  '<h2 class="df-t">주문하시면<br><span class="df-hl">챙겨 드리는 것</span></h2>' +
  '<div class="df-gets">' +
    '<div class="df-get">' + emo('delivery_truck_3d.png', '트럭', 'df-emo-m') + '<div><b>배송비 <em>무료</em></b><span>일부 도서산간 지역만 추가 배송비가 있습니다</span></div></div>' +
    '<div class="df-get">' + emo('kakaotalk_tile_3d.png', '카카오톡', 'df-emo-m df-brand') + '<div><b>리본 문구 확인 카톡</b><span>접수하면 리본 문구를 카톡으로 다시 보여 드립니다</span></div></div>' +
    '<div class="df-get">' + emo('camera_with_flash_3d.png', '카메라', 'df-emo-m') + '<div><b>배송완료 사진</b><span>도착하면 놓인 모습을 사진으로 보내 드립니다</span></div></div>' +
    '<div class="df-get">' + emo('receipt_3d.png', '영수증', 'df-emo-m') + '<div><b>증빙</b><span>카드 결제는 카드 영수증, 무통장 입금은 세금계산서 발행</span></div></div>' +
    '<div class="df-get">' + emo('ticket_3d.png', '쿠폰', 'df-emo-m') + '<div><b>카카오 가입 <em>5,000원</em> 쿠폰</b><span>최소 주문금액 없음 · 가입 후 30일</span></div></div>' +
  '</div>' +
'</section>' +
/* 7. 옵션 + 쿠폰 + 마감 */
'<section class="df-sec df-pad df-s7">' +
  '<h3 class="df-t">근조화환 <span class="df-hl">세 가지 옵션</span></h3>' +
  '<div class="df-cards">' + card('B200') + card('B203', true) + card('B205') + '</div>' +
  '<div class="df-ticket"><div class="df-tk-main"><span class="df-tk-cap">신규 회원 쿠폰</span><b class="df-tk-amt">5,000<small>원</small></b><span class="df-tk-note">카카오 가입 즉시 지급 · 최소 주문금액 없음 · 30일</span></div>' +
    '<a class="df-tk-stub" href="#" data-df="coupon"><img class="df-tk-emo" src="' + EMO + 'ticket_3d.png" alt="쿠폰"><span>쿠폰<br>받기</span></a></div>' +
  '<p class="df-cp-msg" data-df="cpmsg" role="status" hidden></p>' +
  '<p class="df-deadline" data-df="deadline">' + deadlineHTML() + '</p>' +
  cta(' df-cta-s') +
'</section>' +
/* 8. 주문 전 Check */
'<section class="df-sec df-pad df-s8">' +
  '<span class="df-label">주문 전 Check</span>' +
  '<h2 class="df-t">근조화환,<br>알고 주문하세요</h2>' +
  '<div class="df-faq">' +
    '<div class="df-fq"><h4><i>Q</i>오늘 안에 도착하나요?</h4><p>저녁 7시까지 접수하시면 접수 후 3시간 내 빈소로 보내 드립니다. 휴일과 일부 외곽 지역은 더 걸릴 수 있습니다. 저녁 7시 이후 접수는 다음 날 오전 중(주말·공휴일은 오후 1시 전후) 배송합니다.</p></div>' +
    '<div class="df-fq"><h4><i>Q</i>빈소 호실을 몰라요</h4><p>호실을 모르시면 전화로 함께 확인합니다. 장례식장 이름과 고인·상주 이름을 적어 주세요.</p></div>' +
    '<div class="df-fq"><h4><i>Q</i>장례식장에 3단 화환이 들어가나요? 배송비는요?</h4><p>일부 장례식장은 3단 화환을 받지 않습니다. 해당되면 발주 전에 연락드려 쌀화환 등으로 바꿀지 여쭙니다. 기본 배송비는 무료이며, 일부 도서산간 지역만 추가됩니다. 추가 금액은 주소로 확인해 주문 확인 때 안내드립니다.</p></div>' +
    '<div class="df-fq"><h4><i>Q</i>리본에는 어떻게 적나요?</h4><p>오른쪽 리본에 경조사어(예: 삼가 고인의 명복을 빕니다), 왼쪽 리본에 보내는 분(예: ○○주식회사 임직원 일동)을 적습니다. 무료로 인쇄하고 한자도 됩니다.</p></div>' +
    '<div class="df-fq"><h4><i>Q</i>주문한 뒤에는 어디로 연락하나요?</h4><p>주문하시면 접수 안내가 카카오톡 채팅방으로 갑니다. 그 방에 바로 적어 주시면 됩니다. 채팅은 매일 오전 8시~오후 7시입니다. <a href="' + KAKAO_HOME + '">카카오톡 채널 열기</a></p></div>' +
    '<div class="df-fq"><h4><i>Q</i>결제와 증빙은 어떻게 하나요?</h4><p>신용카드와 무통장 입금으로 결제할 수 있습니다. 무통장 입금은 입금 확인 후 제작합니다. 카드 결제는 카드 영수증, 무통장 입금은 세금계산서를 발행해 드립니다.</p></div>' +
  '</div>' +
'</section>' +
/* 9. 마지막 */
'<section class="df-sec df-pad df-gray df-final df-s9">' +
  '<p class="df-t">저녁 7시 전에<br><span class="df-hl">접수해 주세요</span></p>' +
  '<p class="df-body">7시 전 접수는 오늘, 접수 후 3시간 내 빈소로 보내 드립니다.<br>문구가 고민되면 카톡으로 물어보세요.</p>' +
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
      try { window.localStorage.setItem(RET_KEY, JSON.stringify({ it: itId, ts: Date.now() })); } catch (e) { /* 무시 */ }
      var back = '/shop/item.php?it_id=' + itId + '&need=' + NEED;
      var to = (window.g5_bbs_url || '/bbs') + '/login.php?provider=kakao&url=' + encodeURIComponent(back);
      if (window.__DMF_NO_NAV) { msg.setAttribute('data-df-dest', to); return; } // 시험 전용(실제 사이트에는 없음)
      location.href = to;
    }

    function build() {
      if (document.getElementById('dmf-funeral')) return;
      var anchor = document.getElementById('sit');
      if (!anchor || !anchor.parentNode) return;
      if (isMember()) delRet();

      var box = document.createElement('div');
      box.id = 'dmf-funeral';
      box.className = 'dmff';
      box.setAttribute('data-it', itId);
      box.innerHTML = html();

      var gi = box.querySelectorAll('.df-gal img');
      for (var i = 0; i < gi.length; i++) {
        gi[i].onerror = function () { var t = this.parentNode; if (t) t.style.display = 'none'; };
      }
      var buys = box.querySelectorAll('[data-df="buy"]');
      for (var b = 0; b < buys.length; b++) buys[b].addEventListener('click', goBuy);
      var msg = box.querySelector('[data-df="cpmsg"]');
      var cp = box.querySelector('[data-df="coupon"]');
      if (cp && msg) cp.addEventListener('click', function (ev) { onCoupon(ev, msg); });

      anchor.parentNode.insertBefore(box, anchor);

      var dl = box.querySelector('[data-df="deadline"]');
      if (dl) {
        var t = setInterval(function () {
          if (!document.body.contains(dl)) { clearInterval(t); return; }
          dl.innerHTML = deadlineHTML();
        }, 30000);
      }
    }
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
