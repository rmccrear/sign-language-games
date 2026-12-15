export type RateLimiter = {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
};

export type Bindings = {
  FIREWORKS_BASE_URL: string;
  FIREWORKS_MODEL: string;
  FIREWORKS_API_KEY: string;
  ALLOWED_ORIGINS: string;
  STORY_LIMITER: RateLimiter;
  /** Signer-capture uploads (POST /samples). */
  SAMPLE_LIMITER: RateLimiter;
  /** D1: samples table (migrations/0001_samples.sql). */
  DB: D1Database;
};

export type AppEnv = {
  Bindings: Bindings;
};
