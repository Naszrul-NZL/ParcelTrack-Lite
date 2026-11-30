'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ROLE_LANDING } from '@/features/auth/landing';
import { useSession } from '@/features/auth/session-provider';

export function AppNavigation() {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();
  const [failed, setFailed] = useState(false);
  const principal = session.status === 'authenticated' ? session.principal : null;
  // An account that must change its password sees no workspace links: every private route leads to the password screen.
  const links = [['/', 'Home'], ['/track', 'Track a parcel'], ...(principal
    ? principal.mustChangePassword ? [['/account/password', 'Change password']]
      : [[ROLE_LANDING[principal.role], 'Your workspace'], ...(principal.role === 'ADMIN' ? [['/admin/users', 'Accounts']] : []), ['/account/password', 'Password']]
    : [['/login', 'Sign in'], ['/register', 'Create account']])];

  async function signOut() {
    setFailed(false);
    if (await session.signOut()) router.replace('/login');
    else setFailed(true);
  }

  // Pages inside a workspace (a form, another Admin list) mark the first link from the same section.
  const section = (href: string) => href.split('/').slice(0, 2).join('/') + '/';
  const current = links.find(([href]) => href === pathname)?.[0]
    ?? links.find(([href]) => href !== '/' && pathname.startsWith(section(href)))?.[0];

  return <nav aria-label="Main navigation">
    {links.map(([href, label]) =>
      <Link key={href} href={href} aria-current={href === current ? (href === pathname ? 'page' : 'true') : undefined}>{label}</Link>,
    )}
    {principal && <button type="button" className="nav-action" onClick={signOut}>Sign out</button>}
    {failed && <span className="nav-note" role="alert">Couldn’t sign out. Try again.</span>}
  </nav>;
}
