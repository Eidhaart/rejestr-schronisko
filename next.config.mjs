/** @type {import('next').NextConfig} */
const nextConfig = {
  // Photos are served via <img> with public Supabase Storage URLs,
  // so no next/image remote config is required.

  // /demo = the click-around version with sample data (public/demo.html, built by `npm run demo`)
  async rewrites() {
    return [{ source: "/demo", destination: "/demo.html" }];
  },
};

export default nextConfig;
