import { useGetNotes, useGetExamCategories } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Lock, FileText, Search, Download } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

export default function Notes() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: categories } = useGetExamCategories();
  const { data: notes, isLoading } = useGetNotes({ 
    category: category !== "all" ? category : undefined,
    search: search || undefined
  });

  return (
    <div className="container max-w-screen-2xl py-12 space-y-8">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Study Material</h1>
          <p className="text-muted-foreground mt-1">High-yield notes, PDFs, and study guides.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search notes..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-[180px]">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories?.map(c => (
                <SelectItem key={c.id} value={c.slug}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          Array.from({length: 6}).map((_, i) => (
            <Skeleton key={i} className="h-[220px] w-full rounded-xl" />
          ))
        ) : notes && notes.length > 0 ? (
          notes.map((note) => (
            <Card key={note.id} className="flex flex-col h-full hover-elevate transition-colors hover:border-primary/50">
              <CardHeader>
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="secondary" className="uppercase text-xs">{note.fileType}</Badge>
                  {note.isPremium && <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20"><Lock className="h-3 w-3 mr-1" /> Premium</Badge>}
                </div>
                <CardTitle className="line-clamp-1">{note.title}</CardTitle>
                <CardDescription className="line-clamp-2">{note.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="outline">{note.category}</Badge>
                  {note.subject && <Badge variant="outline">{note.subject}</Badge>}
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full" variant={note.isPremium ? "secondary" : "default"}>
                  {note.isPremium ? "Unlock to Download" : <><Download className="h-4 w-4 mr-2"/> Download</>}
                </Button>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-20 text-center">
            <h3 className="text-lg font-medium text-muted-foreground">No notes found</h3>
            <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or category filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}