import { Link, useRoute } from "wouter";
import {
  LayoutDashboard,
  FolderOpen,
  HelpCircle,
  FileText,
  BookOpen,
  Tag,
  Upload,
  ShoppingBag,
  BarChart2,
  ChevronRight,
  Users,
  Megaphone,
  Inbox,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/categories", label: "Categories", icon: FolderOpen },
  { href: "/admin/questions", label: "Questions", icon: HelpCircle },
  { href: "/admin/mock-tests", label: "Mock Tests", icon: FileText },
  { href: "/admin/notes", label: "Notes / PDFs", icon: BookOpen },
  { href: "/admin/pricing", label: "Pricing", icon: Tag },
  { href: "/admin/bulk-import", label: "Bulk Import", icon: Upload },
  { href: "/admin/ai-generator", label: "AI Generator", icon: Sparkles },
  { href: "/admin/purchases", label: "Purchases", icon: ShoppingBag },
  { href: "/admin/revenue", label: "Revenue", icon: BarChart2 },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
  { href: "/admin/banners", label: "Banners", icon: Megaphone },
  { href: "/admin/tickets", label: "Support", icon: Inbox },
];

function NavItem({ href, label, icon: Icon, exact }: (typeof links)[number]) {
  const [active] = useRoute(exact ? href : href + "*");
  const [exactMatch] = useRoute(href);
  const isActive = exact ? exactMatch : active;
  return (
    <Link href={href}>
      <span
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 cursor-pointer group",
          isActive
            ? "bg-primary/15 text-primary border border-primary/25"
            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
        )}
      >
        <Icon
          className={cn(
            "h-4 w-4 shrink-0 transition-colors",
            isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
          )}
        />
        <span className="flex-1 truncate">{label}</span>
        {isActive && <ChevronRight className="h-3.5 w-3.5 text-primary/60" />}
      </span>
    </Link>
  );
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      <aside className="w-60 shrink-0 border-r border-border/50 bg-card/30 backdrop-blur-sm hidden md:flex flex-col pt-6 pb-10 px-3 gap-1 overflow-y-auto">
        <p className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground px-3 mb-3">
          Admin Panel
        </p>
        {links.map(l => (
          <NavItem key={l.href} {...l} />
        ))}
      </aside>
      <main className="flex-1 min-w-0 overflow-auto">
        {children}
      </main>
    </div>
  );
}
