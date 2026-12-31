import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';

app.use(express.json({ limit: '10mb' }));

function hasValidGeminiKey(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

function getGeminiClient(): GoogleGenAI | null {
  if (!hasValidGeminiKey()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Audio TTS requires v1beta; create once at module scope when key is present
const audioAi: GoogleGenAI | null = hasValidGeminiKey()
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!.trim(),
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function getAudioClient(): GoogleGenAI | null {
  if (audioAi) return audioAi;
  if (!hasValidGeminiKey()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    apiVersion: 'v1beta',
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

type OAuthProvider = 'google' | 'apple' | 'azure' | 'github' | 'yahoo';
const ALLOWED_OAUTH_PROVIDERS = new Set<OAuthProvider>(['google', 'apple', 'azure', 'github', 'yahoo']);

function getSupabaseConfig(): { url: string; anonKey: string; serviceKey: string; configured: boolean } {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return {
    url,
    anonKey,
    serviceKey,
    configured: Boolean(url.startsWith('https://') && anonKey.length > 10),
  };
}

function getEnabledOAuthProviders(): OAuthProvider[] {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return [];
  const raw = (process.env.SUPABASE_ENABLED_PROVIDERS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((p) => p.trim().toLowerCase() as OAuthProvider)
    .filter((p): p is OAuthProvider => ALLOWED_OAUTH_PROVIDERS.has(p));
}

function isRewardProgramActive(): boolean {
  return (process.env.REWARD_PROGRAM_ACTIVE || '').trim().toLowerCase() === 'true';
}

function getAdminEmails(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || FEEDBACK_RECIPIENT;
  return new Set(
    raw
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password123',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty123',
  'letmein123',
  'welcome123',
  'admin1234',
  'momshand123',
]);

function validateStrongPassword(password: string): { valid: boolean; issues: string[] } {
  const issues: string[] = [];
  if (password.length < 12) issues.push('At least 12 characters required.');
  if (!(/[a-z]/.test(password) && /[A-Z]/.test(password))) {
    issues.push('Include both uppercase and lowercase letters.');
  }
  if (!/\d/.test(password)) issues.push('Include at least one number.');
  if (!/[^A-Za-z0-9]/.test(password)) issues.push('Include at least one special symbol.');
  if (COMMON_WEAK_PASSWORDS.has(password.toLowerCase())) {
    issues.push('Choose a password that is not commonly guessed.');
  }
  return { valid: issues.length === 0, issues };
}

// Sliding-window login rate limiter (5 failed attempts / 15 min per IP+email)
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;
const loginAttempts = new Map<string, number[]>();

function checkAndRecordLoginAttempt(key: string, recordFailure: boolean): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const now = Date.now();
  const prev = (loginAttempts.get(key) || []).filter((ts) => now - ts < LOGIN_WINDOW_MS);
  if (recordFailure) prev.push(now);
  loginAttempts.set(key, prev);
  if (prev.length >= LOGIN_MAX_ATTEMPTS) {
    const oldest = prev[0];
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + LOGIN_WINDOW_MS - now) / 1000)),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, LOGIN_MAX_ATTEMPTS - prev.length),
    retryAfterSeconds: 0,
  };
}

// In-memory SHA-256 photo hash registry & submission timestamps for duplicate/fraud checks
const knownPhotoHashes = new Map<string, { recipeTitle: string; countryCode: string; submittedAt: string }>();
const recentUserSubmissions = new Map<string, number[]>();

app.get('/api/status', (_req: Request, res: Response) => {
  const aiConfigured = hasValidGeminiKey();
  const youtubeConfigured = isYouTubeConfigured();
  const emailCfg = getEmailDeliveryConfig();
  const supaCfg = getSupabaseConfig();
  const enabledOAuthProviders = getEnabledOAuthProviders();
  const rewardProgramActive = isRewardProgramActive();

  res.json({
    aiConfigured,
    ttsConfigured: aiConfigured,
    companionConfigured: aiConfigured,
    translationConfigured: aiConfigured,
    snapCookConfigured: aiConfigured,
    youtubeConfigured,
    supabaseConfigured: supaCfg.configured,
    enabledOAuthProviders,
    rewardProgramActive,
    photoStorageMode: supaCfg.configured ? 'supabase_private_bucket' : 'local_device',
    cloudDatabaseConfigured: supaCfg.configured,
    cloudAuthConfigured: supaCfg.configured,
    emailServiceConfigured: emailCfg.configured,
    emailProvider: emailCfg.provider,
    feedbackRecipient: FEEDBACK_RECIPIENT,
    storageMode: supaCfg.configured ? 'supabase_cloud' : 'local_device',
    externalRequirements: [
      {
        name: 'Gemini AI (Cooking Companion, Voice TTS, Photo Proof Assist, Translation)',
        envVar: 'GEMINI_API_KEY',
        configured: aiConfigured,
        note: aiConfigured
          ? 'Connected on the server via GEMINI_API_KEY (including neural TTS and photo proof visual review).'
          : 'Add GEMINI_API_KEY in server environment secrets to activate the AI Cooking Companion, neural voice instructions, AI-assisted food photo review, and real-time translation.',
      },
      {
        name: 'Supabase Auth, PostgreSQL Database & Private Photo Storage',
        envVar: 'SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY',
        configured: supaCfg.configured,
        note: supaCfg.configured
          ? 'Connected. Apply /supabase/schema.sql to enforce Row Level Security, private photo proofs, RBAC admin roles, and unique reward-claim constraints.'
          : 'Not connected. Apply /supabase/schema.sql in a Supabase project and add SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to enable cloud auth, email verification, OTP recovery, 2FA/MFA, device sessions, cross-device passport sync, and private signed photo storage.',
      },
      {
        name: 'OAuth Sign-In Providers (Google, Apple, Microsoft, GitHub, Yahoo)',
        envVar: 'SUPABASE_ENABLED_PROVIDERS',
        configured: enabledOAuthProviders.length > 0,
        note:
          enabledOAuthProviders.length > 0
            ? `Enabled providers: ${enabledOAuthProviders.join(', ')}.`
            : 'No OAuth providers configured. Buttons stay hidden until you configure them in Supabase Auth and list them in SUPABASE_ENABLED_PROVIDERS (comma-separated subset of google,apple,azure,github,yahoo).',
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
          : `Not configured. Set EmailJS credentials (or FORMSUBMIT_ENABLED=true) in server environment variables to deliver feedback emails directly to ${FEEDBACK_RECIPIENT}.`,
      },
      {
        name: 'World Food Explorer 500 ETB Reward Program',
        envVar: 'REWARD_PROGRAM_ACTIVE',
        configured: rewardProgramActive,
        note: rewardProgramActive
          ? 'Applications open for members with >100 admin-verified countries. Payouts are reviewed and recorded manually by admins—no automatic transfers or bank info collection.'
          : 'Disabled until official rules, verified database, and regulated manual payout workflow are approved. Set REWARD_PROGRAM_ACTIVE=true when ready.',
      },
      {
        name: 'Web Push Notifications (Background Delivery)',
        envVar: 'VAPID Keys / FCM',
        configured: false,
        note: 'Browser-local notification preferences and in-app alerts are active. Background push delivery requires a push service key pair.',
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

// AI Cooking Companion: interactive step-by-step cooking instructor
app.post('/api/ai/companion', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message:
        'The AI Cooking Companion requires GEMINI_API_KEY configured on the server. Add the secret in Settings > Secrets to enable live coaching, answers, and translations.',
    });
    return;
  }

  const actionRaw = getSafeString(req.body?.action, 32) || 'ask';
  const action = ['guide', 'explain', 'ask', 'substitute', 'translate_step'].includes(actionRaw)
    ? actionRaw
    : 'ask';
  const language = getSafeString(req.body?.language, 64) || 'English';
  const question = getSafeString(req.body?.question, 1500);
  const recipeTitle = getSafeString(req.body?.recipeTitle, 200);
  const countryName = getSafeString(req.body?.countryName, 120);
  const servings = Number(req.body?.servings) || 4;
  const stepIndex = Number(req.body?.stepIndex) || 0;
  const totalSteps = Number(req.body?.totalSteps) || 1;
  const currentStep = getSafeString(req.body?.currentStep, 1200);
  const ingredientsList = getSafeString(req.body?.ingredientsList, 2500);
  const culturalHistory = getSafeString(req.body?.culturalHistory, 900);
  const foodSafety = getSafeString(req.body?.foodSafety, 500);
  const history = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];

  const formattedHistory: { role: string; text: string }[] = history
    .filter(
      (item: unknown): item is { role: string; text: string } =>
        Boolean(item && typeof item === 'object' && 'role' in item && 'text' in item)
    )
    .map((item: { role: string; text: string }) => ({
      role: item.role === 'assistant' ? 'Instructor' : 'Cook',
      text: getSafeString(item.text, 800),
    }))
    .filter((item: { role: string; text: string }) => item.text.length > 0);

  let taskPrompt = '';
  if (action === 'guide') {
    taskPrompt = `Coach the home cook warmly through Step ${stepIndex + 1} of ${totalSteps} for "${recipeTitle}" (${countryName}). Give clear spoken-style instructions, sensory cues (aroma, texture, color), one short practical tip, and a relevant food safety reminder.`;
  } else if (action === 'explain') {
    taskPrompt = `Explain Step ${stepIndex + 1} of "${recipeTitle}" in greater depth: explain the cooking technique, why it matters, exact visual/texture cues, how to measure the key ingredients accurately for ${servings} servings, and one beginner mistake to avoid.`;
  } else if (action === 'substitute') {
    taskPrompt = `Suggest practical, realistic ingredient substitutions relevant to Step ${stepIndex + 1} and the ingredients of "${recipeTitle}" (${countryName}). Explain how each substitution changes flavor or texture and adjust the ratio if needed.`;
  } else if (action === 'translate_step') {
    taskPrompt = `Accurately and naturally translate the current cooking step instruction into ${language} while preserving traditional dish/ingredient names with brief context if helpful. Keep spokenText concise and natural to read aloud.`;
  } else {
    taskPrompt = question
      ? `The cook asks while on Step ${stepIndex + 1} of "${recipeTitle}": "${question}". Answer warmly, accurately, and practically so they can keep cooking right away.`
      : `Give helpful coaching for Step ${stepIndex + 1} of "${recipeTitle}".`;
  }

  const systemInstruction = [
    "You are Mom's Hand AI Cooking Companion — a calm, experienced, culturally respectful real-time cooking instructor guiding a home cook hands-free in their kitchen.",
    `CRITICAL: Respond strictly in ${language}. All JSON field values must be written naturally in ${language}.`,
    'Keep spokenText clear, conversational, and concise (2 to 4 short sentences) with no markdown symbols, asterisks, or emojis so text-to-speech reads it smoothly.',
    'Always include accurate food safety advice when raw meat, poultry, eggs, seafood, hot oil, or high heat are involved.',
    'Never invent guaranteed store prices.',
  ].join('\n');

  const contextBlock = [
    `Recipe: ${recipeTitle} (${countryName}) · Scaled to ${servings} servings`,
    `Step ${stepIndex + 1} of ${totalSteps}: ${currentStep}`,
    ingredientsList ? `Ingredients:\n${ingredientsList}` : '',
    culturalHistory ? `Cultural note: ${culturalHistory}` : '',
    foodSafety ? `Food safety note: ${foodSafety}` : '',
    formattedHistory.length > 0
      ? `Recent conversation:\n${formattedHistory.map((h) => `${h.role}: ${h.text}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `${contextBlock}\n\nTask:\n${taskPrompt}`,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Full written coaching response shown on screen.',
            },
            spokenText: {
              type: 'string',
              description: 'Concise, natural plain-text version ideal for voice playback (no markdown).',
            },
            tip: {
              type: 'string',
              description: 'One short practical cooking tip (empty string if not needed).',
            },
            safetyReminder: {
              type: 'string',
              description: 'Short food/kitchen safety reminder relevant to this step (empty string if none).',
            },
            substitutionNote: {
              type: 'string',
              description: 'Brief substitution tip if applicable (empty string if not needed).',
            },
          },
          required: ['reply', 'spokenText', 'tip', 'safetyReminder', 'substitutionNote'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      reply?: string;
      spokenText?: string;
      tip?: string;
      safetyReminder?: string;
      substitutionNote?: string;
    };

    res.json({
      reply: parsed.reply?.trim() || currentStep,
      spokenText: parsed.spokenText?.trim() || parsed.reply?.trim() || currentStep,
      tip: parsed.tip?.trim() || '',
      safetyReminder: parsed.safetyReminder?.trim() || '',
      substitutionNote: parsed.substitutionNote?.trim() || '',
      language,
      action,
      model: MODEL_NAME,
    });
  } catch (err) {
    console.error('AI Cooking Companion error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: 'The AI Cooking Companion could not respond right now. Please try again in a moment.',
    });
  }
});

