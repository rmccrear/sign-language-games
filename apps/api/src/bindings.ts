export type RateLimiter = {
  limit(opts: { key: string }): Promise<{ success: boolean }>;
};

export type Bindings = {
  FIREWORKS_BASE_URL: string;
  FIREWORKS_MODEL: string;
  FIREWORKS_API_KEY: string;
  ALLOWED_ORIGINS: string;
  STORY_LIMITER: RateLimiter;
  CHATTY_LIMITER: RateLimiter;
  /** Signer-capture uploads (POST /samples). */
  SAMPLE_LIMITER: RateLimiter;
  /** In-app feedback form (POST /feedback). */
  FEEDBACK_LIMITER: RateLimiter;
  /** D1: samples and feedback tables (migrations/). */
  DB: D1Database;
};

export type AppEnv = {
  Bindings: Bindings;
};
