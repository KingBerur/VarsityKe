import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

/** @type {(phase: string) => import('next').NextConfig} */
export default function nextConfig(phase) {
  const isDev = phase === PHASE_DEVELOPMENT_SERVER;

  return {
    reactStrictMode: true,
    ...(isDev ? {} : { output: "export" }),
    trailingSlash: true,
    outputFileTracingRoot: process.cwd(),
    images: {
      unoptimized: true,
    },
    // Isolate dev and build caches by default so they never clobber each other
    // (a frequent source of `.next` corruption on Windows + OneDrive).
    distDir: process.env.NEXT_DIST_DIR || (isDev ? ".next-dev" : ".next"),
  };
}