// Real neural TTS via Gemini 3.8 Flash Lite TTS (unary WAV output)
app.post('/api/ai/tts', async (req: Request, res: Response) => {
  const client = getAudioClient();
  if (!client) {
    res.status(503).json({
      error: 'TTS_UNAVAILABLE',
      message: 'Neural AI voice requires GEMINI_API_KEY on the server. Using browser voice instead.',
    });
    return;
  }

  const text = getSafeString(req.body?.text, 1200);
  const langCode = getSafeString(req.body?.langCode, 20) || 'en-US';
  const voiceRaw = getSafeString(req.body?.voice, 24) || 'Kore';
  const allowedVoices = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
  const voice = allowedVoices.has(voiceRaw) ? voiceRaw : 'Kore';

  if (!text) {
    res.status(400).json({ error: 'Text is required for speech generation.' });
    return;
  }

  try {
    const interaction = await client.interactions.create({
      model: TTS_MODEL_NAME,
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, clear, encouraging home cooking instructor speaking at a comfortable steady pace',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: langCode,
            voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({
        error: 'TTS_EMPTY_AUDIO',
        message: 'AI voice did not return audio data. Falling back to browser speech.',
      });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
      provider: 'Gemini Neural Voice',
      model: TTS_MODEL_NAME,
    });
  } catch (err) {
    console.error('AI TTS error:', err);
    res.status(502).json({
      error: 'TTS_REQUEST_FAILED',
      message: 'Could not generate AI voice for this language right now. Using browser voice fallback.',
    });
  }
});

