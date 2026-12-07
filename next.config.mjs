/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      // Friendly root GraphQL endpoint (the mock dispatcher lives at /api/graphql).
      { source: "/graphql", destination: "/api/graphql" },
    ];
  },
};

export default nextConfig;
