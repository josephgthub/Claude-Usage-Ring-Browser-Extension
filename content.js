(function() {
  if (window.__claudeUsageInjected) return;
  window.__claudeUsageInjected = true;

  const RING_SELECTOR = '.claude-usage-ring';
  const BUTTON_SELECTOR = '[aria-label="Add files, connectors, and more"]';

  let observerStarted = false;
  let currentRing = null;
  let pendingUsage = null;

  function getButton() {
    return document.querySelector(BUTTON_SELECTOR);
  }

  function getRing() {
    return document.querySelector(RING_SELECTOR);
  }

  function isExpired(resetsAt) {
    const resetTime = Date.parse(resetsAt || '');
    return !Number.isFinite(resetTime) || resetTime <= Date.now();
  }

  function updateTooltipText(tooltip, resetsAt, isExpiredSession) {
    if (!tooltip) return;
    tooltip.dataset.resetsAt = resetsAt || '';
    tooltip.dataset.expiredSession = String(isExpiredSession);

    if (isExpiredSession || isExpired(resetsAt)) {
      tooltip.textContent = 'Send a message to Claude to check usage limits';
      return;
    }

    const resetDate = new Date(resetsAt);
    if (isNaN(resetDate)) {
      tooltip.textContent = '';
      return;
    }

    const diff = resetDate - new Date();
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    tooltip.textContent = `Resets in ${h}h ${m}m`;
  }

  function createRing() {
    const wrapper = document.createElement('div');
    wrapper.className = 'claude-usage-ring';
    wrapper.style.cssText = 'position:relative;flex-shrink:0;display:inline-flex;align-items:center;justify-content:center;cursor:default!important';

    const tooltip = document.createElement('div');
    tooltip.textContent = '';
    tooltip.style.cssText = `
      position:fixed;top:0;left:0;
      background:#2c2c2a;color:#fff;font-size:11px;font-family:-apple-system,BlinkMacSystemFont,sans-serif;
      white-space:nowrap;width:max-content;max-width:calc(100vw - 24px);overflow:hidden;
      text-align:center;line-height:1.35;padding:6px 10px;border-radius:6px;pointer-events:none;
      opacity:0;transition:opacity 0.15s ease;z-index:9999;
      border:0.5px solid #444441;cursor:default!important;
    `;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 28 28');
    svg.setAttribute('width', '26');
    svg.setAttribute('height', '26');
    svg.style.cssText = 'transition:transform 0.15s ease,opacity 0.15s ease;cursor:default!important';

    function positionTooltip() {
      const ringRect = wrapper.getBoundingClientRect();
      const tooltipRect = tooltip.getBoundingClientRect();
      const gap = 8;
      const roomBelow = window.innerHeight - ringRect.bottom;
      const placeBelow = roomBelow >= tooltipRect.height + gap;
      const preferredTop = placeBelow
        ? ringRect.bottom + gap
        : ringRect.top - tooltipRect.height - gap;
      const top = Math.min(
        Math.max(8, preferredTop),
        Math.max(8, window.innerHeight - tooltipRect.height - 8)
      );
      const left = Math.min(
        Math.max(12, ringRect.left + (ringRect.width - tooltipRect.width) / 2),
        window.innerWidth - tooltipRect.width - 12
      );

      tooltip.style.top = `${Math.max(8, top)}px`;
      tooltip.style.left = `${left}px`;
    }

    function render(value) {
      const r = 11;
      const cx = 14;
      const cy = 14;
      const circ = 2 * Math.PI * r;

      if (value === '!') {
        svg.innerHTML = `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#555555" stroke-width="2.5" stroke-opacity="0.4"/>
          <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"
            font-size="12" font-weight="600" fill="#aaaaaa"
            font-family="-apple-system,BlinkMacSystemFont,sans-serif">!</text>
        `;
        return;
      }

      const fill = (value / 100) * circ;

      svg.innerHTML = `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#555555" stroke-width="2.5" stroke-opacity="0.4"/>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#d85a30" stroke-width="2.5"
          stroke-dasharray="${fill} ${circ}" stroke-linecap="round"
          transform="rotate(-90 ${cx} ${cy})"/>
        <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"
          font-size="9.5" font-weight="600" fill="#aaaaaa"
          font-family="-apple-system,BlinkMacSystemFont,sans-serif">${value}</text>
      `;
    }

    function animateReload(duration = 500, onComplete) {
      const r = 11;
      const cx = 14;
      const cy = 14;
      const circ = 2 * Math.PI * r;
      const startedAt = performance.now();

      svg.innerHTML = `
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#555555" stroke-width="2.5" stroke-opacity="0.4"/>
        <circle id="claude-reload-arc" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#d85a30" stroke-width="2.5"
          stroke-dasharray="${circ * 0.25} ${circ * 0.75}" stroke-linecap="round"/>
        <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central"
          font-size="10" font-weight="600" fill="#aaaaaa"
          font-family="-apple-system,BlinkMacSystemFont,sans-serif">?</text>
      `;

      const arc = svg.querySelector('#claude-reload-arc');
      const animate = (now) => {
        const progress = Math.min(1, (now - startedAt) / duration);
        arc.setAttribute('transform', `rotate(${Math.round(progress * 360)} ${cx} ${cy})`);
        if (progress < 1) {
          requestAnimationFrame(animate);
        } else if (onComplete) {
          onComplete();
        }
      };

      requestAnimationFrame(animate);
    }

    wrapper.addEventListener('mouseenter', () => {
      tooltip.style.opacity = '1';
      svg.style.transform = 'scale(1.15)';
      requestAnimationFrame(positionTooltip);
      updateTooltipText(
        tooltip,
        tooltip.dataset.resetsAt,
        tooltip.dataset.expiredSession === 'true'
      );
    });
    wrapper.addEventListener('mouseleave', () => {
      tooltip.style.opacity = '0';
      svg.style.transform = 'scale(1)';
    });
    wrapper.appendChild(svg);
    document.body.appendChild(tooltip);

    return { wrapper, render, animateReload, tooltip };
  }

  function insertRing() {
    if (getRing()) return;

    const btn = getButton();
    if (!btn?.parentElement) return;

    const ring = createRing();
    currentRing = ring;
    ring.wrapper.style.marginLeft = '-10px';
    btn.insertAdjacentElement('afterend', ring.wrapper);

    chrome.storage.local.get(['usage', 'lastFetch'], (result) => {
      const session = result.usage?.five_hour;
      if (!session || isExpired(session.resets_at)) {
        ring.render('!');
        updateTooltipText(ring.tooltip, session?.resets_at, true);
        return;
      }

      ring.render(Math.round(session.utilization ?? 0));
      updateTooltipText(ring.tooltip, session.resets_at, false);
    });
  }

  function ensureRing() {
    if (!getRing()) insertRing();
  }

  function insertRingWithoutFetch() {
    if (getRing()) return;

    const btn = getButton();
    if (!btn?.parentElement) return;

    const ring = createRing();
    currentRing = ring;
    ring.wrapper.style.marginLeft = '-10px';
    btn.insertAdjacentElement('afterend', ring.wrapper);

    chrome.storage.local.get(['usage', 'lastFetch'], (result) => {
      const session = result.usage?.five_hour;
      if (!session || isExpired(session.resets_at)) {
        ring.render('!');
        updateTooltipText(ring.tooltip, session?.resets_at, true);
        return;
      }

      ring.render(Math.round(session.utilization ?? 0));
      updateTooltipText(ring.tooltip, session.resets_at, false);
    });
  }

  function applyUsageMessage(data) {
    const usage = data?.usage || (data?.messageLimit ? (() => {
      const messageLimit = data.messageLimit;
      const windows = messageLimit?.windows || {};
      const fiveHour = windows['5h'] || windows['5H'];
      const sevenDay = windows['7d'] || windows['7D'];

      const normalize = (win) => {
        if (!win || typeof win.resets_at !== 'number') return null;
        const util = typeof win.utilization === 'number' ? win.utilization : 0;
        return {
          utilization: win.status === 'exceeded_limit'
            ? 100
            : Math.min(100, Math.max(0, Math.round((util > 1 ? util / 100 : util) * 100))),
          resets_at: new Date(win.resets_at * 1000).toISOString(),
        };
      };

      return { five_hour: normalize(fiveHour), seven_day: normalize(sevenDay) };
    })() : null);

    if (!usage) return;

    console.log('[Claude Usage] content received SSE usage', usage);

    pendingUsage = usage;
    chrome.runtime.sendMessage({ type: 'sseUsage', usage });
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    if (event.data?.type === 'claudeUsageTrackerStream' && (event.data.usage || event.data.messageLimit)) {
      console.log('[Claude Usage] content received stream event');
      applyUsageMessage(event.data);
      return;
    }

    if (event.data?.type === 'claudeUsageSse' && event.data.usage) {
      console.log('[Claude Usage] content received legacy SSE event');
      applyUsageMessage(event.data);
    }
  });

  function startObserver() {
    if (observerStarted || window.__claudeUsageObserverStarted) return;
    observerStarted = true;
    window.__claudeUsageObserverStarted = true;

    const observer = new MutationObserver(() => {
      if (!getRing()) insertRingWithoutFetch();
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });

    let responseWasActive = false;
    const responseObserver = new MutationObserver(() => {
      const stopButton = document.querySelector('button[aria-label="Stop response"]');

      if (stopButton) {
        responseWasActive = true;
        return;
      }

      if (!responseWasActive) return;
      responseWasActive = false;

      // Claude removes this button when generation ends. Delay painting the new value until the
      // short reload animation completes so each response has a visible completion transition.
      if (!currentRing) return;
      currentRing.animateReload(500, () => {
        chrome.storage.local.get(['usage'], (result) => {
          const usage = pendingUsage || result.usage;
          const session = usage?.five_hour;
          if (!session || !currentRing) return;
          if (isExpired(session.resets_at)) {
            currentRing.render('!');
            updateTooltipText(currentRing.tooltip, session.resets_at, true);
          } else {
            currentRing.render(Math.round(session.utilization ?? 0));
            updateTooltipText(currentRing.tooltip, session.resets_at, false);
          }
          pendingUsage = null;
        });
      });
    });

    responseObserver.observe(document.body, { childList: true, subtree: true });

  }

  ensureRing();
  startObserver();
})();