// Generate a complete traditional dish guide for any of the 196 countries in the world challenge
app.post('/api/ai/country-dish', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'AI_UNAVAILABLE',
      message:
        'Generating a traditional recipe guide for countries outside the curated 50-dish archive requires GEMINI_API_KEY on the server.',
    });
    return;
  }

  const countryName = getSafeString(req.body?.countryName, 120);
  const countryCode = getSafeString(req.body?.countryCode, 6) || 'GL';
  const continent = getSafeString(req.body?.continent, 40) || 'Africa';
  const language = getSafeString(req.body?.language, 64) || 'English';

  if (!countryName) {
    res.status(400).json({ error: 'countryName is required.' });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: `Create one authentic, widely beloved traditional home-cooked dish recipe from ${countryName} (${continent}). Respond in ${language}, keeping the traditional dish name respectful and accurate. Include realistic measurements, clear step-by-step instructions (5 to 8 steps), cultural background, helpful tips, substitutions, and food safety guidance.`,
      system_instruction:
        'You are a respectful worldwide culinary archivist. Output well-tested authentic traditional home recipes as valid JSON matching the schema exactly. Never invent absurd or culturally inaccurate dishes.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            nativeTitle: { type: 'string' },
            summary: { type: 'string' },
            culturalHistory: { type: 'string' },
            category: { type: 'string' },
            difficulty: { type: 'string' },
            prepMinutes: { type: 'number' },
            cookMinutes: { type: 'number' },
            servings: { type: 'number' },
            dietaryTags: { type: 'array', items: { type: 'string' } },
            allergens: { type: 'array', items: { type: 'string' } },
            ingredients: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  amount: { type: 'number' },
                  unit: { type: 'string' },
                  notes: { type: 'string' },
                },
                required: ['name', 'amount', 'unit', 'notes'],
              },
            },
            instructions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  instruction: { type: 'string' },
                  timerMinutes: { type: 'number' },
                  safetyNote: { type: 'string' },
                },
                required: ['instruction'],
              },
            },
            substitutions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  ingredient: { type: 'string' },
                  alternative: { type: 'string' },
                  flavorEffect: { type: 'string' },
                  textureEffect: { type: 'string' },
                  prepAdjustment: { type: 'string' },
                },
                required: ['ingredient', 'alternative', 'flavorEffect', 'textureEffect', 'prepAdjustment'],
              },
            },
            tips: { type: 'array', items: { type: 'string' } },
            commonMistakes: { type: 'array', items: { type: 'string' } },
            foodSafety: { type: 'string' },
          },
          required: [
            'title',
            'summary',
            'culturalHistory',
            'category',
            'difficulty',
            'prepMinutes',
            'cookMinutes',
            'servings',
            'ingredients',
            'instructions',
            'tips',
            'commonMistakes',
            'foodSafety',
          ],
        },
      },
    });

    const raw = JSON.parse(interaction.output_text?.trim() || '{}');
    const validCategories = new Set(['Breakfast', 'Lunch', 'Dinner', 'Desserts', 'Drinks']);
    const validDiffs = new Set(['Beginner', 'Intermediate', 'Traditional Craft']);
    const normalizedCategory = validCategories.has(raw.category) ? raw.category : 'Dinner';
    const normalizedDiff = validDiffs.has(raw.difficulty) ? raw.difficulty : 'Intermediate';

    res.json({
      recipe: {
        id: `ai-${countryCode.toLowerCase()}-${Date.now()}`,
        slug: `ai-${countryCode.toLowerCase()}-${Date.now()}`,
        title: raw.title || `Traditional ${countryName} Dish`,
        nativeTitle: raw.nativeTitle || undefined,
        countryCode,
        countryName,
        continent,
        category: normalizedCategory,
        difficulty: normalizedDiff,
        prepMinutes: Math.max(5, Math.min(240, Number(raw.prepMinutes) || 20)),
        cookMinutes: Math.max(5, Math.min(360, Number(raw.cookMinutes) || 35)),
        servings: Math.max(1, Math.min(16, Number(raw.servings) || 4)),
        summary: raw.summary || `Traditional home-cooked dish from ${countryName}.`,
        culturalHistory: raw.culturalHistory || `A celebrated recipe shared across tables in ${countryName}.`,
        season: 'All Year',
        plateTheme: {
          bgFrom: '#1f1e1c',
          bgTo: '#3a342c',
          accent: '#f5efe6',
          monogram: countryCode.slice(0, 2).toUpperCase(),
          motif: 'pot',
        },
        dietaryTags: Array.isArray(raw.dietaryTags) ? raw.dietaryTags.slice(0, 4) : [],
        allergens: Array.isArray(raw.allergens) ? raw.allergens.slice(0, 4) : [],
        estimatedBudgetTier: 'Moderate',
        ingredients: Array.isArray(raw.ingredients) ? raw.ingredients : [],
        instructions: Array.isArray(raw.instructions) ? raw.instructions : [],
        substitutions: Array.isArray(raw.substitutions) ? raw.substitutions : [],
        tips: Array.isArray(raw.tips) ? raw.tips : [],
        commonMistakes: Array.isArray(raw.commonMistakes) ? raw.commonMistakes : [],
        foodSafety: raw.foodSafety || 'Cook all meats and eggs to safe internal temperatures and practice clean food prep.',
        sourceLabel: 'AI-Generated Cultural Guide (verify local ingredients & taste as you cook)',
      },
      model: MODEL_NAME,
    });
  } catch (err) {
    console.error('Country dish AI error:', err);
    res.status(502).json({
      error: 'AI_REQUEST_FAILED',
      message: `Could not generate a dish guide for ${countryName} right now. Please try another country or retry.`,
    });
  }
});

