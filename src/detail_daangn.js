/* 다모아플라워 당근 광고 전용 첫 섹션 (v1.0.7, 2026-12-05, PM 12-05 승인 방향)
 * 하는 일
 *  - 상세 블록(결혼식·근조·개업·행사)이 뜨는 주소에 dg=opening|promotion|exhibition|wedding|funeral 이 같이 있으면,
 *    블록 1번 섹션 머리(윗줄·제목·부제)를 당근용 첫 화면(현장 사진, '연출 이미지' 표시) + '주문 전 Check' 망설임 섹션으로 바꾼다.
 *    1번 섹션의 나머지(카톡 3단계·상품 사진·알림톡 예시)는 그대로(시안: '여기부터 기존 본문' 뒤에 카톡 3단계).
 *    기존 2번 섹션('주문 전 Check / OO, 이것 때문에 망설이셨나요?' 질문 목록)은 당근 망설임 섹션과 겹쳐 뺀다(PM 12-05). 3번 섹션부터는 그대로.
 *  - dg 와 need 짝: opening→opening, promotion·exhibition→event, wedding→wedding, funeral→funeral. 짝이 안 맞거나 모르는 값이면 아무것도 안 함.
 *  - 각 상세 블록이 window.__dmfDg 로 dg 를 읽어 옵션 카드·쿠폰 받기 로그인 복귀·가입완료 '돌아가기' 주소에 dg 도 유지한다.
 * 문구·마크업 정본: 기획 저장소 assets/site_fix/daangn_hero_mock/review/*.html (근조는 손으로 고친 review/funeral.html). 문구 바꾸지 말 것(PM 지정).
 * 사실 기준: plan/손님안내문구_목록.md (F1 가격·F11 사진·F15 층·호실·F28 반입 제한·F29 리본). 새 약속 없음.
 * 이 블록은 상세 블록들보다 먼저 실행되어 window.__dmfDg 만 정의한다(화면을 직접 바꾸지 않음).
 */
