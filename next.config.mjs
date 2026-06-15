/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Runs as a standard long-lived Node server on Railway via `next start`
  // (not serverless). Webhook route handlers read the raw body on the Node
  // runtime for signature verification.
  poweredByHeader: false,
};

export default nextConfig;