// ---- Auth Security, Rate Limiting & Supabase Auth Proxy Routes ----

app.get('/api/auth/providers', (_req: Request, res: Response) => {
  const supaCfg = getSupabaseConfig();
  const providers = getEnabledOAuthProviders();
  res.json({
    supabaseConfigured: supaCfg.configured,
    supabaseUrl: supaCfg.configured ? supaCfg.url : null,
    enabledProviders: providers,
    passwordPolicy: {
      minLength: 12,
      requireUpperAndLower: true,
      requireDigit: true,
      requireSymbol: true,
    },
  });
});

app.post('/api/auth/validate-password', (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  res.json(validateStrongPassword(password));
});

app.post('/api/auth/rate-check', (req: Request, res: Response) => {
  const email = getSafeString(req.body?.email, 160).toLowerCase();
  const recordFailure = Boolean(req.body?.recordFailure);
  const reset = Boolean(req.body?.reset);
  const clientIp = (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || 'local').trim();
  const key = `${clientIp}:${email || 'anon'}`;

  if (reset) {
    loginAttempts.delete(key);
    res.json({ allowed: true, remaining: LOGIN_MAX_ATTEMPTS, retryAfterSeconds: 0 });
    return;
  }

  res.json(checkAndRecordLoginAttempt(key, recordFailure));
});

