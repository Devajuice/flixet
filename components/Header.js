"use client";
import Link from "next/link";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  motion,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
  useReducedMotion,
} from "framer-motion";
import { usePathname, useRouter } from "next/navigation";
import {
  Film,
  Search as SearchIcon,
  Home,
  Tv,
  Bookmark,
  Menu,
  X,
  ArrowLeft,
} from "lucide-react";
import SearchBar from "./SearchBar";
import RandomPicker from "./RandomPicker";
import PillNav from "./PillNav";

const MOBILE_TABS = [
  { href: "/", label: "Home", icon: Home, match: (p) => p === "/" },
  { href: "/movies", label: "Movies", icon: Film, match: (p) => p === "/movies" || p.startsWith("/movie/") },
  { href: "/tv", label: "TV Shows", icon: Tv, match: (p) => p === "/tv" || p.startsWith("/tv/") },
  { href: "/watchlist", label: "Watchlist", icon: Bookmark, match: (p) => p === "/watchlist" },
  { href: "/search", label: "Search", icon: SearchIcon, match: (p) => p === "/search" },
];

// --- Tweakable feel values (mobile bottom nav liquid indicator) ---
// Spring for indicator position (higher stiffness = snappier, higher damping = less bounce, higher mass = heavier).
const TAB_SPRING = { stiffness: 420, damping: 34, mass: 0.75 };
// How much the pill stretches while moving (velocity px/s divided by this; lower = more stretch).
const STRETCH_VELOCITY_SCALE = 2800;
// Max horizontal stretch / vertical squash amounts (as fraction, e.g. 0.22 = +22% width).
const MAX_STRETCH_X = 0.22;
const MAX_SQUASH_Y = 0.12;
// Minimum horizontal pointer movement (px) before a press becomes a drag.
const DRAG_THRESHOLD_PX = 6;

