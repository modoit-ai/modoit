'use strict';
(() => {
  const source = 'https://modoit-reviews.modoit2022.chatgpt.site/';
  const find = sel => document.querySelector(sel);
  const list = find('#entries'), pages = find('#pages'), count = find('#match');
  const year = find('#year'), query = find('#query'), sync = find('#sync-status');
  const kinds = [...document.querySelectorAll('[data-kind]')];
  const size = 5;
  let page = 1, kind = 'all', posts = [], latestAttempt = 0, busy = false;
  const normalized = s => s.normalize('NFC').toLowerCase().replace(/[\s·,]/g, '');
  function node(tag, label, cls) {
    const e = document.createElement(tag);
    if (label) e.textContent = label;
    if (cls) e.className = cls;
    return e;
  }
  const types = {
    office: /시청|도청|군청|구청|교육청|도서관|인재개발원|연수원|교육지원청|복지관|주민센터|복지센터|일자리센터|공단|진흥원|공공기관|평생학습|농업기술|행정복지|자원봉사센터|재단|데이터청|청소년|주민자치|고용센터|NGO/i,
    school: /대학교|대학원|대학교육|대학\b|전문대|대덕대|충남대|충대|단국대|선린대|초등학교|고등학교|중학교|특수학교|초등교사|교원|선생님|교사연수|사범대|대학생|교직원|평생교육원/,
    business: /백화점|상공회의소|갤러리아|기업|스타트업|주식회사|공기업|이마트|홈플러스|롯데마트|신세계|하나로마트|농협|소상공인|은행|주식회사|모두의연구소/
  };
  function clean(rows) {
    if (!Array.isArray(rows)) return [];
    const used = new Set(), out = [];
    for (const row of rows) {
      if (!row || !/^\d{7,20}$/.test(String(row.id)) || used.has(String(row.id))) continue;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(row.date) || typeof row.title !== 'string' || !row.title.trim()) continue;
      const title = row.title.trim().replace(/\s+/g,' ').slice(0,240);
      const category = String(row.category || '강의 후기').slice(0,60);
      const org = String(row.org || '').trim().slice(0,85);
      const terms = normalized(org+' '+title);
      used.add(String(row.id));
      out.push({
        id: String(row.id), title, date: row.date, category, org,
        image: /^media\/[a-z0-9_-]+\.(avif|webp|png|jpe?g)$/i.test(row.thumb) ? source + row.thumb : '',
        tags: Object.keys(types).filter(k => types[k].test(terms)),
        text: normalized(title+' '+org+' '+category)
      });
    }
    return out.sort((a,b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }
  function row(item) {
    const link = node('a', '', 'record');
    link.href = source+'posts/'+item.id+'/';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const photo = node('div', '', 'record-image');
    if (item.image) {
      const img = node('img');
      img.alt = '';
      img.loading = 'lazy';
      img.referrerPolicy = 'no-referrer';
      img.onerror = () => img.remove();
      img.src = item.image;
      photo.append(img);
    }
    const info = node('div', '', 'record-text');
    const hasOrg = item.org && item.org !== item.category && !item.org.startsWith('모두잇 · ');
    info.append(node('span', hasOrg ? item.org : item.category, 'record-source'));
    info.append(node('h3', item.title.replace(/^챗gpt 박옥경 강사\s*[,·]\s*/i, '') || item.title));
    const stamp = node('time',item.date.replaceAll('-', '. '));
    stamp.dateTime = item.date;
    link.append(photo, info, stamp, node('span','더 보기','read-more add'));
    return link;
  }
  function draw() {
    const term = normalized(query.value);
    const subset = posts.filter(i => (!year.value || i.date.startsWith(year.value)) &&
      (kind === 'all' || i.tags.includes(kind)) && i.text.includes(term));
    const total = Math.ceil(subset.length/size);
    page = Math.min(page, Math.max(total,1));
    count.textContent = (subset.length === posts.length ? '공개 기록 ' : '검색 결과 ') + subset.length + '편';
    list.replaceChildren(...subset.slice((page-1)*size,page*size).map(row));
    pages.replaceChildren();
    if (!total) {
      const msg = node('div','일치하는 기록이 없습니다.','empty');
      const reset = node('button','전체 기록 보기','line-link');
      reset.onclick = () => { query.value = ''; year.value = ''; kinds[0].click(); kinds[0].focus(); };
      msg.append(reset);
      list.append(msg);
    }
    if (total < 2) return;
    const add = (label,n) => {
      const button = node('button', String(label));
      button.disabled = n < 1 || n > total;
      if (page === n) button.setAttribute('aria-current','page');
      button.onclick = () => {
        page = n; draw();
        list.focus({preventScroll:true});
        find('.record-tools').scrollIntoView({block:'start'});
      };
      pages.append(button);
    };
    add('이전',page-1);
    const first = Math.max(1, Math.min(page-2, total-4));
    for(let i=first;i<=Math.min(total,first+4);i++) add(i,i);
    add('다음',page+1);
  }
  function install(data) {
    const saved = year.value;
    if (!posts.length || JSON.stringify(data) !== JSON.stringify(posts)) {
      posts = data;
      year.replaceChildren(new Option('전체 연도',''));
      for(const y of new Set(posts.map(i=>i.date.slice(0,4)))) year.add(new Option(y+'년',y));
      if ([...year.options].some(o=>o.value===saved)) year.value = saved;
      draw();
    }
  }
  kinds.forEach(btn => btn.onclick = () => {
    kind = btn.dataset.kind;
    kinds.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    page = 1; draw();
  });
  query.oninput = year.onchange = () => { page = 1; draw(); };
  install(clean(reviewBackup));
  // A sandbox with an opaque origin reads the remote data script. No access to the page or inquiry form.
  function refresh() {
    if (busy || document.hidden) return;
    busy = true;
    latestAttempt = Date.now();
    const frame = document.createElement('iframe');
    frame.hidden = true;
    frame.setAttribute('sandbox','allow-scripts');
    frame.referrerPolicy = 'no-referrer';
    frame.title = '공개 출강 기록 불러오기';
    const timeout = setTimeout(()=>finish([]), 16000);
    function finish(data) {
      clearTimeout(timeout);
      removeEventListener('message',onReport);
      frame.remove();
      busy = false;
      if (data.length) {
        install(data);
        sync.textContent = '게시일 기준 · 최신순';
        sync.dataset.state = 'live';
      } else {
        sync.textContent = '저장된 목록 · 게시일 기준';
        sync.dataset.state = 'backup';
      }
    }
    function onReport(e) {
      if (e.source !== frame.contentWindow || e.origin !== 'null' || e.data?.type !== 'modoit:archive') return;
      finish(clean(e.data.rows));
    }
    addEventListener('message',onReport);
    frame.src = 'review-feed.html';
    document.body.append(frame);
  }
  refresh();
  const check = () => {
    if (Date.now()-latestAttempt > (sync.dataset.state==='backup' ? 60000 : 600000)) refresh();
  };
  document.addEventListener('visibilitychange',check);
  window.addEventListener('online',refresh);
  window.addEventListener('pageshow',check);
  setInterval(check,60000);
})();
