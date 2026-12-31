import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

app.use(express.json({ limit: '10mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getSafeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const FEEDBACK_RECIPIENT = 'barok8105@gmail.com';

function isYouTubeConfigured(): boolean {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  return Boolean(key && key.length > 5);
}

function getEmailDeliveryConfig(): { configured: boolean; provider: 'emailjs' | 'formsubmit' | 'none' } {
  const ejService = process.env.EMAILJS_SERVICE_ID?.trim();
  const ejTemplate = process.env.EMAILJS_TEMPLATE_ID?.trim();
  const ejKey = process.env.EMAILJS_PUBLIC_KEY?.trim();
  if (ejService && ejTemplate && ejKey) {
    return { configured: true, provider: 'emailjs' };
  }
  if (process.env.FORMSUBMIT_ENABLED?.trim().toLowerCase() === 'true') {
    return { configured: true, provider: 'formsubmit' };
  }
  return { configured: false, provider: 'none' };
}

app.get('/api/status', (_req: Request, res: Response) => {
  const aiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() &&
      process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
  );
  const youtubeConfigured = isYouTubeConfigured();
  const emailCfg = getEmailDeliveryConfig();

  res.json({
    aiConfigured,
    translationConfigured: aiConfigured,
    snapCookConfigured: aiConfigured,
    youtubeConfigured,
    cloudDatabaseConfigured: false,
    cloudAuthConfigured: false,
    emailServiceConfigured: emailCfg.configured,
    emailProvider: emailCfg.provider,
    feedbackRecipient: FEEDBACK_RECIPIENT,
    storageMode: 'local_device',
    externalRequirements: [
      {
        name: 'Gemini AI (Mom’s Helper, Snap & Cook, Translation)',
        envVar: 'GEMINI_API_KEY',
        configured: aiConfigured,
        note: aiConfigured
          ? 'Connected on the server via GEMINI_API_KEY.'
          : 'Add GEMINI_API_KEY in server environment secrets to activate live AI responses, dish photo recognition, and real-time recipe translation.',
      },
      {
        name: 'YouTube Embedded Cooking Tutorials',
        envVar: 'YOUTUBE_API_KEY',
        configured: youtubeConfigured,
        note: youtubeConfigured
          ? 'Connected. Recipe pages search real embeddable YouTube cooking tutorials automatically.'
          : 'Optional. Add YOUTUBE_API_KEY (YouTube Data API v3) to load embedded video search results automatically. Direct “Watch on YouTube” search links and manual YouTube URL embeds work right now.',
      },
      {
        name: `Feedback Email Delivery (${FEEDBACK_RECIPIENT})`,
        envVar: 'EMAILJS_SERVICE_ID / EMAILJS_TEMPLATE_ID / EMAILJS_PUBLIC_KEY or FORMSUBMIT_ENABLED=true',
        configured: emailCfg.configured,
        note: emailCfg.configured
          ? `Connected via ${emailCfg.provider === 'emailjs' ? 'EmailJS' : 'FormSubmit'} delivering to ${FEEDBACK_RECIPIENT}.`
          : `Not configured. Set EmailJS credentials (or FORMSUBMIT_ENABLED=true) in server environment variables to deliver feedback emails directly to ${FEEDBACK_RECIPIENT}. Until configured, messages are never falsely marked as emailed.`,
      },
      {
        name: 'Cloud Database & Cross-Device Sync',
        envVar: 'Firebase / Supabase',
        configured: false,
        note: 'Not connected. Recipes, favorites, personal recipe books, reviews, meal plans, passport stamps, and feedback are saved locally in this browser.',
      },
      {
        name: 'Cloud Authentication, Email Verification & Google OAuth',
        envVar: 'Firebase Auth / Supabase Auth + SMTP',
        configured: false,
        note: 'Not connected. Password reset emails, email verification links, and Google Sign-In require configuring an external authentication provider.',
      },
      {
        name: 'Web Push Notifications (Background Delivery)',
        envVar: 'VAPID Keys / FCM',
        configured: false,
        note: 'Browser-local notification preferences and in-app monthly release alerts are active. Background push delivery requires a push service key pair.',
      },
    ],
  });
});

app.get('/api/youtube/search', async (req: Request, res: Response) => {
  const rawQuery = getSafeString(req.query.q, 140);
  if (!rawQuery) {
    res.status(400).json({ error: 'Query parameter q is required.' });
    return;
  }

  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(rawQuery)}`;
  if (!isYouTubeConfigured()) {
    res.json({
      configured: false,
      query: rawQuery,
      searchUrl,
      videos: [],
      message:
        'Automatic embedded video search requires YOUTUBE_API_KEY on the server. Use the Watch on YouTube link below or paste a real YouTube tutorial URL to watch inline.',
    });
    return;
  }

  try {
    const apiKey = process.env.YOUTUBE_API_KEY!.trim();
    const url = new URL('https://www.googleapis.com/youtube/v3/search');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('type', 'video');
    url.searchParams.set('videoEmbeddable', 'true');
    url.searchParams.set('safeSearch', 'strict');
    url.searchParams.set('maxResults', '4');
    url.searchParams.set('q', rawQuery);
    url.searchParams.set('key', apiKey);

    const ytRes = await fetch(url.toString());
    if (!ytRes.ok) {
      res.status(502).json({
        configured: true,
        query: rawQuery,
        searchUrl,
        videos: [],
        message: 'Could not reach YouTube Data API right now. Use Watch on YouTube below.',
      });
      return;
    }
    const data = (await ytRes.json()) as {
      items?: {
        id?: { videoId?: string };
        snippet?: {
          title?: string;
          channelTitle?: string;
          publishedAt?: string;
          thumbnails?: { medium?: { url?: string } };
        };
      }[];
    };
    const videos = (data.items ?? [])
      .filter((item) => Boolean(item.id?.videoId))
      .map((item) => ({
        videoId: item.id!.videoId!,
        title: item.snippet?.title ?? 'Cooking Tutorial',
        channelTitle: item.snippet?.channelTitle ?? 'YouTube Creator',
        publishedAt: item.snippet?.publishedAt?.slice(0, 10) ?? '',
        thumbnailUrl: item.snippet?.thumbnails?.medium?.url ?? '',
        watchUrl: `https://www.youtube.com/watch?v=${encodeURIComponent(item.id!.videoId!)}`,
      }));

    res.json({
      configured: true,
      query: rawQuery,
      searchUrl,
      videos,
    });
  } catch (err) {
    console.error('YouTube search error:', err);
    res.status(502).json({
      configured: true,
      query: rawQuery,
      searchUrl,
      videos: [],
      message: 'Failed to search YouTube tutorials right now.',
    });
  }
});

