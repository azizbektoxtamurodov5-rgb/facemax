# 👤 FaceMax AI — Yuz tahlili (Gemini AI)

FaceMax AI — yuz rasmini Google Gemini AI yordamida tahlil qilib, jag', qosh, ko'z, burun, lab, soch, umumiy ball va simmetriyani 10 ballik tizimda baholaydigan Android ilova.

Ilova **serversiz** ishlaydi: rasm to'g'ridan-to'g'ri Google Gemini API'ga yuboriladi, shuning uchun hosting "uxlab qolishi" yoki o'chib qolishi mumkin emas.

## 🛠 Texnologiyalar
- Expo SDK 54 + React Native + expo-router (TypeScript)
- Google Gemini API (`gemini-3.5-flash-lite`, REST)
- EAS Build orqali APK

## ⚙️ Sozlash
1. Bepul API kalit oling: https://aistudio.google.com/apikey
2. `artifacts/facemax` papkasida `.env` yarating (`.env.example` dan nusxa):
   ```
   EXPO_PUBLIC_GEMINI_API_KEY=sizning_kalitingiz
   ```
3. Ishga tushirish:
   ```bash
   pnpm install
   cd artifacts/facemax
   pnpm exec expo start
   ```

## 📦 APK yig'ish (EAS)
```bash
npm i -g eas-cli
eas login
cd artifacts/facemax
eas env:create --environment preview --name EXPO_PUBLIC_GEMINI_API_KEY
eas build -p android --profile preview
```
Build tugagach EAS APK yuklab olish havolasini beradi.

> ⚠️ **Xavfsizlik:** `EXPO_PUBLIC_` kalitlar APK ichiga kiradi va uni ajratib olish mumkin. Shuning uchun Google Cloud'da kalitni faqat *Generative Language API* ga cheklang va bu loyihaga to'lov (billing) ulamang, shunda suiiste'mol qilinsa ham pul yechilmaydi, faqat limit tugaydi.

## ℹ️ Eslatma
`artifacts/api-server` papkasi eski (Replit) serveri bo'lib, ilova uni endi ishlatmaydi.

## 👨‍💻 Muallif
Aziz (Azizcek) — Android / mobil dasturchi.