app.post('/api/auth/supabase/signup', async (req: Request, res: Response) => {
  const supaCfg = getSupabaseConfig();
  if (!supaCfg.configured) {
    res.status(503).json({
      configured: false,
      message: 'Supabase Auth is not configured on the server yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to enable cloud accounts and email verification.',
    });
    return;
  }

  const email = getSafeString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const name = getSafeString(req.body?.name, 120);
  const pwCheck = validateStrongPassword(password);
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !pwCheck.valid) {
    res.status(400).json({ error: pwCheck.issues[0] || 'Valid email and strong password required.', issues: pwCheck.issues });
    return;
  }

  try {
    const r = await fetch(`${supaCfg.url}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supaCfg.anonKey,
      },
      body: JSON.stringify({ email, password, data: { display_name: name || email.split('@')[0] } }),
    });
    const data = (await r.json().catch(() => ({}))) as Record<string, unknown>;
    if (!r.ok) {
      res.status(r.status).json({ error: (data.msg || data.error_description || 'Signup failed.') as string });
      return;
    }
    res.json({
      configured: true,
      emailVerificationSent: true,
      user: data.user ?? null,
      message: 'Account created. Please check your email inbox to verify your address before signing in.',
    });
  } catch (err) {
    console.error('Supabase signup error:', err);
    res.status(502).json({ error: 'Could not reach Supabase Auth right now.' });
  }
});

app.post('/api/auth/supabase/login', async (req: Request, res: Response) => {
  const supaCfg = getSupabaseConfig();
  if (!supaCfg.configured) {
    res.status(503).json({
      configured: false,
      message: 'Supabase Auth is not configured on the server yet.',
    });
    return;
  }

  const email = getSafeString(req.body?.email, 160).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const clientIp = (req.headers['x-forwarded-for']?.toString().split(',')[0] || req.socket.remoteAddress || 'local').trim();
  const key = `${clientIp}:${email || 'anon'}`;

  const preCheck = checkAndRecordLoginAttempt(key, false);
  if (!preCheck.allowed) {
    res.status(429).json({
      error: `Too many failed sign-in attempts. Please wait ${preCheck.retryAfterSeconds} seconds and try again.`,
      retryAfterSeconds: preCheck.retryAfterSeconds,
    });
    return;
  }

  try {
    const r = await fetch(`${supaCfg.url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supaCfg.anonKey,
      },
      body: JSON.stringify({ email, password }),
    });
    const data = (await r.json().catch(() => ({}))) as {
      access_token?: string;
      expires_in?: number;
      user?: { id?: string; email?: string; email_confirmed_at?: string; user_metadata?: { display_name?: string } };
      error_description?: string;
      msg?: string;
    };
    if (!r.ok || !data.access_token) {
      checkAndRecordLoginAttempt(key, true);
      res.status(401).json({ error: data.error_description || data.msg || 'Invalid email or password.' });
      return;
    }

    loginAttempts.delete(key);
    const isAdmin = Boolean(data.user?.email && getAdminEmails().has(data.user.email.toLowerCase()));
    res.json({
      configured: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in ?? 3600,
      user: {
        id: data.user?.id ?? '',
        email: data.user?.email ?? email,
        name: data.user?.user_metadata?.display_name ?? email.split('@')[0],
        emailVerified: Boolean(data.user?.email_confirmed_at),
        isAdmin,
        role: isAdmin ? 'admin' : 'member',
      },
    });
  } catch (err) {
    console.error('Supabase login error:', err);
    res.status(502).json({ error: 'Could not reach Supabase Auth right now.' });
  }
});