app.post('/api/feedback/send', async (req: Request, res: Response) => {
  const name = getSafeString(req.body?.name, 120);
  const email = getSafeString(req.body?.email, 160);
  const category = getSafeString(req.body?.category, 40) || 'feedback';
  const subject = getSafeString(req.body?.subject, 160);
  const message = getSafeString(req.body?.message, 3000);

  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({
      delivered: false,
      message: 'Please provide your name, a valid email address, and your message.',
    });
    return;
  }

  const emailCfg = getEmailDeliveryConfig();
  if (!emailCfg.configured) {
    res.status(503).json({
      delivered: false,
      configured: false,
      recipient: FEEDBACK_RECIPIENT,
      message: `Email delivery to ${FEEDBACK_RECIPIENT} is not configured on the server yet. Configure EmailJS (EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, EMAILJS_PUBLIC_KEY) or set FORMSUBMIT_ENABLED=true in server environment variables. No email was sent.`,
    });
    return;
  }

  const fullSubject = `[Mom's Hand ${category.toUpperCase()}] ${subject || `Message from ${name}`}`;

  try {
    if (emailCfg.provider === 'emailjs') {
      const ejRes = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: process.env.EMAILJS_SERVICE_ID!.trim(),
          template_id: process.env.EMAILJS_TEMPLATE_ID!.trim(),
          user_id: process.env.EMAILJS_PUBLIC_KEY!.trim(),
          template_params: {
            to_email: FEEDBACK_RECIPIENT,
            from_name: name,
            from_email: email,
            category,
            subject: fullSubject,
            message,
          },
        }),
      });
      if (!ejRes.ok) {
        const text = await ejRes.text().catch(() => '');
        console.error('EmailJS error:', ejRes.status, text);
        res.status(502).json({
          delivered: false,
          configured: true,
          message: `EmailJS rejected the delivery request (status ${ejRes.status}). Please verify your EmailJS template and keys.`,
        });
        return;
      }
      res.json({
        delivered: true,
        provider: 'EmailJS',
        recipient: FEEDBACK_RECIPIENT,
        message: `Your message has been delivered to ${FEEDBACK_RECIPIENT} via EmailJS.`,
      });
      return;
    }

    // FormSubmit AJAX delivery
    const fsRes = await fetch(`https://formsubmit.co/ajax/${FEEDBACK_RECIPIENT}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name,
        email,
        _replyto: email,
        _subject: fullSubject,
        category,
        message,
      }),
    });
    const fsData = (await fsRes.json().catch(() => ({}))) as { success?: string | boolean; message?: string };
    if (!fsRes.ok || String(fsData.success).toLowerCase() === 'false') {
      res.status(502).json({
        delivered: false,
        configured: true,
        message:
          fsData.message ||
          `FormSubmit could not deliver to ${FEEDBACK_RECIPIENT}. If this is the first submission, confirm the activation email sent to ${FEEDBACK_RECIPIENT}.`,
      });
      return;
    }

    res.json({
      delivered: true,
      provider: 'FormSubmit',
      recipient: FEEDBACK_RECIPIENT,
      message: `Your message has been sent to ${FEEDBACK_RECIPIENT} via FormSubmit.`,
    });
  } catch (err) {
    console.error('Feedback email delivery error:', err);
    res.status(502).json({
      delivered: false,
      configured: true,
      message: 'Network error while attempting to send your email. Please try again shortly.',
    });
  }
});

app.post('/api/ai/helper', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message:
        'Mom’s Helper AI is not connected because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const message = getSafeString(req.body?.message, 2000);
  const language = getSafeString(req.body?.language, 64) || 'English';
  const recipeContext = getSafeString(req.body?.recipeContext, 2000);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];

  if (!message) {
    res.status(400).json({ error: 'Message is required.' });
    return;
  }

  const formattedHistory: { role: string; text: string }[] = history
    .filter(
      (item: unknown): item is { role: string; text: string } =>
        Boolean(item && typeof item === 'object' && 'role' in item && 'text' in item)
    )
    .map((item: { role: string; text: string }) => ({
      role: item.role === 'assistant' ? 'Assistant' : 'User',
      text: getSafeString(item.text, 1200),
    }))
    .filter((item: { role: string; text: string }) => item.text.length > 0);

  const systemInstruction = [
    "You are Mom's Helper, the warm, practical, culturally respectful cooking assistant inside the Mom's Hand worldwide cooking platform.",
    `Always respond in ${language}. Keep answers well-structured, concise, encouraging, and easy for beginners to follow.`,
    'You help users: (1) navigate Mom’s Hand features (Countries directory, What’s in My Kitchen, Snap & Cook, Cooking Mode, Meal Planner, Secret Recipe Book, Cook on a Budget, Kitchen Passport, Measurement Converter, Community Kitchen, Feedback), (2) cook step-by-step, (3) suggest meals from available ingredients, (4) recommend ingredient substitutions and explain flavor/texture impact, (5) convert measurements and explain techniques, (6) share cultural food background respectfully, and (7) give accurate food safety advice (internal cooking temperatures, cross-contamination, safe storage, allergen awareness).',
    'Never invent guaranteed local grocery prices; remind users prices vary by region and season.',
    recipeContext ? `Current recipe context:\n${recipeContext}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const prompt =
    formattedHistory.length > 0
      ? `${formattedHistory.map((h: { role: string; text: string }) => `${h.role}: ${h.text}`).join('\n')}\nUser: ${message}`
      : message;

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
    });
    res.json({
      reply: interaction.output_text?.trim() || 'I could not generate a response right now. Please try rephrasing your question.',
      model: MODEL_NAME,
    });
  } catch (err) {
    console.error('AI helper error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: 'Mom’s Helper could not reach the AI service right now. Please verify your API key and try again.',
    });
  }
});

