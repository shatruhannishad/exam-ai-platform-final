import { useGetMockTests, useGetExamCategories } from "@workspace/api-client-react";
import AdminShell from "@/components/AdminShell";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Search, Edit, MoreVertical, ShieldCheck, PlayCircle, ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";

export default function AdminMockTests() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  
  const { data: categories } = useGetExamCategories();
  const { data: tests, isLoading } = useGetMockTests({
    category: category !== "all" ? category : undefined
  });

  const filtered = (tests || []).filter(t => t.title.toLowerCase().includes(search.toLowerCase()));

  const handleAddTest = () => {
    toast({ title: "Module Locked", description: "Mock test generator offline. Coming soon." });
  };

  return (
    <AdminShell>
    <div className="container max-w-screen-xl py-8 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <Badge variant="outline" className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin Tool</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">Mock Operations</h1>
          <p className="text-muted-foreground font-medium mt-1">Configure and deploy test packages.</p>
        </div>
        <Button className="font-bold tracking-widest uppercase text-xs h-10 shadow-sm" onClick={handleAddTest} data-testid="btn-add-test">
          <Plus className="h-4 w-4 mr-2" /> Deploy Operation
        </Button>
      </div>

      <Card className="glass-card border-border/50 shadow-md">
        <CardHeader className="pb-4 bg-muted/5 border-b border-border/30">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Scan titles..." 
                className="pl-9 bg-card/50 backdrop-blur-sm h-10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-tests-admin"
              />
            </div>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full sm:w-[250px] h-10 bg-card/50" data-testid="select-filter-category-tests">
                <SelectValue placeholder="All Sectors" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Global (All Sectors)</SelectItem>
                {categories?.map(c => (
                  <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30 hover:bg-muted/30 border-b border-border/50">
                  <TableHead className="w-[30%] text-xs font-bold uppercase tracking-widest py-4">Designation</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Sector</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Targets</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Duration</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Access</TableHead>
                  <TableHead className="text-xs font-bold uppercase tracking-widest py-4">Status</TableHead>
                  <TableHead className="text-right text-xs font-bold uppercase tracking-widest py-4">Controls</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({length: 5}).map((_, i) => (
                    <TableRow key={i} className="border-border/30">
                      <TableCell><Skeleton className="h-5 w-full" data-testid={`skeleton-test-row-${i}`} /></TableCell>
                      <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-10" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-12" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : filtered.length > 0 ? (
                  filtered.map(test => (
                    <TableRow key={test.id} className="border-border/30 hover:bg-muted/10 transition-colors" data-testid={`row-test-${test.id}`}>
                      <TableCell className="font-bold text-sm">
                        {test.title}
                      </TableCell>
                      <TableCell><Badge variant="outline" className="bg-card font-mono text-[10px]">{test.category}</Badge></TableCell>
                      <TableCell className="font-mono">{test.totalQuestions}</TableCell>
                      <TableCell className="font-mono">{test.duration}m</TableCell>
                      <TableCell>
                        {test.isPremium ? 
                          <span className="flex items-center text-[10px] uppercase font-bold tracking-wider text-amber-500 bg-amber-500/10 w-fit px-2 py-1 rounded-md"><ShieldCheck className="h-3 w-3 mr-1"/> PRO</span> : 
                          <span className="flex items-center text-[10px] uppercase font-bold tracking-wider text-muted-foreground bg-muted w-fit px-2 py-1 rounded-md">STD</span>
                        }
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`uppercase text-[10px] tracking-wider font-bold ${test.isActive ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5" : "bg-muted/50 text-muted-foreground border-border/50"}`}>
                          {test.isActive ? 'Active' : 'Offline'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground" data-testid={`btn-options-${test.id}`}><MoreVertical className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="glass-card border-border/50">
                            <DropdownMenuItem className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2"><Edit className="mr-2 h-4 w-4" /> Edit Config</DropdownMenuItem>
                            <DropdownMenuItem className="cursor-pointer text-xs font-bold uppercase tracking-wider py-2 text-primary focus:text-primary focus:bg-primary/10"><PlayCircle className="mr-2 h-4 w-4" /> Dry Run</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground bg-muted/5">
                      <div className="flex flex-col items-center justify-center">
                        <ShieldAlert className="h-8 w-8 mb-2 opacity-30" />
                        <span className="text-xs font-bold uppercase tracking-widest">No operations found</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
    </AdminShell>
  );
}
