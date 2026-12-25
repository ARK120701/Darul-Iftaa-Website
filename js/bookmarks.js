/* ============================================================
   Bookmarks — "My saved fatāwā", kept in this browser only.
   No account and nothing sent anywhere: a list in localStorage,
   kept in sync across open tabs.

   DunyBookmarks.button(f)  -> HTML for a save button for fatwa f
   DunyBookmarks.bind(root) -> make every save button inside root work
   DunyBookmarks.has(slug), .slugs(), .count(), .onChange(fn)
   ============================================================ */
(function (window) {
  const KEY = 'duny_saved';
  const listeners = [];

  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v.filter(x => x && typeof x.slug === 'string') : [];
    } catch (e) { return []; }
  }
  function write(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* private mode / full: ignore */ }
    emit();
  }
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) {} }); }
  // Another tab saved or removed something: update this one too.
  window.addEventListener('storage', e => { if (e.key === KEY) emit(); });

  function has(slug) { return read().some(x => x.slug === slug); }
  function slugs() { return new Set(read().map(x => x.slug)); }
  function count() { return read().length; }
  function onChange(fn) { listeners.push(fn); }

  function toggle(item) {
    const list = read();
    const i = list.findIndex(x => x.slug === item.slug);
    if (i >= 0) { list.splice(i, 1); write(list); return false; }
    list.unshift({ slug: item.slug, title: String(item.title || '').slice(0, 200), savedAt: Date.now() });
    write(list);
    return true;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function label(saved, withText) {
    const icon = '<i class="fa-' + (saved ? 'solid' : 'regular') + ' fa-bookmark" aria-hidden="true"></i>';
    return withText ? icon + '<span>' + (saved ? 'Saved' : 'Save') + '</span>' : icon;
  }

  // withText: a labelled button (fatwa page); otherwise an icon button (cards).
  function button(f, withText) {
    const saved = has(f.slug);
    return '<button type="button" class="save-btn' + (withText ? ' save-btn-text' : '') + '"' +
      ' data-save-slug="' + esc(f.slug) + '" data-save-title="' + esc(String(f.title || '').replace(/^\s*title\s*:\s*/i, '')) + '"' +
      ' aria-pressed="' + saved + '" aria-label="Save this fatwā" title="' + (saved ? 'Remove from saved' : 'Save for later') + '">' +
      label(saved, withText) + '</button>';
  }

  function refresh(root) {
    const set = slugs();
    (root || document).querySelectorAll('[data-save-slug]').forEach(b => {
      const saved = set.has(b.dataset.saveSlug);
      b.setAttribute('aria-pressed', String(saved));
      b.title = saved ? 'Remove from saved' : 'Save for later';
      b.innerHTML = label(saved, b.classList.contains('save-btn-text'));
    });
  }

  let toastTimer = null;
  function toast(html) {
    let t = document.getElementById('save-toast');
    if (!t) {
      t = document.createElement('div');
      t.id = 'save-toast';
      t.className = 'save-toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
  }

  function bind(root) {
    root = root || document;
    root.addEventListener('click', e => {
      const b = e.target.closest('[data-save-slug]');
      if (!b || !root.contains(b)) return;
      e.preventDefault();
      e.stopPropagation();
      const saved = toggle({ slug: b.dataset.saveSlug, title: b.dataset.saveTitle });
      toast(saved
        ? '<i class="fa-solid fa-bookmark" aria-hidden="true"></i> Saved. <a href="iftaa.html?saved=1">View saved fatāwā</a>'
        : 'Removed from your saved fatāwā.');
    });
  }
  onChange(() => refresh(document));

  window.DunyBookmarks = { has, slugs, count, toggle, onChange, button, bind, refresh };
})(window);
