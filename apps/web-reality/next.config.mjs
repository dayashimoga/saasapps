/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@monorepo/core', '@monorepo/ui', '@monorepo/design-system', '@monorepo/authentication', '@monorepo/api-sdk', '@monorepo/ai']
};
export default nextConfig;
