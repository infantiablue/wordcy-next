import nextConfig from "eslint-config-next";

const config = [
  {
    ignores: [".next/**", "node_modules/**", "coverage/**"],
  },
  ...nextConfig,
  {
    files: ["__tests__/**/*.js"],
    rules: {
      "@next/next/no-assign-module-variable": "off",
    },
  },
  {
    // Allow <img> for external images where Next.js Image can't optimize
    rules: {
      "@next/next/no-img-element": "off",
    },
  },
];

export default config;
