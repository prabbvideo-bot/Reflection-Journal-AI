import express, { Request, Response } from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const app = express();

// 1. Mandatory Top-Level Request Deserialization (Order Guarantee)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Lazy initialization for Google GenAI SDK
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY is not defined in environment.');
    }
    aiClient = new GoogleGenAI({ apiKey: apiKey || '' });
  }
  return aiClient;
}

// Resilient Model Fallback Ladder
const MODEL_FALLBACK_LADDER = [
  'gemini-3.6-flash',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
  'gemini-3.7-flash',
];

interface FallbackOptions {
  systemInstruction?: string;
  responseMimeType?: string;
  temperature?: number;
}

async function generateWithFallback(
  prompt: string,
  options: FallbackOptions = {}
): Promise<{ text: string; modelUsed: string }> {
  const ai = getGeminiClient();
  let lastError: any = null;

  for (const modelName of MODEL_FALLBACK_LADDER) {
    try {
      const config: any = {};
      if (options.systemInstruction) {
        config.systemInstruction = options.systemInstruction;
      }
      if (options.responseMimeType) {
        config.responseMimeType = options.responseMimeType;
      }
      if (typeof options.temperature === 'number') {
        config.temperature = options.temperature;
      }

      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: Object.keys(config).length > 0 ? config : undefined,
      });

      const responseText = response.text || '';
      return { text: responseText, modelUsed: modelName };
    } catch (err: any) {
      lastError = err;
      const errMsg = err?.message || String(err);
      console.warn(`Model ${modelName} encountered error: ${errMsg}. Attempting fallback ladder...`);
      // Continue to next model in fallback ladder
    }
  }

  throw new Error(`All Gemini fallback models exhausted. Last error: ${lastError?.message || String(lastError)}`);
}

// ---------------- API ROUTES ----------------

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Deep AI Reflection Analysis
app.post('/api/reflect', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { title = '', content = '', mood = 'reflective', energyLevel = 3, tags = [], promptUsed = '' } = body;

    if (!content || typeof content !== 'string' || content.trim().length === 0) {
      return res.status(400).json({ error: 'Journal content cannot be empty for AI reflection analysis.' });
    }

    const safeTitle = String(title).slice(0, 300);
    const safeContent = String(content).slice(0, 10000);
    const safeMood = String(mood).slice(0, 50);

    const systemInstruction = `You are a world-class empathetic mindfulness mentor, cognitive behavioral psychologist, and reflective journaling coach.
Your mission is to provide deep, constructive, non-judgmental, psychologically nuanced reflections on the user's journal entry.
Always uphold psychological safety, compassion, and encouraging growth mindsets.
Respond ONLY with a valid JSON object matching this schema:
{
  "summary": "Concise 2-3 sentence executive synthesis of the user's emotional and narrative state.",
  "sentiment": "A descriptive sentiment descriptor like 'Cautiously Optimistic', 'Contemplative & Grounded', 'Seeking Balance', etc.",
  "sentimentScore": 0.5 (number between -1.0 and 1.0, where -1 is heavy distress, 0 is neutral, 1 is peak gratitude/joy),
  "keyThemes": ["theme1", "theme2", "theme3"],
  "coachingQuestion": "One deep, thought-provoking Socratic question that invites constructive self-reflection without inducing guilt.",
  "reframingPerspective": "A gentle cognitive reframing or compassionate alternative lens on any challenge mentioned.",
  "growthOpportunities": ["Specific insight 1", "Specific insight 2"],
  "gratitudeSpotlight": "A spotlight on any explicit or subtle silver linings, strengths, or things to appreciate.",
  "actionSteps": ["A tiny micro-habit or mindful exercise they can do today"],
  "suggestedTags": ["tag1", "tag2", "tag3"]
}`;

    const promptText = `Please analyze this personal reflection journal entry:
Title: "${safeTitle || 'Untitled Reflection'}"
Reported Mood: ${safeMood}
Reported Energy Level (1-5): ${energyLevel}
${promptUsed ? `Inspiration Prompt Used: "${promptUsed}"` : ''}
${Array.isArray(tags) && tags.length > 0 ? `Tags: ${tags.join(', ')}` : ''}

Journal Content:
"""
${safeContent}
"""`;

    const { text, modelUsed } = await generateWithFallback(promptText, {
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.7,
    });

    let parsedResult;
    try {
      parsedResult = JSON.parse(text);
    } catch {
      // Clean possible markdown fences
      const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleaned);
    }

    return res.json({
      success: true,
      insights: {
        ...parsedResult,
        generatedAt: new Date().toISOString(),
        modelUsed,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/reflect:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate reflection insights from Gemini.',
    });
  }
});

