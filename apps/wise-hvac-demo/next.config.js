/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  basePath: '/wise-hvac-demo',
  transpilePackages: ['@wise2/hvac-platform', '@wise2/hvac-refrigerant'],
  output: 'standalone',
  trailingSlash: false,
  redirects: async () => [
    {
      source: '/ft',
      destination: '/wise-hvac-demo/field-tech',
      permanent: false,
      basePath: false,
    },
    {
      source: '/hvac',
      destination: '/wise-hvac-demo/field-tech',
      permanent: false,
      basePath: false,
    },
    {
      source: '/field-tech',
      destination: '/wise-hvac-demo/field-tech',
      permanent: false,
      basePath: false,
    },
    {
      source: '/field-tech/:path*',
      destination: '/wise-hvac-demo/field-tech/:path*',
      permanent: false,
      basePath: false,
    },
    {
      source: '/health',
      destination: '/wise-hvac-demo/api/health',
      permanent: false,
      basePath: false,
    },
  ],
  rewrites: async () => {
    return {
      beforeFiles: [
        {
          source: '/api/:path*',
          destination: '/api/:path*',
        },
      ],
    };
  },
  env: {
    NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE || 'false',
    NEXT_PUBLIC_BASE_PATH: '/wise-hvac-demo',
    WISE_HVAC_DEMO_MODE: process.env.WISE_HVAC_DEMO_MODE || 'false',
  },
};

module.exports = nextConfig;
