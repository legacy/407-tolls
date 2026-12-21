import "server-only";

const flags = {
  upcomingRateNotice: {
    env: "FEATURE_UPCOMING_RATE_NOTICE",
    defaultEnabled: true,
  },
} as const;

type FeatureFlag = keyof typeof flags;

export function isFeatureEnabled(flag: FeatureFlag): boolean {
  const { env, defaultEnabled } = flags[flag];
  const value = process.env[env];

  if (value === undefined) return defaultEnabled;
  return value === "true";
}
