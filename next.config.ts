import type { NextConfig } from "next";

const nextConfig: NextConfig = {
    images:{
        qualities:[100]
    },
    // Exclude Bull from server bundle - it uses child processes incompatible with serverless
    serverExternalPackages: ['bull'],
    // Turbopack config (required in Next.js 16 when using webpack config)
    turbopack: {
        // Resolve aliases can be added here if needed
    },
    // Configure webpack as fallback for non-Turbopack builds
    webpack: (config, { isServer }) => {
        if (isServer) {
            config.externals = config.externals || [];
            config.externals.push('bull');
        }
        return config;
    }
};

export default nextConfig;
