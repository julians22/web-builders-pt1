// Logika bersama: tab filter, pencarian, modal spesifikasi, tautan WhatsApp. Data ada di products.js.
const $ = s => document.querySelector(s);
const wa = t => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(t)}`;
const slug = s => s.toLowerCase().replace(/\s+/g, '-');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function initPage() {
  document.querySelectorAll('[data-wa]').forEach(a => a.href = wa(a.dataset.wa));
  const yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  const btn = $('#menuBtn'), mm = $('#mobileMenu');
  btn.addEventListener('click', () => btn.setAttribute('aria-expanded', mm.classList.toggle('hidden') === false));
  mm.addEventListener('click', e => { if (e.target.closest('a')) { mm.classList.add('hidden'); btn.setAttribute('aria-expanded', 'false'); } });

  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  lucide.createIcons();
}

function mountCatalog({ limit = 0 } = {}) {
  const grid = $('#grid'), modal = $('#modal'), seeAll = $('#seeAll');
  const items = [...PRODUCTS].sort((a, b) => CATS.indexOf(a.c) - CATS.indexOf(b.c) || a.n.localeCompare(b.n, 'id', { numeric: true }));
  items.forEach((p, i) => p.id = i);
  let cat = 0, q = '', lastFocus = null;

  if (!limit) {
    const i = CATS.findIndex(c => slug(c) === decodeURIComponent(location.hash.slice(1)));
    if (i > 0) cat = i;
  }

  const count = c => c === 'Semua' ? PRODUCTS.length : PRODUCTS.filter(p => p.c === c).length;
  $('#tabs').innerHTML = CATS.map((c, i) => `<button role="tab" class="tab border border-slate-700 rounded px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-volt transition" aria-selected="${i === cat}" data-i="${i}">${c} (${count(c)})</button>`).join('');

  // Beranda menampilkan campuran antar kategori, bukan hanya kategori pertama.
  const mix = list => {
    const g = CATS.slice(1).map(c => list.filter(p => p.c === c)), out = [];
    for (let i = 0; g.some(x => i < x.length); i++) g.forEach(x => x[i] && out.push(x[i]));
    return out;
  };

  function render() {
    const all = items.filter(p => (cat === 0 || p.c === CATS[cat]) && (!q || (p.n + ' ' + p.b + ' ' + p.c).toLowerCase().includes(q)));
    const shown = limit ? (cat === 0 ? mix(all) : all).slice(0, limit) : all;
    grid.innerHTML = shown.map(p => {
      const detail = p.s.filter(r => !['Kategori', 'Merek', 'Seri / tipe'].includes(r[0])).map(r => r[1]).join(', ') || (p.s.find(r => r[0] === 'Seri / tipe') || [, ''])[1];
      const msg = `Halo Mega Electric, saya ingin menanyakan harga ${p.n}.`;
      return `<article class="pcard rounded-lg overflow-hidden flex flex-col" tabindex="0" role="button" aria-label="Lihat spesifikasi ${esc(p.n)}" data-id="${p.id}">
        <div class="pvis h-32 grid place-items-center relative">
          <i data-lucide="${ICONS[p.c]}" class="w-12 h-12 text-volt" aria-hidden="true"></i>
          <span class="absolute top-3 left-3 text-xs font-semibold text-amber border border-amber/60 rounded px-2 py-1">Ready Stock</span>
        </div>
        <div class="p-4 flex flex-col grow">
          <p class="text-xs text-slate-500">${p.c} | ${p.b}</p>
          <h3 class="mt-1 font-head text-[1.35rem] font-bold text-white leading-snug">${esc(p.n)}</h3>
          ${detail ? `<p class="mt-2 text-sm text-amber font-medium">${esc(detail)}</p>` : ''}
          <a target="_blank" rel="noopener noreferrer" href="${wa(msg)}" class="mt-auto pt-4">
            <span class="flex justify-center items-center gap-2 border border-slate-600 text-white text-sm font-semibold rounded py-2.5 hover:bg-amber hover:border-amber hover:text-ink transition"><i data-lucide="message-circle" class="w-4 h-4" aria-hidden="true"></i>Tanya Harga via WA</span>
          </a>
        </div></article>`;
    }).join('');
    $('#count').textContent = `Menampilkan ${shown.length} dari ${all.length} produk`;
    $('#empty').classList.toggle('hidden', all.length > 0);
    if (seeAll) seeAll.href = 'katalog.html' + (cat ? '#' + slug(CATS[cat]) : '');
    lucide.createIcons();
  }

  function swap() {
    if (!limit) history.replaceState(null, '', cat ? '#' + slug(CATS[cat]) : location.pathname + location.search);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return render();
    grid.classList.add('swap');
    setTimeout(() => { render(); grid.classList.remove('swap'); }, 220);
  }

  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('.tab'); if (!b) return;
    cat = +b.dataset.i;
    document.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', t === b));
    swap();
  });
  $('#search').addEventListener('input', e => { q = e.target.value.trim().toLowerCase(); swap(); });

  function openModal(id) {
    const p = items[id]; lastFocus = document.activeElement;
    $('#mCode').textContent = p.b + ' | ' + p.c;
    $('#mTitle').textContent = p.n;
    $('#mDesc').textContent = p.d;
    $('#mSpecs').innerHTML = p.s.map(r => `<div class="flex justify-between gap-4 py-2.5"><dt class="text-slate-500">${r[0]}</dt><dd class="text-white text-right">${esc(r[1])}</dd></div>`).join('');
    $('#mWa').href = wa(`Halo Mega Electric, saya ingin menanyakan harga ${p.n}.`);
    modal.classList.remove('hidden-m'); modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    $('#mClose').focus();
  }
  function closeModal() {
    modal.classList.add('hidden-m'); modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  grid.addEventListener('click', e => {
    if (e.target.closest('a')) return;
    const c = e.target.closest('.pcard'); if (c) openModal(+c.dataset.id);
  });
  grid.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('pcard')) { e.preventDefault(); openModal(+e.target.dataset.id); }
  });
  $('#mClose').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', e => {
    if (modal.getAttribute('aria-hidden') === 'true') return;
    if (e.key === 'Escape') return closeModal();
    if (e.key === 'Tab') {
      const f = [...modal.querySelectorAll('button, a[href]')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  render();
}
