/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#00194F",
        secondary: "#FFB256",
        darkGray: "#333333",
        darkGray2: "#4F4F4F",
        // text colours keep a 4.5:1 contrast (WCAG AA) on white and on the #EFF5FF page
        gray: "#6B6B6B",
        gray4: "#BDBDBD",
        gray5: "#E0E0E0",
        // also the background of white button text
        blueState: "#1A6BDB",
      },
    },
  },
  plugins: [],
};