(function () {
  'use strict';
  try {
    if (window.__dmfDg) return;
    var NEED_OF = { opening: 'opening', promotion: 'event', exhibition: 'event', wedding: 'wedding', funeral: 'funeral' };
    var PRICE = ['receipt_3d.png', '영수증', '거창하지 않을까?', '<em>3단 69,000원부터</em>예요'];
    var PHOTO = ['camera_with_flash_3d.png', '카메라', '잘 도착했을까?', '<em>놓인 사진</em>을 보내 드려요'];
    var CFG = {
      opening: { lead: '개업 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>오픈 날 찍는 사진에 함께 남아요', alt: '가게 앞에 놓인 축하 3단 화환', title: '개업 화환',
        qa: [PRICE, ['ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '"축 개업"과 보내는 분 이름,<br><em>무료</em>로 넣어 드려요'], PHOTO] },
      promotion: { lead: '승진 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>승진 축하 자리 사진에 함께 남아요', alt: '회사 로비에 놓인 축하 3단 화환', title: '승진 화환',
        qa: [PRICE, ['ribbon_3d.png', '리본', '리본엔 뭐라고 쓰지?', '원하는 문구와 이름, <em>무료</em>로 넣어 드려요'], PHOTO] },
      exhibition: { lead: '전시회 축하화환,', t1: '뻔한 스타벅스 쿠폰 대신,', t2: '당일 기억남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>전시 첫날 찍는 사진에 함께 남아요', alt: '전시장에 놓인 축하 3단 화환', title: '전시회 화환',
        qa: [PRICE, ['mobile_phone_3d.png', '휴대폰', '전시장에서 받아 줄까?', '화환을 받지 않는 곳이면<br><em>보내기 전에 먼저 연락</em>드려요'], PHOTO] },
      wedding: { lead: '결혼식 축하화환,', t1: '뻔한 카톡 "결혼 축하해~" 대신,', t2: '그날 기억에 남는 화환 선물',
        sub: '리본에 보내는 분 이름이 크게 걸리고,<br>결혼식 날 사진에 함께 남아요', alt: '축하 3단 화환을 배송하는 모습', title: '결혼식 화환',
        qa: [PRICE, ['delivery_truck_3d.png', '트럭', '홀이 여러 개인데?', '<em>예식 홀까지 확인</em>하고 보내 드려요'], PHOTO] },
      funeral: { lead: '근조화환,', t1: '복사해 붙인 "삼가 고인의 명복을" 문자 대신,', t2: '빈소 앞에 마음을 세워 드려요',
        sub: '리본에 보내는 분 이름을 적어,<br>가지 못한 자리에도 조의를 전합니다', alt: '근조 3단 화환을 배송하는 모습', title: '근조화환',
        qa: [['delivery_truck_3d.png', '배송 트럭', '못 가서 미안한데', '보내는 분 이름을 리본에 적어<br><em>빈소 앞에 세워</em> 드려요'],
          ['mobile_phone_3d.png', '휴대폰', '장례식장만 아는데?', '<em>호실까지 확인</em>하고 보내 드려요'],
          ['camera_with_flash_3d.png', '카메라', '잘 놓였을까?', '<em>놓인 사진</em>을 보내 드려요']] }
    };

    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    function ok(dg, need) { return typeof dg === 'string' && NEED_OF.hasOwnProperty(dg) && NEED_OF[dg] === need; }

    function sectionsHTML(dg) {
      var c = CFG[dg];
      var base = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.7/';
      var emo = base + 'img/detail_wedding/emoji/';
      var rows = '';
      for (var i = 0; i < c.qa.length; i++) {
        var r = c.qa[i];
        rows += '<div class="dw-get"><img class="dw-emo-m" src="' + emo + r[0] + '" alt="' + r[1] + '"><div><b>' + r[2] + '</b><span>' + r[3] + '</span></div></div>';
      }
      return '' +
        '<section class="dw-sec dw-s1 dw-dg" data-dg="' + dg + '"><p class="dw-lead">' + c.lead + '</p>' +
        '<h2 class="dw-t">' + c.t1 + '<br><span class="dw-box">' + c.t2 + '</span></h2>' +
        '<p class="dw-body">' + c.sub + '</p>' +
        '<div class="dw-hero"><img class="dw-scene" fetchpriority="high" decoding="async" width="1000" height="1000" src="' + base + 'img/daangn/' + dg + '.webp" alt="' + c.alt + '"><span class="dw-staged">연출 이미지</span></div>' +
        '</section>' +
        '<section class="dw-sec dw-s2 dw-gray dw-dg"><span class="dw-label">주문 전 Check</span>' +
        '<h2 class="dw-t">' + c.title + ',<br>이것 때문에 망설이셨나요?</h2>' +
        '<div class="dw-gets">' + rows + '</div>' +
        '</section>';
    }

    window.__dmfDg = {
      /* 이 주소의 dg(블록 need 와 짝이 맞을 때만), 아니면 '' */
      get: function (need) { var dg = getParam('dg'); return ok(dg, need) ? dg : ''; },
      ok: ok,
      /* 상세 블록 HTML 을 box 에 넣되 1번 섹션 머리를 당근용으로 바꿔서 넣는다. 실패하면 false(호출 쪽이 원래대로 넣음).
         template 안에서 바꿔 원래 첫 화면 상품 사진을 먼저 받지 않게 한다. */
      fill: function (box, html, dg) {
        if (!CFG.hasOwnProperty(dg) || !('content' in document.createElement('template'))) return false;
        var tp = document.createElement('template');
        tp.innerHTML = html;
        var wrap = tp.content.querySelector('.dw-wrap');
        var s1 = wrap && wrap.querySelector('.dw-s1');
        if (!s1 || s1.parentNode !== wrap) return false;
        var rm = s1.querySelectorAll(':scope > .dw-lead, :scope > .dw-t, :scope > .dw-body');
        if (rm.length !== 3) return false;
        // PM 12-05: 당근 페이지에서는 기존 2번 섹션('주문 전 Check / OO, 이것 때문에 망설이셨나요?' 질문 목록 섹션 전체)을 뺀다 — 당근 망설임 섹션과 겹침
        var old2 = s1.nextElementSibling;
        if (!old2 || !/(^|\s)dw-s2(\s|$)/.test(old2.className) || !old2.querySelector('.dw-qpanel')) return false;
        for (var i = 0; i < rm.length; i++) s1.removeChild(rm[i]);
        // 남은 1번 섹션(카톡 3단계부터)은 '기존 본문' — 첫 화면 위 여백(.dw-s1)만 빼고 그대로
        s1.className = 'dw-sec dw-s1-rest';
        wrap.removeChild(old2);
        var hi = s1.querySelector('.dw-hero img');
        if (hi) { hi.removeAttribute('fetchpriority'); hi.setAttribute('loading', 'lazy'); }
        var t2 = document.createElement('template');
        t2.innerHTML = sectionsHTML(dg);
        wrap.insertBefore(t2.content, s1);
        box.setAttribute('data-dg', dg);
        box.appendChild(document.importNode(tp.content, true));
        return true;
      }
    };
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
