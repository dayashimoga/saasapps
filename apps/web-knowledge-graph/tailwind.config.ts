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
