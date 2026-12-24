/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  // Sponsors share https://getstaked.ca/?pool=ID, which the phone app opens too.
  redirects: async () => [
    {
      source: "/",
      has: [{ type: "query", key: "pool", value: "(?<id>[0-9a-f-]{36})" }],
      destination: "/pool/:id",
      permanent: false,
    },
  ],
}

export default nextConfig