app.post('/api/auth/supabase/recover', async (req: Request, res: Response) => {
  const supaCfg = getSupabaseConfig();
  if (!supaCfg.configured) {
    res.status(503).json({
      configured: false,
      message: 'One-time recovery codes & password reset emails require Supabase Auth + SMTP configured on the server.',
    });
    return;
  }

  const email = getSafeString(req.body?.email, 160).toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }

  try {
    await fetch(`${supaCfg.url}/auth/v1/recover`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supaCfg.anonKey,
      },
      body: JSON.stringify({ email }),
    });
    // Always return generic message to avoid account enumeration
    res.json({
      configured: true,
      message: 'If an account matches that email, a secure password recovery link or one-time code has been sent.',
    });
  } catch (err) {
    console.error('Supabase recover error:', err);
    res.status(502).json({ error: 'Could not send recovery request right now.' });
  }
});

app.post('/api/auth/supabase/logout-all', async (req: Request, res: Response) => {
  const supaCfg = getSupabaseConfig();
  if (!supaCfg.configured) {
    res.status(503).json({
      configured: false,
      message: 'Global cloud session revocation requires Supabase Auth. Local device sessions were cleared.',
    });
    return;
  }

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Missing Authorization bearer token.' });
    return;
  }

  try {
    await fetch(`${supaCfg.url}/auth/v1/logout?scope=global`, {
      method: 'POST',
      headers: {
        apikey: supaCfg.anonKey,
        Authorization: authHeader,
      },
    });
    res.json({ revoked: true });
  } catch (err) {
    console.error('Supabase logout-all error:', err);
    res.status(502).json({ error: 'Could not revoke all cloud sessions right now.' });
  }
});

// ---- Food Photo Proof Verification (SHA-256 Duplicate Check + Gemini Multimodal) ----

