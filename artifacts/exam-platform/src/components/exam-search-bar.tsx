import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExamSearchBarProps {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
  resultCount?: number;
  size?: "sm" | "md" | "lg";
  "data-testid"?: string;
}

export function ExamSearchBar({
  value,
  onChange,
  placeholder = "Search exams, subjects, tests...",
  className,
  resultCount,
  size = "md",
  "data-testid": testId,
}: ExamSearchBarProps) {
  const heights = { sm: "h-10", md: "h-12", lg: "h-14" };
  const iconSizes = { sm: "h-4 w-4", md: "h-4 w-4", lg: "h-5 w-5" };
  const textSizes = { sm: "text-sm", md: "text-sm", lg: "text-base" };

  return (
    <div className={cn("relative group", className)}>
      <Search
        className={cn(
          "absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary",
          iconSizes[size],
        )}
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        data-testid={testId}
        className={cn(
          "pl-10 pr-10 bg-card/60 backdrop-blur-sm border-border/50 focus:border-primary/60 transition-colors",
          heights[size],
          textSizes[size],
        )}
      />
      {value && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => onChange("")}
          aria-label="Clear search"
        >
          <X className="h-3.5 w-3.5" />
        </Button>
      )}
      {value && resultCount !== undefined && (
        <p className="absolute -bottom-6 left-0 text-xs text-muted-foreground font-medium">
          {resultCount === 0 ? "No results" : `${resultCount} result${resultCount === 1 ? "" : "s"}`}
        </p>
      )}
    </div>
  );
}
