import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '12mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('400')) {
    return {
      status: 400,
      message: 'Please check your Gemini API key in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API quota reached right now. Please wait a moment or check your billing quota in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: 'Could not reach the recipe analysis service right now. Please try again shortly.',
  };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/scan-fridge', async (req: Request, res: Response) => {
  const { imageBase64, mimeType } = req.body as {
    imageBase64?: string;
    mimeType?: string;
  };

  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'Please provide a fridge photo to scan.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable photo scanning, or type your ingredients directly.',
    });
    return;
  }

  try {
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const safeMime = mimeType && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          {
            text: 'Identify every visible food ingredient or condiment in this refrigerator or pantry photo. Use clear, concise lowercase ingredient names (e.g. "eggs", "baby spinach", "cheddar cheese", "cherry tomatoes", "milk"). Do not invent items that are not clearly visible.',
          },
        ],
      },
      config: {
        systemInstruction:
          'You are a careful kitchen inventory assistant. Extract visible raw ingredients and usable cooking items cleanly.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ingredients: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING, description: 'Short normalized ingredient name' },
                  note: { type: Type.STRING, description: 'Optional brief observation like "half carton" or "fresh bunch"' },
                },
                required: ['name'],
              },
            },
            summary: {
              type: Type.STRING,
              description: 'One short sentence summarizing what was spotted in the fridge.',
            },
          },
          required: ['ingredients', 'summary'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim()) as {
      ingredients?: { name: string; note?: string }[];
      summary?: string;
    };

    const items = Array.isArray(parsed.ingredients)
      ? parsed.ingredients
          .map((item) => ({
            name: String(item.name ?? '').trim().toLowerCase(),
            note: item.note ? String(item.note).trim() : '',
          }))
          .filter((item) => item.name.length > 0)
      : [];

    res.json({
      ingredients: items,
      summary: parsed.summary || `Spotted ${items.length} ingredients in your photo.`,
    });
  } catch (err) {
    console.error('scan-fridge error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/match-recipes', async (req: Request, res: Response) => {
  const { ingredients, dietaryFilter, timeFilter } = req.body as {
    ingredients?: string[];
    dietaryFilter?: string;
    timeFilter?: string;
  };

  if (!Array.isArray(ingredients) || ingredients.length === 0) {
    res.status(400).json({ error: 'Add at least one ingredient before requesting custom meal ideas.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to generate custom chef ideas, or browse instant matches below.',
    });
    return;
  }

  try {
    const timeConstraint =
      timeFilter === '15'
        ? 'Each recipe must take 15 minutes or less total (prep + cook).'
        : timeFilter === '30'
          ? 'Each recipe must take 30 minutes or less total (prep + cook).'
          : 'Focus on quick weeknight meals under 30 minutes.';

    const dietaryConstraint =
      dietaryFilter === 'vegetarian'
        ? 'All recipes MUST be strictly vegetarian.'
        : dietaryFilter === 'high-protein'
          ? 'All recipes MUST be high-protein.'
          : 'No strict dietary restriction.';

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Available fridge ingredients: ${ingredients.join(', ')}. ${timeConstraint} ${dietaryConstraint} Suggest 3 distinct, delicious, realistic quick meals that maximize what is already in the fridge while keeping missing grocery items minimal (0 to 3 items).`,
      config: {
        systemInstruction:
          'You are a practical home chef creating approachable weeknight recipes. Return concise, accurate ingredient lists and clear cooking steps.',
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              prepMinutes: { type: Type.INTEGER },
              cookMinutes: { type: Type.INTEGER },
              servings: { type: Type.INTEGER },
              cuisine: { type: Type.STRING },
              isVegetarian: { type: Type.BOOLEAN },
              isHighProtein: { type: Type.BOOLEAN },
              ingredients: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    amount: { type: Type.STRING },
                    isPantryBasic: { type: Type.BOOLEAN },
                  },
                  required: ['name', 'amount'],
                },
              },
              steps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              'title',
              'description',
              'prepMinutes',
              'cookMinutes',
              'servings',
              'cuisine',
              'ingredients',
              'steps',
            ],
          },
        },
      },
    });

    const rawList = JSON.parse((response.text ?? '[]').trim()) as Array<{
      title: string;
      description: string;
      prepMinutes: number;
      cookMinutes: number;
      servings: number;
      cuisine: string;
      isVegetarian?: boolean;
      isHighProtein?: boolean;
      ingredients: { name: string; amount: string; isPantryBasic?: boolean }[];
      steps: string[];
    }>;

    const recipes = rawList.slice(0, 4).map((item, idx) => {
      const dietaryTags: ('vegetarian' | 'high-protein')[] = [];
      if (item.isVegetarian) dietaryTags.push('vegetarian');
      if (item.isHighProtein) dietaryTags.push('high-protein');

      return {
        id: `ai-${Date.now()}-${idx}`,
        title: item.title,
        description: item.description,
        prepMinutes: Math.max(1, Number(item.prepMinutes) || 5),
        cookMinutes: Math.max(0, Number(item.cookMinutes) || 10),
        servings: Math.max(1, Number(item.servings) || 2),
        cuisine: item.cuisine || 'Home Kitchen',
        dietaryTags,
        ingredients: Array.isArray(item.ingredients) ? item.ingredients : [],
        steps: Array.isArray(item.steps) ? item.steps : [],
        source: 'ai' as const,
      };
    });

    res.json({ recipes });
  } catch (err) {
    console.error('match-recipes error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Pantry & Skillet server listening on http://localhost:${PORT}`);
  });
}

startServer();
