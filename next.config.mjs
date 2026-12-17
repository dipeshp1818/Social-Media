/** @type {import('next').NextConfig} */
const nextConfig = {
  // Ship the skills/*.md files with the server functions on Vercel.
  outputFileTracingIncludes: {
    "/api/**": ["./skills/**/*"],
  },
};

export default nextConfig;
