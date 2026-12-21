'use strict';
const one = (s, root = document) => root.querySelector(s);
const all = (s, root = document) => [...root.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const menu = one('#menu'), nav = one('#nav');

function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  nav.classList.toggle('open', open);
}
menu.onclick = () => showMenu(!nav.classList.contains('open'));
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) showMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin', e => {
  if (!e.target.closest('.topbar')) showMenu(false);
});
matchMedia('(max-width: 1060px)').onchange = () => showMenu(false);

const photos = all('.slides img'), sceneButtons = all('.switches button'), play = one('#play');
let frame = 0, playing = !reduce.matches, visible = true, timer;
function schedule(){
  clearTimeout(timer);
  play.classList.toggle('paused', !playing);
  play.setAttribute('aria-label', playing ? '자동 전환 일시정지' : '자동 전환 재생');
  if (playing && !document.hidden && visible) {
    timer = setTimeout(() => scene((frame + 1) % photos.length), frame === 0 ? 14000 : 6500);
  }
}
function scene(index) {
  frame = index;
  photos.forEach((photo, i) => {
    photo.classList.toggle('current', i === frame);
    photo.setAttribute('aria-hidden', String(i !== frame));
    sceneButtons[i].setAttribute('aria-pressed', String(i === frame));
  });
  one('#caption').textContent = photos[frame].dataset.caption;
  schedule();
}
sceneButtons.forEach((button, i) => button.onclick = () => { playing = false; scene(i); });
play.onclick = () => { playing = !playing; schedule(); };
reduce.onchange = () => { playing = !reduce.matches; schedule(); };
document.addEventListener('visibilitychange', schedule);
schedule();

if ('IntersectionObserver' in window) {
  const onEnter = new IntersectionObserver(entries => {
    for (const item of entries) if (item.isIntersecting) {
      item.target.classList.remove('waiting');
      onEnter.unobserve(item.target);
    }
  }, { rootMargin: '0px 0px -3% 0px' });
  if (!reduce.matches) all('[data-enter]').forEach(item => {
    if (item.getBoundingClientRect().top > innerHeight) {
      item.classList.add('waiting');
      onEnter.observe(item);
    }
  });
  document.addEventListener('focusin',e => e.target.closest('.waiting')?.classList.remove('waiting'));
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(one('.hero'));
  const active = new IntersectionObserver(changes => {
    for (const change of changes) {
      const a = one('nav a[href="#' + change.target.id + '"]');
      a?.classList.toggle('active', change.isIntersecting);
    }
  }, {rootMargin:'-20% 0px -65% 0px'});
  all('main section[id]').forEach(section => active.observe(section));
  new IntersectionObserver(([entry]) => one('#float').classList.toggle('away',entry.isIntersecting))
    .observe(one('#contact'));
  new IntersectionObserver(([entry]) => one('#float').classList.toggle('archive-in-view',entry.isIntersecting))
    .observe(one('#records'));
}

const partnerSection = one('#partners');
const partnerToggle = one('.partner-toggle', partnerSection);
const additionalPartners = all('ul > li:nth-child(n+3)', partnerSection);
function showPartners(expanded) {
  additionalPartners.forEach(item => { item.hidden = !expanded; });
  partnerToggle.setAttribute('aria-expanded', String(expanded));
  one('span', partnerToggle).textContent = expanded ? '협력기관 접기' : '협력기관 모두 보기';
}
showPartners(false);
partnerToggle.hidden = false;
partnerToggle.addEventListener('click', () => {
  const aboveViewport = partnerSection.getBoundingClientRect().top < 0;
  showPartners(partnerToggle.getAttribute('aria-expanded') !== 'true');
  if (aboveViewport) partnerSection.scrollIntoView({block:'start', behavior:'instant'});
});

