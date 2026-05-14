import { useGetNotes, useGetExamCategories } from "@workspace/api-client-react";
import { useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Lock, Search, Download, FileText, Video } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { useFeatureAccess } from "@/lib/use-feature-access";
import { useAuth } from "@/lib/auth-context";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 }
};

function NoteDownloadButton({ noteId, fileURL, isPremium }: { noteId: string; fileURL?: string | null; isPremium: boolean }) {
  const { canAccess } = useFeatureAccess("premium-notes");
  const { user } = useAuth();
  const { toast } = useToast();

  if (!isPremium) {
    return (
      <Button
        className="w-full font-bold"
        variant="default"
        onClick={() => {
          if (fileURL) {
            window.open(fileURL, "_blank", "noopener,noreferrer");
          } else {
            toast({ title: "Download Started", description: "Your file is being downloaded." });
          }
        }}
        data-testid={`btn-download-${noteId}`}
      >
        <Download className="h-4 w-4 mr-2" /> Download Resource
      </Button>
    );
  }

  if (!user) {
    return (
      <Link href="/login" className="w-full">
        <Button className="w-full font-bold" variant="secondary" data-testid={`btn-download-${noteId}`}>
          <Lock className="h-4 w-4 mr-2" /> Sign in to Unlock
        </Button>
      </Link>
    );
  }

  if (!canAccess) {
    return (
      <Link href="/subscription" className="w-full">
        <Button className="w-full font-bold" variant="secondary" data-testid={`btn-download-${noteId}`}>
          <Lock className="h-4 w-4 mr-2" /> Unlock to Download
        </Button>
      </Link>
    );
  }

  return (
    <Button
      className="w-full font-bold"
      variant="default"
      onClick={() => {
        if (fileURL) {
          window.open(fileURL, "_blank", "noopener,noreferrer");
        } else {
          toast({ title: "Download Started", description: "Your file is being downloaded." });
        }
      }}
      data-testid={`btn-download-${noteId}`}
    >
      <Download className="h-4 w-4 mr-2" /> Download Resource
    </Button>
  );
}

export default function Notes() {
  const [category, setCategory] = useState<string>("all");
  const [search, setSearch] = useState("");

  const { data: categories } = useGetExamCategories();
  const { data: notes, isLoading } = useGetNotes({ 
    category: category !== "all" ? category : undefined,
    search: search || undefined
  });

  const getFileIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'video': return <Video className="h-4 w-4 mr-1" />;
      case 'pdf': return <FileText className="h-4 w-4 mr-1 text-red-500" />;
      default: return <FileText className="h-4 w-4 mr-1" />;
    }
  };

  return (
    <div className="container max-w-screen-2xl py-12 space-y-8">
      <div className="flex flex-col md:flex-row gap-6 items-start md:items-end justify-between">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl font-extrabold tracking-tight">Study Material</h1>
          <p className="text-muted-foreground text-lg">High-yield notes, PDFs, and study guides optimized for quick revision.</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search materials..." 
              className="pl-9 bg-card/50 backdrop-blur-sm"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search-notes"
            />
          </div>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-full sm:w-[200px] bg-card/50 backdrop-blur-sm" data-testid="select-category-notes">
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

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({length: 8}).map((_, i) => (
            <Skeleton key={i} className="h-[240px] w-full rounded-xl glass-card" data-testid={`skeleton-note-${i}`} />
          ))}
        </div>
      ) : notes && notes.length > 0 ? (
        <motion.div 
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
        >
          {notes.map((note) => (
            <motion.div key={note.id} variants={itemVariants}>
              <Card className="flex flex-col h-full group hover:shadow-lg transition-all duration-200 hover:-translate-y-0.5 glass-card border-border/50 hover:border-primary/50" data-testid={`card-note-${note.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start mb-3 gap-2">
                    <Badge variant="outline" className="uppercase text-[10px] tracking-wider font-semibold border-border/50 flex items-center bg-muted/30">
                      {getFileIcon(note.fileType)}
                      {note.fileType}
                    </Badge>
                    {note.isPremium && <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px] uppercase font-bold tracking-wider"><Lock className="h-3 w-3 mr-1" /> PRO</Badge>}
                  </div>
                  <CardTitle className="line-clamp-2 text-lg leading-tight">{note.title}</CardTitle>
                  <CardDescription className="line-clamp-2 mt-2 text-sm">{note.description}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1 pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground border-t border-border/30 pt-4">
                    <span className="bg-muted/50 px-2 py-1 rounded-md">{note.category}</span>
                    {note.subject && <span className="bg-muted/50 px-2 py-1 rounded-md">{note.subject}</span>}
                  </div>
                </CardContent>
                <CardFooter className="pt-0">
                  <NoteDownloadButton
                    noteId={note.id}
                    fileURL={note.fileURL}
                    isPremium={note.isPremium}
                  />
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="col-span-full py-24 text-center border rounded-xl border-dashed border-border/50 bg-muted/10">
          <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No study material found</h3>
          <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or category filters.</p>
        </div>
      )}
    </div>
  );
}
