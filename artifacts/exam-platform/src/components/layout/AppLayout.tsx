import { ReactNode, useState } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { BottomTabBar } from "./BottomTabBar";
import { useAuth } from "@/lib/auth-context";
import { EmailVerificationBanner } from "@/components/auth/EmailVerificationBanner";
import { AlertTriangle, X, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { useGetActiveBanners } from "@workspace/api-client-react";
import { motion, AnimatePresence } from "framer-motion";

const COLOUR_BAR: Record<string, string> = {
  blue: "bg-blue-500/10 border-blue-500/30 text-blue-300",
  green: "bg-emerald-500/10 border-emerald-500/30 text-emerald-300",
  amber: "bg-amber-500/10 border-amber-500/30 text-amber-300",
  red: "bg-red-500/10 border-red-500/30 text-red-300",
  violet: "bg-violet-500/10 border-violet-500/30 text-violet-300",
  slate: "bg-muted/20 border-border text-muted-foreground",
};

const COLOUR_BTN: Record<string, string> = {
  blue: "border-blue-500/40 text-blue-300 hover:bg-blue-500/10",
  green: "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10",
  amber: "border-amber-500/40 text-amber-300 hover:bg-amber-500/10",
  red: "border-red-500/40 text-red-300 hover:bg-red-500/10",
  violet: "border-violet-500/40 text-violet-300 hover:bg-violet-500/10",
  slate: "border-border text-muted-foreground hover:bg-muted/20",
};

function AnnouncementBanners() {
  const { data: banners } = useGetActiveBanners();
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  if (!banners || banners.length === 0) return null;

  const safeBanners = Array.isArray(banners) ? banners : [];

  const visible = safeBanners.filter(
    (b) => !dismissed.has(b.id) && !!b.imageUrl,
  );
  if (visible.length === 0) return null;

  return (
    <>
      {visible.map((b) => {
        const colourBar = COLOUR_BAR[b.colour] ?? COLOUR_BAR.slate;
        const colourBtn = COLOUR_BTN[b.colour] ?? COLOUR_BTN.slate;
        return (
          <div
            key={b.id}
            className={`relative z-40 flex items-center justify-between gap-4 border-b px-4 py-2.5 text-sm ${colourBar}`}
          >
            <div className="flex items-center gap-2 font-medium min-w-0">
              <span className="shrink-0 font-bold">{b.title}:</span>
              <span className="truncate">{b.message}</span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {b.ctaUrl && b.ctaLabel && (
                <Link href={b.ctaUrl}>
                  <Button
                    size="sm"
                    variant="outline"
                    className={`h-7 px-3 text-xs font-bold gap-1 ${colourBtn}`}
                  >
                    {b.ctaLabel}
                    <ExternalLink className="h-3 w-3" />
                  </Button>
                </Link>
              )}
              <button
                onClick={() => setDismissed((prev) => new Set([...prev, b.id]))}
                className="opacity-60 hover:opacity-100 transition-opacity"
                aria-label="Dismiss"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        );
      })}
    </>
  );
}

function ExpiryBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !user?.isPremium || !user.premiumExpiry) return null;

  const expiry = new Date(user.premiumExpiry);
  const now = new Date();
  const daysLeft = Math.ceil(
    (expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (daysLeft > 7 || daysLeft <= 0) return null;

  return (
    <div className="relative z-50 flex items-center justify-between gap-4 bg-amber-500/10 border-b border-amber-500/30 px-4 py-2.5 text-sm">
      <div className="flex items-center gap-2 text-amber-400 font-medium">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        <span>
          Your {user.premiumPlan ?? "Premium"} plan expires in{" "}
          <strong>{daysLeft === 1 ? "1 day" : `${daysLeft} days`}</strong>.
        </span>
      </div>
      <div className="flex items-center gap-3 shrink-0">
        <Link href="/subscription">
          <Button
            size="sm"
            variant="outline"
            className="h-7 px-3 text-xs font-bold border-amber-500/40 text-amber-400 hover:bg-amber-500/10"
          >
            Renew Now
          </Button>
        </Link>
        <button
          onClick={() => setDismissed(true)}
          className="text-amber-400/60 hover:text-amber-400 transition-colors"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function AppLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const isExamPage = location.startsWith("/exam/");

  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <Navbar />
      <AnnouncementBanners />
      <EmailVerificationBanner />
      <ExpiryBanner />
      <main
        className={`flex-1 ${isExamPage ? "" : "pb-[calc(60px+env(safe-area-inset-bottom))] md:pb-0"}`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={location}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="min-h-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <BottomTabBar />
    </div>
  );
}
