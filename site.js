'use strict';

document.addEventListener('DOMContentLoaded', () => {

  /* ── 1. Header sticky ── */
  const header = document.getElementById('site-header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('is-scrolled', window.scrollY > 60);
  }, { passive: true });

  /* ── 2. Menu mobile ── */
  const toggle   = document.getElementById('nav-toggle');
  const drawer   = document.getElementById('nav-drawer');
  const backdrop = document.getElementById('drawer-backdrop');

  const openDrawer  = () => { drawer.classList.add('is-open'); backdrop.classList.add('is-visible'); toggle.classList.add('is-open'); toggle.setAttribute('aria-expanded','true'); document.body.style.overflow='hidden'; };
  const closeDrawer = () => { drawer.classList.remove('is-open'); backdrop.classList.remove('is-visible'); toggle.classList.remove('is-open'); toggle.setAttribute('aria-expanded','false'); document.body.style.overflow=''; };

  toggle.addEventListener('click', () => drawer.classList.contains('is-open') ? closeDrawer() : openDrawer());
  backdrop.addEventListener('click', closeDrawer);
  document.querySelectorAll('.drawer-link').forEach(l => l.addEventListener('click', closeDrawer));

  /* ── 3. Modal devis ── */
  const modal      = document.getElementById('modal-devis');
  const modalClose = document.getElementById('modal-close');

  const openModal  = () => { closeDrawer(); modal.classList.add('is-open'); modal.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; setTimeout(() => modal.querySelector('input,select')?.focus(), 340); };
  const closeModal = () => { modal.classList.remove('is-open'); modal.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };

  document.querySelectorAll('.js-open-devis').forEach(b => b.addEventListener('click', openModal));
  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); closeDrawer(); }
  });

  /* ── 4. Formspree AJAX ── */
  const form       = document.getElementById('devis-form');
  const btnSubmit  = document.getElementById('btn-submit');
  const formOk     = document.getElementById('form-success');

  if (form) {
    form.addEventListener('submit', async e => {
      e.preventDefault();
      btnSubmit.disabled = true;
      const txt = btnSubmit.querySelector('.submit-text');
      const orig = txt.textContent;
      txt.textContent = 'Envoi en cours…';
      try {
        const res = await fetch(form.action, { method:'POST', body:new FormData(form), headers:{'Accept':'application/json'} });
        if (res.ok) {
          form.querySelectorAll('.form-row,.form-group,.form-footer-row').forEach(el => el.style.display='none');
          formOk.hidden = false; formOk.removeAttribute('hidden');
        } else throw new Error();
      } catch {
        btnSubmit.disabled = false;
        txt.textContent = orig;
        alert('Erreur lors de l\'envoi.\nContactez-nous : 06 99 42 10 64 / Chronopose59@gmail.com');
      }
    });
  }

  /* ── 5. FAQ accordion ── */
  document.querySelectorAll('.faq-item').forEach(item => {
    item.querySelector('.faq-q')?.addEventListener('click', () => {
      const open = item.classList.contains('is-open');
      document.querySelectorAll('.faq-item').forEach(i => { i.classList.remove('is-open'); i.querySelector('.faq-q')?.setAttribute('aria-expanded','false'); });
      if (!open) { item.classList.add('is-open'); item.querySelector('.faq-q')?.setAttribute('aria-expanded','true'); }
    });
  });

  /* ── 6. Lightbox galerie ── */
  const lb      = document.getElementById('lightbox');
  const lbImg   = document.getElementById('lightbox-img');
  const lbCap   = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev  = document.getElementById('lightbox-prev');
  const lbNext  = document.getElementById('lightbox-next');
  const imgs    = [];
  let cur = 0;

  document.querySelectorAll('.gallery-item').forEach((item, i) => {
    const img = item.querySelector('img');
    const cap = item.querySelector('.gcaption');
    imgs.push({ src: img?.src || '', alt: img?.alt || '', caption: cap?.textContent || '' });
    item.querySelector('.gimg-wrap')?.addEventListener('click', () => {
      if (imgs[i].src) openLb(i);
    });
  });

  const openLb = (i) => { cur=i; updateLb(); lb.classList.add('is-open'); lb.setAttribute('aria-hidden','false'); document.body.style.overflow='hidden'; };
  const closeLb = () => { lb.classList.remove('is-open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow=''; };
  const updateLb = () => {
    lbImg.src = imgs[cur].src; lbImg.alt = imgs[cur].alt; lbCap.textContent = imgs[cur].caption;
    lbPrev.style.visibility = cur > 0 ? 'visible':'hidden';
    lbNext.style.visibility = cur < imgs.length-1 ? 'visible':'hidden';
  };

  lbClose?.addEventListener('click', closeLb);
  lb?.addEventListener('click', e => { if(e.target===lb) closeLb(); });
  lbPrev?.addEventListener('click', () => { if(cur>0){cur--;updateLb();} });
  lbNext?.addEventListener('click', () => { if(cur<imgs.length-1){cur++;updateLb();} });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key==='Escape') closeLb();
    if (e.key==='ArrowLeft'  && cur>0)             { cur--; updateLb(); }
    if (e.key==='ArrowRight' && cur<imgs.length-1) { cur++; updateLb(); }
  });

  /* ── 7. Reveal IntersectionObserver ── */
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && reveals.length) {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => { if(e.isIntersecting){ e.target.classList.add('in-view'); obs.unobserve(e.target); } });
    }, { threshold:0.10, rootMargin:'0px 0px -40px 0px' });
    reveals.forEach(el => obs.observe(el));
  } else {
    reveals.forEach(el => el.classList.add('in-view'));
  }

  /* ── 8. Navigation ancres ── */
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault(); closeDrawer();
      target.scrollIntoView({ behavior:'smooth', block:'start' });
    });
  });

});
