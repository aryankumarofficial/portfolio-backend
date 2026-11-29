import Groq from "groq-sdk";

const apiKey = process.env.GROQ_API_KEY || process.env.GROK_API_KEY;

export const client = apiKey
  ? new Groq({ apiKey, timeout: 10_000, maxRetries: 0 })
  : undefined;
