import { useCallback, useEffect, useRef, useState } from 'react';

export function useExpandedView(allowed: boolean, modalOpen: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const nativeSession = useRef(false);
  const wantsExpanded = useRef(false);
  const scrollPosition = useRef({ x: 0, y: 0 });
  const [expanded, setExpanded] = useState(false);
  const [switching, setSwitching] = useState(false);

  const close = useCallback(async () => {
    wantsExpanded.current = false;
    if (document.fullscreenElement === rootRef.current) {
      try { await document.exitFullscreen(); } catch { /* The in-window view still closes. */ }
    }
    setExpanded(false);
  }, []);

  const toggle = useCallback(async () => {
    if (switching) return;
    if (expanded) { await close(); return; }
    scrollPosition.current = { x: window.scrollX, y: window.scrollY };
    wantsExpanded.current = true;
    setExpanded(true);
    setSwitching(true);
    try {
      if (document.fullscreenEnabled && rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      }
    } catch {
      // Embedded browsers may deny fullscreen. The viewport layout works without it.
    } finally {
      setSwitching(false);
    }
  }, [expanded, switching, close]);

  useEffect(() => {
    const onChange = () => {
      if (document.fullscreenElement === rootRef.current) {
        nativeSession.current = true;
        if (allowed && wantsExpanded.current) setExpanded(true);
        else void close();
      } else if (nativeSession.current) {
        nativeSession.current = false;
        wantsExpanded.current = false;
        setExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [allowed, close]);

  useEffect(() => {
    if (!allowed) void close();
  }, [allowed, close]);

  useEffect(() => {
    if (!expanded) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
      window.scrollTo(scrollPosition.current.x, scrollPosition.current.y);
      buttonRef.current?.focus({ preventScroll: true });
    };
  }, [expanded]);

  useEffect(() => {
    if (!expanded || modalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        void close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded, modalOpen, close]);

  useEffect(() => {
    const root = rootRef.current;
    return () => {
      if (root && document.fullscreenElement === root) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  return { rootRef, buttonRef, expanded, switching, toggle };
}
