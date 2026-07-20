/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17211f",
        canvas: "#f4f6f4",
        pine: {
          50: "#effbf7",
          100: "#d8f3e9",
          200: "#b4e6d5",
          300: "#83d1b9",
          400: "#4cb397",
          500: "#2f967b",
          600: "#217963",
          700: "#1c6252",
          800: "#194f43",
          900: "#164238"
        }
      },
      boxShadow: {
        soft: "0 1px 2px rgba(16, 24, 20, 0.04), 0 8px 24px rgba(16, 24, 20, 0.04)",
        lift: "0 16px 40px rgba(23, 33, 31, 0.10)"
      },
      borderRadius: {
        "2xl": "1.1rem"
      }
    }
  },
  plugins: []
};