app.post('/api/passport/verify-photo', async (req: Request, res: Response) => {
  const rawData = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  const mimeTypeRaw = getSafeString(req.body?.mimeType, 64).toLowerCase() || 'image/jpeg';
  const recipeTitle = getSafeString(req.body?.recipeTitle, 180);
  const countryCode = getSafeString(req.body?.countryCode, 6).toUpperCase() || 'GL';
  const countryName = getSafeString(req.body?.countryName, 120) || 'Worldwide';
  const userId = getSafeString(req.body?.userId, 120) || 'local-user';
  const existingHashes = Array.isArray(req.body?.knownHashes)
    ? new Set(req.body.knownHashes.filter((h: unknown): h is string => typeof h === 'string').slice(0, 500))
    : new Set<string>();

  const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowedMimes.has(mimeTypeRaw)) {
    res.status(400).json({ error: 'Unsupported file type. Upload a JPEG, PNG, or WebP photograph.' });
    return;
  }

  const base64Data = rawData.includes(',') ? rawData.split(',')[1] : rawData;
  if (!base64Data || base64Data.length < 100 || base64Data.length > 8 * 1024 * 1024) {
    res.status(400).json({ error: 'Please upload a valid food photograph under 6 MB.' });
    return;
  }

  const imageBuffer = Buffer.from(base64Data, 'base64');
  if (imageBuffer.length > 6 * 1024 * 1024) {
    res.status(400).json({ error: 'Image exceeds the 6 MB maximum upload size.' });
    return;
  }

  const sha256Hash = crypto.createHash('sha256').update(imageBuffer).digest('hex');
  const duplicateInServer = knownPhotoHashes.has(sha256Hash);
  const duplicateInClient = existingHashes.has(sha256Hash);
  const duplicateDetected = duplicateInServer || duplicateInClient;

  const suspiciousFlags: string[] = [];
  if (duplicateDetected) {
    const prior = knownPhotoHashes.get(sha256Hash);
    suspiciousFlags.push(
      prior
        ? `Exact duplicate image hash already submitted for ${prior.recipeTitle} (${prior.countryCode}).`
        : 'Exact duplicate image hash detected in your previous submissions.'
    );
  }

  // Rapid submission burst detection (> 4 submissions in 10 minutes)
  const now = Date.now();
  const recent = (recentUserSubmissions.get(userId) || []).filter((ts) => now - ts < 10 * 60 * 1000);
  recent.push(now);
  recentUserSubmissions.set(userId, recent);
  if (recent.length > 4) {
    suspiciousFlags.push('Unusually rapid photo submission burst detected (over 4 uploads in 10 minutes).');
  }

  if (imageBuffer.length < 8 * 1024) {
    suspiciousFlags.push('Image file is unusually small/low-resolution and may be a thumbnail or icon.');
  }

  // Record hash for future duplicate detection
  if (!knownPhotoHashes.has(sha256Hash)) {
    knownPhotoHashes.set(sha256Hash, {
      recipeTitle: recipeTitle || 'Unknown Dish',
      countryCode,
      submittedAt: new Date().toISOString(),
    });
  }

  const ai = getGeminiClient();
  const disclaimer =
    'AI-assisted visual review checks whether the photo plausibly shows the selected dish. It cannot prove who cooked the food or verify ownership—every country stamp goes through human admin review before approval.';

  if (!ai) {
    res.json({
      sha256Hash,
      verification: {
        aiAvailable: false,
        matchScore: null,
        confidence: 'unavailable',
        observedFood: 'Manual review required (GEMINI_API_KEY not configured on server).',
        looksHomemadeOrPlated: 'unknown',
        reasoning: duplicateDetected
          ? 'Duplicate SHA-256 image hash detected. Flagged for admin fraud review.'
          : 'Image passed format, size, and SHA-256 duplicate checks. Queued for manual admin review.',
        duplicateDetected,
        suspiciousFlags,
        recommendedStatus: duplicateDetected ? 'rejected' : 'pending_review',
        disclaimer,
      },
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: [
        {
          type: 'image',
          mime_type: mimeTypeRaw,
          data: base64Data,
        },
        {
          type: 'text',
          text: `Inspect this uploaded photo proof submitted for the traditional dish "${recipeTitle}" from ${countryName} (${countryCode}). Assess honestly: (1) what food or object is visible, (2) whether it reasonably resembles "${recipeTitle}", (3) whether it appears homemade/kitchen-plated or looks like a watermarked stock photo / screenshot / non-food image, and (4) any visual concerns for a human reviewer.`,
        },
      ],
      system_instruction:
        'You are a careful food photo proof screening assistant. Never claim you can prove who cooked the dish. Be skeptical of screenshots, watermarks, stock photography, text overlays, and non-food images. Always output valid JSON matching the schema.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matchScore: { type: 'number', description: '0 to 100 visual plausibility score' },
            confidence: { type: 'string', description: 'high, medium, or low' },
            observedFood: { type: 'string' },
            looksHomemadeOrPlated: { type: 'string' },
            reasoning: { type: 'string' },
            extraConcerns: { type: 'array', items: { type: 'string' } },
          },
          required: ['matchScore', 'confidence', 'observedFood', 'looksHomemadeOrPlated', 'reasoning', 'extraConcerns'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      matchScore?: number;
      confidence?: string;
      observedFood?: string;
      looksHomemadeOrPlated?: string;
      reasoning?: string;
      extraConcerns?: string[];
    };

    const score = Math.max(0, Math.min(100, Math.round(Number(parsed.matchScore) || 0)));
    const confidence =
      parsed.confidence === 'high' || parsed.confidence === 'medium' || parsed.confidence === 'low'
        ? parsed.confidence
        : 'low';

    if (Array.isArray(parsed.extraConcerns)) {
      for (const flag of parsed.extraConcerns.slice(0, 5)) {
        if (typeof flag === 'string' && flag.trim()) {
          suspiciousFlags.push(flag.trim());
        }
      }
    }
    if (score < 45) {
      suspiciousFlags.push(`Low visual match score (${score}/100) — needs careful admin inspection.`);
    }

    const recommendedStatus =
      duplicateDetected || score < 25 ? 'rejected' : 'pending_review';

    res.json({
      sha256Hash,
      verification: {
        aiAvailable: true,
        matchScore: score,
        confidence,
        observedFood: parsed.observedFood?.trim() || 'Food photo analyzed',
        looksHomemadeOrPlated: parsed.looksHomemadeOrPlated?.trim() || 'Uncertain',
        reasoning: parsed.reasoning?.trim() || 'Queued for human admin confirmation.',
        duplicateDetected,
        suspiciousFlags,
        recommendedStatus,
        disclaimer,
        model: MODEL_NAME,
      },
    });
  } catch (err) {
    console.error('Photo proof verification error:', err);
    res.json({
      sha256Hash,
      verification: {
        aiAvailable: false,
        matchScore: null,
        confidence: 'unavailable',
        observedFood: 'AI screening temporarily unavailable.',
        looksHomemadeOrPlated: 'unknown',
        reasoning: 'Image passed SHA-256 duplicate and file checks, and is queued for manual admin review.',
        duplicateDetected,
        suspiciousFlags,
        recommendedStatus: duplicateDetected ? 'rejected' : 'pending_review',
        disclaimer,
      },
    });
  }
});

