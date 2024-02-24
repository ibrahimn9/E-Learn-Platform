/**
 * Theme colours are CSS variables (src/index.css), so the dark theme only
 * redefines the variables. `<alpha-value>` keeps opacity modifiers such as
 * `bg-surface/60` working.
 */
const themed = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{html,js,jsx}"],
  // the `dark` class on <html> (src/utils/theme.js)
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // headings and strong text
        primary: themed("primary"),
        secondary: "#FFB256",
        darkGray: themed("dark-gray"),
        darkGray2: themed("dark-gray-2"),
        // text colours keep a 4.5:1 contrast (WCAG AA) on the surface and the page
        gray: themed("gray"),
        gray4: themed("gray-4"),
        gray5: themed("gray-5"),
        // buttons and focus rings: the background of white text in both themes
        blueState: "#1A6BDB",
        // blue text (links, secondary buttons)
        link: themed("link"),
        // the brand's navy, behind white text in both themes
        navy: "#00194F",
        // the page behind the cards
        page: themed("page"),
        // cards, tables, menus, dialogs
        surface: themed("surface"),
        // fields and filter bars, a step away from the surface
        subtle: themed("subtle"),
        // borders and separators
        line: themed("line"),
      },
    },
  },
  plugins: [],
};
