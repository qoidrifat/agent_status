/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@claude-status/core', '@claude-status/api'],
};

export default nextConfig;
