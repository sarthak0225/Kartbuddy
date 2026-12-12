import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pg"],
  experimental: {
    serverActions: {
      bodySizeLimit: "8mb",
    },
    // Keep recently visited pages in the client cache so back/forward and
    // repeat navigation feel instant. Server Actions still call revalidatePath.
    staleTimes: {
      dynamic: 30,
      static: 180,
    },
  },
};

export default nextConfig;
