/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@monorepo/core', '@monorepo/ui', '@monorepo/design-system', '@monorepo/authentication', '@monorepo/api-sdk', '@monorepo/ai'],
  env: {
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8787'
  }
};
export default nextConfig;
