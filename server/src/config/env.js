import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) =>
  (raw || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

export const env = {
  PORT: Number(process.env.PORT) || 5050,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/yes-internet-travel',
  JWT_SECRET: process.env.JWT_SECRET || 'dev-only-insecure-secret-change-in-env',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  CORS_ORIGINS: parseOrigins(process.env.CORS_ORIGIN),
  DEFAULT_CURRENCY: (process.env.DEFAULT_CURRENCY || 'TND').toUpperCase(),
  FLIGHT_API_KEY: (process.env.FLIGHT_API_KEY || '').trim(),
  FLIGHT_API_URL: (process.env.FLIGHT_API_URL || '').trim(),
  LLM_PROVIDER: (process.env.LLM_PROVIDER || 'gemini').toLowerCase(),
  LLM_API_KEY: (process.env.LLM_API_KEY || '').trim(),
  LLM_MODEL: (process.env.LLM_MODEL || '').trim(),
  LLM_BASE_URL: (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
  LLM_TIMEOUT_MS: Number(process.env.LLM_TIMEOUT_MS) || 15000,
};

export const isLlmConfigured = () => Boolean(env.LLM_API_KEY);
