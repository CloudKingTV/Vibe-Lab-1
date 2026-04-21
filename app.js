/* =========================================================================
   The Vibe Lab — tiny client script
   - Mobile nav toggle
   - Header scroll state
   - Footer year fill
   - Countdown to next Tue/Fri at 3 PM America/New_York
   ========================================================================= */
(() => {
  'use strict';

  // ---- Mobile nav toggle ----
  const toggle = document.querySelector('.nav__toggle');
  const list = document.getElementById('primary-nav');
  if (toggle && list) {
    const closeNav = () => {
      toggle.setAttribute('aria-expanded', 'false');
      list.classList.remove('is-open');
    };
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      list.classList.toggle('is-open', !open);
    });
    list.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') closeNav();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
  }

  // ---- Header scroll state ----
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ---- Footer year ----
  const yearEl = document.querySelector('[data-year]');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ---- Countdown to next Tue/Fri 3 PM America/New_York ----
  const countdownEl = document.querySelector('[data-countdown-value]');
  if (countdownEl) {
    // Stream weekdays: 2 = Tuesday, 5 = Friday
    const STREAM_DAYS = [2, 5];
    const STREAM_HOUR = 15; // 3 PM

    // Get the current wall-clock time in a given IANA timezone.
    const partsInTZ = (date, tz) => {
      const fmt = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour12: false,
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit',
        weekday: 'short',
      });
      const parts = fmt.formatToParts(date).reduce((acc, p) => {
        acc[p.type] = p.value;
        return acc;
      }, {});
      const weekdayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return {
        year: +parts.year,
        month: +parts.month,
        day: +parts.day,
        hour: parts.hour === '24' ? 0 : +parts.hour,
        minute: +parts.minute,
        second: +parts.second,
        weekday: weekdayMap[parts.weekday],
      };
    };

    // Given a year/month/day/hour/minute in a timezone, find the UTC instant
    // for that local wall-clock time. Uses two-pass correction to handle DST.
    const tzWallToUTC = (y, m, d, h, min, tz) => {
      // First guess: treat it as UTC and then correct by the offset.
      const guess = Date.UTC(y, m - 1, d, h, min, 0);
      const p1 = partsInTZ(new Date(guess), tz);
      const asIfUTC1 = Date.UTC(p1.year, p1.month - 1, p1.day, p1.hour, p1.minute, p1.second);
      const offset1 = asIfUTC1 - guess;
      const corrected = guess - offset1;
      // Second pass for DST edge cases.
      const p2 = partsInTZ(new Date(corrected), tz);
      const asIfUTC2 = Date.UTC(p2.year, p2.month - 1, p2.day, p2.hour, p2.minute, p2.second);
      const offset2 = asIfUTC2 - corrected;
      return corrected - (offset2 - offset1);
    };

    const nextStreamTime = (now) => {
      const TZ = 'America/New_York';
      const nowNY = partsInTZ(now, TZ);
      for (let i = 0; i < 8; i++) {
        const candidate = new Date(Date.UTC(nowNY.year, nowNY.month - 1, nowNY.day + i, 0, 0, 0));
        const cNY = partsInTZ(candidate, TZ);
        if (!STREAM_DAYS.includes(cNY.weekday)) continue;
        const utcMs = tzWallToUTC(cNY.year, cNY.month, cNY.day, STREAM_HOUR, 0, TZ);
        if (utcMs > now.getTime()) return new Date(utcMs);
      }
      return null;
    };

    const format = (ms) => {
      const s = Math.max(0, Math.floor(ms / 1000));
      const d = Math.floor(s / 86400);
      const h = Math.floor((s % 86400) / 3600);
      const m = Math.floor((s % 3600) / 60);
      const sec = s % 60;
      const pad = (n) => String(n).padStart(2, '0');
      if (d > 0) return `${d}d ${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
      return `${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
    };

    let nextAt = null;
    const tick = () => {
      const now = new Date();
      if (!nextAt || nextAt.getTime() <= now.getTime()) {
        nextAt = nextStreamTime(now);
      }
      if (!nextAt) {
        countdownEl.textContent = 'soon';
        return;
      }
      countdownEl.textContent = format(nextAt.getTime() - now.getTime());
    };
    tick();
    setInterval(tick, 1000);
  }
})();
