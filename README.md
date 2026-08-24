# 📊 SmartTracker 3D - Intelligent Financial Ecosystem

> A visually impressive, highly interactive, secure, and easy-to-use 3D expense-tracking application built with WebGL, Three.js, Tesseract OCR, Bank SMS Parsing, Voice Logging, and Financial Analytics.

![SmartTracker 3D Header](https://img.shields.io/badge/Three.js-r128-cyan?style=for-the-badge&logo=three.js)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.0-blue?style=for-the-badge&logo=tailwindcss)
![Tesseract OCR](https://img.shields.io/badge/OCR-Tesseract.js-emerald?style=for-the-badge)
![Privacy First](https://img.shields.io/badge/Privacy-100%25_Client_Side-green?style=for-the-badge)

---

## ✨ Features

- **🌐 3D Spatial Visualizations**:
  - **3D Bar Graph**: Animated spatial pillars sized by expenditure with glowing base rings.
  - **Floating Category Orbs**: Interactive 3D spheres orbiting in space with particle starfield clouds.
  - **3D Budget Globe**: Animated wireframe energy sphere shifting color dynamically based on budget health.
  - **Raycaster Tooltips**: Hover over 3D objects to reveal instant category, amount, and transaction metrics.
  - **3D Themes**: Cyberpunk Neon, Financial Emerald, Sunset Orange, and Minimal Dark.

- **⚡ Low-Friction Data Entry**:
  - **Receipt & Invoice OCR**: Upload receipt photos to extract date, merchant, total amount, and category using Tesseract.js.
  - **Bank SMS & Alert Parser**: Paste bank transaction SMS notifications (UPI, Credit/Debit cards, Chase, PayPal) for automatic parsing.
  - **Voice Input**: Spoken expense logging powered by Web Speech API.

- **📈 Analytics & Budgeting**:
  - **Financial Health Score (0–100)**: Algorithmic assessment evaluating budget adherence and subscription load.
  - **Category Budgets**: Set expenditure caps with progress bars.
  - **Subscription Tracker**: Monitor recurring bills and upcoming renewal dates.
  - **AI Smart Insights**: Auto-generated personalized financial recommendations.

- **🔒 Privacy & Security**:
  - 100% Client-side local data storage (`localStorage`).
  - 4-Digit Security PIN passcode lock.
  - Multi-Currency formatting ($, €, £, ₹, ¥, $).
  - One-click CSV and JSON backup export/import.

---

## 🚀 Quick Start (Local Running)

Simply serve the project folder using any static web server:

```bash
# Using Node / npx
npx serve .

# Or using Python
python -m http.server 8080
```

Then open [`http://localhost:8080`](http://localhost:8080) in any web browser.

---

## 📁 Project Structure

```text
├── index.html       # Main HTML dashboard layout & UI modals
├── styles.css       # Custom glassmorphism CSS & animations
├── app.js           # Core application UI controller & event binding
├── threeScene.js    # WebGL 3D graphics rendering (Three.js)
├── ocrScanner.js    # Client-side Tesseract.js receipt scanner
├── smsParser.js     # Bank SMS notification text parser
├── voiceInput.js    # Web Speech API voice transaction parser
├── analytics.js     # Financial Health Score & AI insights engine
└── storage.js       # LocalStorage data persistence & PIN lock
```

---

## 📄 License

MIT License - feel free to use and customize for your own financial tracking!
