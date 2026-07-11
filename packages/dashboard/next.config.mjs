/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@agent-status/core', '@agent-status/api'],
};

export default nextConfig;
