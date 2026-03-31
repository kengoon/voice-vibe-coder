/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/webview/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        vscode: {
          bg: 'var(--vscode-editor-background)',
          fg: 'var(--vscode-editor-foreground)',
          accent: 'var(--vscode-button-background)',
          focus: 'var(--vscode-focusBorder)',
        }
      }
    },
  },
  plugins: [],
}
