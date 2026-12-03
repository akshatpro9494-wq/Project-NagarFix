import { GoogleGenAI, Type } from '@google/genai';
import { CIVIC_CATEGORIES } from '../../src/lib/categories.js';

export interface AiAssistSuggestion {
  suggestedCategorySlug: string;
  suggestedUrgency: 'low' | 'medium' | 'high' | 'critical';
  conciseSummary: string;
  missingDetailsHints: string[];
  disclaimer: string;
}

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim().length > 0 && key !== 'MY_GEMINI_API_KEY');
}

export async function generateCivicAssist(params: {
  subject: string;
  description: string;
  locality?: string;
  language: 'en' | 'hi';
}): Promise<AiAssistSuggestion> {
  if (!isGeminiConfigured()) {
    const err = new Error('Gemini API key is not configured on the server.');
    (err as Error & { code?: string }).code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const categoryList = CIVIC_CATEGORIES.map((c) => `${c.slug} (${c.nameEn})`).join(', ');
  const responseLanguage = params.language === 'hi' ? 'Hindi (Devanagari)' : 'English';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [
      `Analyze this citizen civic infrastructure report (do not include personal data).`,
      `Subject: ${params.subject}`,
      `Description: ${params.description}`,
      params.locality ? `General Locality: ${params.locality}` : '',
      `Available category slugs: ${categoryList}`,
      `Respond in ${responseLanguage} for conciseSummary and missingDetailsHints.`,
    ]
      .filter(Boolean)
      .join('\n'),
    config: {
      systemInstruction:
        'You are an assistive civic triage helper for NagarFix in Jabalpur. Return only advisory suggestions for category, urgency, a 1-sentence neutral summary, and up to 2 helpful missing-detail prompts. Never claim official government authority.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedCategorySlug: {
            type: Type.STRING,
            description: 'Exact matching slug from the provided category list.',
          },
          suggestedUrgency: {
            type: Type.STRING,
            description: 'One of: low, medium, high, critical.',
          },
          conciseSummary: {
            type: Type.STRING,
            description: 'One neutral summary sentence without PII.',
          },
          missingDetailsHints: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Up to 2 practical details the citizen could add (e.g., pole number, nearest landmark).',
          },
        },
        required: ['suggestedCategorySlug', 'suggestedUrgency', 'conciseSummary', 'missingDetailsHints'],
      },
    },
  });

  const rawText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(rawText) as Partial<AiAssistSuggestion>;
  const validSlugs = new Set(CIVIC_CATEGORIES.map((c) => c.slug));
  const slug =
    parsed.suggestedCategorySlug && validSlugs.has(parsed.suggestedCategorySlug)
      ? parsed.suggestedCategorySlug
      : 'other-civic-issues';
  const urgency =
    parsed.suggestedUrgency && ['low', 'medium', 'high', 'critical'].includes(parsed.suggestedUrgency)
      ? parsed.suggestedUrgency
      : 'medium';

  return {
    suggestedCategorySlug: slug,
    suggestedUrgency: urgency,
    conciseSummary: parsed.conciseSummary || params.subject,
    missingDetailsHints: Array.isArray(parsed.missingDetailsHints)
      ? parsed.missingDetailsHints.slice(0, 2)
      : [],
    disclaimer:
      params.language === 'hi'
        ? 'यह केवल AI सुझाव है; अंतिम श्रेणी और कार्रवाई नागरिक व अधिकारी की समीक्षा पर निर्भर है।'
        : 'Advisory AI suggestion only; final classification and routing require human review.',
  };
}
