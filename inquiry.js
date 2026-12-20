'use strict';

(() => {
  const endpoint = 'https://script.google.com/macros/s/AKfycbzLMYnECKLoG9tlCygBP3C2gI6mtvNPCcgBkyZcX-JjdSfl5ZJ6GytNF_mUwQXOTO6P/exec';
  const form = document.querySelector('#brief');
  const fields = form.elements;
  const submit = form.querySelector('#send-inquiry');
  const feedback = form.querySelector('#feedback');
  const confirmation = document.querySelector('.confirmation');
  const originalHint = fields.request.placeholder;
  const drafts = new Map();
  const shared = ['org','reply','request'];
  let mode, busy = false, pending = null;

  function report(message, error = false) {
    feedback.classList.toggle('error', error);
    feedback.textContent = message;
  }

  function switchMode(next) {
    if (busy) return;
    fields.kind.value = next;
    if (mode === next) return;
    if (mode) {
      drafts.set(mode, {values: shared.map(k => fields[k].value), consent: fields.consent.checked, pending});
      const other = drafts.get(next);
      shared.forEach((k,i) => {
        fields[k].value = other?.values[i] || '';
        fields[k].setCustomValidity('');
      });
      fields.consent.checked = !!other?.consent;
      pending = other?.pending || null;
    }
    mode = next;
    const personal = mode === 'coaching';
    document.querySelector('#lecture-info').hidden = personal;
    document.querySelector('#coaching-info').hidden = !personal;
    document.querySelector('#contact-title').innerHTML = personal ? 'AI <strong>1:1 코칭</strong>' : '강의 <strong>문의</strong>';
    document.querySelector('#org-label').textContent = personal ? '성함 또는 상호' : '기관명 또는 성함';
    fields.org.placeholder = personal ? '예) 김지영' : '예) 모두잇 교육팀';
    fields.topic.disabled = personal;
    fields.topic.closest('label').hidden = personal;
    fields.request.placeholder = personal ? '진단 상담에서 함께 살펴보고 싶은 내용을 적어 주세요.' : originalHint;
    report('');
  }
  form.addEventListener('change', e => {
    if (e.target.name === 'kind') switchMode(fields.kind.value);
  });
  form.addEventListener('input', e => {
    e.target.setCustomValidity('');
    if (!busy) report('');
  });
  switchMode(fields.kind.value);
  function showForm() {
    confirmation.hidden = true;
    form.hidden = false;
    report('');
  }
  document.querySelector('#another').onclick = () => {
    showForm();
    fields.org.focus();
  };
  document.querySelectorAll('a[href="#contact"]').forEach(link => {
    link.addEventListener('click', () => {
      link.closest('dialog')?.close();
      if (busy) return;
      showForm();
      switchMode('lecture');
      if (link.dataset.topic) fields.topic.value = link.dataset.topic;
    });
  });

  function receiptID() {
    return Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2,'0')).join('');
  }

  // Only an opaque, random receipt is checked. No form fields go into URLs.
  function statusByID(id) {
    return new Promise(resolve => {
      const script = document.createElement('script');
      const finish = result => {
        clearTimeout(timeout);
        delete window.modoitReceipt;
        script.remove();
        resolve(result);
      };
      const timeout = setTimeout(() => finish(null), 6500);
      window.modoitReceipt = data => {
        if (data?.id === id) finish(data);
      };
      script.referrerPolicy = 'no-referrer';
      script.onerror = () => finish(null);
      script.src = endpoint + '?callback=modoitReceipt&receipt=' + id + '&t=' + Date.now();
      document.head.append(script);
    });
  }

  async function post(body,id) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 18000);
    try {
      const res = await fetch(endpoint, {
        method:'POST', body, redirect:'follow', credentials:'omit',
        referrerPolicy:'no-referrer', signal:controller.signal
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.id === id || data?.reason === 'invalid') return data;
      }
    } catch {
      // Some browsers cannot read the Apps Script redirect after a successful write.
    } finally {
      clearTimeout(timer);
    }
    report('접수 결과를 확인하고 있습니다.');
    for (const delay of [700,2200]) {
      await new Promise(done => setTimeout(done,delay));
      const data = await statusByID(id);
      if (data?.saved === true) return data;
    }
    return null;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const reply = fields.reply.value.trim();
    const phone = /^\+?[\d .()\-]+$/.test(reply) && /^\d{8,15}$/.test(reply.replace(/\D/g,''));
    const mail = /^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(reply);
    fields.org.setCustomValidity(fields.org.value.trim() ? '' : '기관명이나 성함을 입력해 주세요.');
    fields.reply.setCustomValidity(phone || mail ? '' : '회신받을 전화번호 또는 이메일을 확인해 주세요.');
    fields.request.setCustomValidity(fields.request.value.trim() ? '' : '문의 내용을 입력해 주세요.');
    if (!form.reportValidity() || fields.website.value) return;

    const data = new URLSearchParams(new FormData(form));
    const signature = data.toString();
    if (signature !== pending?.signature) pending = {signature, id:receiptID()};
    const {id} = pending;
    data.set('receipt', id);
    const active = [...fields].filter(f => !f.disabled);
    busy = true;
    active.forEach(f => f.disabled = true);
    form.setAttribute('aria-busy','true');
    submit.textContent = '접수 중…';
    report('');
    try {
      const result = await post(data,id);
      if (result?.id === id && result.saved === true) {
        document.querySelector('#receipt').textContent = '접수 번호 ' + id.slice(0,10).toUpperCase();
        shared.forEach(k => fields[k].value = '');
        fields.topic.selectedIndex = 0;
        fields.consent.checked = false;
        pending = null;
        drafts.delete(mode);
        form.hidden = true;
        confirmation.hidden = false;
        confirmation.focus({preventScroll:true});
        confirmation.scrollIntoView({block:'nearest'});
      } else if (result?.reason === 'invalid') {
        report('작성하신 내용과 연락처를 다시 확인해 주세요.',true);
      } else if (result?.reason === 'busy') {
        report('문의가 많아 잠시 후 다시 시도해 주세요.',true);
      } else {
        report('접수 여부를 확인하지 못했습니다. 그대로 다시 누르시면 같은 접수 번호로 확인합니다.',true);
      }
    } catch {
      report('연결을 확인한 후 다시 시도해 주세요. 전화로도 문의하실 수 있습니다.',true);
    } finally {
      active.forEach(f => f.disabled = false);
      busy = false;
      form.removeAttribute('aria-busy');
      submit.textContent = '문의하기';
    }
  });
})();
