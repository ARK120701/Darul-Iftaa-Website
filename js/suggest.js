/* ============================================================
   Suggested answers: while someone types a question on the Ask
   form, show published fatāwā that may already answer it.

   Usage: DunySuggest.attach(textareaEl, panelEl)
   Needs: js/firebase-config.js, js/fatwa-data.js, js/labels.js.
   The archive (and the Firebase SDK) is fetched only on first focus
   of the question box, so the page stays light for everyone else.
   ============================================================ */
(function (window) {
  const FB = 'https://www.gstatic.com/firebasejs/9.23.0/';
  const MAX_RESULTS = 3;
  const MIN_WORDS = 3;        // meaningful words typed before suggesting anything

  // Common English words plus question filler that says nothing about the topic.
  const STOP = new Set(('a an and are as at be been being but by can could did do does doing for from had has have ' +
    'he her him his how i if in into is it its just me my of on or our she should so some than that the their them ' +
    'then there these they this those to too us was we were what when where which while who whom why will with would ' +
    'you your yours am also any about after again against all because before below between both during each few ' +
    'further here more most no nor not now only other out over own same such through under until up very ' +
    'assalamu alaikum assalamualaikum asalaamalaykum salam salaam alaykum wa rahmatullah barakatuh jazakallah khair ' +
    'question ask asking asked please kindly know want wanted like brother sister mufti sahib sheikh shaykh dear ' +
    'allowed permissible ruling regarding islam islamic someone person get got one also may might must ' +
    'day days week weeks month months year years time times another thing things way make made take took give gave ' +
    'going come came said say says tell told need needs since still even much many really actually well').split(' '));

  // Lowercase, drop diacritics (ṣalāh -> salah) and turn punctuation into spaces.
  function normalize(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯʼʾʿ‘’']/g, '')
      .toLowerCase().replace(/[^a-z0-9؀-ۿ\s]+/g, ' ');
  }
  // Tiny stemmer so "prayers", "praying" and "prayer" meet.
  function stem(w) {
    if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
    if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
    if (w.length > 4 && w.endsWith('es')) return w.slice(0, -2);
    if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
    return w;
  }
  function terms(s) {
    const out = [];
    for (const w of normalize(s).split(/\s+/)) {
      if (w.length < 3 || STOP.has(w) || /^\d+$/.test(w)) continue;
      out.push(stem(w));
    }
    return out;
  }
  function plain(html) {
    return new DOMParser().parseFromString(String(html || ''), 'text/html').body.textContent || '';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function cleanTitle(t) { return String(t || '').replace(/^\s*title\s*:\s*/i, ''); }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector('script[src="' + src + '"]')) return resolve();
      const s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  /* ---- Index: built once from the public archive ---- */
  let indexPromise = null;
  function buildIndex() {
    if (indexPromise) return indexPromise;
    indexPromise = (async () => {
      if (typeof firebase === 'undefined') {
        try {
          await loadScript(FB + 'firebase-app-compat.js');
          await loadScript(FB + 'firebase-firestore-compat.js');
        } catch (e) { /* fall back to the bundled data/fatwas.json */ }
      }
      const ordered = DunyFatwaData.canonicalOrder(await DunyFatwaData.loadAllFatwas());
      const docs = ordered.map((f, i) => ({
        f, no: i + 1,
        title: new Set(terms(cleanTitle(f.title))),
        keys: new Set(terms((f.keywords || []).join(' ') + ' ' + (f.category || ''))),
        body: new Set(terms(plain(f.question) + ' ' + plain(f.answer)))
      }));
      // Rarer words count for more (inverse document frequency).
      const df = new Map();
      docs.forEach(d => new Set([...d.title, ...d.keys, ...d.body]).forEach(t => df.set(t, (df.get(t) || 0) + 1)));
      const idf = t => Math.log(1 + docs.length / (df.get(t) || 0.5));
      return { docs, idf };
    })();
    return indexPromise;
  }

  function rank(index, text) {
    const q = [...new Set(terms(text))];
    if (q.length < MIN_WORDS) return [];
    const scored = [];
    // "Rare" = found in at most 2 fatāwā (and fewer than a tenth of them once the archive grows).
    const rareIdf = Math.log(1 + index.docs.length / Math.min(2, Math.max(1, index.docs.length / 10)));
    for (const d of index.docs) {
      let score = 0, hits = 0, titleHits = 0, rareTitle = false;
      for (const t of q) {
        const w = index.idf(t);
        if (d.title.has(t)) { score += 3 * w; hits++; titleHits++; if (w >= rareIdf) rareTitle = true; }
        else if (d.keys.has(t)) { score += 2 * w; hits++; }
        else if (d.body.has(t)) { score += w; hits++; }
      }
      // Need real overlap: two shared topic words (one in the title, or three anywhere, or half the
      // question), or a single distinctive word ("abortion", "shellac") that is in this title.
      if ((hits >= 2 && (titleHits >= 1 || hits >= 3 || hits / q.length >= 0.5)) || rareTitle) scored.push({ d, score });
    }
    scored.sort((a, b) => b.score - a.score);
    // Drop weak tail results that score far below the best match.
    const best = scored.length ? scored[0].score : 0;
    return scored.filter(s => s.score >= best * 0.5).slice(0, MAX_RESULTS).map(s => s.d);
  }

  function render(panel, results) {
    if (!results.length) { panel.hidden = true; panel.innerHTML = ''; return; }
    panel.innerHTML =
      '<p class="suggest-head"><i class="fas fa-lightbulb" aria-hidden="true"></i> ' +
      'These published answers may already cover your question:</p>' +
      '<ul class="suggest-list">' + results.map(d => {
        const f = d.f;
        const excerpt = plain(f.question).replace(/\s+/g, ' ').trim();
        return '<li><a href="fatwa.html?slug=' + encodeURIComponent(f.slug) + '" target="_blank" rel="noopener">' +
          '<span class="suggest-meta"><span class="fatwa-cat-badge ' + catClassOf(f.category) + '">' + esc(catLabel(f.category)) + '</span>' +
          '<span class="vol-no">No. ' + d.no + '</span></span>' +
          '<strong dir="auto">' + esc(cleanTitle(f.title)) + '</strong>' +
          (excerpt ? '<span class="suggest-excerpt" dir="auto">' + esc(excerpt) + '</span>' : '') +
          '<span class="suggest-open">Opens in a new tab <i class="fas fa-arrow-up-right-from-square" aria-hidden="true"></i></span>' +
          '</a></li>';
      }).join('') + '</ul>' +
      '<p class="suggest-foot">Not quite your situation? Carry on — your question will still reach the Muftīs.</p>';
    panel.hidden = false;
  }

  function attach(input, panel, opts) {
    if (!input || !panel) return;
    const enabled = (opts && opts.enabled) || (() => true);
    let timer = null, lastText = '';
    const run = async () => {
      const text = input.value;
      if (!enabled() || text === lastText) return;
      lastText = text;
      if (terms(text).length < MIN_WORDS) { render(panel, []); return; }
      try {
        const index = await buildIndex();
        if (input.value !== text) return;          // a newer keystroke will handle it
        render(panel, rank(index, text));
      } catch (e) { render(panel, []); }
    };
    input.addEventListener('focus', () => { if (enabled()) buildIndex().catch(() => {}); }, { once: true });
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 400); });
  }

  window.DunySuggest = { attach, _rank: rank, _buildIndex: buildIndex, _terms: terms };
})(window);