app.post('/api/ai/snap-cook', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message:
        'Snap & Cook image recognition is not connected because GEMINI_API_KEY is not configured on the server.',
    });
    return;
  }

  const rawData = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  const mimeTypeRaw = getSafeString(req.body?.mimeType, 64) || 'image/jpeg';
  const language = getSafeString(req.body?.language, 64) || 'English';
  const userCorrection = getSafeString(req.body?.userCorrection, 400);

  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
  const mimeType = allowedMimes.has(mimeTypeRaw) ? mimeTypeRaw : 'image/jpeg';

  const base64Data = rawData.includes(',') ? rawData.split(',')[1] : rawData;
  if (!base64Data || base64Data.length < 100 || base64Data.length > 8 * 1024 * 1024) {
    res.status(400).json({ error: 'Please upload a valid image under 6 MB.' });
    return;
  }

  const promptText = [
    `Analyze this food or ingredient photograph. Respond in ${language}.`,
    userCorrection
      ? `The user corrected a prior identification with this note: "${userCorrection}". Incorporate their correction carefully.`
      : '',
    'Identify whether it shows raw ingredients or a prepared dish, list possible dishes, list visible ingredients, and suggest practical recipe ideas with brief cultural context and food safety notes where relevant.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64Data,
        },
        {
          type: 'text',
          text: promptText,
        },
      ],
      system_instruction:
        'You are a careful culinary image recognition assistant. Never claim 100% certainty when visually ambiguous—list likely possibilities and remind users they can correct any misidentification.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            photoType: { type: 'string' },
            possibleDishes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  origin: { type: 'string' },
                  likelihood: { type: 'string' },
                  description: { type: 'string' },
                },
                required: ['name', 'origin', 'likelihood', 'description'],
              },
            },
            detectedIngredients: {
              type: 'array',
              items: { type: 'string' },
            },
            suggestedMeals: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  whyItFits: { type: 'string' },
                  prepTime: { type: 'string' },
                },
                required: ['title', 'whyItFits', 'prepTime'],
              },
            },
            uncertaintyNote: { type: 'string' },
          },
          required: ['photoType', 'possibleDishes', 'detectedIngredients', 'suggestedMeals', 'uncertaintyNote'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ result: parsed, model: MODEL_NAME });
  } catch (err) {
    console.error('Snap & Cook error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: 'Could not analyze the image right now. Please try another clear photo or check the server AI key.',
    });
  }
});

