import { Link, useLocation } from "wouter";
import { useAuth } from "@/lib/auth-context";
import { motion } from "framer-motion";
import { Home, BookOpen, Target, Trophy, LayoutDashboard, LogIn } from "lucide-react";

type Tab = {
  href: string;
  icon: React.ElementType;
  label: string;
};

export function BottomTabBar() {
  const [location] = useLocation();
  const { user } = useAuth();

  const isExamPage = location.startsWith("/exam/");
  const isAdminPage = location.startsWith("/admin");
  if (isExamPage || isAdminPage) return null;

  const baseTabs: Tab[] = [
    { href: "/", icon: Home, label: "Home" },
    { href: "/exams", icon: BookOpen, label: "Exams" },
    { href: "/mock-tests", icon: Target, label: "Tests" },
    { href: "/leaderboard", icon: Trophy, label: "Ranks" },
  ];

  const authTab: Tab = user
    ? { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" }
    : { href: "/login", icon: LogIn, label: "Log In" };

  const tabs = [...baseTabs, authTab];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-background/95 backdrop-blur-md border-t border-border/50">
      <div className="flex items-stretch" style={{ height: "calc(60px + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}>
        {tabs.map(({ href, icon: Icon, label }) => {
          const isActive = href === "/" ? location === "/" : location.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex-1 flex flex-col items-center justify-center gap-1 relative min-w-0 active:bg-muted/30 transition-colors"
              data-testid={`tab-${label.toLowerCase()}`}
            >
              {isActive && (
                <motion.div
                  layoutId="bottom-tab-indicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
              <Icon
                className={`h-5 w-5 transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              />
              <span
                className={`text-[9px] font-semibold tracking-wide uppercase truncate transition-colors ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
