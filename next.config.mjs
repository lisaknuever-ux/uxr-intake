/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export only for gh-pages deploys (STATIC_EXPORT=true).
  // Vercel / local dev: API routes are active (Claude, Slack).
  ...(process.env.STATIC_EXPORT === 'true'
    ? { output: 'export', trailingSlash: true }
    : {}),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
}

export default nextConfig