app.post('/api/ai/translate', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'TRANSLATION_UNAVAILABLE',
      message:
        'Live recipe translation is unavailable because GEMINI_API_KEY is not configured. Showing original recipe text.',
    });
    return;
  }

  const targetLanguage = getSafeString(req.body?.targetLanguage, 64);
  const recipe = req.body?.recipe;
  if (!targetLanguage || !recipe || typeof recipe !== 'object') {
    res.status(400).json({ error: 'targetLanguage and recipe object are required.' });
    return;
  }

  const payload = {
    title: getSafeString(recipe.title, 200),
    summary: getSafeString(recipe.summary, 600),
    culturalHistory: getSafeString(recipe.culturalHistory, 1800),
    ingredients: Array.isArray(recipe.ingredients)
      ? recipe.ingredients.slice(0, 40).map((i: unknown) => {
          const obj = i as Record<string, unknown>;
          return {
            name: getSafeString(obj?.name, 160),
            unit: getSafeString(obj?.unit, 60),
            notes: getSafeString(obj?.notes, 200),
          };
        })
      : [],
    instructions: Array.isArray(recipe.instructions)
      ? recipe.instructions.slice(0, 30).map((s: unknown) => getSafeString(s, 700))
      : [],
    tips: Array.isArray(recipe.tips)
      ? recipe.tips.slice(0, 12).map((t: unknown) => getSafeString(t, 400))
      : [],
    commonMistakes: Array.isArray(recipe.commonMistakes)
      ? recipe.commonMistakes.slice(0, 12).map((m: unknown) => getSafeString(m, 400))
      : [],
    foodSafety: getSafeString(recipe.foodSafety, 500),
  };

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Translate every string value in this recipe JSON accurately and naturally into ${targetLanguage}, keeping culinary terms respectful (preserve traditional dish names alongside explanations where helpful) and preserving exact array lengths and structure.\n\n${JSON.stringify(payload)}`,
      system_instruction:
        'You are a professional culinary translator. Preserve exact JSON keys and array counts. Output valid JSON only.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            summary: { type: 'string' },
            culturalHistory: { type: 'string' },
            ingredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  unit: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['name', 'unit', 'notes'],
              },
            },
            instructions: { type: 'array', items: { type: 'string' } },
            tips: { type: 'array', items: { type: 'string' } },
            commonMistakes: { type: 'array', items: { type: 'string' } },
            foodSafety: { type: 'string' },
          },
          required: ['title', 'summary', 'culturalHistory', 'ingredients', 'instructions', 'tips', 'commonMistakes', 'foodSafety'],
        },
      },
    });
    const translated = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json({ translated, targetLanguage, provider: 'Gemini AI' });
  } catch (err) {
    console.error('Translation error:', err);
    res.status(502).json({
      error: 'TRANSLATION_FAILED',
      message: 'Translation failed. Showing original recipe text.',
    });
  }
});

app.post('/api/ai/substitute', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'AI substitution advisor requires GEMINI_API_KEY on the server.',
    });
    return;
  }

  const ingredient = getSafeString(req.body?.ingredient, 160);
  const dishContext = getSafeString(req.body?.dishContext, 300);
  const dietary = getSafeString(req.body?.dietary, 160);
  const language = getSafeString(req.body?.language, 64) || 'English';

  if (!ingredient) {
    res.status(400).json({ error: 'Ingredient is required.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Suggest 3 to 4 practical substitutes for "${ingredient}"${dishContext ? ` when making "${dishContext}"` : ''}${dietary ? ` (${dietary} friendly)` : ''}. Respond in ${language}. For each substitute explain ratio, flavor impact, texture impact, and preparation adjustment.`,
      system_instruction: 'Return clear structured JSON for ingredient substitutions.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            original: { type: 'string' },
            substitutes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  ratio: { type: 'string' },
                  flavorImpact: { type: 'string' },
                  textureImpact: { type: 'string' },
                  preparationTip: { type: 'string' },
                },
                required: ['name', 'ratio', 'flavorImpact', 'textureImpact', 'preparationTip'],
              },
            },
          },
          required: ['original', 'substitutes'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('Substitution AI error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: 'Could not generate AI substitutions right now.',
    });
  }
});

