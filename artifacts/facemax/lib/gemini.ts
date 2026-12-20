/**
 * FaceMax — Google Gemini bilan to'g'ridan-to'g'ri ishlash.
 * Server kerak emas: ilova rasmni to'g'ridan-to'g'ri Gemini API'ga yuboradi.
 *
 * API kalit `EXPO_PUBLIC_GEMINI_API_KEY` o'zgaruvchisidan olinadi
 * (lokalda `.env` faylidan, APK build'da EAS environment variable'dan).
 */

// Model nomini shu yerda almashtirish mumkin (masalan "gemini-flash-latest").
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 60_000;

export interface FaceAnalysis {
  jawline: number;
  eyebrows: number;
  eyes: number;
  nose: number;
  lips: number;
  hair: number;
  overall: number;
  symmetry: number;
  rating: string;
}

export class AnalysisError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisError";
  }
}

const PROMPT = `You are a professional facial aesthetics analyst. Analyze the face in this image carefully and score each facial feature.

Be realistic and nuanced — different people have genuinely different features. Do NOT give everyone the same scores. Look at the actual face in the image and rate accordingly.

First decide whether the image clearly shows one real human face. Set "face_detected" to false if it does not (no face, several faces, cartoon, object, too dark or too blurry). If false, set all numeric fields to 0.

Score each feature from 1.0 to 10.0 (one decimal place allowed):
- jawline: jaw definition, shape and prominence
- eyebrows: eyebrow shape, thickness, symmetry and grooming
- eyes: eye shape, size, expressiveness and appeal
- nose: nose shape, proportion and symmetry
- lips: lip shape, fullness and definition
- hair: hairline, density, style and overall hair quality
- overall: overall facial attractiveness, holistically
- symmetry: facial symmetry as a percentage (50-100, where 100 is perfectly symmetric)

Return ONLY valid JSON in exactly this format, nothing else:
{
  "face_detected": true,
  "jawline": 7.2,
  "eyebrows": 6.5,
  "eyes": 8.0,
  "nose": 6.8,
  "lips": 7.5,
  "hair": 7.0,
  "overall": 7.3,
  "symmetry": 78
}`;

const clamp = (v: number, min: number, max: number) =>
  Math.max(min, Math.min(max, v));

/** Umumiy ballga qarab o'zbekcha baho yorlig'i. */
export function ratingLabel(overall: number): string {
  if (overall >= 9) return "Ikonik";
  if (overall >= 8) return "Ajoyib";
  if (overall >= 7) return "Yaxshi";
  if (overall >= 6) return "O'rtacha yuqori";
  if (overall >= 5) return "O'rtacha";
  return "Takomillashtirish kerak";
}

function httpErrorMessage(status: number, body: string): string {
  if (status === 429) {
    return "So'rovlar limiti tugadi. Birozdan keyin qayta urinib ko'ring.";
  }
  if (status === 400 && /API_KEY_INVALID|API key not valid/i.test(body)) {
    return "Gemini API kaliti noto'g'ri. Kalitni tekshiring.";
  }
  if (status === 401 || status === 403) {
    return "Gemini API kaliti ruxsat etilmagan yoki cheklangan. Kalit sozlamalarini tekshiring.";
  }
  if (status === 404) {
    return `Gemini modeli topilmadi (${GEMINI_MODEL}). Model nomini yangilang.`;
  }
  if (status >= 500) {
    return "Gemini serveri vaqtincha ishlamayapti. Birozdan keyin qayta urinib ko'ring.";
  }
  return "Tahlil amalga oshmadi. Qayta urinib ko'ring.";
}

function extractText(data: any): string {
  if (data?.promptFeedback?.blockReason) {
    throw new AnalysisError(
      "Rasm xavfsizlik filtri tomonidan rad etildi. Boshqa rasm tanlang."
    );
  }
  const candidate = data?.candidates?.[0];
  const parts: Array<{ text?: string }> = candidate?.content?.parts ?? [];
  const text = parts
    .map((p) => p.text ?? "")
    .join("")
    .trim();
  if (!text) {
    throw new AnalysisError(
      "Gemini javob qaytarmadi. Boshqa rasm bilan urinib ko'ring."
    );
  }
  return text;
}

export function parseAnalysis(rawText: string): FaceAnalysis {
  const clean = rawText
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();

  let json: any;
  try {
    json = JSON.parse(clean);
  } catch {
    throw new AnalysisError("Gemini javobi noto'g'ri formatda keldi.");
  }

  if (json?.face_detected === false) {
    throw new AnalysisError(
      "Rasmda aniq bitta yuz topilmadi. Yuzingiz yaxshi yoritilgan rasm tanlang."
    );
  }

  const keys = [
    "jawline",
    "eyebrows",
    "eyes",
    "nose",
    "lips",
    "hair",
    "overall",
    "symmetry",
  ] as const;
  const nums: Record<string, number> = {};
  for (const key of keys) {
    const n = Number(json?.[key]);
    if (!Number.isFinite(n)) {
      throw new AnalysisError("Gemini javobida ba'zi ballar yetishmayapti.");
    }
    nums[key] = n;
  }

  const overall = clamp(nums.overall, 1, 10);
  return {
    jawline: clamp(nums.jawline, 1, 10),
    eyebrows: clamp(nums.eyebrows, 1, 10),
    eyes: clamp(nums.eyes, 1, 10),
    nose: clamp(nums.nose, 1, 10),
    lips: clamp(nums.lips, 1, 10),
    hair: clamp(nums.hair, 1, 10),
    overall,
    symmetry: Math.round(clamp(nums.symmetry, 50, 100)),
    rating: ratingLabel(overall),
  };
}

export async function analyzeFace(
  imageBase64: string,
  mimeType: string
): Promise<FaceAnalysis> {
  const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    throw new AnalysisError(
      "Gemini API kaliti topilmadi. EXPO_PUBLIC_GEMINI_API_KEY ni sozlang."
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [
              { inlineData: { mimeType, data: imageBase64 } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: { responseMimeType: "application/json" },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      throw new AnalysisError("Vaqt tugadi. Internetni tekshirib, qayta urinib ko'ring.");
    }
    throw new AnalysisError("Internetga ulanib bo'lmadi. Ulanishni tekshiring.");
  } finally {
    clearTimeout(timer);
  }

  const bodyText = await response.text();
  if (!response.ok) {
    throw new AnalysisError(httpErrorMessage(response.status, bodyText));
  }

  let data: unknown;
  try {
    data = JSON.parse(bodyText);
  } catch {
    throw new AnalysisError("Gemini javobi noto'g'ri formatda keldi.");
  }

  return parseAnalysis(extractText(data));
}
