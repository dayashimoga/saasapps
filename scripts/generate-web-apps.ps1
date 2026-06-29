$products = @(
  [PSCustomObject]@{ id = 'memory'; title = 'Memory Layer'; desc = 'AI Memory Layer for Humanity' },
  [PSCustomObject]@{ id = 'employees'; title = 'Digital Employees'; desc = 'Autonomous Digital Employees' },
  [PSCustomObject]@{ id = 'reality'; title = 'Reality Search'; desc = 'Reality Search Engine' },
  [PSCustomObject]@{ id = 'enterprise-search'; title = 'Enterprise Search'; desc = 'Enterprise Search Across Everything' },
  [PSCustomObject]@{ id = 'vault'; title = 'Data Vault'; desc = 'Personal Data Vault' },
  [PSCustomObject]@{ id = 'contract'; title = 'Contract OS'; desc = 'AI Contract Operating System' },
  [PSCustomObject]@{ id = 'feedback'; title = 'Feedback Intel'; desc = 'Customer Feedback Intelligence Platform' },
  [PSCustomObject]@{ id = 'knowledge-graph'; title = 'Knowledge Graph'; desc = 'Company Knowledge Graph' },
  [PSCustomObject]@{ id = 'shopping'; title = 'Smart Shopping'; desc = 'Universal Smart Shopping Assistant' },
  [PSCustomObject]@{ id = 'investment'; title = 'Investment Co-Pilot'; desc = 'AI Investment Co-Pilot' },
  [PSCustomObject]@{ id = 'creators'; title = 'Creator Payments'; desc = 'Creator Micro-Payment Platform' },
  [PSCustomObject]@{ id = 'learning'; title = 'Gamified Learning'; desc = 'Gamified Learning Companion' },
  [PSCustomObject]@{ id = 'sustainability'; title = 'Sustainability Tracker'; desc = 'Sustainability Tracker' }
)

$ROOT = Resolve-Path "."
$index = 0

foreach ($p in $products) {
  $dirName = "web-$($p.id)"
  $appPath = Join-Path $ROOT "apps\$dirName"
  $appSub = Join-Path $appPath "app"
  
  # Create folders
  if (-not (Test-Path $appSub)) {
    New-Item -ItemType Directory -Force -Path $appSub | Out-Null
  }

  # 1. package.json
  $port = 3000 + $index
  $pkg = @"
{
  "name": "@monorepo/web-$($p.id)",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev -p $port",
    "build": "next build",
    "start": "next start"
  },
  "dependencies": {
    "next": "^14.2.4",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "@monorepo/core": "*"
  }
}
"@
  Set-Content -Path (Join-Path $appPath "package.json") -Value $pkg -Encoding UTF8

  # 2. tsconfig.json
  $tsconfig = @"
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "jsx": "preserve",
    "lib": ["dom", "dom.iterable", "esnext"],
    "plugins": [{ "name": "next" }]
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"]
}
"@
  Set-Content -Path (Join-Path $appPath "tsconfig.json") -Value $tsconfig -Encoding UTF8

  # 3. app/layout.tsx
  $layout = @"
import React from 'react';
import './globals.css';

export const metadata = {
  title: '$($p.title) - Enterprise Portal',
  description: '$($p.desc)',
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
"@
  Set-Content -Path (Join-Path $appSub "layout.tsx") -Value $layout -Encoding UTF8

  # 4. app/globals.css
  $globalsCss = @"
@tailwind base;
@tailwind components;
@tailwind utilities;

* {
  font-family: 'Plus Jakarta Sans', sans-serif;
}
"@
  Set-Content -Path (Join-Path $appSub "globals.css") -Value $globalsCss -Encoding UTF8

  # 5. app/page.tsx
  $page = @"
'use client';
import React from 'react';
import { ProductEngine } from '@monorepo/core';

export default function Page() {
  return (
    <ProductEngine 
      productId="$($p.id)" 
      title="$($p.title)" 
      description="$($p.desc)" 
    />
  );
}
"@
  Set-Content -Path (Join-Path $appSub "page.tsx") -Value $page -Encoding UTF8

  # 6. next.config.mjs
  $nextConfig = @"
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@monorepo/core', '@monorepo/ui', '@monorepo/design-system', '@monorepo/authentication', '@monorepo/api-sdk', '@monorepo/ai']
};
export default nextConfig;
"@
  Set-Content -Path (Join-Path $appPath "next.config.mjs") -Value $nextConfig -Encoding UTF8

  # 7. postcss.config.js
  $postcssConfig = @"
module.exports = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
"@
  Set-Content -Path (Join-Path $appPath "postcss.config.js") -Value $postcssConfig -Encoding UTF8

  # 8. tailwind.config.ts
  $tailwindConfig = @"
import type { Config } from 'tailwindcss';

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
"@
  Set-Content -Path (Join-Path $appPath "tailwind.config.ts") -Value $tailwindConfig -Encoding UTF8

  Write-Host "Successfully created app structure for: $dirName"
  $index++
}
