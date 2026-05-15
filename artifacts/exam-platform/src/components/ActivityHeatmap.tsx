import { useGetUserActivity, getGetUserActivityQueryKey } from "@workspace/api-client-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity } from "lucide-react";

interface ActivityHeatmapProps {
  userId: string;
}

const DAYS = 91;
const WEEK_COLS = Math.ceil(DAYS / 7);

function getIntensityClass(count: number): string {
  if (count === 0) return "bg-muted/30 border border-border/20";
  if (count === 1) return "bg-primary/20 border border-primary/20";
  if (count === 2) return "bg-primary/40 border border-primary/30";
  if (count === 3) return "bg-primary/60 border border-primary/40";
  return "bg-primary/90 border border-primary/60";
}

function buildGrid(data: { date: string; count: number }[]): (number | null)[][] {
  const countMap: Record<string, number> = {};
  for (const d of data) countMap[d.date] = d.count;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const startDate = new Date(today);
  startDate.setDate(today.getDate() - DAYS + 1);

  const startDow = startDate.getDay();
  const totalCells = WEEK_COLS * 7;

  const grid: (number | null)[] = new Array(totalCells).fill(null);

  for (let i = 0; i < DAYS; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    grid[startDow + i] = countMap[dateStr] ?? 0;
  }

  const weeks: (number | null)[][] = [];
  for (let col = 0; col < WEEK_COLS; col++) {
    weeks.push(grid.slice(col * 7, col * 7 + 7));
  }
  return weeks;
}

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export function ActivityHeatmap({ userId }: ActivityHeatmapProps) {
  const { data, isLoading } = useGetUserActivity(
    userId,
    { days: DAYS },
    {
      query: {
        enabled: !!userId,
        queryKey: getGetUserActivityQueryKey(userId, { days: DAYS }),
      },
    }
  );

  const totalActivity = data?.reduce((sum, d) => sum + d.count, 0) ?? 0;
  const activeDays = data?.filter((d) => d.count > 0).length ?? 0;

  if (isLoading) {
    return (
      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-2">
          <Skeleton className="h-5 w-48" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[100px] w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  const weeks = buildGrid(data ?? []);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - DAYS + 1);

  const monthLabels: { label: string; col: number }[] = [];
  let lastMonth = -1;
  for (let col = 0; col < weeks.length; col++) {
    for (let row = 0; row < 7; row++) {
      if (weeks[col][row] !== null) {
        const d = new Date(startDate);
        const offset = col * 7 + row - startDate.getDay();
        d.setDate(startDate.getDate() + offset);
        if (d.getMonth() !== lastMonth) {
          lastMonth = d.getMonth();
          monthLabels.push({
            label: d.toLocaleString("default", { month: "short" }),
            col,
          });
        }
        break;
      }
    }
  }

  return (
    <Card className="glass-card border-border/50 shadow-md">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg uppercase tracking-wider font-bold flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" /> Activity Heatmap
        </CardTitle>
        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-semibold">
          {totalActivity} tests over {activeDays} active days (last {DAYS} days)
        </p>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <div className="flex gap-[3px] mb-1 pl-5">
              {monthLabels.map((m) => (
                <div
                  key={`${m.label}-${m.col}`}
                  className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest"
                  style={{ marginLeft: m.col === 0 ? 0 : undefined }}
                >
                  {m.label}
                </div>
              ))}
            </div>
            <div className="flex gap-[3px]">
              <div className="flex flex-col gap-[3px] mr-1 justify-between py-0.5">
                {DAY_LABELS.map((d, i) => (
                  <div
                    key={i}
                    className="text-[9px] text-muted-foreground font-bold uppercase w-3 text-right leading-none"
                    style={{ height: 10 }}
                  >
                    {i % 2 === 1 ? d : ""}
                  </div>
                ))}
              </div>
              {weeks.map((week, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-[3px]">
                  {week.map((count, rowIdx) => (
                    <div
                      key={rowIdx}
                      title={count !== null ? `${count} test${count !== 1 ? "s" : ""}` : ""}
                      className={`w-[10px] h-[10px] rounded-[2px] transition-colors ${count === null ? "opacity-0" : getIntensityClass(count)}`}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-3 justify-end">
              <span className="text-[9px] text-muted-foreground font-semibold uppercase">Less</span>
              {[0, 1, 2, 3, 4].map((v) => (
                <div key={v} className={`w-[10px] h-[10px] rounded-[2px] ${getIntensityClass(v)}`} />
              ))}
              <span className="text-[9px] text-muted-foreground font-semibold uppercase">More</span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
