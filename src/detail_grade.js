/* 다모아플라워 등급 비교 블록 (v1.0.10, 2026-12-07, PM 12-07 승인 시안 그대로)
 * 하는 일
 *  - /shop/item.php 에서 it_id 가 C203(축하 고급, 주황) 또는 B203(근조 고급, 남색)일 때만 '등급 비교' 섹션 하나를 넣는다.
 *    need 가 있든 없든 나온다. 다른 상품·페이지에서는 아무것도 하지 않는다.
 *  - 넣는 자리
 *    · 그 상품의 상세 블록(#dmf-wedding·#dmf-opening·#dmf-event·#dmf-funeral)이 떠 있으면 그 블록 맨 앞(1번 섹션 바로 위).
 *      당근(dg) 첫 섹션이 있으면 당근 두 섹션('첫 화면' + '주문 전 Check' 망설임 — 가격 답 "3단 69,000원부터" 포함) 바로 아래,
 *      기존 본문(카톡 3단계부터) 위. 당근 광고 문구와 이어지는 첫 화면은 그대로 두고, 가격 이야기가 시작된 바로 다음에 비교를 보여 줌.
 *    · 상세 블록이 없으면(need 없음 등) 상품 설명 영역 맨 위(탭 머리 #sit_tab 바로 앞, 없으면 #sit_inf_explan 앞)에 이 섹션만.
 *  - '기본 보기 ›'·'특대 보기 ›'·사진 카드 → item.php?it_id=X (+ 지금 주소의 need·dg 가 이 상품에 맞는 값이면 이어 붙임).
 *  - 개업(need=opening)·행사(need=event)는 상세 블록과 같은 '리본 글씨만 바꾼' 사진(C200_1_opening.webp 등)을 쓴다(PM 12-04 결정과 같게).
 * 문구·배치·색 정본: 기획 저장소 assets/site_fix/grade_compare_mock/gen.py (wedding_C203.html·funeral_B203.html). 지시 외 변경 금지.
 * 사실 기준: plan/손님안내문구_목록.md F1(가격 69,000/95,000/120,000), F41(생화 비중 표기 — PM 12-07: 중/중상/상 비교 허용, 혼합 각주 필수).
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
    var itId = getParam('it_id');

    var BASE = window.__DMF_ASSET_BASE || 'https://cdn.jsdelivr.net/gh/viewcorelab100-cyber/damoa-site-assets@v1.0.10/';
    var GRADE = [['기본', '69,000원'], ['고급', '95,000원'], ['특대', '120,000원']];
    // 사진 위 표시 위치(%) = 시안 gen.py 의 pct() 결과 그대로(700×700 원본 → 3:4 칸)
    var CFG = {
      C203: {
        box: 'dmf-wedding', needs: ['wedding', 'opening', 'event'], dir: 'detail_wedding/', ids: ['C200', 'C203', 'C204'],
        names: { C200: '축하 3단 화환', C203: '축하 고급 3단 화환', C204: '축하 특대 3단 화환' },
        marks: {
          C200: [],
          C203: [[51.0, 37.9, '포인트 꽃 여러 곳'], [46.2, 74.3, '꽃이 더 촘촘']],
          C204: [[17.6, 40.0, '테두리 장식'], [40.5, 54.3, '흰·보라 꽃 섞임']]
        },
        results: { C200: '정갈하게 마음을 전하는 표준 구성', C203: '식장 입구 화환 줄에서 비어 보이지 않는 구성', C204: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      },
      B203: {
        box: 'dmf-funeral', needs: ['funeral'], dir: 'detail_funeral/', ids: ['B200', 'B203', 'B205'],
        names: { B200: '근조 3단 화환', B203: '근조 고급 3단 화환', B205: '근조 특대 3단 화환' },
        marks: {
          B200: [],
          B203: [[50.0, 12.1, '꼭대기 장식·꽃대 추가'], [51.0, 39.3, '포인트 꽃 추가']],
          B205: [[46.2, 8.9, '노란 꼭대기 장식'], [18.6, 42.9, '테두리 장식']]
        },
        results: { B200: '정갈하게 마음을 전하는 표준 구성', B203: '빈소 앞 화환 줄에서 비어 보이지 않는 구성', B205: '여러 화환 사이에서도 가장 먼저 눈에 띄는 구성' }
      }
    };
    var c = CFG.hasOwnProperty(itId) ? CFG[itId] : null;
    if (!c) return;

    // 이 상품에 맞는 need·dg 만 이어 붙임(모르는 값은 버림)
    var need = getParam('need');
    if (c.needs.indexOf(need) === -1) need = '';
    var dg = (need && window.__dmfDg) ? window.__dmfDg.get(need) : '';
    var qs = (need ? '&amp;need=' + need : '') + (dg ? '&amp;dg=' + dg : '');
    var suffix = (need === 'opening' || need === 'event') ? '_' + need : '';

    function sectionHTML(lazy) {
      var ld = lazy ? ' loading="lazy"' : '';
      var cards = '', gets = '';
      for (var k = 0; k < c.ids.length; k++) {
        var id = c.ids[k], main = (id === itId), mk = '', cap = '', ms = c.marks[id];
        for (var n = 0; n < ms.length; n++) {
          mk += '<span class="dw-mk" style="left:' + ms[n][0].toFixed(1) + '%;top:' + ms[n][1].toFixed(1) + '%"><i>' + (n + 1) + '</i></span>';
          cap += '<li><i>' + (n + 1) + '</i><span>' + ms[n][2] + '</span></li>';
        }
        if (!cap) cap = '<li class="dw-none">표준 구성</li>';
        var href = '/shop/item.php?it_id=' + id + qs;
        var tag = main ? 'div' : 'a';
        cards += '<' + tag + ' class="dw-card' + (main ? ' dw-main' : '') + '"' + (main ? '' : ' href="' + href + '"') + '>' +
          '<div class="dw-ph"><img' + ld + ' decoding="async" width="1000" height="1000" src="' + BASE + 'img/' + c.dir + id + '_1' + suffix + '.webp" alt="' + c.names[id] + '">' + mk + '</div>' +
          (main ? '<span class="dw-pick">지금 보는 상품</span>' : '') +
          '<div class="dw-nm">' + GRADE[k][0] + '</div><div class="dw-pr">' + GRADE[k][1] + '</div>' +
          '<ul class="dw-gcap">' + cap + '</ul></' + tag + '>';
        gets += '<div class="dw-get"><div><b>' + GRADE[k][0] + ' 3단<small>' + GRADE[k][1] + '</small></b>' +
          '<span>' + c.results[id] + '</span></div>' +
          (main ? '<span class="dw-now">지금 보고<br>계신 상품</span>' : '<a class="dw-go" href="' + href + '">' + GRADE[k][0] + ' 보기 ›</a>') + '</div>';
      }
      var hi = ' class="dw-hi"';
      var tab = '<table class="dw-gtab"><colgroup><col class="dw-c0"><col><col><col></colgroup>' +
        '<thead><tr><th></th><th>기본</th><th' + hi + '>고급<small>추천</small></th><th>특대</th></tr></thead>' +
        '<tbody>' +
        '<tr><th>생화 비중</th><td>중</td><td' + hi + '>중상</td><td>상</td></tr>' +
        '<tr><th>꽃 풍성도</th><td class="dw-dots">●○○</td><td class="dw-hi dw-dots">●●○</td><td class="dw-dots">●●●</td></tr>' +
        '<tr><th>포인트 꽃</th><td>기본</td><td' + hi + '>추가</td><td>추가</td></tr>' +
        '<tr><th>테두리 장식</th><td class="dw-off">–</td><td class="dw-hi dw-off">–</td><td>있음</td></tr>' +
        '<tr><th>가격</th><td class="dw-price">69,000원</td><td class="dw-hi dw-price">95,000원</td><td class="dw-price">120,000원</td></tr>' +
        '</tbody></table>';
      return '<section class="dw-sec dw-gc" aria-label="등급 비교">' +
        '<span class="dw-label">등급 비교</span>' +
        '<h2 class="dw-t">같은 3단 화환,<br>무엇이 다를까요?</h2>' +
        '<div class="dw-cards">' + cards + '</div>' + tab +
        '<div class="dw-gets">' + gets + '</div>' +
        '<p class="dw-ex-note">※ 생화와 조화를 함께 써서 만들며, 꽃 구성은 지역·계절에 따라 조금씩 다를 수 있습니다.</p>' +
        '</section>';
    }

    function build() {
      if (document.querySelector('.dw-gc')) return;
      var tp = document.createElement('template');
      if (!('content' in tp)) return;
      // 1) 상세 블록이 떠 있으면 그 안 맨 앞(당근 섹션이 있으면 그 아래)
      var box = need ? document.getElementById('dmf-' + need) : null;
      var wrap = box && box.getAttribute('data-it') === itId ? box.querySelector(':scope > .dw-wrap') : null;
      if (wrap && wrap.firstElementChild) {
        var ref = wrap.firstElementChild;
        while (ref && /(^|\s)dw-dg(\s|$)/.test(ref.className)) ref = ref.nextElementSibling;
        tp.innerHTML = sectionHTML(ref !== wrap.firstElementChild); // 맨 앞이면 첫 화면이라 바로 받음, 당근 아래면 나중에
        wrap.insertBefore(tp.content, ref || null);
        return;
      }
      // 2) 상세 블록이 없으면 상품 설명 영역 맨 위에 이 섹션만(같은 디자인 틀 #dmf-wedding / #dmf-funeral 안에).
      //    탭 머리(상품정보·사용후기…) 바로 위 = 화면 폭 그대로·어느 탭을 보든 보임. 탭 구조가 없으면 상세설명 바로 위.
      var explan = document.getElementById('sit_tab') || document.getElementById('sit_inf_explan');
      if (!explan || !explan.parentNode || document.getElementById(c.box)) return;
      var own = document.createElement('div');
      own.id = c.box;
      own.className = 'dmfw dmf-gc-only';
      own.setAttribute('data-it', itId);
      tp.innerHTML = '<div class="dw-wrap">' + sectionHTML(true) + '</div>';
      own.appendChild(tp.content);
      explan.parentNode.insertBefore(own, explan);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { build(); } catch (e) { /* 원래대로 */ } });
    else build();
  } catch (e) { /* 어떤 경우에도 페이지를 깨뜨리지 않음 */ }
})();
