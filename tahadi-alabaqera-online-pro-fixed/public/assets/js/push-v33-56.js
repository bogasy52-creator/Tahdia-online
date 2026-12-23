// 33.56.0: phone notifications for invites, friend requests, messages and cup matches.
// The player switches them on from «الأصدقاء» (a card the first time, then a switch in the settings).
(() => {
  'use strict';
  if (window.BS_PUSH) return;
  const ON = 'bs-push-on', LATER = 'bs-push-later';
  const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  const bytes = (b64) => { const s = String(b64).replaceAll('-', '+').replaceAll('_', '/'); const bin = atob(s + '='.repeat((4 - s.length % 4) % 4)); return Uint8Array.from(bin, (c) => c.charCodeAt(0)); };
  const same = (a, b) => a && b && a.byteLength === b.byteLength && new Uint8Array(a).every((v, i) => v === b[i]);
  async function registration() { return (await navigator.serviceWorker.getRegistration('/')) || navigator.serviceWorker.register('/service-worker.js?v=33.9.12-quality1', { updateViaCache: 'none' }); }
  async function current() { if (!supported()) return null; try { return await (await registration())?.pushManager.getSubscription(); } catch { return null; } }
  async function state() {
    if (!supported()) return iphone() ? 'iphone' : 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return (await current()) && localStorage.getItem(ON) === '1' ? 'on' : 'off';
  }
  async function enable() {
    if (!supported()) throw new Error(iphone() ? 'على الآيفون: أضف اللعبة للشاشة الرئيسية من زر المشاركة، وافتحها من هناك.' : 'جهازك ما يدعم إشعارات اللعبة.');
    if (!window.BS_SOCIAL?.isLoggedIn?.()) throw new Error('سجّل دخولك أول.');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error(permission === 'denied' ? 'الإشعارات مقفلة لهذا التطبيق. فعّلها من إعدادات الجوال.' : 'ما تم السماح بالإشعارات.');
    const { publicKey } = await window.BS_SOCIAL.pushKey();
    const key = bytes(publicKey), reg = await registration();
    let sub = await reg.pushManager.getSubscription();
    if (sub && !same(sub.options?.applicationServerKey, key)) { try { await sub.unsubscribe(); } catch {} sub = null; }
    sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await window.BS_SOCIAL.pushSubscribe(sub.toJSON());
    localStorage.setItem(ON, '1');
    return 'on';
  }
  async function disable() {
    const sub = await current();
    if (sub) {
      let serverOff = false, browserOff = false;
      try { await window.BS_SOCIAL.pushUnsubscribe(sub.endpoint); serverOff = true; } catch {}
      try { browserOff = await sub.unsubscribe(); } catch {}
      if (!serverOff && !browserOff) throw new Error('تعذّر إيقاف الإشعارات. حاول مرة ثانية.');
    }
    localStorage.removeItem(ON);
    return 'off';
  }
  const later = () => { try { localStorage.setItem(LATER, String(Date.now())); } catch {} };
  const askedRecently = () => Date.now() - Number(localStorage.getItem(LATER) || 0) < 7 * 86400000;
  // A one-time card on the friends page: shown when signed in, notifications off and the phone can ask.
  async function offer(host) {
    if (!host || !window.BS_SOCIAL?.isLoggedIn?.() || askedRecently() || document.getElementById('pushOffer')) return;
    const now = await state();
    if (now !== 'off' || Notification.permission !== 'default') return;
    const card = document.createElement('section');
    card.id = 'pushOffer'; card.className = 'push-offer';
    card.innerHTML = '<span class="push-offer-bell" aria-hidden="true">🔔</span><div><b>خل الدعوات توصلك على الجوال</b><p>لما يعزمك صاحبك أو يراسلك واللعبة مقفلة، يجيك إشعار.</p></div>';
    const yes = document.createElement('button'), no = document.createElement('button');
    yes.type = no.type = 'button'; yes.className = 'bs-btn primary'; no.className = 'bs-btn ghost';
    yes.textContent = 'فعّل'; no.textContent = 'لاحقًا';
    yes.onclick = async () => { yes.disabled = true; try { await enable(); window.BS_PLATFORM?.toast?.('تمام، الإشعارات شغالة'); card.remove(); document.dispatchEvent(new CustomEvent('bs-push-change')); } catch (e) { window.BS_PLATFORM?.toast?.(e.message); yes.disabled = false; if (Notification.permission === 'denied') card.remove(); } };
    no.onclick = () => { later(); card.remove(); };
    const actions = document.createElement('div'); actions.className = 'push-offer-actions'; actions.append(yes, no);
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
    const paint = async () => { const s = await state(); toggle.checked = s === 'on'; toggle.disabled = s === 'unsupported' || s === 'iphone' || s === 'denied';
      if (s === 'denied') note.textContent = 'الإشعارات مقفلة لهذا التطبيق من إعدادات الجوال. افتحها من هناك وارجع هنا.';
      if (s === 'iphone') note.textContent = 'على الآيفون: أضف اللعبة للشاشة الرئيسية من زر المشاركة، وافتحها من هناك عشان تشتغل الإشعارات.';
      if (s === 'unsupported') note.textContent = 'هذا المتصفح ما يدعم إشعارات اللعبة.'; };
    toggle.onchange = async () => { toggle.disabled = true; try { if (toggle.checked) { await enable(); window.BS_PLATFORM?.toast?.('تمام، الإشعارات شغالة'); } else { await disable(); window.BS_PLATFORM?.toast?.('وقفنا إشعارات هذا الجوال'); } } catch (e) { window.BS_PLATFORM?.toast?.(e.message); } await paint(); };
    paint();
    row.append(copy, toggle);
    return row;
  }
  window.BS_PUSH = { supported, state, enable, disable, offer, settingsRow };
})();