const filters = all('.filters button');
filters.forEach(button => button.onclick = () => {
  const group = button.dataset.group;
  filters.forEach(f => f.setAttribute('aria-pressed', String(f === button)));
  let count = 0;
  all('.courses details').forEach(row => {
    row.hidden = group !== 'all' && !row.dataset.groups.split(' ').includes(group);
    row.open = false;
    if (!row.hidden) count++;
  });
  one('#filter-status').textContent = button.textContent + ' 강의 ' + count + '개';
});

const examples = {
  brief: ['회의 메모로 한 장짜리 보고서 쓰기',
    '당신은 시민 대상 교육을 준비하는 운영팀의 담당자입니다. 다음 회의 메모를 팀장이 한눈에 읽을 수 있는 보고서로 바꿔 주세요.\n\n메모 — 3월 12일 오후 2시부터 4시까지 스마트폰 기초 수업을 열기로 했다. 정원은 20명. 교육팀은 2월 20일까지 강사 일정을 확인한다. 홍보팀은 2월 24일까지 모집 문안을 정리한다. 2층 교육실 사용 여부는 답변을 기다리는 중이다.\n\n제목과 두 문장 요약을 쓰고, 할 일을 담당 부서·기한·내용 순으로 표에 정리해 주세요. 확인이 필요한 사항은 마지막에 따로 모으세요. 메모에 없는 연도와 예산은 추측하지 마세요.'],
  shop: ['신제품 소개를 카드뉴스 3장으로 만들기',
    '작은 가게의 SNS 콘텐츠 기획자처럼 다음 가상 제품을 소개해 주세요.\n\n제품은 책가방에 넣어 쓰는 접이식 독서대입니다. 무게는 280g이고, 각도를 세 단계로 조절할 수 있습니다. 접었을 때 두께는 2cm입니다. 고객은 집과 도서관을 오가는 대학생입니다.\n\n먼저 한 줄 슬로건과 제품 특징 세 가지를 뽑아 주세요. 이어서 카드뉴스를 세 장으로 기획해 주세요. 첫 장은 통학 중 고민, 두 번째는 제품의 특징, 세 번째는 사용 장면을 보여 주세요. 각 장마다 짧은 제목, 두 줄 이내 본문, 촬영할 사진 구도를 표로 정리하세요. 제공하지 않은 성능이나 할인 정보는 넣지 마세요.'],
  lesson: ['스마트폰 입문 수업의 활동지 짜기',
    '스마트폰을 처음 배우는 성인 12명이 수업 중 함께 따라 할 수 있는 20분짜리 활동지를 만들어 주세요. 주제는 휴대폰으로 꽃 사진을 한 장 찍고 사진 앱에서 다시 찾는 방법입니다.\n\n준비물, 강사 시범 3분, 개별 실습 12분, 함께 확인하기 5분 순서로 써 주세요. 한 문장에는 한 동작만 담고, 안드로이드와 아이폰의 메뉴 이름이 다를 때는 나란히 써 주세요. 기종마다 달라지는 부분은 표시해 주세요. 마지막에 스스로 체크할 문항 세 개를 넣어 A4 한 쪽 분량으로 구성해 주세요.']
};

all('dialog').forEach(d => {
  one('.close',d).onclick = () => d.close();
  d.addEventListener('click', e => {
    if (e.target !== d) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
  });
});
all('[data-open]').forEach(button => button.onclick = () => {
  one('#'+button.dataset.open).showModal();
});
all('[data-example]').forEach(button => button.onclick = () => {
  const [title, prompt] = examples[button.dataset.example];
  one('#example-head').textContent = title;
  one('#prompt').textContent = prompt;
  one('#exercise [role=status]').textContent = '';
  one('#exercise').showModal();
});
async function copy(text, status, success, fallback){
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = success;
  } catch {
    fallback();
    status.textContent = '선택한 내용을 직접 복사해 주세요.';
  }
}
one('#copy-prompt').onclick = () => {
  const prompt = one('#prompt');
  copy(prompt.textContent, one('#exercise [role=status]'), '프롬프트를 복사했습니다.', () => {
    const range = document.createRange();
    range.selectNodeContents(prompt);
    getSelection().removeAllRanges();
    getSelection().addRange(range);
  });
};