// Interactive Socratic Chat on a Journal Entry
app.post('/api/journal/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { entryTitle = '', entryContent = '', entryMood = '', messages = [], currentMessage = '' } = body;

    if (!currentMessage || typeof currentMessage !== 'string' || currentMessage.trim().length === 0) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const safeMessage = String(currentMessage).slice(0, 2000);
    const safeTitle = String(entryTitle).slice(0, 300);
    const safeContent = String(entryContent).slice(0, 10000);

    const formattedHistory = Array.isArray(messages)
      ? messages
          .slice(-10)
          .map((m: any) => `${m.role === 'user' ? 'User' : 'Mentor'}: ${String(m.text || '').slice(0, 1000)}`)
          .join('\n')
      : '';

    const systemInstruction = `You are a warm, wise, Socratic reflection companion. 
The user is having an interactive conversation exploring a specific journal entry they wrote.
Help them unpack their emotions, validate their lived experience, gently challenge cognitive distortions (all-or-nothing thinking, catastrophizing), and uncover clarity.
Keep your responses conversational, empathetic, concise (2-4 paragraphs max), and end with a gentle question or encouraging observation.`;

    const promptText = `Context - User's Journal Entry:
Title: "${safeTitle}"
Mood: ${entryMood}
Content:
"""
${safeContent}
"""

Previous Dialogue:
${formattedHistory}

User's Latest Thought: "${safeMessage}"

Respond as the reflection companion:`;

    const { text, modelUsed } = await generateWithFallback(promptText, {
      systemInstruction,
      temperature: 0.75,
    });

    return res.json({
      success: true,
      reply: text.trim(),
      modelUsed,
    });
  } catch (error: any) {
    console.error('Error in /api/journal/chat:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate dialogue response.',
    });
  }
});

// Weekly/Monthly Reflection Synthesis Digest
app.post('/api/journal/digest', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { entries = [], timeframe = 'week' } = body;

    if (!Array.isArray(entries) || entries.length === 0) {
      return res.status(400).json({ error: 'Please provide at least one journal entry to generate a synthesis digest.' });
    }

    const entriesSummary = entries.slice(0, 30).map((e: any, idx: number) => {
      const date = e.createdAt ? new Date(e.createdAt).toLocaleDateString() : `Entry #${idx + 1}`;
      const title = String(e.title || 'Untitled').slice(0, 100);
      const mood = String(e.mood || 'reflective');
      const textSample = String(e.content || '').slice(0, 400);
      return `[${date}] "${title}" (Mood: ${mood}) -> ${textSample}`;
    }).join('\n\n');

    const systemInstruction = `You are a master personal development biographer and reflection analyst.
Given a collection of journal entries over a ${timeframe}, synthesize the emotional journey, breakthroughs, recurring themes, and actionable wisdom.
Respond ONLY with a valid JSON object matching this schema:
{
  "periodTitle": "e.g., 'A Journey Towards Creative Clarity' or 'Finding Resilience Amid Transition'",
  "dominantMoods": ["Mood1", "Mood2"],
  "emotionalArcSummary": "2-3 paragraphs tracing how the user's thoughts and emotions evolved across this period.",
  "breakthroughInsights": ["Core realization 1", "Core realization 2", "Core realization 3"],
  "gratitudeHighlights": ["Key strength or blessing noticed in entries"],
  "recommendedFocus": "An encouraging guiding intention for the upcoming ${timeframe}."
}`;

    const promptText = `Analyze these ${entries.length} journal entries from the user's past ${timeframe}:

${entriesSummary}`;

    const { text, modelUsed } = await generateWithFallback(promptText, {
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.7,
    });

    let parsedResult;
    try {
      parsedResult = JSON.parse(text);
    } catch {
      const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleaned);
    }

    return res.json({
      success: true,
      digest: {
        ...parsedResult,
        timeframe,
        entryCount: entries.length,
        generatedAt: new Date().toISOString(),
        modelUsed,
      },
    });
  } catch (error: any) {
    console.error('Error in /api/journal/digest:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to synthesize journal digest.',
    });
  }
});

// Dynamic Personalized Prompt Generator
app.post('/api/prompts/generate', async (req: Request, res: Response) => {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { category = 'growth', currentMood = 'reflective' } = body;

    const systemInstruction = `You are an introspective writing mentor. Generate 4 deep, fresh, resonant reflection journaling prompts for the requested category and current emotional state.
Respond ONLY in JSON format:
{
  "prompts": [
    { "title": "Brief title", "prompt": "The detailed reflection question with guided follow-up", "tags": ["tag1", "tag2"] }
  ]
}`;

    const promptText = `Generate 4 prompts for category "${category}" given user's current mood "${currentMood}".`;

    const { text } = await generateWithFallback(promptText, {
      systemInstruction,
      responseMimeType: 'application/json',
      temperature: 0.8,
    });

    let parsedResult;
    try {
      parsedResult = JSON.parse(text);
    } catch {
      const cleaned = text.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedResult = JSON.parse(cleaned);
    }

    return res.json({ success: true, prompts: parsedResult.prompts || [] });
  } catch (error: any) {
    console.error('Error in /api/prompts/generate:', error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to generate prompts.',
    });
  }
});

// ---------------- Vite Middleware & Frontend Serving ----------------
async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Reflection Journal Server listening at http://0.0.0.0:${PORT}`);
  });
}

start();
