"use client";

import { useEffect, useState } from 'react';

export default function GoogleSignIn() {
  const [ready, setReady] = useState<boolean | null>(null);
  const [href, setHref] = useState('/api/auth/google/start');
  useEffect(() => {
    const plan = new URLSearchParams(location.search).get('plan');
    if (plan === 'series' || plan === 'series-year') setHref(`/api/auth/google/start?plan=${plan}`);
    fetch('/api/auth/config', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(config => setReady(config?.sign_in_ready === true))
      .catch(() => setReady(false));
  }, []);
  if (ready === true) return <a className="button primary" href={href} data-shipsite-google-login>Sign in with Google</a>;
  return <p role="status">{ready === null ? 'Checking sign-in availability…' : 'Google sign-in is not connected yet.'}</p>;
}
