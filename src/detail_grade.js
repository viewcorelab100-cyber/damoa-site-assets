/* 다모아플라워 등급 비교 블록 (v1.0.10, 2026-12-07, PM 12-07 승인 시안 그대로 / v1.0.11 기본·특대 페이지로 확장, PM 12-07)
 * 하는 일
 *  - /shop/item.php 에서 it_id 가 축하 C200·C203·C204(주황) 또는 근조 B200·B203·B205(남색)일 때만 '등급 비교' 섹션 하나를 넣는다.
 *    need 가 있든 없든 나온다. 다른 상품(C201·C202 등)·페이지에서는 아무것도 하지 않는다.
 *  - 디자인·문구·사진·비교표는 어느 페이지에서나 같다. 고급 카드 강조색·표의 고급 칸·'추천'은 늘 고급에 둔다(승인 디자인).
 *    페이지마다 바뀌는 것은 '현재 상품' 표시뿐: 사진 카드의 '지금 보는 상품' 알약, 등급별 줄의 '지금 보고 계신 상품'.
 *    v1.0.13(PM 12-07): 블록 안에는 이동이 하나도 없다 — '○○ 보기 ›' 버튼·사진 카드 링크 모두 없앰(카드는 링크 아닌 상자).
 *  - 넣는 자리(need·dg 와 상관없이 모두 같음, 메인 결정 12-07 — 승인된 상세 블록 첫 화면·당근 dg 섹션은 v1.0.9 그대로):
 *    상품 가격·구매 영역 아래, 상품정보 탭 머리(#sit_tab) 바로 위(없으면 #sit_inf_explan 앞).
 *    틀은 #dmf-gcc(축하 색)·#dmf-gcf(근조 색) — 상세 블록(#dmf-wedding 등)과 id 가 겹치지 않게 따로 둠.
 *  - 개업(need=opening)·행사(need=event)는 상세 블록과 같은 '리본 글씨만 바꾼' 사진(C200_1_opening.webp 등)을 쓴다(PM 12-04 결정과 같게).
 * 문구·배치·색 정본: 기획 저장소 assets/site_fix/grade_compare_mock/gen.py (wedding_C203.html·funeral_B203.html). 지시 외 변경 금지.
 * 사실 기준: plan/손님안내문구_목록.md F1(가격 69,000/95,000/120,000), F41(생화 비중 표기 — PM 12-07: 중/중상/상 비교 허용, 혼합 각주 필수).
 *  - v1.0.13(PM 12-07): 상세 블록이 뜨는 need 페이지는 7번 섹션 카드 뒤·쿠폰 앞에 사진 카드 없이 넣고 구매 영역 아래 블록은 없앰.
 *    축하 고급 줄 장소 낱말 = need 따라(식장·매장·행사장·없음).
 *  - v1.0.13(PM 12-07): 주소에 need 가 아예 없으면 상세 블록이 need_ref.js 가 정한 니즈(같은 탭 2시간 안 기억한 광고 니즈, 없으면 축하=wedding·근조=funeral)로
 *    뜨므로 여기서도 같은 니즈로 7번 섹션 안에 넣는다(고급 줄 낱말도 그 니즈). 주소는 바꾸지 않는다.
 *    need 가 있는데 이 상품에 안 맞는 값(예: C204&need=funeral)이면 상세 블록이 없으므로 v1.0.11 자리(구매 영역 아래)·모양(사진 카드 포함) 그대로.
 * 오류가 나거나 자리를 못 찾으면 아무것도 하지 않는다(원래 상품 페이지 그대로). 두 번 실행되어도 한 번만.
 */