function MobileTabBar({ pathname }) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const containerRef = useRef(null);
  const iconRefs = useRef([]);
  const tabRefs = useRef([]);
  const baseSizeRef = useRef({ w: 44, h: 32 });

  const activeIndex = MOBILE_TABS.findIndex((t) => t.match(pathname));

  const [previewIndex, setPreviewIndexRaw] = useState(null);
  const [previewForIndex, setPreviewForIndex] = useState(activeIndex);
  const [indicatorReady, setIndicatorReady] = useState(false);
  // Clear preview automatically when the active route changes (derived state, no effect).
  const effectivePreview = previewForIndex === activeIndex ? previewIndex : null;
  const displayIndex = effectivePreview !== null ? effectivePreview : activeIndex;

  const setPreviewIndex = useCallback((index) => {
    setPreviewIndexRaw(index);
    setPreviewForIndex(activeIndex);
  }, [activeIndex]);

  // Drag state (refs to avoid re-renders during pointer moves)
  const dragRef = useRef({
    pointerId: null,
    startX: 0,
    startY: 0,
    dragging: false,
    didDrag: false,
    lastX: 0,
    lastT: 0,
  });

  // Motion values for the indicator
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const w = useMotionValue(44);
  const h = useMotionValue(56);
  const xSpring = useSpring(x, TAB_SPRING);
  const ySpring = useSpring(y, TAB_SPRING);
  const wSpring = useSpring(w, TAB_SPRING);
  const hSpring = useSpring(h, TAB_SPRING);
  const xVelocity = useVelocity(xSpring);
  const smoothVelocity = useSpring(xVelocity, { stiffness: 250, damping: 30, mass: 0.4 });

  const scaleX = useTransform(smoothVelocity, (v) => {
    if (prefersReduced) return 1;
    const mag = Math.min(Math.abs(v) / STRETCH_VELOCITY_SCALE, 1);
    return 1 + mag * MAX_STRETCH_X;
  });
  const scaleY = useTransform(smoothVelocity, (v) => {
    if (prefersReduced) return 1;
    const mag = Math.min(Math.abs(v) / STRETCH_VELOCITY_SCALE, 1);
    return 1 - mag * MAX_SQUASH_Y;
  });

  const measureIndex = useCallback((index) => {
    const container = containerRef.current;
    const tab = tabRefs.current[index];
    if (!container || !tab) return null;
    const cRect = container.getBoundingClientRect();
    const tRect = tab.getBoundingClientRect();
    // Slight inset so the glass pill doesn't touch the nav edges.
    const insetX = 2;
    const insetY = 2;
    return {
      x: tRect.left - cRect.left + insetX,
      y: tRect.top - cRect.top + insetY,
      w: tRect.width - insetX * 2,
      h: tRect.height - insetY * 2,
    };
  }, []);

  const moveToIndex = useCallback(
    (index, { animate, immediate } = {}) => {
      const rect = measureIndex(index);
      if (!rect) return;
      baseSizeRef.current = { w: rect.w, h: rect.h };
      const shouldAnimate = animate && !prefersReduced && !immediate;
      if (shouldAnimate) {
        x.set(rect.x);
        y.set(rect.y);
        w.set(rect.w);
        h.set(rect.h);
      } else {
        x.jump(rect.x);
        y.jump(rect.y);
        w.jump(rect.w);
        h.jump(rect.h);
        // Reset velocity-driven stretch so it doesn't "sling" on snap.
        xSpring.jump(rect.x);
        ySpring.jump(rect.y);
        wSpring.jump(rect.w);
        hSpring.jump(rect.h);
      }
    },
    [measureIndex, prefersReduced, x, y, w, h, xSpring, ySpring, wSpring, hSpring],
  );

  // Animate indicator when the active tab changes (after initial mount).
  useEffect(() => {
    if (!indicatorReady) return;
    if (dragRef.current.dragging) return;
    if (activeIndex >= 0) {
      moveToIndex(activeIndex, { animate: !prefersReduced });
    }
  }, [activeIndex, moveToIndex, indicatorReady, prefersReduced]);

  // Initial position: snap instantly (no slide-in from 0,0).
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const idx = MOBILE_TABS.findIndex((t) => t.match(pathname));
      const tab = tabRefs.current[idx];
      const container = containerRef.current;
      if (container && tab) {
        const cRect = container.getBoundingClientRect();
        const tRect = tab.getBoundingClientRect();
        const insetX = 2;
        const insetY = 2;
        const rect = {
          x: tRect.left - cRect.left + insetX,
          y: tRect.top - cRect.top + insetY,
          w: tRect.width - insetX * 2,
          h: tRect.height - insetY * 2,
        };
        x.jump(rect.x);
        y.jump(rect.y);
        w.jump(rect.w);
        h.jump(rect.h);
        xSpring.jump(rect.x);
        ySpring.jump(rect.y);
        wSpring.jump(rect.w);
        hSpring.jump(rect.h);
      }
      setIndicatorReady(true);
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Snap (no animation) on resize/layout changes.
  useEffect(() => {
    const onResize = () => moveToIndex(activeIndex, { immediate: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

    const vv = window.visualViewport;
    if (vv) vv.addEventListener("resize", onResize);

    // Re-measure after fonts load (icon/text metrics can shift).
    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) requestAnimationFrame(() => moveToIndex(activeIndex, { immediate: true }));
    }).catch(() => {});

    return () => {
      cancelled = true;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("orientationchange", onResize);
      if (vv) vv.removeEventListener("resize", onResize);
    };
  }, [moveToIndex, activeIndex]);

  const getNearestIndex = useCallback((clientX) => {
    const container = containerRef.current;
    if (!container) return Math.max(activeIndex, 0);
    const cRect = container.getBoundingClientRect();
    const relX = clientX - cRect.left;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < tabRefs.current.length; i++) {
      const el = tabRefs.current[i] || iconRefs.current[i];
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const center = r.left - cRect.left + r.width / 2;
      const dist = Math.abs(relX - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }, [activeIndex]);

  const clampIndicatorX = useCallback((clientX) => {
    const container = containerRef.current;
    if (!container) return 0;
    const cRect = container.getBoundingClientRect();
    const width = w.get() || 44;
    const minX = 2;
    const maxX = cRect.width - width - 2;
    const raw = clientX - cRect.left - width / 2;
    return Math.max(minX, Math.min(maxX, raw));
  }, [w]);

  const handlePointerDown = useCallback(
    (e) => {
      if (prefersReduced) return;
      if (e.button !== 0) return;
      const container = containerRef.current;
      if (!container) return;

      const idx = getNearestIndex(e.clientX);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        dragging: false,
        didDrag: false,
        lastX: e.clientX,
        lastT: performance.now(),
      };

      // Immediate visual feedback: move indicator toward the pressed tab.
      setPreviewIndex(idx);
      moveToIndex(idx, { animate: true });
    },
    [prefersReduced, getNearestIndex, moveToIndex, setPreviewIndex],
  );

  const handlePointerMove = useCallback(
    (e) => {
      const st = dragRef.current;
      if (st.pointerId !== e.pointerId) return;
      if (prefersReduced) return;

      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;

      if (!st.dragging) {
        if (Math.abs(dx) < DRAG_THRESHOLD_PX) return;
        // If the gesture is mostly vertical, don't hijack it.
        if (Math.abs(dy) > Math.abs(dx) * 1.2) {
          st.pointerId = null;
          setPreviewIndex(null);
          moveToIndex(activeIndex, { animate: true });
          return;
        }
        st.dragging = true;
        st.didDrag = true;
        try {
          containerRef.current?.setPointerCapture(e.pointerId);
        } catch {
          // ignore (e.g. non-capturable pointer)
        }
      }

      // Follow finger (clamped within nav bounds) with a spring for fluid feel.
      const clampedX = clampIndicatorX(e.clientX);
      x.set(clampedX);

      // Keep vertical aligned to the active icon row.
      const rect = measureIndex(activeIndex);
      if (rect) y.set(rect.y);

      const nearest = getNearestIndex(e.clientX);
      setPreviewIndex((prev) => (prev === nearest ? prev : nearest));

      st.lastX = e.clientX;
      st.lastT = performance.now();
    },
    [prefersReduced, clampIndicatorX, getNearestIndex, measureIndex, moveToIndex, setPreviewIndex, activeIndex, x, y],
  );

  const finishDrag = useCallback(
    (e, cancelled) => {
      const st = dragRef.current;
      if (st.pointerId !== e.pointerId) return;

      const wasDrag = st.dragging;
      const startX = st.startX;
      const nearest = wasDrag ? getNearestIndex(e.clientX) : getNearestIndex(startX);

      st.pointerId = null;
      st.dragging = false;

      if (wasDrag) {
        try {
          containerRef.current?.releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }

      if (wasDrag && !cancelled) {
        const target = MOBILE_TABS[nearest];
        if (target && nearest !== activeIndex) {
          // Snap indicator to the chosen tab, then navigate.
          moveToIndex(nearest, { animate: true });
          setPreviewIndex(nearest);
          router.push(target.href);
        } else {
          // Dropped back on the current tab.
          setPreviewIndex(null);
          moveToIndex(activeIndex, { animate: true });
        }
      } else if (cancelled) {
        setPreviewIndex(null);
        moveToIndex(activeIndex, { animate: true });
      } else {
        // Normal tap: keep the preview/indicator on the pressed tab for feedback.
        // The Link click will navigate; pathname change will confirm activeIndex.
        // If it was the already-active tab, clear preview shortly.
        const tapped = getNearestIndex(startX);
        if (tapped === activeIndex) {
          setPreviewIndex(null);
          moveToIndex(activeIndex, { animate: true });
        }
        // otherwise leave previewIndex as-is until pathname changes
      }

      // Reset didDrag after the click event has been processed.
      setTimeout(() => {
        dragRef.current.didDrag = false;
      }, 0);
    },
    [getNearestIndex, moveToIndex, router, setPreviewIndex, activeIndex],
  );

  const handlePointerUp = useCallback((e) => finishDrag(e, false), [finishDrag]);
  const handlePointerCancel = useCallback((e) => finishDrag(e, true), [finishDrag]);

  const handlePointerLeave = useCallback(
    (e) => {
      const st = dragRef.current;
      // If a real drag is active we have pointer capture, so leave won't fire.
      // This handles "pressed but drifted away without crossing drag threshold".
      if (st.pointerId !== e.pointerId || st.dragging) return;
      st.pointerId = null;
      setPreviewIndex(null);
      moveToIndex(activeIndex, { animate: true });
    },
    [moveToIndex, setPreviewIndex, activeIndex],
  );

  const handleClickCapture = useCallback((e) => {
    if (dragRef.current.didDrag) {
      e.preventDefault();
      e.stopPropagation();
      dragRef.current.didDrag = false;
    }
  }, []);

  return (
    <nav className="mobile-tabbar" aria-label="Mobile navigation">
      <div
        ref={containerRef}
        className="mobile-tabbar-inner"
        onPointerDown={prefersReduced ? undefined : handlePointerDown}
        onPointerMove={prefersReduced ? undefined : handlePointerMove}
        onPointerUp={prefersReduced ? undefined : handlePointerUp}
        onPointerCancel={prefersReduced ? undefined : handlePointerCancel}
        onPointerLeave={prefersReduced ? undefined : handlePointerLeave}
        onClickCapture={prefersReduced ? undefined : handleClickCapture}
      >
        {/* Single liquid-glass indicator behind the tabs */}
        <motion.div
          className="mobile-tab-indicator"
          aria-hidden="true"
          style={{
            x: xSpring,
            y: ySpring,
            width: wSpring,
            height: hSpring,
            scaleX,
            scaleY,
            opacity: indicatorReady && displayIndex >= 0 ? 1 : 0,
          }}
        />

        {MOBILE_TABS.map((item, index) => {
          const Icon = item.icon;
          const isActive = index === displayIndex;
          return (
            <Link
              key={item.href}
              href={item.href}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              className={`mobile-tab${isActive ? " active" : ""}`}
              aria-current={index === activeIndex ? "page" : undefined}
              draggable={false}
              onDragStart={(e) => e.preventDefault()}
            >
              <span
                className="mobile-tab-icon"
                ref={(el) => {
                  iconRefs.current[index] = el;
                }}
              >
                <Icon size={20} strokeWidth={2.1} />
              </span>
              <span className="mobile-tab-label">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default function Header() {
  const pathname = usePathname();
  const [showSearch, setShowSearch] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const mobileSearchTriggerRef = useRef(null);
  const mobileMenuTriggerRef = useRef(null);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setScrolled(window.scrollY > 12);
          ticking = false;
        });
        ticking = true;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setShowMobileSearch(false);
    setShowMobileMenu(false);
  }

  useEffect(() => {
    document.body.classList.remove("menu-open");
  }, [pathname]);

  // Escape closes whichever overlay is open and returns focus to its trigger.
  useEffect(() => {
    if (!showMobileSearch && !showMobileMenu) return;

    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (showMobileSearch) {
        setShowMobileSearch(false);
        document.body.classList.remove("menu-open");
        mobileSearchTriggerRef.current?.focus();
      } else if (showMobileMenu) {
        setShowMobileMenu(false);
        document.body.classList.remove("menu-open");
        mobileMenuTriggerRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showMobileSearch, showMobileMenu]);



  const navLinks = [
    { href: "/", label: "Home", icon: Home },
    { href: "/movies", label: "Movies", icon: Film },
    { href: "/tv", label: "TV Shows", icon: Tv },
    { href: "/watchlist", label: "Watchlist", icon: Bookmark },
  ];

  const isActive = (href) => {
    if (href === "/") return pathname === "/";
    if (href === "/movies")
      return pathname === "/movies" || pathname.startsWith("/movie/");
    if (href === "/tv") return pathname === "/tv" || pathname.startsWith("/tv/");
    if (href === "/watchlist") return pathname === "/watchlist";
    return pathname === href;
  };

  return (
    <>
      <div
        className="header-floating-wrap"
        style={{
          position: "fixed",
          top: 16,
          left: 0,
          right: 0,
          zIndex: 1000,
          display: "flex",
          justifyContent: "center",
          padding: "0 24px",
          pointerEvents: "none",
        }}
      >
        <motion.header
          initial={{ y: -80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          style={{
            background: scrolled
              ? "rgba(11, 18, 32, 0.72)"
              : "rgba(255, 255, 255, 0.05)",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            boxShadow: scrolled
              ? "0 12px 40px rgba(0, 0, 0, 0.45)"
              : "0 8px 24px rgba(0, 0, 0, 0.25)",
            width: "100%",
            maxWidth: 1200,
            zIndex: 1000,
            borderRadius: "var(--radius-full)",
            backdropFilter: "blur(20px) saturate(1.4)",
            WebkitBackdropFilter: "blur(20px) saturate(1.4)",
            transition: "background 200ms ease, box-shadow 200ms ease, border-color 200ms ease",
            pointerEvents: "auto",
          }}
        >
        <div
          className="header-inner"
        >
          <Link href="/" className="header-logo">
            <div className="header-logo-icon">
              <Film size={18} fill="white" color="white" strokeWidth={0} />
            </div>
            <span>Flixet</span>
          </Link>

          {!isMobile && (
            <>
              <PillNav
                className="header-pill-nav"
                ariaLabel="Primary"
                activeIndex={navLinks.findIndex((l) => isActive(l.href))}
                items={navLinks.map((l) => ({ label: l.label, href: l.href }))}
              />

              <div className="header-random">
                <RandomPicker variant="header" />
              </div>

              <div className="header-search">
                <SearchBar />
              </div>
            </>
          )}

          {isMobile && (
            <div className="mobile-actions">
              <button
                onClick={() => {
                  setShowMobileSearch(true);
                  document.body.classList.add("menu-open");
                }}
                aria-label="Search"
                className="mobile-search-btn"
                ref={mobileSearchTriggerRef}
              >
                <SearchIcon size={18} />
              </button>
              <button
                onClick={() => {
                  setShowMobileMenu(true);
                  document.body.classList.add("menu-open");
                }}
                aria-label="Open menu"
                className="mobile-menu-btn"
                ref={mobileMenuTriggerRef}
              >
                <Menu size={20} strokeWidth={2} />
              </button>
            </div>
          )}
        </div>
      </motion.header>
      </div>

      <style jsx global>{`
        .header-inner {
          max-width: 1200px;
          margin: 0 auto;
          padding: 0 var(--container-padding);
          height: var(--header-height);
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
        }
        .header-logo {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          flex-shrink: 0;
        }
        .header-logo-icon {
          width: 34px;
          height: 34px;
          border-radius: var(--radius-lg);
          background: rgba(255, 255, 255, 0.08);
          border: 1px solid rgba(255, 255, 255, 0.12);
          display: flex;
          align-items: center;
          justify-content: center;
          backdrop-filter: blur(12px);
        }
        .header-logo span {
          font-size: var(--text-xl);
          font-weight: var(--font-extrabold);
          letter-spacing: -0.03em;
          color: var(--text-primary);
        }
        .header-pill-nav .pill-nav-track {
          background: transparent;
          border-color: transparent;
          box-shadow: none;
          backdrop-filter: none;
          -webkit-backdrop-filter: none;
          padding: 0;
        }
        .header-pill-nav .pill-nav-glide { top: 0; bottom: 0; }
        .header-pill-nav .pill-nav-item {
          height: 38px;
          padding: 0 16px;
          font-size: 14px;
        }
        .header-search {
          position: relative;
          width: 260px;
          flex-shrink: 0;
        }
        .header-random {
          flex-shrink: 0;
        }
        @media (max-width: 1200px) {
          .header-random {
            display: none;
          }
        }
        .mobile-menu-btn {
          display: flex;
          width: 40px;
          height: 40px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          cursor: pointer;
          flex-shrink: 0;
        }
        .mobile-actions {
          display: flex;
          gap: 8px;
          align-items: center;
        }
        .mobile-search-btn {
          display: flex;
          width: 40px;
          height: 40px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          cursor: pointer;
          flex-shrink: 0;
        }
        @media (max-width: 1024px) {
          .header-search {
            width: 200px;
          }
        }
        @media (max-width: 768px) {
          .header-floating-wrap {
            display: none !important;
          }
          .header-pill-nav,
          .header-search {
            display: none;
          }
          .header-logo span {
            font-size: var(--text-lg);
          }
          .header-logo-icon {
            width: 30px;
            height: 30px;
          }
          .header-logo-icon svg {
            width: 16px;
            height: 16px;
          }
        }

        .mobile-tabbar {
          position: fixed;
          left: 12px;
          right: 12px;
          bottom: calc(12px + env(safe-area-inset-bottom, 0px));
          z-index: 1200;
          padding: 6px;
          border-radius: 28px;
          background: rgba(20, 20, 20, 0.72);
          border: 1px solid rgba(255,255,255,0.1);
          box-shadow: 0 20px 40px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08);
          backdrop-filter: blur(24px) saturate(1.4);
          -webkit-backdrop-filter: blur(24px) saturate(1.4);
        }
        .mobile-tabbar-inner {
          position: relative;
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 4px;
          align-items: center;
          touch-action: none;
          user-select: none;
          -webkit-user-select: none;
          -webkit-touch-callout: none;
        }
        .mobile-tab-indicator {
          position: absolute;
          top: 0;
          left: 0;
          border-radius: 22px;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.18) 0%, rgba(255, 255, 255, 0.08) 100%);
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow:
            0 8px 18px rgba(0, 0, 0, 0.22),
            0 1px 2px rgba(0, 0, 0, 0.16),
            inset 0 1px 0 rgba(255, 255, 255, 0.38),
            inset 0 -8px 14px rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(14px) saturate(1.35);
          -webkit-backdrop-filter: blur(14px) saturate(1.35);
          pointer-events: none;
          z-index: 0;
          will-change: transform, width, height;
          transform-origin: center center;
        }
        .mobile-tab {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          min-height: 56px;
          padding: 8px 4px;
          border-radius: 20px;
          color: rgba(255,255,255,0.58);
          text-decoration: none;
          transition: color .18s ease;
          -webkit-tap-highlight-color: transparent;
        }
        .mobile-tab.active { color: #fff; }
        .mobile-tab-icon {
          position: relative;
          width: 44px;
          height: 32px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 999px;
        }
        .mobile-tab-label {
          font-size: 10px;
          font-weight: 600;
          line-height: 1;
          letter-spacing: -0.01em;
          white-space: nowrap;
        }
        @media (prefers-reduced-motion: reduce) {
          .mobile-tab-indicator {
            transition: none !important;
          }
        }
        @media (min-width: 769px) {
          .mobile-tabbar { display: none !important; }
        }
      `}</style>

      {/* Mobile search overlay */}
      <AnimatePresence>
        {showMobileSearch && isMobile && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            role="dialog"
            aria-modal="true"
            aria-label="Search"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(0, 0, 0, 0.97)",
              zIndex: 99999,
              backdropFilter: "blur(16px)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: 16,
                background: "var(--bg)",
                borderBottom: "1px solid var(--border)",
                boxShadow: "var(--shadow-lg)",
              }}
            >
              <button
                onClick={() => {
                  setShowMobileSearch(false);
                  document.body.classList.remove("menu-open");
                }}
                aria-label="Close search"
                style={{
                  width: 40,
                  height: 40,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.15)",
                  borderRadius: "50%",
                  color: "var(--accent)",
                  cursor: "pointer",
                  flexShrink: 0,
                }}
              >
                <ArrowLeft size={20} />
              </button>
              <div style={{ flex: 1 }}>
                <SearchBar autoFocus />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile bottom sheet menu */}
      <AnimatePresence>
        {showMobileMenu && isMobile && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowMobileMenu(false);
                document.body.classList.remove("menu-open");
              }}
              style={{
                position: "fixed",
                inset: 0,
                background: "rgba(0,0,0,0.7)",
                zIndex: 99998,
                backdropFilter: "blur(4px)",
              }}
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              style={{
                position: "fixed",
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 99999,
                background: "rgba(12, 14, 20, 0.6)",
                backdropFilter: "blur(24px) saturate(1.6)",
                WebkitBackdropFilter: "blur(24px) saturate(1.6)",
                borderTopLeftRadius: "var(--radius-2xl)",
                borderTopRightRadius: "var(--radius-2xl)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.06), 0 -8px 48px rgba(0, 0, 0, 0.8)",
                maxHeight: "82vh",
                overflowY: "auto",
                paddingBottom: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: "10px 0 4px",
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 5,
                    borderRadius: 3,
                    background: "rgba(255,255,255,0.2)",
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 20px 12px",
                }}
              >
                <span
                  style={{
                    fontSize: "var(--text-lg)",
                    fontWeight: "var(--font-extrabold)",
                  }}
                >
                  Explore
                </span>
                <button
                  onClick={() => {
                    setShowMobileMenu(false);
                    document.body.classList.remove("menu-open");
                  }}
                  aria-label="Close menu"
                  style={{
                    width: 38,
                    height: 38,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "50%",
                    color: "var(--accent)",
                    cursor: "pointer",
                  }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ padding: "0 20px" }}>
                {/* Main quick-access grid — big thumb-friendly tiles */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  {[
                    { href: "/", label: "Home", icon: Home },
                    { href: "/movies", label: "Movies", icon: Film },
                    { href: "/tv", label: "TV", icon: Tv },
                    { href: "/watchlist", label: "Watchlist", icon: Bookmark },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        setShowMobileMenu(false);
                        document.body.classList.remove("menu-open");
                      }}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        padding: "14px 4px",
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-xl)",
                        color: item.href === "/" ? "var(--accent)" : "var(--text-secondary)",
                        textDecoration: "none",
                        fontSize: "var(--text-xs)",
                        fontWeight: "var(--font-semibold)",
                      }}
                    >
                      <item.icon size={22} strokeWidth={2} />
                      {item.label}
                    </Link>
                  ))}
                </div>

                {/* Watchlist, Search, Random */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, 1fr)",
                    gap: 10,
                    marginBottom: 20,
                  }}
                >
                  <Link
                    href="/watchlist"
                    onClick={() => {
                      setShowMobileMenu(false);
                      document.body.classList.remove("menu-open");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "14px 12px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-xl)",
                      color: "var(--text-secondary)",
                      textDecoration: "none",
                      fontSize: "var(--text-sm)",
                      fontWeight: "var(--font-semibold)",
                    }}
                  >
                    <Bookmark size={18} /> Watchlist
                  </Link>
                  <button
                    onClick={() => {
                      setShowMobileMenu(false);
                      setShowMobileSearch(true);
                      document.body.classList.add("menu-open");
                    }}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      padding: "14px 12px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid var(--border)",
                      borderRadius: "var(--radius-xl)",
                      color: "var(--text-secondary)",
                      fontSize: "var(--text-sm)",
                      fontWeight: "var(--font-semibold)",
                      cursor: "pointer",
                    }}
                  >
                    <SearchIcon size={18} /> Search
                  </button>
                </div>

                <RandomPicker variant="mobile" />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {isMobile && <MobileTabBar pathname={pathname} />}
    </>
  );
}
