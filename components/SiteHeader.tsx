import Link from 'next/link';

interface SiteHeaderProps {
  logoText: string;
}

export default function SiteHeader({ logoText }: SiteHeaderProps) {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6">
        <Link
          href="/"
          className="shrink-0 whitespace-nowrap text-lg font-bold tracking-tight text-neutral-950 transition-opacity hover:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950"
        >
          {logoText}
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 text-sm font-medium text-neutral-600"
        >
          <Link
            href="/"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950"
          >
            Home
          </Link>
          <Link
            href="/about"
            className="shrink-0 whitespace-nowrap py-1 transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-950"
          >
            About
          </Link>
        </nav>

        <div className="shrink-0">
          <Link
            href="/contact"
            className="inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-md border border-neutral-900 px-4 py-2 text-xs font-semibold text-neutral-950 transition-colors hover:bg-neutral-950 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          >
            Contact
          </Link>
        </div>
      </div>
    </header>
  );
}
