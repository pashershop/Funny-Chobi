import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const backupDir = path.join(root, '.cf-ssr-backup');

const REMOVE_FOR_EXPORT = [
  'app/api',
  'app/sitemap.ts',
  'app/robots.ts',
  'app/post/[slug]',
  'app/admin/posts/[id]',
];

const STATIC_REPLACEMENTS = {
  'app/layout.tsx': `import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
    template: '%s — Funny Chobi',
  },
  description:
    'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
  openGraph: {
    title: 'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
    description:
      'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
    siteName: 'Funny Chobi',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
    description:
      'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-white text-neutral-950 antialiased selection:bg-neutral-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
`,
  'app/page.tsx': `import PublicHomeClient from '@/components/PublicHomeClient';

export default function HomePage() {
  return <PublicHomeClient />;
}
`,
  'app/about/page.tsx': `import type { Metadata } from 'next';
import { PublicAboutClient } from '@/components/PublicStaticPages';

export const metadata: Metadata = {
  title: 'About',
  description:
    'Learn about Funny Chobi — original funny drawings, witty illustrations, and everyday smiles.',
};

export default function AboutPage() {
  return <PublicAboutClient />;
}
`,
  'app/contact/page.tsx': `import type { Metadata } from 'next';
import { PublicContactClient } from '@/components/PublicStaticPages';

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Get in touch with Funny Chobi for illustration inquiries, collaborations, or feedback.',
};

export default function ContactPage() {
  return <PublicContactClient />;
}
`,
  'app/privacy-policy/page.tsx': `import type { Metadata } from 'next';
import { PublicPrivacyClient } from '@/components/PublicStaticPages';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'Privacy Policy for Funny Chobi explaining view counting, cookies, and data practices.',
};

export default function PrivacyPolicyPage() {
  return <PublicPrivacyClient />;
}
`,
  'app/not-found.tsx': `import { PublicNotFoundClient } from '@/components/PublicStaticPages';

export default function NotFoundPage() {
  return <PublicNotFoundClient />;
}
`,
};

function moveAside(relPath) {
  const src = path.join(root, relPath);
  if (!fs.existsSync(src)) return;
  const dest = path.join(backupDir, relPath);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.renameSync(src, dest);
}

function restoreAll() {
  if (!fs.existsSync(backupDir)) return;
  for (const relPath of [...REMOVE_FOR_EXPORT, ...Object.keys(STATIC_REPLACEMENTS)]) {
    const backup = path.join(backupDir, relPath);
    const target = path.join(root, relPath);
    if (fs.existsSync(backup)) {
      fs.rmSync(target, { recursive: true, force: true });
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.renameSync(backup, target);
    }
  }
  fs.rmSync(backupDir, { recursive: true, force: true });
}

try {
  fs.rmSync(backupDir, { recursive: true, force: true });
  fs.rmSync(path.join(root, 'out'), { recursive: true, force: true });
  fs.rmSync(path.join(root, '.next'), { recursive: true, force: true });

  for (const relPath of REMOVE_FOR_EXPORT) {
    moveAside(relPath);
  }

  for (const [relPath, content] of Object.entries(STATIC_REPLACEMENTS)) {
    moveAside(relPath);
    fs.writeFileSync(path.join(root, relPath), content, 'utf8');
  }

  execSync('npx next build', {
    stdio: 'inherit',
    env: {
      ...process.env,
      NODE_ENV: 'production',
      CLOUDFLARE_STATIC_EXPORT: '1',
    },
  });
} finally {
  restoreAll();
}
