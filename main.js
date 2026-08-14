// Cloud Solutions ZA — interactions
document.addEventListener('DOMContentLoaded', () => {

  /* ---------- Sticky nav ---------- */
  const nav = document.querySelector('.nav');
  const onScroll = () => {
    if (!nav) return;
    if (window.scrollY > 12) nav.classList.add('is-scrolled');
    else nav.classList.remove('is-scrolled');
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- Mobile menu ---------- */
  const burger = document.querySelector('.nav__burger');
  const mobile = document.querySelector('.nav__mobile');
  if (burger && mobile) {
    burger.addEventListener('click', () => {
      burger.classList.toggle('is-open');
      mobile.classList.toggle('is-open');
      document.body.style.overflow = mobile.classList.contains('is-open') ? 'hidden' : '';
    });
    mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      burger.classList.remove('is-open');
      mobile.classList.remove('is-open');
      document.body.style.overflow = '';
    }));
  }

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal, .reveal-stagger, .process__item');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -60px 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('in-view'));
  }

  /* ---------- Animated counters ---------- */
  const counters = document.querySelectorAll('[data-counter]');
  const animateCounter = (el) => {
    const target = parseFloat(el.dataset.counter);
    const decimals = el.dataset.counter.includes('.') ? 1 : 0;
    const suffix = el.dataset.suffix || '';
    const duration = 1400;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const value = target * eased;
      el.textContent = value.toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toFixed(decimals) + suffix;
    };
    requestAnimationFrame(step);
  };
  if ('IntersectionObserver' in window) {
    const cio = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          cio.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    counters.forEach(el => cio.observe(el));
  }

  /* ---------- Simple forms -> Formspree (AJAX) ---------- */
  function wireForm(formId, successId, failMsg) {
    const form = document.getElementById(formId);
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalLabel = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = 'Sending…';

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        if (response.ok) {
          form.style.display = 'none';
          document.getElementById(successId).classList.add('is-visible');
        } else {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalLabel;
          alert(failMsg);
        }
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalLabel;
        alert(failMsg);
      }
    });
  }

  const FAIL_MSG = 'Something went wrong sending your message. Please email info@cloudsolutionsza.com directly.';
  wireForm('contact-form', 'form-success', FAIL_MSG);
  wireForm('assessment-form', 'assessment-success', FAIL_MSG);

  /* ---------- Set active nav link ---------- */
  const path = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav__links a, .nav__mobile a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('is-active');
    }
  });

  /* ---------- Footer year ---------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- Contact tabs ---------- */
  const tabs = document.querySelectorAll('.tab');
  const panels = document.querySelectorAll('.tab-panel');
  if (tabs.length) {
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        tabs.forEach(t => t.classList.remove('is-active'));
        panels.forEach(p => p.classList.remove('is-active'));
        tab.classList.add('is-active');
        document.getElementById(tab.dataset.target).classList.add('is-active');
      });
    });
  }

  /* ---------- Booking calendar ---------- */
  const calEl = document.getElementById('book-cal-grid');
  if (calEl) {
    const monthLabel = document.getElementById('book-cal-month');
    const prevBtn = document.getElementById('book-cal-prev');
    const nextBtn = document.getElementById('book-cal-next');
    const timesWrap = document.getElementById('book-times');
    const timesGrid = document.getElementById('book-times-grid');
    const confirmBlock = document.getElementById('book-confirm');
    const confirmSummary = document.getElementById('book-confirm-summary');
    const bookForm = document.getElementById('book-form');
    const bookSuccess = document.getElementById('book-success');
    const fieldDate = document.getElementById('book-field-date');
    const fieldTime = document.getElementById('book-field-time');

    const TIME_SLOTS = ['08:30','09:00','09:30','10:00','10:30','11:00','11:30','12:00','13:00','13:30','14:00','14:30','15:00','15:30','16:00','16:30'];
    const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const WEEKDAYS = ['Mo','Tu','We','Th','Fr','Sa','Su'];

    const today = new Date();
    today.setHours(0,0,0,0);
    const minMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const maxMonth = new Date(today.getFullYear(), today.getMonth() + 2, 1);
    let viewMonth = new Date(minMonth);
    let selectedDate = null;
    let selectedTime = null;

    function sameDay(a, b) {
      return a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    }

    function renderCalendar() {
      monthLabel.textContent = MONTH_NAMES[viewMonth.getMonth()] + ' ' + viewMonth.getFullYear();
      prevBtn.disabled = viewMonth.getFullYear() === minMonth.getFullYear() && viewMonth.getMonth() === minMonth.getMonth();
      nextBtn.disabled = viewMonth.getFullYear() === maxMonth.getFullYear() && viewMonth.getMonth() === maxMonth.getMonth();

      calEl.innerHTML = '';
      const firstOfMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
      const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
      const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate();

      for (let i = 0; i < startOffset; i++) {
        const filler = document.createElement('div');
        filler.className = 'book-day is-filller';
        calEl.appendChild(filler);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), d);
        const cell = document.createElement('div');
        cell.className = 'book-day';
        cell.textContent = d;
        const isWeekend = date.getDay() === 0 || date.getDay() === 6;
        const isPast = date < today;
        if (isWeekend || isPast) {
          cell.classList.add('is-disabled');
        } else {
          cell.addEventListener('click', () => selectDate(date));
        }
        if (sameDay(date, today)) cell.classList.add('is-today');
        if (selectedDate && sameDay(date, selectedDate)) cell.classList.add('is-selected');
        calEl.appendChild(cell);
      }
    }

    function selectDate(date) {
      selectedDate = date;
      selectedTime = null;
      confirmBlock.classList.remove('is-visible');
      renderCalendar();
      renderTimes();
    }

    function renderTimes() {
      timesWrap.style.display = 'block';
      timesGrid.innerHTML = '';
      TIME_SLOTS.forEach(t => {
        const el = document.createElement('div');
        el.className = 'book-time';
        el.textContent = t;
        if (selectedTime === t) el.classList.add('is-selected');
        el.addEventListener('click', () => selectTime(t));
        timesGrid.appendChild(el);
      });
    }

    function selectTime(t) {
      selectedTime = t;
      renderTimes();
      const dateStr = selectedDate.toLocaleDateString('en-ZA', { weekday: 'long', day: 'numeric', month: 'long' });
      confirmSummary.innerHTML = "You're requesting <b>" + dateStr + " at " + t + "</b> (SAST). We'll confirm by email or phone.";
      fieldDate.value = dateStr;
      fieldTime.value = t;
      confirmBlock.classList.add('is-visible');
      confirmBlock.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    prevBtn.addEventListener('click', () => {
      if (prevBtn.disabled) return;
      viewMonth.setMonth(viewMonth.getMonth() - 1);
      renderCalendar();
    });
    nextBtn.addEventListener('click', () => {
      if (nextBtn.disabled) return;
      viewMonth.setMonth(viewMonth.getMonth() + 1);
      renderCalendar();
    });

    renderCalendar();

    if (bookForm) {
      bookForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = bookForm.querySelector('button[type="submit"]');
        const originalLabel = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = 'Sending&hellip;';
        try {
          const response = await fetch(bookForm.action, {
            method: 'POST',
            body: new FormData(bookForm),
            headers: { 'Accept': 'application/json' }
          });
          if (response.ok) {
            bookForm.style.display = 'none';
            confirmBlock.querySelector('.book-confirm__summary').style.display = 'none';
            bookSuccess.classList.add('is-visible');
          } else {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalLabel;
            alert('Something went wrong sending your request. Please call 069 922 0075 or email info@cloudsolutionsza.com directly.');
          }
        } catch (err) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalLabel;
          alert('Something went wrong sending your request. Please call 069 922 0075 or email info@cloudsolutionsza.com directly.');
        }
      });
    }
  }
});