// ---- Honest Global Catalog Coverage Summary ----

app.get('/api/catalog/coverage', (_req: Request, res: Response) => {
  res.json({
    targetCountries: 195,
    targetDishesPerCountry: 5,
    targetTotalDishes: 975,
    bundledCountriesInDirectory: 196,
    bundledCuratedRecipes: 50,
    bundledCountriesWithRecipes: 18,
    note: 'Mom’s Hand ships with 50 curated, human-authored recipes across 18 countries and a 196-country searchable directory. Additional authentic dishes can be added via Admin Catalog CRUD or JSON import, and AI cultural guides can be explored on-demand clearly labeled as AI-generated.',
  });
});

// ---- One-Time 500 ETB Reward Application Validation & Database Integration ----

const claimedRewardUserIds = new Set<string>();

app.post('/api/rewards/claim', async (req: Request, res: Response) => {
  const userId = getSafeString(req.body?.userId, 128);
  const contactNote = getSafeString(req.body?.contactNote, 200);
  const verifiedCount = Number(req.body?.verifiedCount ?? 0);
  const alreadyClaimedClient = Boolean(req.body?.alreadyClaimed);

  if (!userId) {
    res.status(400).json({ allowed: false, error: 'Authenticated account ID is required to apply for the reward.' });
    return;
  }

  if (!Number.isFinite(verifiedCount) || Math.floor(verifiedCount) <= 100) {
    res.status(400).json({
      allowed: false,
      error: 'Eligibility requires more than 100 admin-approved unique countries (101 or more). Pending or unverified dishes do not count.',
    });
    return;
  }

  if (!contactNote) {
    res.status(400).json({
      allowed: false,
      error: 'Please enter a non-sensitive contact preference (such as an email address). Do not enter bank details or passwords.',
    });
    return;
  }

  if (alreadyClaimedClient || claimedRewardUserIds.has(userId)) {
    res.status(409).json({
      allowed: false,
      duplicateBlocked: true,
      error: 'One-time reward limit reached: this account has already submitted or received the 500 ETB reward claim. Additional claims (including past 200+ countries) are permanently blocked.',
    });
    return;
  }

  const supaCfg = getSupabaseConfig();
  const rewardProgramActive = isRewardProgramActive();

  // If Supabase service credentials are configured and the user ID looks like a UUID, record directly against public.reward_claims
  let persistedToDatabase = false;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId);
  if (supaCfg.configured && supaCfg.serviceKey && isUuid) {
    try {
      const checkRes = await fetch(
        `${supaCfg.url}/rest/v1/reward_claims?user_id=eq.${encodeURIComponent(userId)}&select=id,status`,
        {
          headers: {
            apikey: supaCfg.serviceKey,
            Authorization: `Bearer ${supaCfg.serviceKey}`,
          },
        }
      );
      if (checkRes.ok) {
        const existing = (await checkRes.json()) as { id: string; status: string }[];
        if (existing.length > 0) {
          res.status(409).json({
            allowed: false,
            duplicateBlocked: true,
            error: `One-time reward limit reached: existing claim found in database with status "${existing[0].status}".`,
          });
          return;
        }
      }

      const insertRes = await fetch(`${supaCfg.url}/rest/v1/reward_claims`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supaCfg.serviceKey,
          Authorization: `Bearer ${supaCfg.serviceKey}`,
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          user_id: userId,
          verified_country_count: Math.floor(verifiedCount),
          reward_amount_etb: 500,
          status: 'pending',
          contact_note: contactNote,
        }),
      });

      if (insertRes.status === 409) {
        res.status(409).json({
          allowed: false,
          duplicateBlocked: true,
          error: 'One-time reward limit reached in the database. Another claim cannot be created for this account.',
        });
        return;
      }

      if (insertRes.ok) {
        persistedToDatabase = true;
      }
    } catch (err) {
      console.error('Supabase reward claim persistence error:', err);
    }
  }

  claimedRewardUserIds.add(userId);

  res.json({
    allowed: true,
    rewardAmountEtb: 500,
    oneTimeOnly: true,
    status: 'pending',
    paymentStatus: 'not_paid',
    rewardProgramActive,
    persistedToDatabase,
    message: persistedToDatabase
      ? 'Application recorded in Supabase for administrator review. No payment has been sent automatically.'
      : rewardProgramActive
      ? 'Application validated and queued for manual administrator review in local preview mode. No payment has been sent automatically.'
      : 'Application queued in preview mode (REWARD_PROGRAM_ACTIVE is not enabled yet). No payment has been sent and no funds have been transferred.',
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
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
