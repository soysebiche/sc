import { useCallback, useEffect, useRef, useState } from 'react';

const OVERFLOW_EPSILON = 1;

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
}

function scrollBehavior() {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}

function measureOverflow(nav) {
  const maxScroll = Math.max(0, nav.scrollWidth - nav.clientWidth);
  const left = nav.scrollLeft;
  return {
    left: maxScroll > OVERFLOW_EPSILON && left > OVERFLOW_EPSILON,
    right: maxScroll > OVERFLOW_EPSILON && left < maxScroll - OVERFLOW_EPSILON,
  };
}

function sameOverflow(a, b) {
  return a.left === b.left && a.right === b.right;
}

function scrollActiveTabIntoView(nav) {
  const active = nav.querySelector('[aria-current="page"]');
  if (!active) return;

  const navRect = nav.getBoundingClientRect();
  const tabRect = active.getBoundingClientRect();
  if (!navRect.width) return;

  const delta = tabRect.left - navRect.left - (navRect.width - tabRect.width) / 2;
  const maxScroll = Math.max(0, nav.scrollWidth - nav.clientWidth);
  const nextLeft = Math.min(maxScroll, Math.max(0, nav.scrollLeft + delta));

  if (typeof nav.scrollTo === 'function') {
    nav.scrollTo({ left: nextLeft, behavior: scrollBehavior() });
    return;
  }

  nav.scrollLeft = nextLeft;
}

function ChevronIcon({ direction }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === 'left' ? (
        <polyline points="15 6 9 12 15 18" />
      ) : (
        <polyline points="9 6 15 12 9 18" />
      )}
    </svg>
  );
}

function PrimaryNav({ tabs, activeTab, onSelect }) {
  const navRef = useRef(null);
  const [overflow, setOverflow] = useState({ left: false, right: false });

  const updateOverflow = useCallback(() => {
    const nav = navRef.current;
    if (!nav) return;
    const next = measureOverflow(nav);
    setOverflow(prev => (sameOverflow(prev, next) ? prev : next));
  }, []);

  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let cancelled = false;
    let lastWidth = nav.clientWidth;
    let allowAutoAlign = true;
    let programmaticScroll = false;

    const syncOverflow = () => {
      if (!cancelled) updateOverflow();
    };
    const syncActive = () => {
      if (cancelled) return;
      programmaticScroll = true;
      scrollActiveTabIntoView(nav);
      updateOverflow();
      requestAnimationFrame(() => {
        programmaticScroll = false;
      });
    };

    // Bring the active tab into view on mount and whenever the route/tab changes.
    // Do not repeat this after the user has scrolled, or a late font/resize
    // callback would yank the strip back.
    syncActive();

    const onScroll = () => {
      if (!programmaticScroll) allowAutoAlign = false;
      syncOverflow();
    };
    nav.addEventListener('scroll', onScroll, { passive: true });

    const onWheel = event => {
      if (nav.scrollWidth - nav.clientWidth <= OVERFLOW_EPSILON) return;
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

      const maxScroll = nav.scrollWidth - nav.clientWidth;
      const nextLeft = nav.scrollLeft + event.deltaY;
      if (nextLeft <= 0 && nav.scrollLeft <= OVERFLOW_EPSILON) return;
      if (nextLeft >= maxScroll && nav.scrollLeft >= maxScroll - OVERFLOW_EPSILON) return;

      event.preventDefault();
      allowAutoAlign = false;
      nav.scrollLeft += event.deltaY;
    };
    nav.addEventListener('wheel', onWheel, { passive: false });

    const observers = [];
    if (typeof ResizeObserver === 'function') {
      const resizeObserver = new ResizeObserver(() => {
        const width = nav.clientWidth;
        if (width !== lastWidth) {
          lastWidth = width;
          if (allowAutoAlign) syncActive();
          else syncOverflow();
          return;
        }
        syncOverflow();
      });
      resizeObserver.observe(nav);
      observers.push(resizeObserver);
    }

    const onWindowResize = () => {
      lastWidth = nav.clientWidth;
      if (allowAutoAlign) syncActive();
      else syncOverflow();
    };
    window.addEventListener('resize', onWindowResize);
    const fontsReady = document.fonts?.ready?.then?.(() => {
      lastWidth = nav.clientWidth;
      if (allowAutoAlign) syncActive();
    });

    return () => {
      cancelled = true;
      nav.removeEventListener('scroll', onScroll);
      nav.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onWindowResize);
      observers.forEach(observer => observer.disconnect());
      fontsReady?.catch?.(() => {});
    };
  }, [activeTab, updateOverflow]);

  const scrollByPage = direction => {
    const nav = navRef.current;
    if (!nav) return;
    const amount = Math.max(nav.clientWidth * 0.7, 120) * direction;
    if (typeof nav.scrollBy === 'function') {
      nav.scrollBy({ left: amount, behavior: scrollBehavior() });
      return;
    }
    nav.scrollLeft += amount;
  };

  return (
    <div
      className="primary-nav-shell"
      data-overflow-left={overflow.left ? 'true' : 'false'}
      data-overflow-right={overflow.right ? 'true' : 'false'}
    >
      <button
        type="button"
        className="primary-nav-chevron primary-nav-chevron--left"
        aria-label="Ver pestañas anteriores"
        hidden={!overflow.left}
        tabIndex={overflow.left ? 0 : -1}
        onClick={() => scrollByPage(-1)}
      >
        <ChevronIcon direction="left" />
      </button>
      <nav ref={navRef} className="primary-nav" aria-label="Secciones principales">
        {tabs.map(tab => (
          <button
            type="button"
            key={tab.id}
            onClick={() => onSelect(tab.id)}
            className={`tab ${activeTab === tab.id ? 'tab-active' : 'tab-inactive'}`}
            aria-current={activeTab === tab.id ? 'page' : undefined}
          >
            {tab.label}
          </button>
        ))}
      </nav>
      <button
        type="button"
        className="primary-nav-chevron primary-nav-chevron--right"
        aria-label="Ver pestañas siguientes"
        hidden={!overflow.right}
        tabIndex={overflow.right ? 0 : -1}
        onClick={() => scrollByPage(1)}
      >
        <ChevronIcon direction="right" />
      </button>
    </div>
  );
}

export default PrimaryNav;
