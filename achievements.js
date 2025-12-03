document.addEventListener('DOMContentLoaded', () => {
  const displayEl = document.getElementById('display-cabinet');
  const lockedEl = document.getElementById('locked-cabinet');
  const container = document.getElementById('achievements');
  if (!displayEl || !lockedEl || !container) return;

  // Create tooltip element
  let tooltip = document.getElementById('prize-tooltip');
  if (!tooltip) {
    tooltip = document.createElement('div');
    tooltip.id = 'prize-tooltip';
    tooltip.style.position = 'absolute';
    tooltip.style.zIndex = '1000';
    tooltip.style.background = 'rgba(0, 0, 0, 0.8)';
    tooltip.style.color = '#fff';
    tooltip.style.padding = '8px 12px';
    tooltip.style.borderRadius = '8px';
    tooltip.style.fontSize = '0.9rem';
    tooltip.style.display = 'none';
    tooltip.style.pointerEvents = 'none';
    document.body.appendChild(tooltip);
  }

  let hideTimeout;

  function showTooltip(event, prize) {
    clearTimeout(hideTimeout); // Clear previous hide timeout
    const desc = prize.dataset.desc || 'No description available';
    tooltip.textContent = desc;
    tooltip.style.left = `${event.pageX + 10}px`;
    tooltip.style.top = `${event.pageY + 10}px`;
    tooltip.style.display = 'block';
  }

  function hideTooltip() {
    hideTimeout = setTimeout(() => {
      tooltip.style.display = 'none';
    }, 3000); // Delay hiding
  }

  function getVisitedCountFromStorage() {
    try {
      const raw = localStorage.getItem('visited_places');
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.length;
      }
    } catch (e) {}
    return 0;
  }

  function attachPrizeListeners(prize) {
    prize.tabIndex = 0; // Make focusable
    prize.addEventListener('mouseenter', (e) => showTooltip(e, prize));
    prize.addEventListener('mousemove', (e) => {
      if (tooltip.style.display === 'block') {
        tooltip.style.left = `${e.pageX + 10}px`;
        tooltip.style.top = `${e.pageY + 10}px`;
      }
    });
    prize.addEventListener('mouseleave', hideTooltip);
    prize.addEventListener('focus', (e) => showTooltip(e, prize));
    prize.addEventListener('blur', hideTooltip);
    prize.addEventListener('click', (e) => {
      if (tooltip.style.display === 'block') {
        hideTooltip();
      } else {
        showTooltip(e, prize);
      }
    });
  }

  function renderAchievements() {
    const visitedCount = getVisitedCountFromStorage();
    let status = container.querySelector('.achievements-status');
    if (!status) {
      status = document.createElement('div');
      status.className = 'achievements-status';
      container.prepend(status);
    }
    status.textContent = `Visited ${visitedCount} places`;

    const prizes = Array.from(lockedEl.querySelectorAll('.prize'));
    prizes.forEach((p) => {
      const thr = Number(p.dataset.threshold || Infinity);
      if (visitedCount >= thr && !p.classList.contains('unlocked')) {
        displayEl.appendChild(p);
        p.classList.add('unlocked');
      } else if (visitedCount < thr && p.classList.contains('unlocked')) {
        lockedEl.appendChild(p);
        p.classList.remove('unlocked');
      }
      if (!p._tooltipAttached) {
        attachPrizeListeners(p);
        p._tooltipAttached = true;
      }
    });
  }

  renderAchievements();

  window.addEventListener('storage', (e) => {
    if (e.key === 'visited_places' || (e.key && e.key.startsWith('visited_'))) {
      renderAchievements();
    }
  });

  window.renderAchievements = renderAchievements;
});