/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Brand palette from styles-sample.txt
        brand: {
          primary: "#6366F1",      // Vibrant indigo (saras-like)
          secondary: "#8B5CF6",    // Purple accent
          pink: "#EC4899",         // Pink accent
          "indigo-light": "#A5B4FC",
          dark: "#0F0E2A",         // Deep dark navy
          light: "#EEF2FF",
        },

        // Neutrals for dark theme
        neutral: {
          950: "#0A0A0F",          // Deepest bg
          900: "#111118",          // Page bg
          850: "#16161F",          // Card bg
          800: "#1E1E2A",          // Elevated card
          750: "#252535",          // Surface
          700: "#2F2F42",          // Borders
          600: "#3D3D54",          // Secondary borders
          500: "#6B6B8A",          // Muted text
          400: "#9898B2",          // Secondary text
          300: "#C0C0D4",          // Primary text low
          200: "#E2E2EE",          // Primary text
          100: "#F1F1F8",          // Heading light
          50: "#FAFAFF",           // White tint
        },

        // Blue/indigo system from styles-sample.txt
        blue: {
          600: "#3F3DE2",          // --blue--100 (deep blue)
          500: "#6366F1",          // Indigo
          400: "#818CF8",          // Light indigo
          200: "#C7D2FE",          // Faint indigo
          50: "#EEF2FF",           // Background tint (#f5f5ff → close)
        },

        // System colors from styles-sample.txt
        success: {
          DEFAULT: "#22C55E",
          bg: "rgba(34, 197, 94, 0.12)",
          text: "#4ADE80",
          border: "rgba(34, 197, 94, 0.25)",
        },
        warning: {
          DEFAULT: "#EAB308",
          bg: "rgba(234, 179, 8, 0.12)",
          text: "#FDE047",
          border: "rgba(234, 179, 8, 0.25)",
        },
        danger: {
          DEFAULT: "#EF4444",
          bg: "rgba(239, 68, 68, 0.12)",
          text: "#F87171",
          border: "rgba(239, 68, 68, 0.25)",
        },

        // Surface layers for dark UI
        surface: {
          base: "#111118",
          card: "#16161F",
          elevated: "#1E1E2A",
          muted: "#252535",
        },

        // Ink / text
        ink: {
          high: "#F1F1F8",
          medium: "#9898B2",
          low: "#6B6B8A",
        },
      },

      fontFamily: {
        heading: ["Plus Jakarta Sans", "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        body: ["Inter", "Plus Jakarta Sans", "ui-sans-serif", "system-ui", "sans-serif"],
      },

      fontSize: {
        "2xs": ["0.625rem", { lineHeight: "0.875rem" }],
      },

      boxShadow: {
        // From styles-sample.txt shadow tokens
        soft: "0 2px 6px -1px rgba(0, 0, 0, 0.4), 0 1px 4px -1px rgba(0, 0, 0, 0.2)",
        active: "0 0 8px -2px rgba(99,102,241, 0.3), 0 6px 24px -3px rgba(0, 0, 0, 0.5)",
        card: "0 14px 30px rgba(0, 0, 0, 0.3), 0 1px 0 rgba(255,255,255,0.04) inset",
        glow: "0 0 30px rgba(99, 102, 241, 0.35)",
        "glow-sm": "0 0 12px rgba(99, 102, 241, 0.25)",
        premium: "0 20px 60px -10px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255,255,255,0.05) inset",
        "nav": "0 1px 0 rgba(255,255,255,0.05), 0 4px 20px rgba(0,0,0,0.3)",
      },

      spacing: {
        navx: "40px",
        navy: "16px",
        18: "4.5rem",
        22: "5.5rem",
      },

      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.5rem",
      },

      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "hero-gradient": "linear-gradient(135deg, #0A0A0F 0%, #111118 40%, #1a1030 100%)",
        "card-gradient": "linear-gradient(135deg, rgba(255,255,255,0.05) 0%, rgba(255,255,255,0.02) 100%)",
        "brand-gradient": "linear-gradient(135deg, #6366F1 0%, #8B5CF6 50%, #EC4899 100%)",
        "indigo-gradient": "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
        "sidebar-gradient": "linear-gradient(180deg, #0F0F18 0%, #111118 100%)",
      },

      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        slideUp: {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideDown: {
          "0%": { opacity: "0", transform: "translateY(-10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideRight: {
          "0%": { opacity: "0", transform: "translateX(20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        scaleIn: {
          "0%": { opacity: "0", transform: "scale(0.95)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        gradientShift: {
          "0%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
          "100%": { backgroundPosition: "0% 50%" },
        },
        pulseGlow: {
          "0%, 100%": { boxShadow: "0 0 20px rgba(99, 102, 241, 0.3)" },
          "50%": { boxShadow: "0 0 40px rgba(99, 102, 241, 0.6)" },
        },
        drawerIn: {
          "0%": { opacity: "0", transform: "translateX(100%)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        modalIn: {
          "0%": { opacity: "0", transform: "scale(0.95) translateY(10px)" },
          "100%": { opacity: "1", transform: "scale(1) translateY(0)" },
        },
      },

      animation: {
        fadeIn: "fadeIn 0.5s ease-out forwards",
        slideUp: "slideUp 0.6s ease-out forwards",
        slideDown: "slideDown 0.4s ease-out forwards",
        slideRight: "slideRight 0.4s ease-out forwards",
        scaleIn: "scaleIn 0.3s ease-out forwards",
        float: "float 4s ease-in-out infinite",
        shimmer: "shimmer 2s linear infinite",
        gradientShift: "gradientShift 6s ease infinite",
        pulseGlow: "pulseGlow 2.5s ease-in-out infinite",
        drawerIn: "drawerIn 0.35s ease-out forwards",
        modalIn: "modalIn 0.3s ease-out forwards",
      },

      transitionDuration: {
        250: "250ms",
        350: "350ms",
      },

      backdropBlur: {
        xs: "2px",
      },
    },
  },
  plugins: [],
};
