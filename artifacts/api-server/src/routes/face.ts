import { Router } from "express";
import { ai } from "@workspace/integrations-gemini-ai";

const router = Router();

router.post("/analyze-face", async (req, res) => {
  const { imageBase64, mimeType } = req.body as {
    imageBase64: string;
    mimeType: string;
  };

  if (!imageBase64 || !mimeType) {
    res.status(400).json({ error: "imageBase64 and mimeType are required" });
    return;
  }

  const prompt = `You are a professional facial aesthetics analyst. Analyze this face image carefully and provide scores for each facial feature.

Be realistic and nuanced — different people have genuinely different features. Do NOT give everyone the same scores. Look carefully at the actual face in the image and rate accordingly.

Score each feature from 1.0 to 10.0 (one decimal place allowed):
- jawline: Rate the jaw definition, shape, and prominence (1-10)
- eyebrows: Rate eyebrow shape, thickness, symmetry, and grooming (1-10)  
- eyes: Rate eye shape, size, expressiveness, and appeal (1-10)
- nose: Rate nose shape, proportion, and symmetry (1-10)
- lips: Rate lip shape, fullness, and definition (1-10)
- hair: Rate hairline, density, style, and overall hair quality (1-10)
- overall: Rate overall facial attractiveness holistically (1-10)
- symmetry: Rate facial symmetry as a percentage (50-100, where 100 is perfectly symmetric)
- rating: Provide a rating label based on overall score:
  * 9-10: "Ikonik"
  * 8-8.9: "Ajoyib" 
  * 7-7.9: "Yaxshi"
  * 6-6.9: "O'rtacha yuqori"
  * 5-5.9: "O'rtacha"
  * Below 5: "Takomillashtirish kerak"

Return ONLY valid JSON in this exact format, nothing else:
{
  "jawline": 7.2,
  "eyebrows": 6.5,
  "eyes": 8.0,
  "nose": 6.8,
  "lips": 7.5,
  "hair": 7.0,
  "overall": 7.3,
  "symmetry": 78,
  "rating": "Yaxshi"
}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType: mimeType,
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        },
      ],
      config: {
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
      },
    });

    const text = response.text ?? "";
    const cleanText = text
      .replace(/```json\n?/g, "")
      .replace(/```\n?/g, "")
      .trim();

    const result = JSON.parse(cleanText) as {
      jawline: number;
      eyebrows: number;
      eyes: number;
      nose: number;
      lips: number;
      hair: number;
      overall: number;
      symmetry: number;
      rating: string;
    };

    const clamp = (v: number, min: number, max: number) =>
      Math.max(min, Math.min(max, v));

    res.json({
      jawline: clamp(Number(result.jawline), 1, 10),
      eyebrows: clamp(Number(result.eyebrows), 1, 10),
      eyes: clamp(Number(result.eyes), 1, 10),
      nose: clamp(Number(result.nose), 1, 10),
      lips: clamp(Number(result.lips), 1, 10),
      hair: clamp(Number(result.hair), 1, 10),
      overall: clamp(Number(result.overall), 1, 10),
      symmetry: clamp(Number(result.symmetry), 50, 100),
      rating: result.rating ?? "O'rtacha",
    });
  } catch (err) {
    req.log.error({ err }, "Face analysis failed");
    res.status(500).json({ error: "Face analysis failed. Please try again." });
  }
});

export default router;
