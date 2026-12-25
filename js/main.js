/* ============================================================
   DARUL ULOOM NEW YORK — Main JavaScript
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ---- Navbar scroll effect ---- */
  const navbar = document.querySelector('.navbar');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      navbar?.classList.add('scrolled');
    } else {
      navbar?.classList.remove('scrolled');
    }
  });

  /* ---- Hamburger / Mobile nav ---- */
  const hamburger = document.querySelector('.hamburger');
  const mobileNav = document.querySelector('.mobile-nav');
  function setMenu(open) {
    hamburger?.classList.toggle('open', open);
    mobileNav?.classList.toggle('open', open);
    hamburger?.setAttribute('aria-expanded', open ? 'true' : 'false');
    hamburger?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  hamburger?.addEventListener('click', () => setMenu(!mobileNav?.classList.contains('open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mobileNav?.classList.contains('open')) { setMenu(false); hamburger?.focus(); }
  });

  /* ---- Close mobile nav on link click ---- */
  document.querySelectorAll('.mobile-nav a').forEach(link => {
    link.addEventListener('click', () => setMenu(false));
  });

  /* ---- Arabic text: tell screen readers which language it is ---- */
  document.querySelectorAll('.arabic, .hero-arabic, .fatwa-arabic-title, .fatwa-answer-arabic, .syl-sum-ar, .faculty-bio-card-arabic, .books-title')
    .forEach(el => { if (!el.hasAttribute('lang')) el.setAttribute('lang', 'ar'); });

  /* ---- Donate form: amount selection ---- */
  const customAmtInput = document.getElementById('custom-amount');
  const amtRadios = document.querySelectorAll('.amt-option input[type="radio"]');
  amtRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.value === 'custom') {
        customAmtInput?.focus();
      } else {
        if (customAmtInput) customAmtInput.value = '';
      }
    });
  });

  /* ---- Contact form submission (sends to fatwa@duny.us via FormSubmit) ---- */
  const contactForm = document.getElementById('contact-form') || document.getElementById('apply-form');
  contactForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('button[type="submit"]');
    const original = btn.innerHTML;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sending';
    btn.disabled = true;

    // Replies from fatwa@duny.us go straight to the person asking (Reply-To), and the
    // subject line names them so the inbox is easy to scan.
    const askerName = (contactForm.querySelector('[name="Full Name"]')?.value || '').trim();
    const askerEmail = (contactForm.querySelector('[name="Email"]')?.value || '').trim();
    const replyTo = document.getElementById('reply-to');
    if (replyTo) replyTo.value = askerEmail;
    // Answer tracker (switched off unless TRACKER_ENABLED or a preview): give the question a
    // reference number, put it in the email so the office can match it, then open a ticket.
    const category = (contactForm.querySelector('[name="Category"]')?.value || '').trim();
    const tracking = contactForm.id === 'contact-form' && window.DunyTracker && DunyTracker.enabled() && category !== 'Service enquiry';
    const ref = tracking ? DunyTracker.newRef() : null;
    let refInput = contactForm.querySelector('input[name="Reference"]');
    if (ref) {
      if (!refInput) { refInput = document.createElement('input'); refInput.type = 'hidden'; refInput.name = 'Reference'; contactForm.prepend(refInput); }
      refInput.value = ref;
    } else if (refInput) refInput.remove();
    document.getElementById('track-confirm')?.remove();

    const subject = contactForm.querySelector('[name="_subject"]');
    if (subject) subject.value = (ref ? '[' + ref + '] ' : '') + (contactForm.dataset.subjectPrefix || 'New question from') + ' ' + (askerName || askerEmail || 'a visitor') + ' — Darul Iftaa Darul Uloom New York';

    fetch(contactForm.action, {
      method: 'POST',
      headers: { 'Accept': 'application/json' },
      body: new FormData(contactForm)
    })
      .then((res) => {
        if (!res.ok) throw new Error('Request failed');
        if (ref) {
          // The email has gone, so the question is safe. Opening the ticket is best effort:
          // if it fails the office still has the reference in the email.
          DunyTracker.createTicket(ref, category)
            .then(() => DunyTracker.showConfirmation(contactForm, ref, true))
            .catch(() => DunyTracker.showConfirmation(contactForm, ref, false));
        }
        btn.innerHTML = '<i class="fas fa-check"></i> Message sent';
        btn.style.background = '#1E6B3A';
        setTimeout(() => {
          btn.innerHTML = original;
          btn.style.background = '';
          btn.disabled = false;
          contactForm.reset();
        }, 3500);
      })
      .catch(() => {
        btn.innerHTML = '<i class="fas fa-triangle-exclamation"></i> Couldn\'t send — try again';
        btn.style.background = '#A32A1F';
        setTimeout(() => {
          btn.innerHTML = original;
          btn.style.background = '';
          btn.disabled = false;
        }, 4000);
      });
  });

  /* ---- Smooth scroll for anchor links ---- */
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

});
