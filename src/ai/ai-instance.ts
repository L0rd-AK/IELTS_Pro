import {genkit} from 'genkit';
import {openAICompatible} from '@genkit-ai/compat-oai';

// Groq exposes an OpenAI-compatible API. Free tier, no billing required.
// Create a key at https://console.groq.com/keys and set GROQ_API_KEY in .env.local.
export const ai = genkit({
  plugins: [
    openAICompatible({
      name: 'groq',
      apiKey: process.env.GROQ_API_KEY,
      baseURL: 'https://api.groq.com/openai/v1',
    }),
  ],
  // Groq-hosted OpenAI open model. (llama-3.3-70b-versatile was deprecated 2026-06-17.)
  // Handles the flows' Zod output schemas via JSON/structured output.
  model: 'groq/openai/gpt-oss-120b',
});
