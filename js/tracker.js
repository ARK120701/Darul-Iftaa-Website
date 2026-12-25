/* ============================================================
   Answer tracker — reference numbers and question status.

   Firestore: tracking/{ref} = { status, category, created, updated }
   Nothing personal is stored (no name, email or question text), so a
   reference number reveals only how far along a question is.

   Switched off by TRACKER_ENABLED in js/firebase-config.js; a browser
   can preview it with track.html?preview=1.
   Needs: js/firebase-config.js.
   ============================================================ */
(function (window) {
  const FB = 'https://www.gstatic.com/firebasejs/9.23.0/';
  const PREVIEW_KEY = 'duny_tracker_preview';

  const STEPS = [
    { id: 'received', label: 'Received',    text: 'Your question has reached the Darul Iftaa office.' },
    { id: 'research', label: 'In research', text: 'A Muftī is researching it in the Qurʾān, Sunnah and Ḥanafī texts.' },
    { id: 'review',   label: 'In review',   text: 'The written answer is being checked by more than one Muftī.' },
    { id: 'answered', label: 'Answered',    text: 'The answer has been sent to the email address you gave.' }
  ];

  // Reference numbers: DI-XXXX-XXXX from 32 characters that can't be misread (no 0/O, 1/I).
  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const REF_RE = /^DI-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/;

  function enabled() {
    if (typeof TRACKER_ENABLED !== 'undefined' && TRACKER_ENABLED) return true;
    try { return localStorage.getItem(PREVIEW_KEY) === '1'; } catch (e) { return false; }
  }
  function setPreview(on) {
    try { on ? localStorage.setItem(PREVIEW_KEY, '1') : localStorage.removeItem(PREVIEW_KEY); } catch (e) {}
  }

  function newRef() {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    const c = Array.from(bytes, b => ALPHABET[b % 32]).join('');   // 256 % 32 == 0, so no bias
    return 'DI-' + c.slice(0, 4) + '-' + c.slice(4);
  }
  // Accept what people actually type: lowercase, spaces, missing dashes, "DI" left off.
  function normalizeRef(s) {
    let r = String(s || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    if (r.startsWith('DI')) r = r.slice(2);
    r = r.replace(/O/g, '0').replace(/I/g, '1');      // fold look-alikes, then reject them below
    if (r.length !== 8) return null;
    const ref = 'DI-' + r.slice(0, 4) + '-' + r.slice(4);
    return REF_RE.test(ref) ? ref : null;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[src="' + src + '"]')) return resolve();
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = () => reject(new Error('Could not connect. Check your connection and try again.'));
      document.head.appendChild(s);
    });
  }

  let ready = null;
  function firebaseReady(withAuth) {
    if (!ready) ready = (async () => {
      if (typeof FIREBASE_ENABLED === 'undefined' || !FIREBASE_ENABLED) throw new Error('Tracking is not available right now.');
      if (typeof firebase === 'undefined') await loadScript(FB + 'firebase-app-compat.js');
      if (!firebase.firestore) await loadScript(FB + 'firebase-firestore-compat.js');
      if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
      return firebase.firestore();
    })();
    return ready.then(async db => {
      if (withAuth && !firebase.auth) await loadScript(FB + 'firebase-auth-compat.js');
      return db;
    });
  }

  // Public: open a ticket for a newly sent question. Only "received" can be created (see rules).
  async function createTicket(ref, category) {
    const db = await firebaseReady();
    const now = firebase.firestore.FieldValue.serverTimestamp();
    await db.collection('tracking').doc(ref).set({
      status: 'received',
      category: String(category || '').slice(0, 60),
      created: now,
      updated: now
    });
  }

  // Public: look up one ticket by its reference number. Returns null if there is none.
  async function getTicket(ref) {
    const db = await firebaseReady();
    const snap = await db.collection('tracking').doc(ref).get();
    if (!snap.exists) return null;
    const d = snap.data();
    return {
      ref,
      status: d.status,
      category: d.category || '',
      created: d.created ? d.created.toDate() : null,
      updated: d.updated ? d.updated.toDate() : null
    };
  }

  // ---- Admin only (enforced by the Firestore rules) ----
  async function currentAdmin() {
    await firebaseReady(true);
    const auth = firebase.auth();
    const user = await new Promise(resolve => { const off = auth.onAuthStateChanged(u => { off(); resolve(u); }); });
    return user && typeof isAllowedAdmin === 'function' && isAllowedAdmin(user) ? user : null;
  }
  async function setStatus(ref, status) {
    if (!STEPS.some(s => s.id === status)) throw new Error('Unknown status');
    const db = await firebaseReady(true);
    await db.collection('tracking').doc(ref).update({
      status,
      updated: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
  async function listOpen(limit) {
    const db = await firebaseReady(true);
    const snap = await db.collection('tracking').where('status', '!=', 'answered').limit(limit || 100).get();
    return snap.docs.map(doc => {
      const d = doc.data();
      return { ref: doc.id, status: d.status, category: d.category || '', created: d.created ? d.created.toDate() : null };
    }).sort((a, b) => (a.created || 0) - (b.created || 0));   // oldest waiting first
  }

  // After a question is sent: show its reference number under the form, with a tracking link.
  // `tracked` is false when the ticket could not be opened (the reference is still in the email).
  function showConfirmation(form, ref, tracked) {
    document.getElementById('track-confirm')?.remove();
    const box = document.createElement('div');
    box.id = 'track-confirm';
    box.className = 'track-confirm';
    box.setAttribute('role', 'status');
    box.innerHTML =
      '<p class="track-confirm-head"><i class="fas fa-circle-check" aria-hidden="true"></i> Your question was sent. Your reference number is:</p>' +
      '<p class="track-ref"><span class="vol-no">' + ref + '</span>' +
      '<button type="button" class="btn btn-outline-gold track-copy">Copy</button></p>' +
      (tracked
        ? '<p>Keep this number to check on your question at any time.</p>' +
          '<a class="btn btn-gold" href="track.html?ref=' + encodeURIComponent(ref) + '">Track your question</a>'
        : '<p>Please keep this number and mention it if you contact us about your question.</p>');
    form.after(box);
    box.querySelector('.track-copy').addEventListener('click', function () {
      const done = () => { this.textContent = 'Copied ✓'; };
      if (navigator.clipboard) navigator.clipboard.writeText(ref).then(done).catch(() => {});
    });
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  window.DunyTracker = { STEPS, enabled, setPreview, newRef, normalizeRef, createTicket, getTicket, currentAdmin, setStatus, listOpen, showConfirmation };
})(window);
