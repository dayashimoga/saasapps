const fs = require('fs');
const path = require('path');

const PRODUCTS = [
  { id: 'memory', title: 'Memory Layer', desc: 'AI Memory Layer for Humanity' },
  { id: 'employees', title: 'Digital Employees', desc: 'Autonomous Digital Employees' },
  { id: 'reality', title: 'Reality Search', desc: 'Reality Search Engine' },
  { id: 'enterprise-search', title: 'Enterprise Search', desc: 'Enterprise Search Across Everything' },
  { id: 'vault', title: 'Data Vault', desc: 'Personal Data Vault' },
  { id: 'contract', title: 'Contract OS', desc: 'AI Contract Operating System' },
  { id: 'feedback', title: 'Feedback Intel', desc: 'Customer Feedback Intelligence Platform' },
  { id: 'knowledge-graph', title: 'Knowledge Graph', desc: 'Company Knowledge Graph' },
  { id: 'shopping', title: 'Smart Shopping', desc: 'Universal Smart Shopping Assistant' },
  { id: 'investment', title: 'Investment Co-Pilot', desc: 'AI Investment Co-Pilot' },
  { id: 'creators', title: 'Creator Payments', desc: 'Creator Micro-Payment Platform' },
  { id: 'learning', title: 'Gamified Learning', desc: 'Gamified Learning Companion' },
  { id: 'sustainability', title: 'Sustainability Tracker', desc: 'Sustainability Tracker' }
];

const ROOT = path.join(__dirname, '..');

PRODUCTS.forEach(p => {
  const dirName = `web-${p.id}`;
  const appPath = path.join(ROOT, 'apps', dirName);
  
  // Create folders
  fs.mkdirSync(path.join(appPath, 'app'), { recursive: true });

  // 1. package.json
  const pkg = {
    name: `@monorepo/web-${p.id}`,
    version: '1.0.0',
    private: true,
    scripts: {
      "dev": "next dev -p " + (3000 + PRODUCTS.indexOf(p)),
      "build": "next build",
      "start": "next start"
    },
    dependencies: {
      "next": "^14.2.4",
      "react": "^18.3.1",
      "react-dom": "^18.3.1",
      "@monorepo/core": "*"
    }
  };
  fs.writeFileSync(path.join(appPath, 'package.json'), JSON.stringify(pkg, null, 2));

  // 2. tsconfig.json
  const tsconfig = {
    extends: "../../tsconfig.json",
    compilerOptions: {
      jsx: "preserve",
      lib: ["dom", "dom.iterable", "esnext"],
      plugins: [{ name: "next" }]
    },
    include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"]
  };
  fs.writeFileSync(path.join(appPath, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2));

  // 3. app/layout.tsx
  const layout = `import React from 'react';
import './globals.css';

export const metadata = {
  title: '${p.title} - Enterprise Portal',
  description: '${p.desc}',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
`;
  fs.writeFileSync(path.join(appPath, 'app', 'layout.tsx'), layout);

  // 4. app/globals.css
  const globalsCss = `@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  font-family: 'Plus Jakarta Sans', sans-serif;
}
`;
  fs.writeFileSync(path.join(appPath, 'app', 'globals.css'), globalsCss);

  // 5. app/page.tsx
  const page = `'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="${p.id}" 
      title="${p.title}" 
      description="${p.desc}" 
    />
  );
}
`;
  fs.writeFileSync(path.join(appPath, 'app', 'page.tsx'), page);

  // 6. next.config.mjs
  const nextConfig = `/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@monorepo/core', '@monorepo/ui', '@monorepo/design-system', '@monorepo/authentication', '@monorepo/api-sdk', '@monorepo/ai']
};
export default nextConfig;
`;
  fs.writeFileSync(path.join(appPath, 'next.config.mjs'), nextConfig);

  // 7. postcss.config.js
  const postcssConfig = `module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;
  fs.writeFileSync(path.join(appPath, 'postcss.config.js'), postcssConfig);

  // 8. tailwind.config.ts
  const tailwindConfig = `import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/ui/src/**/*.{js,ts,jsx,tsx,mdx}",
    "../../packages/core/src/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  safelist: [
    { pattern: /bg-(violet|indigo|sky|blue|emerald|amber|orange|fuchsia|rose|green)-600/ },
    { pattern: /bg-(indigo|purple|emerald|slate|teal|stone|rose|fuchsia|pink|cyan|yellow)-500/ },
    { pattern: /bg-(fuchsia|pink|cyan|indigo|green|yellow|amber|purple)-500/ },
    { pattern: /text-(violet|indigo|sky|blue|emerald|amber|orange|fuchsia|rose|green)-600/ },
    { pattern: /shadow-(violet|indigo|sky|blue|emerald|amber|orange|fuchsia|rose|green)-600/ }
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
`;
  fs.writeFileSync(path.join(appPath, 'tailwind.config.ts'), tailwindConfig);

  console.log(\`Successfully created app structure for: \${dirName}\`);
});