app.post('/api/ai/budget', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message: 'Budget meal AI recommendations require GEMINI_API_KEY on the server.',
    });
    return;
  }

  const budget = Number(req.body?.budget) || 15;
  const currency = getSafeString(req.body?.currency, 10) || 'USD';
  const region = getSafeString(req.body?.region, 120) || 'General';
  const ingredients = getSafeString(req.body?.ingredients, 500);
  const language = getSafeString(req.body?.language, 64) || 'English';

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Suggest 3 nourishing, affordable home-cooked meals targeting roughly ${budget} ${currency} in region "${region}". Pantry items already available: "${ingredients || 'none listed'}". Respond in ${language}. Include approximate ingredient swaps for affordability and emphasize that any price ranges are rough educational estimates, never guaranteed local prices.`,
      system_instruction: 'Return clear structured JSON for budget cooking recommendations.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            disclaimer: { type: 'string' },
            suggestions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  origin: { type: 'string' },
                  estimatedRange: { type: 'string' },
                  affordableSwaps: { type: 'string' },
                  whyBudgetFriendly: { type: 'string' },
                },
                required: ['title', 'origin', 'estimatedRange', 'affordableSwaps', 'whyBudgetFriendly'],
              },
            },
          },
          required: ['disclaimer', 'suggestions'],
        },
      },
    });
    res.json({ result: JSON.parse(interaction.output_text?.trim() || '{}') });
  } catch (err) {
    console.error('Budget AI error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: 'Could not generate budget meal recommendations right now.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mom's Hand server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
