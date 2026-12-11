import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  logging: {incomingRequests: {ignore: [/\/auth\/(callback|confirm)/,/\/billing\/confirm-email/]}},
  allowedDevOrigins: ['192.168.178.22'],
  images: {
    qualities: [75, 90],
    remotePatterns: process.env.NEXT_PUBLIC_SUPABASE_URL ? [{protocol:'https',hostname:new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname,pathname:'/storage/v1/object/**'}] : [],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2560, 3840],
  },
};

export default nextConfig;
