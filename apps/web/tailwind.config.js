/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class", '[data-theme="dark"]'],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: "var(--color-primary-blue)",
          "blue-hover": "var(--color-dark-blue)",
          dark: "var(--color-dark-blue)",
          navy: "var(--text-primary)",
          light: "var(--bg-active)",
        },
        surface: {
          canvas: "var(--bg-canvas)",
          subtle: "var(--bg-subtle)",
          muted: "var(--bg-elevated)",
        },
        border: {
          subtle: "var(--border-subtle)",
          strong: "var(--border-strong)",
          active: "var(--border-accent)",
        },
        content: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
        },
        status: {
          success: "var(--color-match)",
          warning: "var(--color-partial)",
          error: "var(--color-gap)",
        },
      },
      fontFamily: {
        sans: ["Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      boxShadow: {
        subtle: "var(--shadow-sm)",
        card: "var(--shadow-sm)",
        popover: "var(--shadow-lg)",
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "8px",
        md: "8px",
        lg: "12px",
        xl: "16px",
      },
    },
  },
  plugins: [],
};
