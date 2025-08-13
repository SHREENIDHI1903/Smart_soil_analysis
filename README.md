# 🌱 SmartSoilBuilder – AI-Powered Soil Analysis & Construction Recommendations
--
## 📌 Overview
SmartSoilBuilder is an **AI-driven web application** that analyzes soil data (manual input or file upload), fetches **live environmental conditions** for a given location, and provides:
- ✅ **Material suggestions** for construction
- ✅ **Smart estimations** for cost, structural safety, and design  
- ✅ **PDF/Excel file parsing** for soil data
- ✅ **Comparison between general LLM and fine-tuned Small Language Model (SLM)** 

It is designed to help engineers, builders, and researchers make **data-driven construction decisions** based on **real-time weather, soil parameters, and regional price trends**.

---

## 🛠 Tech Stack
### **Frontend**
- **Next.js 14** – App router & server components
- **Tailwind CSS** – Modern styling
- **React Hot Toast** – Toast notifications
- **TypeScript** – Type safety

### **Backend**
- **Node.js + Express** (API endpoints)
- **Prisma ORM** – PostgreSQL database queries
- **Neon.tech** – Managed PostgreSQL hosting

### **AI Integration**
- **OpenRouter API** – LLM access (OpenAI GPT-3.5 Turbo)
- *(Planned)* Fine-tuned **Small Language Model (SLM)** for domain-specific AI
- **Open-Meteo API** – Real-time environmental data
- **Geoapify API** – Location & geocoding

### **File Parsing**
- **SheetJS (xlsx)** – Excel parsing
- **PDF-Parse** – PDF text extraction

---

## 📂 Features

### 1️⃣ Soil Data Input
- **Manual entry** via form (location, soil type, pH, moisture)
- **File upload** (Excel/PDF) – automatic parsing and extraction of soil parameters
- **Validation** with error messages & toast notifications

### 2️⃣ Live Environmental Data
- Auto-fetched when a **location is entered**  
- Displays:
  - 🌡 Temperature
  - 🌧 Rainfall
  - 🌞 Sunlight (UV Index)
  - 💧 Soil moisture  
- Data is **not stored in the database**, only displayed live.

### 3️⃣ AI Material Suggestions
- Uses **LLM API** to generate tailored construction material recommendations
- Falls back to **manual suggestion logic** if AI request fails

### 4️⃣ Smart Estimations
- AI-generated cost, structural safety, and design advice
- Cost suggestions adjusted for **regional trends** using the location context

### 5️⃣ (Planned) Fine-Tuned SLM
- Train on **custom dataset** containing soil & construction knowledge
- Compare SLM vs LLM responses **side-by-side** in the UI

---

## 🗄 Database Schema (Prisma)
```prisma
model SoilReport {
  id        Int      @id @default(autoincrement())
  location  String
  soilType  String
  ph        Float
  moisture  Float
  createdAt DateTime @default(now())
}
```
---

## ⚙️ Installation & Setup
# Backend
```bash
git clone https://github.com/yourusername/smartsoilbuilder.git
cd smartsoilbuilder/backend
npm install
npx prisma generate
npm run dev
```
# Frontend
```bash
cd ../frontend
npm install
npm run dev
```
---
## 🔑 API Keys Required
```Service Purpose Docs
Neon.tech PostgreSQL hosting  Docs
Geoapify  Geocoding & location suggestions  Docs
Open-Meteo  Weather & environmental data  Docs
OpenRouter API  LLM access  Docs
```
---
## 🖼 UI Highlights
🔹Modern Next.js 14 + Tailwind UI

🔹Hero section with call-to-action

🔹Key Features section displaying soil analysis, live data, AI recommendations, and smart estimations

🔹Toast notifications for smooth UX
---

## 🚀 Future Roadmap
🔹 Train & integrate custom SLM model

🔹 Support more file formats for upload

🔹 Offline mode with cached environmental data

🔹 API endpoints for mobile app integration
---

## 📜 License
MIT License – Free to use and modify

## 🤝 Contributing
Pull requests are welcome! Please open an issue for suggestions or bug reports.

📧 Contact
Author: Shreenidhi T H
---