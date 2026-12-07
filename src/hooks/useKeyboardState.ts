import { useEffect, useState } from 'react';

export function isIosNonStandalone(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return isIos && !isStandalone;
}

export function useKeyboardState() {
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isViewportShrunk, setIsViewportShrunk] = useState(false);
  const [isScrolledPastHero, setIsScrolledPastHero] = useState(false);

  useEffect(() => {
    const isEditable = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA';
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isEditable(e.target)) {
        setIsInputFocused(true);
      }
    };

    const handleFocusOut = () => {
      // Delay slightly so moving focus between two inputs doesn't flicker
      window.setTimeout(() => {
        setIsInputFocused(isEditable(document.activeElement));
      }, 80);
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const baselineHeight = Math.max(window.innerHeight, vv.height);
    const handleResize = () => {
      const delta = baselineHeight - vv.height;
      setIsViewportShrunk(delta > 120);
    };

    vv.addEventListener('resize', handleResize);
    return () => vv.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolledPastHero(window.scrollY > 135);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isKeyboardOpen = isInputFocused || isViewportShrunk;
  const showCompactMiniBar = isKeyboardOpen || isScrolledPastHero;

  return {
    isKeyboardOpen,
    showCompactMiniBar,
    isScrolledPastHero,
  };
}
