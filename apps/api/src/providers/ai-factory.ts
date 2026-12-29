import type { IAIProvider } from "./ai-provider.interface.js";
import { GeminiAIProvider } from "./gemini-ai.provider.js";
import { deterministicAIProvider } from "./deterministic-ai.provider.js";

// Automatically picks Gemini when a key is configured, and falls back to the
// offline rule-based parser so local dev and tests work without paid API access.
export function getAIProvider(): IAIProvider {
  const geminiApiKey = process.env.GEMINI_API_KEY;
  if (geminiApiKey && geminiApiKey.trim().length > 0) {
    return new GeminiAIProvider(geminiApiKey.trim());
  }
  return deterministicAIProvider;
}

export const activeAIProvider = getAIProvider();
