import { ReactNode, useState } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { useAuth } from "@/lib/auth-context";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

function ExpiryBanner() {
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || !user?.isPremium || !user.premiumExpiry) return null;

  const expiry = new Date(user.premiumExpiry);
  const now = new Date();
  const daysLeft = Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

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
          <Button size="sm" variant="outline" className="h-7 px-3 text-xs font-bold border-amber-500/40 text-amber-400 hover:bg-amber-500/10">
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
  return (
    <div className="relative flex min-h-screen flex-col bg-background">
      <Navbar />
      <ExpiryBanner />
      <main className="flex-1">
        {children}
      </main>
      <Footer />
    </div>
  );
}
