/* ToolPond share bar: adds more share options to the existing bar, and adds a full bar to
   pages that have a footer but no bar yet. Links only; no tracking, nothing is sent until clicked. */
(function () {
  'use strict';
  function q(sel) { return document.querySelector(sel); }
  function meta(sel) { var m = q(sel); return m ? m.getAttribute('content') || m.getAttribute('href') || '' : ''; }
  function init() {
    var rob = meta('meta[name="robots"]');
    if (/noindex/i.test(rob)) return;
    var url = meta('link[rel="canonical"]') || (location.origin + location.pathname);
    var title = meta('meta[property="og:title"]') || document.title;
    var img = meta('meta[property="og:image"]');
    var u = encodeURIComponent(url), t = encodeURIComponent(title);

    if (!document.getElementById('tp-sb-css')) {
      var st = document.createElement('style'); st.id = 'tp-sb-css';
      st.textContent =
        '.tp-share{max-width:1000px;margin:2rem auto 0;padding:1.1rem 1.25rem;background:#f8fafc;border:1px solid #e5e7eb;border-radius:12px;font-family:"Segoe UI",system-ui,-apple-system,sans-serif;text-align:center;color:#374151}' +
        '.tp-share strong{display:block;margin-bottom:.6rem;font-size:1rem}' +
        '.tp-share-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}' +
        '.tp-sb{display:inline-flex;align-items:center;gap:.4rem;padding:.5rem .95rem;border-radius:8px;border:0;font-size:.9rem;font-weight:600;color:#fff;text-decoration:none;cursor:pointer;font-family:inherit;line-height:1.2}' +
        '.tp-sb:hover{opacity:.9}.tp-x{background:#111827}.tp-fb{background:#1877f2}.tp-li{background:#0a66c2}.tp-wa{background:#128c4a}.tp-tg{background:#229ed9}.tp-cp{background:#4b5563}' +
        '.tp-rd{background:#d93a00}.tp-bs{background:#0b6fd6}.tp-th{background:#000}.tp-pn{background:#c8102e}.tp-em{background:#6b7280}.tp-ns{background:#0f766e}' +
        '.tp-share small{display:block;margin-top:.5rem;color:#6b7280;min-height:1em}' +
        '@media print{.tp-share{display:none}}';
      document.head.appendChild(st);
    }

    function link(cls, label, href) {
      var a = document.createElement('a');
      a.className = 'tp-sb ' + cls; a.href = href; a.textContent = label;
      if (href.indexOf('mailto:') !== 0) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
      return a;
    }
    function extras() {
      var list = [
        link('tp-rd', 'Reddit', 'https://www.reddit.com/submit?url=' + u + '&title=' + t),
        link('tp-bs', 'Bluesky', 'https://bsky.app/intent/compose?text=' + t + '%20' + u),
        link('tp-th', 'Threads', 'https://www.threads.net/intent/post?text=' + t + '%20' + u)
      ];
      if (img) list.push(link('tp-pn', 'Pinterest', 'https://www.pinterest.com/pin/create/button/?url=' + u + '&media=' + encodeURIComponent(img) + '&description=' + t));
      list.push(link('tp-em', 'Email', 'mailto:?subject=' + t + '&body=' + u));
      if (navigator.share) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'tp-sb tp-ns'; b.textContent = 'Share…';
        b.onclick = function () { navigator.share({ title: title, url: url }).catch(function () {}); };
        list.push(b);
      }
      return list;
    }
    function enhance(row) {
      if (row.getAttribute('data-more')) return;
      row.setAttribute('data-more', '1');
      var copy = row.querySelector('.tp-cp');
      extras().forEach(function (el) { copy ? row.insertBefore(el, copy) : row.appendChild(el); });
    }

    var rows = document.querySelectorAll('.tp-share-row');
    if (rows.length) { for (var i = 0; i < rows.length; i++) enhance(rows[i]); return; }

    var ftr = q('.tp-ftr');
    if (!ftr) return;
    var box = document.createElement('div');
    box.className = 'tp-share'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Share this page');
    var s = document.createElement('strong'); s.textContent = 'Share this page'; box.appendChild(s);
    var row = document.createElement('div'); row.className = 'tp-share-row';
    row.appendChild(link('tp-x', 'X', 'https://twitter.com/intent/tweet?url=' + u + '&text=' + t));
    row.appendChild(link('tp-fb', 'Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + u));
    row.appendChild(link('tp-li', 'LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + u));
    row.appendChild(link('tp-wa', 'WhatsApp', 'https://api.whatsapp.com/send?text=' + t + '%20' + u));
    row.appendChild(link('tp-tg', 'Telegram', 'https://t.me/share/url?url=' + u + '&text=' + t));
    var cp = document.createElement('button'); cp.type = 'button'; cp.className = 'tp-sb tp-cp'; cp.textContent = 'Copy link';
    var note = document.createElement('small'); note.setAttribute('aria-live', 'polite');
    cp.onclick = function () {
      function ok() { note.textContent = 'Link copied'; }
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(url).then(ok, function () { note.textContent = url; }); }
      else { var a = document.createElement('textarea'); a.value = url; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch (e) { note.textContent = url; } document.body.removeChild(a); }
    };
    row.appendChild(cp);
    box.appendChild(row); box.appendChild(note);
    ftr.parentNode.insertBefore(box, ftr);
    enhance(row);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
