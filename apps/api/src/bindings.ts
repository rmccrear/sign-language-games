export type Bindings = {
  FIREWORKS_BASE_URL: string;
  FIREWORKS_MODEL: string;
  FIREWORKS_API_KEY: string;
  ALLOWED_ORIGINS: string;
  STORY_LIMITER: {
    limit(opts: { key: string }): Promise<{ success: boolean }>;
  };
};

export type AppEnv = {
  Bindings: Bindings;
};
