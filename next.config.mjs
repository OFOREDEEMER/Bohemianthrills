/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ["better-sqlite3"],
  },
  async redirects() {
    return [
      { source: "/centra", destination: "/vault", permanent: true },
      { source: "/relics", destination: "/", permanent: false },
      { source: "/relics/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
