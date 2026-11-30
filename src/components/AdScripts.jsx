import React, { useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { shouldShowAdsForUser } from '../utils/adAccess';

const AD_SCRIPT_REGISTRY = {
  abscloud: {
    id: 'dtht-ad-abscloud',
    src: 'https://abscloud.org/1/b6cbfc3e07953b6b93fd20cb984b6c08',
  },
  bauval: {
    id: 'dtht-ad-bauval',
    src: 'https://bauval.org/14/b5200bc06a32ff5ddfe4c2e1a623b90e',
  },
};

export default function AdScripts({
  enabled = true,
  scripts = ['abscloud', 'bauval'],
  variant = 'card',
  containerClassName = 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-8',
}) {
  const { profile, loading: authLoading } = useAuth();
  const containerRef = useRef(null);
  const canShow = Boolean(enabled) && shouldShowAdsForUser({ authLoading, profile });
  const scriptKeyList = scripts.join(',');

  useEffect(() => {
    if (!canShow || typeof window === 'undefined' || typeof document === 'undefined') {
      return undefined;
    }

    const targets = scriptKeyList
      .split(',')
      .map((key) => AD_SCRIPT_REGISTRY[key.trim()])
      .filter(Boolean);

    if (targets.length === 0) return undefined;

    const injectAds = () => {
      const host = containerRef.current;
      if (!host) return;

      for (const item of targets) {
        const alreadyMounted = document.querySelector(
          `script[data-dtht-ad="${item.id}"], script[src="${item.src}"]`,
        );
        if (alreadyMounted) continue;

        const script = document.createElement('script');
        script.src = item.src;
        script.async = true;
        script.setAttribute('data-cfasync', 'false');
        script.setAttribute('data-dtht-ad', item.id);
        host.appendChild(script);
        window.__dthtAdsLoaded = true;
      }
    };

    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(injectAds, { timeout: 1400 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timerId = window.setTimeout(injectAds, 600);
    return () => window.clearTimeout(timerId);
  }, [canShow, scriptKeyList]);

  if (!canShow) {
    return null;
  }

  const paddingClass = variant === 'compact' ? 'px-3.5 py-2.5' : 'px-4 py-3';

  return (
    <aside
      aria-label="Quảng cáo tài trợ duy trì kho học liệu miễn phí"
      className={containerClassName}
    >
      <div className={`paper-card bg-paper/80 ${paddingClass} border-dashed border-border`}>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground mb-1.5">
          <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider">
            <span className="material-symbols-outlined text-sm text-accent" aria-hidden="true">
              campaign
            </span>
            Tài trợ duy trì học liệu miễn phí
          </span>
          <span>Không hiển thị khi đã đăng ký khoá chính</span>
        </div>
        <div ref={containerRef} className="min-h-[12px] overflow-hidden" />
      </div>
    </aside>
  );
}
