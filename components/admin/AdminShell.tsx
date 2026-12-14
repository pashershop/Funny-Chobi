'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ExternalLink,
  FilePlus2,
  Images,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAdmin } from './AdminContext';

function AdminSetupForm() {
  const { requiresSetupSecret, setSessionFromAuthResponse, refreshSession } = useAdmin();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [setupSecret, setSetupSecret] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, setupSecret }),
      });
      const data = (await res.json()) as {
        error?: string;
        admin?: { id: number; email: string; name: string; role: string; created_at: string };
        csrfToken?: string;
      };
      if (!res.ok || !data.admin || !data.csrfToken) {
        setError(data.error || 'Could not create admin account.');
        return;
      }
      setSessionFromAuthResponse({ admin: data.admin, csrfToken: data.csrfToken });
      await refreshSession();
    } catch {
      setError('Network error while initializing admin account.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2.5 text-neutral-950">
          <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
          <span className="text-sm font-semibold tracking-tight">Funny Chobi Admin</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-neutral-950">
          Initialize Owner Account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          {requiresSetupSecret
            ? 'Enter your ADMIN_SETUP_SECRET and create the single owner account. Once claimed, registration locks permanently.'
            : 'No owner account exists yet. Claim the single administrator account below—once created, public registration closes permanently.'}
        </p>

        {!requiresSetupSecret && (
          <div className="mt-4 border border-neutral-200 bg-neutral-50 p-3 text-xs leading-relaxed text-neutral-600">
            Preview note: <code className="font-mono text-neutral-900">ADMIN_SETUP_SECRET</code> is
            not set yet. Configure it in Cloudflare environment secrets before deploying to
            production.
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {requiresSetupSecret && (
            <div>
              <label
                htmlFor="setup-secret"
                className="block text-xs font-semibold text-neutral-800"
              >
                Admin Setup Secret
              </label>
              <input
                id="setup-secret"
                type="password"
                required
                value={setupSecret}
                onChange={(e) => setSetupSecret(e.target.value)}
                placeholder="Enter ADMIN_SETUP_SECRET"
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="setup-name" className="block text-xs font-semibold text-neutral-800">
              Owner Name
            </label>
            <input
              id="setup-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Studio Owner"
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="setup-email" className="block text-xs font-semibold text-neutral-800">
              Admin Email
            </label>
            <input
              id="setup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@funnychobi.com"
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="setup-password"
              className="block text-xs font-semibold text-neutral-800"
            >
              Password (minimum 10 characters)
            </label>
            <input
              id="setup-password"
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Choose a strong password"
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-11 w-full items-center justify-center border border-neutral-950 bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Creating Admin Account...' : 'Create Owner Account'}
          </button>
        </form>

        <div className="mt-6 border-t border-neutral-200 pt-4 text-center">
          <Link href="/" className="text-xs font-medium text-neutral-500 hover:text-neutral-950">
            &larr; Return to public gallery
          </Link>
        </div>
      </div>
    </div>
  );
}

function AdminLoginForm() {
  const { setSessionFromAuthResponse, refreshSession } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        admin?: { id: number; email: string; name: string; role: string; created_at: string };
        csrfToken?: string;
      };
      if (!res.ok || !data.admin || !data.csrfToken) {
        setError(data.error || 'Invalid credentials.');
        return;
      }
      setSessionFromAuthResponse({ admin: data.admin, csrfToken: data.csrfToken });
      await refreshSession();
    } catch {
      setError('Network error while signing in.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <div className="w-full max-w-md border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="flex items-center gap-2 text-neutral-950">
          <Lock className="h-4 w-4" strokeWidth={1.75} />
          <span className="text-sm font-semibold tracking-tight">Funny Chobi Admin</span>
        </div>

        <h1 className="mt-4 text-2xl font-bold tracking-tight text-neutral-950">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-neutral-600">
          Private dashboard for publishing and managing drawings.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-neutral-800">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@funnychobi.com"
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold text-neutral-800"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-11 w-full items-center justify-center border border-neutral-950 bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 border-t border-neutral-200 pt-4 text-center">
          <Link href="/" className="text-xs font-medium text-neutral-500 hover:text-neutral-950">
            &larr; Return to public gallery
          </Link>
        </div>
      </div>
    </div>
  );
}

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/posts', label: 'Posts', icon: Images },
  { href: '/admin/posts/new', label: 'Add New Post', icon: FilePlus2 },
  { href: '/admin/settings', label: 'Website Settings', icon: Settings },
];

export default function AdminShell({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { loading, initialized, authenticated, admin, logout } = useAdmin();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-neutral-50 px-4">
        <div className="w-full max-w-md space-y-4 border border-neutral-200 bg-white p-8">
          <div className="h-5 w-32 animate-pulse bg-neutral-200" />
          <div className="h-8 w-48 animate-pulse bg-neutral-100" />
          <div className="h-10 w-full animate-pulse bg-neutral-100" />
          <div className="h-10 w-full animate-pulse bg-neutral-100" />
        </div>
      </div>
    );
  }

  if (!initialized) {
    return <AdminSetupForm />;
  }

  if (!authenticated) {
    return <AdminLoginForm />;
  }

  function isActiveLink(href: string) {
    if (href === '/admin') return pathname === '/admin';
    if (href === '/admin/posts') {
      return pathname === '/admin/posts' || (pathname.startsWith('/admin/posts/') && pathname !== '/admin/posts/new');
    }
    return pathname === href;
  }

  return (
    <div className="flex min-h-screen bg-neutral-50 text-neutral-950">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-neutral-200 bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-6">
          <Link href="/admin" className="text-base font-bold tracking-tight text-neutral-950">
            Funny Chobi
          </Link>
          <span className="text-[11px] font-medium text-neutral-400">Admin</span>
        </div>

        <nav aria-label="Admin navigation" className="flex-1 space-y-1 p-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-11 items-center gap-3 px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-950'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-neutral-200 p-4">
          <Link
            href="/"
            target="_blank"
            className="flex min-h-10 items-center justify-between border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 transition-colors hover:border-neutral-950 hover:text-neutral-950"
          >
            <span>View Public Gallery</span>
            <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>

          <div className="px-1">
            <p className="truncate text-xs font-semibold text-neutral-900">{admin?.name}</p>
            <p className="truncate text-[11px] text-neutral-500">{admin?.email}</p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="flex min-h-10 w-full items-center gap-2 border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:border-neutral-950 hover:text-neutral-950"
          >
            <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Navigation Header */}
        <header className="border-b border-neutral-200 bg-white lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link href="/admin" className="text-base font-bold tracking-tight text-neutral-950">
              Funny Chobi Admin
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="inline-flex h-10 w-10 items-center justify-center border border-neutral-200 text-neutral-950"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.75} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.75} />
              )}
            </button>
          </div>

          {mobileMenuOpen && (
            <nav
              aria-label="Mobile admin navigation"
              className="space-y-1 border-t border-neutral-200 bg-white px-4 py-3"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActiveLink(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex min-h-11 items-center gap-3 px-3.5 py-2 text-sm font-medium ${
                      active
                        ? 'bg-neutral-950 text-white'
                        : 'text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="mt-3 flex items-center justify-between border-t border-neutral-200 pt-3">
                <Link
                  href="/"
                  target="_blank"
                  className="text-xs font-medium text-neutral-700 underline underline-offset-4"
                >
                  View Public Gallery
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="inline-flex min-h-10 items-center gap-1.5 border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-neutral-800"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Sign Out</span>
                </button>
              </div>
            </nav>
          )}
        </header>

        {/* Desktop & Mobile Page Header */}
        <div className="border-b border-neutral-200 bg-white px-4 py-4 sm:px-8 sm:py-5">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4">
            <h1 className="text-xl font-bold tracking-tight text-neutral-950 sm:text-2xl">
              {title}
            </h1>
            {action && <div className="shrink-0">{action}</div>}
          </div>
        </div>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
