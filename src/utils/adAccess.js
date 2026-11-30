export function hasActiveCourseSubscription(profile) {
  if (!profile) return false;
  if (profile.role === 'admin' || profile.role === 'collaborator') {
    return true;
  }
  if (!profile.is_vip) {
    return false;
  }
  if (!profile.vip_expired_at) {
    return true;
  }
  const expiresAt = Date.parse(profile.vip_expired_at);
  return Number.isNaN(expiresAt) || expiresAt > Date.now();
}

export function shouldShowAdsForUser({ authLoading, profile }) {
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
