# What To Watch 🎬
A simple movie suggestion app built using **React**, **Vite**, and **Tailwind CSS v4**.

## 🚀 Getting Started
**Install dependencies:**
```bash
npm install
```

**Run the development server:**
```bash
npm run dev
```

## 🎨 Tailwind Setup
**index.css**
```css
@import "tailwindcss";
```

**postcss.config.js**
```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
    autoprefixer: {},
  },
}
```

**tailwind.config.js**
```js
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"]
}
```

## ▶️ Testing Tailwind
```jsx
<div className="text-3xl text-pink-500">Tailwind Works 🎉</div>
```

## 📁 Folder Structure
```
src/
  App.jsx
  main.jsx
  index.css
```

## 📦 Build
```bash
npm run build
```

## ✔️ Notes
- Tailwind v4 is fully configured.
- You can add components, pages, and API features as you grow the project.