(function () {
  'use strict';
  try {
    if (window.__dmfGradeV1) return;
    window.__dmfGradeV1 = true;

    var path = (window.__DMF_PREVIEW_PATH || location.pathname || '').toLowerCase();
    if (path.indexOf('/shop/item.php') === -1) return;
    function getParam(name) {
      var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search || '');
      if (!m) return '';
      try { return decodeURIComponent(m[1]); } catch (e) { return m[1]; }
    }
    var itId = (window.__dmfK ? window.__dmfK.base(getParam('it_id')) : getParam('it_id')); // v1.0.18: 당근 특별가 K 번호(B203K 등)는 원본과 같은 짝
    var KPR = function (id, t) { return window.__dmfK ? window.__dmfK.price(id, t) : t; }; // K 페이지면 당근 특별가(원래 가격 빗금)

    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.11/';
    var GRADE = [['기본', '69,000원'], ['고급', '95,000원'], ['특대', '120,000원']];
    // 사진 위 표시 위치(%) = 시안 gen.py 의 pct() 결과 그대로(700×700 원본 → 3:4 칸)
    var CFG = {
      C203: {
        box: 'dmf-gcc', needs: ['wedding', 'opening', 'event'], dir: 'detail_wedding/', ids: ['C200', 'C203', 'C204'],
        names: { C200: '축하 3단 화환', C203: '축하 고급 3단 화환', C204: '축하 특대 3단 화환' },
        marks: {
          C200: [],
          C203: [[51.0, 37.9, '포인트 꽃 여러 곳'], [46.2, 74.3, '꽃이 더 촘촘']],
          C204: [[17.6, 40.0, '테두리 장식'], [40.5, 54.3, '흰·보라 꽃 섞임']]
        },
        results: { C200: '정갈하게 마음을 전하는 표준 구성', C203: '식장 입구 화환 줄에서 비어 보이지 않는 구성', C204: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      },
      B203: {
        box: 'dmf-gcf', needs: ['funeral'], dir: 'detail_funeral/', ids: ['B200', 'B203', 'B205'],
        names: { B200: '근조 3단 화환', B203: '근조 고급 3단 화환', B205: '근조 특대 3단 화환' },
        marks: {
          B200: [],
          B203: [[50.0, 12.1, '꼭대기 장식·꽃대 추가'], [51.0, 39.3, '포인트 꽃 추가']],
          B205: [[46.2, 8.9, '노란 꼭대기 장식'], [18.6, 42.9, '테두리 장식']]
        },
        results: { B200: '정갈하게 마음을 전하는 표준 구성', B203: '빈소 앞 화환 줄에서 비어 보이지 않는 구성', B205: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      }
    };
    // 페이지 상품 → 같은 계열 설정(기본·고급·특대 모두 같은 블록, v1.0.11)
    var FAM = { C200: 'C203', C203: 'C203', C204: 'C203', B200: 'B203', B203: 'B203', B205: 'B203' };
    var c = FAM.hasOwnProperty(itId) ? CFG[FAM[itId]] : null;
    if (!c) return;

    // need: 이 상품에 맞는 값만(모르는 값은 버림). 주소에 need 가 없으면 상세 블록과 같은 기본값(축하=wedding, 근조=funeral, v1.0.13).
    //   need_ref.js(window.__dmfNeed)가 있으면 그 값(기억한 광고 니즈 포함)을 그대로 따른다 — 상세 블록과 늘 같은 니즈.
    var NR = window.__dmfNeed && window.__dmfNeed.itId === itId ? window.__dmfNeed : null;
    var rawNeed = getParam('need');
    var need = NR ? NR.need : (rawNeed ? (c.needs.indexOf(rawNeed) === -1 ? '' : rawNeed) : c.needs[0]);
    if (c.needs.indexOf(need) === -1) need = '';
    var suffix = (need === 'opening' || need === 'event') ? '_' + need : '';
    // v1.0.13(PM 12-07): 축하 고급 줄의 장소 낱말만 need 따라(결혼식=식장·개업=매장·행사=행사장·need 없음=낱말 없음). 근조는 그대로.
    if (FAM[itId] === 'C203') {
      var PLACE = { wedding: '식장 ', opening: '매장 ', event: '행사장 ' };
      c.results.C203 = (PLACE[need] || '') + '입구 화환 줄에서 비어 보이지 않는 구성';
    }

    function sectionHTML(lazy, noPhotos) {
      var ld = lazy ? ' loading="lazy"' : '';
      var cards = '', gets = '';
      for (var k = 0; k < c.ids.length; k++) {
        // hi = 고급(강조색, 승인 디자인 그대로 늘 고급) / cur = 지금 페이지 상품(알약·'지금 보고 계신 상품'). 링크는 없음(v1.0.13)
        var id = c.ids[k], hi = (k === 1), cur = (id === itId), mk = '', cap = '', ms = c.marks[id];
        for (var n = 0; n < ms.length; n++) {
          mk += '<span class="dw-mk" style="left:' + ms[n][0].toFixed(1) + '%;top:' + ms[n][1].toFixed(1) + '%"><i>' + (n + 1) + '</i></span>';
          cap += '<li><i>' + (n + 1) + '</i><span>' + ms[n][2] + '</span></li>';
        }
        if (!cap) cap = '<li class="dw-none">표준 구성</li>';
        cards += '<div class="dw-card' + (hi ? ' dw-main' : '') + (cur ? ' dw-cur' : '') + '">' +
          '<div class="dw-ph"><img' + ld + ' decoding="async" width="1000" height="1000" src="' + BASE + 'img/' + c.dir + id + '_1' + suffix + '.webp" alt="' + c.names[id] + '">' + mk + '</div>' +
          (cur ? '<span class="dw-pick">지금 보는 상품</span>' : '') +
          '<div class="dw-nm">' + GRADE[k][0] + '</div><div class="dw-pr">' + KPR(id, GRADE[k][1]) + '</div>' +
          '<ul class="dw-gcap">' + cap + '</ul></div>';
        gets += '<div class="dw-get"><div><b>' + GRADE[k][0] + ' 3단<small>' + KPR(id, GRADE[k][1]).replace(/<del[^>]*>[^<]*<\/del> /, '') + '</small></b>' +
          '<span>' + c.results[id] + '</span></div>' +
          (cur ? '<span class="dw-now">지금 보고<br>계신 상품</span>' : '') + '</div>';
      }
      var hi = ' class="dw-hi"';
      var tab = '<table class="dw-gtab"><colgroup><col class="dw-c0"><col><col><col></colgroup>' +
        '<thead><tr><th></th><th>기본</th><th' + hi + '>고급<small>추천</small></th><th>특대</th></tr></thead>' +
        '<tbody>' +
        '<tr><th>생화 비중</th><td>중</td><td' + hi + '>중상</td><td>상</td></tr>' +
        '<tr><th>꽃 풍성도</th><td class="dw-dots">●○○</td><td class="dw-hi dw-dots">●●○</td><td class="dw-dots">●●●</td></tr>' +
        '<tr><th>포인트 꽃</th><td>기본</td><td' + hi + '>추가</td><td>추가</td></tr>' +
        '<tr><th>테두리 장식</th><td class="dw-off">–</td><td class="dw-hi dw-off">–</td><td>있음</td></tr>' +
        '<tr><th>가격</th><td class="dw-price">' + KPR(c.ids[0], '69,000원') + '</td><td class="dw-hi dw-price">' + KPR(c.ids[1], '95,000원') + '</td><td class="dw-price">' + KPR(c.ids[2], '120,000원') + '</td></tr>' +
        '</tbody></table>';
      return '<section class="dw-sec dw-gc" aria-label="등급 비교">' +
        '<span class="dw-label">등급 비교</span>' +
        '<h2 class="dw-t">같은 3단 화환,<br>무엇이 다를까요?</h2>' +
        (noPhotos ? '' : '<div class="dw-cards">' + cards + '</div>') + tab +
        '<div class="dw-gets">' + gets + '</div>' +
        '<p class="dw-ex-note">※ 생화와 조화를 함께 써서 만들며, 꽃 구성은 지역·계절에 따라 조금씩 다를 수 있습니다.</p>' +
        '</section>';
    }

    function build() {
      if (document.querySelector('.dw-gc')) return;
      var tp = document.createElement('template');
      if (!('content' in tp)) return;
      if (document.getElementById(c.box)) return;
      // v1.0.13(PM 12-07): 상세 블록(need=wedding·opening·event·funeral, need 없으면 기본값)이 떠 있으면 7번 섹션 '세 가지 옵션' 카드 바로 뒤·쿠폰 앞에 넣는다.
      // 7번 카드가 이미 사진·가격을 보여 주므로 이 자리에서는 비교 블록의 사진 카드를 뺀다(배지·제목·표·등급별 줄·각주는 그대로).
      // 이때 구매 영역 아래 블록은 만들지 않는다(중복 없음). 7번 자리를 못 찾으면 아래 원래 자리(v1.0.11)로.
      var s7 = need ? document.querySelector('#dmf-' + need + ' .dw-s7') : null;
      var s7cards = s7 && s7.querySelector(':scope > .dw-cards');
      var s7next = s7cards && s7cards.nextElementSibling;
      if (s7next) {
        var inf = document.createElement('div');
        inf.id = c.box;
        inf.className = 'dmfw dmf-gc-inflow';
        inf.setAttribute('data-it', itId);
        tp.innerHTML = sectionHTML(false, true);
        inf.appendChild(tp.content);
        s7.insertBefore(inf, s7next);
        return;
      }
      // 모든 경우 같은 자리: 상품 가격·구매 영역 아래, 상품정보 탭 머리(상품정보·사용후기…) 바로 위(메인 결정 12-07 — 상세 블록·당근 첫 화면은 그대로 둠).
      // 화면 폭 그대로·어느 탭을 보든 보임. 탭 구조가 없으면 상세설명 바로 위. 틀은 상세 블록과 겹치지 않는 #dmf-gcc(축하)·#dmf-gcf(근조).
      var anchor = document.getElementById('sit_tab') || document.getElementById('sit_inf_explan');
      if (!anchor || !anchor.parentNode) return;
      var own = document.createElement('div');
      own.id = c.box;
      own.className = 'dmfw dmf-gc-only';
      own.setAttribute('data-it', itId);
      tp.innerHTML = '<div class="dw-wrap">' + sectionHTML(true) + '</div>';
      own.appendChild(tp.content);
      anchor.parentNode.insertBefore(own, anchor);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { build(); } catch (e) { /* 원래대로 */ } });
    else build();
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
