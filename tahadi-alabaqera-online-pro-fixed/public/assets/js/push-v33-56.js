// 33.56.0: phone notifications for invites, friend requests, messages and cup matches.
// The player switches them on from «الأصدقاء» (a card the first time, then a switch in the settings).
(() => {
  'use strict';
  if (window.BS_PUSH) return;
  const ON = 'bs-push-on', OWNER = 'bs-push-owner', LATER = 'bs-push-later';
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch {} };
  const account = () => window.BS_SOCIAL?.isLoggedIn?.() ? window.BS_SOCIAL.profile?.()?.username : '';
  const iphone = () => (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) &&
    !navigator.standalone && !window.matchMedia?.('(display-mode: standalone)').matches;
  const supported = () => !iphone() && !!navigator.serviceWorker && !!window.PushManager && typeof window.Notification?.requestPermission === 'function';
  const guidance = {
    iphone: 'من زر المشاركة اختر «إضافة إلى الشاشة الرئيسية»، ثم افتح اللعبة من الأيقونة وسجّل دخولك وفعّل الإشعارات.',
    unsupported: 'هذا المتصفح ما يدعم إشعارات الجوال. الدعوات بتوصلك داخل اللعبة.',
    denied: 'الإشعارات مقفلة. اسمح بإشعارات اللعبة من إعدادات الجهاز أو المتصفح وارجع هنا.',
    on: 'مفعّلة على هذا الجهاز للدعوات والرسائل وطلبات الصداقة والبطولات.',
    off: 'فعّل التنبيهات عشان توصلك الدعوات والرسائل ومواعيد البطولات حتى لو اللعبة مقفلة.'
  };
  const bytes = (b64) => { const s = String(b64).replaceAll('-', '+').replaceAll('_', '/'); const bin = atob(s + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
  const same = (a, b) => a && b && a.byteLength === b.byteLength && new Uint8Array(a).every((v, i) => v === b[i]);
  function bounded(promise) {
    let timer;
    return Promise.race([promise, new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('تأخّر الاتصال بخدمة الإشعارات. حاول مرة ثانية.')), 10000);
    })]).finally(() => clearTimeout(timer));
  }
  async function registration() {
    const sw = navigator.serviceWorker;
    const reg = await sw.getRegistration('/') || await sw.register('/service-worker.js?v=33.9.12-quality1', { updateViaCache: 'none' });
    return reg.active ? reg : sw.ready;
  }
  async function current() {
    const reg = await navigator.serviceWorker.getRegistration('/');
    return reg?.pushManager?.getSubscription() || null;
  }
  const live = sub => !!sub && (!sub.expirationTime || Number(sub.expirationTime) > Date.now());
  async function state() {
    if (!supported()) return iphone() ? 'iphone' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission !== 'granted' || !account() || read(OWNER) !== account() || read(ON) !== '1') return 'off';
    try {
      const owner = account(), sub = await bounded(current());
      return owner === account() && live(sub) && Notification.permission === 'granted' &&
        read(OWNER) === owner && read(ON) === '1' ? 'on' : 'off';
    } catch { return 'off'; }
  }
  let changing = false, paintRow;
  async function enable() {
    const social = window.BS_SOCIAL, owner = account();
    if (!owner) throw new Error('سجّل دخولك أول.');
    if (!supported()) throw new Error(guidance[iphone() ? 'iphone' : 'unsupported']);
    if (changing) throw new Error('انتظر اكتمال الطلب.');
    changing = true;
    const session = social.sessionToken();
    const changed = () => session !== social.sessionToken() || owner !== account();
    try {
      // Keep the native permission dialog directly in the player's tap handler.
      const permission = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
      if (permission !== 'granted') throw new Error(permission === 'denied' ? guidance.denied : 'ما تم السماح بالإشعارات. تقدر تحاول من إعدادات الأصدقاء.');
      const [{ publicKey }, reg] = await Promise.all([bounded(social.pushKey()), bounded(registration())]);
      if (changed()) throw new Error('تغيّر الحساب. حاول مرة ثانية.');
      const key = bytes(publicKey);
      let sub = await bounded(reg.pushManager.getSubscription());
      if (changed()) throw new Error('تغيّر الحساب. حاول مرة ثانية.');
      if (sub && (!live(sub) || read(OWNER) !== owner || !same(sub.options?.applicationServerKey, key))) {
        if (!await bounded(sub.unsubscribe())) throw new Error('تعذّر تجديد اشتراك الجهاز. حاول مرة ثانية.');
        sub = null;
      }
      if (changed()) throw new Error('تغيّر الحساب. حاول مرة ثانية.');
      if (!sub) sub = await bounded(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
      try {
        if (!changed()) await bounded(social.pushSubscribe(sub.toJSON()));
        if (changed()) throw new Error('تغيّر الحساب. أعد التفعيل.');
      } catch (error) {
        if (changed() || read(OWNER) !== owner) await bounded(sub.unsubscribe()).catch(() => {});
        throw error;
      }
      write(OWNER, owner); write(ON, '1');
      document.getElementById('pushOffer')?.remove();
      return 'on';
    } finally { changing = false; }
  }
  async function disable() {
    if (changing) throw new Error('انتظر اكتمال الطلب.');
    changing = true;
    try {
      const sub = await bounded(current());
      if (sub) {
        const [server, browser] = await Promise.allSettled([bounded(window.BS_SOCIAL.pushUnsubscribe(sub.endpoint)), bounded(sub.unsubscribe())]);
        if (server.status === 'rejected' && !browser.value) throw new Error('تعذّر إيقاف الإشعارات. حاول مرة ثانية.');
      }
      write(ON, ''); write(OWNER, ''); later();
      return 'off';
    } finally { changing = false; }
  }
  const later = () => write(LATER, String(Date.now()));
  const askedRecently = () => Date.now() - Number(read(LATER) || 0) < 7 * 86400000;
  async function offer(host) {
    const owner = account();
    if (!host || !owner || askedRecently() || document.getElementById('pushOffer')) return;
    const now = await state();
    if (!['off','iphone'].includes(now) || owner !== account() || !host.isConnected || document.getElementById('pushOffer')) return;
    const card = document.createElement('section');
    card.id = 'pushOffer'; card.className = 'push-offer';
    card.innerHTML = '<span class="push-offer-bell" aria-hidden="true">🔔</span><div><b>خل الدعوات توصلك على الجوال</b><p>لما يعزمك صاحبك أو يراسلك واللعبة مقفلة، يجيك إشعار.</p></div>';
    const yes = document.createElement('button'), no = document.createElement('button');
    yes.type = no.type = 'button'; yes.className = 'bs-btn primary'; no.className = 'bs-btn ghost';
    const note = card.querySelector('p');
    note.setAttribute('role', 'status');
    if (now === 'iphone') note.textContent = guidance.iphone;
    else if (Notification.permission === 'granted') note.textContent = 'الجهاز يسمح بالإشعارات. اضغط «فعّل» لربطها بحسابك الحالي.';
    yes.textContent = 'فعّل'; no.textContent = now === 'iphone' ? 'فهمت' : 'لاحقًا';
    yes.onclick = async () => {
      yes.disabled = no.disabled = true;
      try {
        await enable();
        window.BS_PLATFORM?.toast?.('تمام، الإشعارات شغالة');
        document.dispatchEvent(new CustomEvent('bs-push-change'));
      } catch (e) {
        note.textContent = e.message;
        yes.disabled = Notification.permission === 'denied';
        no.disabled = false;
      } finally { paintRow?.(); }
    };
    no.onclick = () => { later(); card.remove(); };
    const actions = document.createElement('div'); actions.className = 'push-offer-actions'; if (now !== 'iphone') actions.append(yes); actions.append(no);
    card.append(actions);
    host.prepend(card);
  }
  // The switch in the friends page settings.
  function settingsRow() {
    const row = document.createElement('div'); row.className = 'social-settings-row'; row.style.marginTop = '10px';
    const copy = document.createElement('div');
    copy.innerHTML = '<b>إشعارات الجوال</b><div class="social-note">الدعوات وطلبات الصداقة والرسائل ومبارياتك في البطولات، لما تكون اللعبة مقفلة.</div>';
    const toggle = document.createElement('input'); toggle.type = 'checkbox'; toggle.setAttribute('aria-label', 'إشعارات الجوال'); toggle.disabled = true;
    const note = copy.querySelector('.social-note');
    note.setAttribute('role', 'status');
    let revision = 0;
    const paint = async (error) => {
      const n = ++revision, status = await state();
      if (n !== revision) return;
      toggle.checked = status === 'on';
      toggle.disabled = changing || !['on','off'].includes(status);
      note.textContent = error || guidance[status];
    };
    toggle.onchange = async () => {
      toggle.disabled = true;
      let error;
      try { await (toggle.checked ? enable() : disable()); }
      catch (e) { error = e.message; }
      await paint(error);
    };
    paintRow = () => { if (row.isConnected) paint(); };
    paint();
    row.append(copy, toggle);
    return row;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) paintRow?.(); });
  window.addEventListener('pageshow', () => paintRow?.());
  window.addEventListener('online', () => paintRow?.());
  window.addEventListener('bs-social-session', () => {document.getElementById('pushOffer')?.remove();paintRow?.();});
  window.addEventListener('storage', e => { if ([ON, OWNER].includes(e.key)) paintRow?.(); });
  window.BS_PUSH = { supported, state, enable, disable, offer, settingsRow };
})();
