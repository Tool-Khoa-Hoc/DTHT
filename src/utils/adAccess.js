export function hasActiveCourseSubscription(profile) {
  if (!profile || !profile.is_vip) {
    return false;
  }
  if (!profile.vip_expired_at) {
    return true;
  }
  const expiresAt = Date.parse(profile.vip_expired_at);
  return Number.isNaN(expiresAt) || expiresAt > Date.now();
}

export function isAdPreviewForced() {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('ads') === 'preview' || params.get('ads') === '1';
}

export function shouldShowAdsForUser({ authLoading, profile }) {
  if (isAdPreviewForced()) return true;
  if (authLoading) return false;
  return !hasActiveCourseSubscription(profile);
}

export function isAdProtectedRoute(pathname = '') {
  return (
    pathname === '/hoc-online' ||
    pathname.startsWith('/hoc-online/') ||
    pathname.startsWith('/courses')
  );
}
