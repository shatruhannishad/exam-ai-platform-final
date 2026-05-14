import { useAuth } from "./auth-context";

export interface FeatureAccess {
  canAccess: boolean;
  isPremium: boolean;
  daysLeft: number | null;
  isExpiringSoon: boolean;
  showUpgradePrompt: boolean;
}

const FREE_FEATURES = new Set([
  "basic-mock-tests",
  "leaderboard",
  "subject-analytics",
  "practice-mode",
]);

const PREMIUM_FEATURES = new Set([
  "premium-mock-tests",
  "premium-notes",
  "ai-recommendations",
  "advanced-analytics",
  "ad-free",
]);

export function useFeatureAccess(feature: string): FeatureAccess {
  const { user } = useAuth();

  const now = new Date();
  const expiry = user?.premiumExpiry ? new Date(user.premiumExpiry) : null;
  const isExpired = expiry ? expiry < now : true;
  const isPremium = !!(user?.isPremium && !isExpired);

  let daysLeft: number | null = null;
  if (expiry && !isExpired) {
    daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  const isExpiringSoon = daysLeft !== null && daysLeft <= 7;

  const isFreeFeature = FREE_FEATURES.has(feature);
  const isPremiumFeature = PREMIUM_FEATURES.has(feature);

  let canAccess: boolean;
  if (isFreeFeature) {
    canAccess = !!user;
  } else if (isPremiumFeature) {
    canAccess = isPremium;
  } else {
    canAccess = !!user;
  }

  return {
    canAccess,
    isPremium,
    daysLeft,
    isExpiringSoon,
    showUpgradePrompt: !canAccess && isPremiumFeature,
  };
}
