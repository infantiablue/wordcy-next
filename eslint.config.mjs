import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const config = [
  {
    ignores: [".next/**", "node_modules/**", "coverage/**"],
  },
  ...compat.extends("next/core-web-vitals"),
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
