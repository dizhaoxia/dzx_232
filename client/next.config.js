/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:3202/api/:path*',
      },
      {
        source: '/socket.io/:path*',
        destination: 'http://localhost:3202/socket.io/:path*',
      },
    ];
  },
};
module.exports = nextConfig;
