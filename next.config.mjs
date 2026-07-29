/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export only for gh-pages deploys (STATIC_EXPORT=true).
  // Vercel / local dev: API routes are active (Claude, Slack).
  ...(process.env.STATIC_EXPORT === 'true'
    ? { output: 'export', trailingSlash: true }
    : {
        // Allow this app to be embedded in an iframe on the Notion UXR Roadmap page
        // (Notion's /embed block). `headers()` isn't supported with `output: 'export'`,
        // so this only applies to the Vercel deployment, which is what gets embedded.
        async headers() {
          return [
            {
              source: '/:path*',
              headers: [
                {
                  key: 'Content-Security-Policy',
                  value:
                    "frame-ancestors 'self' https://www.notion.so https://notion.so https://app.notion.com https://*.notion.site https://notion.site",
                },
              ],
            },
          ]
        },
      }),
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || '',
}

export default nextConfig
