import { useRef, useState } from "react";
import { useBulkImportQuestions } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Upload, CheckCircle2, XCircle, FileJson, RefreshCw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AdminShell from "@/components/AdminShell";

const EXAMPLE = JSON.stringify([
  {
    question: "The capital of India is?",
    options: ["Mumbai", "Delhi", "Kolkata", "Chennai"],
    correctAnswer: 1,
    category: "ssc-cgl",
    explanation: "New Delhi is the capital of India.",
    tags: ["geography", "india"],
  },
  {
    question: "Which planet is closest to the Sun?",
    options: ["Venus", "Earth", "Mercury", "Mars"],
    correctAnswer: 2,
    category: "ssc-cgl",
    subject: "Science",
    difficulty: "easy",
  },
], null, 2);

export default function AdminBulkImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [json, setJson] = useState("");
  const [parseError, setParseError] = useState<string | null>(null);
  const [result, setResult] = useState<{ inserted: number; failed: number; total: number; errors?: string[] } | null>(null);
  const importMut = useBulkImportQuestions();

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target?.result as string;
      setJson(text);
      setParseError(null);
      setResult(null);
    };
    reader.readAsText(file);
  }

  async function handleImport() {
    setParseError(null);
    setResult(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      setParseError("Invalid JSON. Please check your input.");
      return;
    }
    if (!Array.isArray(parsed)) {
      setParseError("Expected a JSON array of questions.");
      return;
    }
    console.log("[BulkImport] Parsed JSON:", parsed);
    console.log(`[BulkImport] Item count: ${parsed.length}`);
    try {
      const res = await importMut.mutateAsync({ data: { questions: parsed as never[] } });
      console.log("[BulkImport] Result:", res);
      setResult(res);
    } catch (e) {
      let message = e instanceof Error ? e.message : "Import failed";
      // Attempt to extract structured error from HTTP response body
      if (e instanceof Error && (e as { response?: unknown }).response) {
        try {
          const body = await (e as unknown as { response: Response }).response.json() as { error?: string };
          if (body.error) message = body.error;
        } catch { /* fallback to e.message */ }
      }
      setParseError(message);
    }
  }

  return (
    <AdminShell>
      <div className="container max-w-screen-lg py-8 space-y-6">
        <div>
          <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
          <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Bulk Import</h1>
          <p className="text-sm text-muted-foreground mt-1">Import questions in bulk from a JSON file or paste directly.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload card */}
          <Card className="glass-card border-border/50">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <FileJson className="h-3.5 w-3.5" /> JSON Input
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div
                className="border-2 border-dashed border-border/50 rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-all group"
                onClick={() => fileRef.current?.click()}
              >
                <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground group-hover:text-primary transition-colors" />
                <p className="text-sm font-semibold text-muted-foreground group-hover:text-foreground">Click to upload JSON file</p>
                <p className="text-[10px] text-muted-foreground mt-1">or paste below</p>
                <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleFile} />
              </div>

              <Textarea
                value={json}
                onChange={e => { setJson(e.target.value); setParseError(null); setResult(null); }}
                placeholder="Paste JSON array here..."
                className="font-mono text-xs min-h-[220px] resize-y bg-muted/10"
              />

              {parseError && (
                <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2 text-destructive text-sm">
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="break-words">{parseError}</span>
                </motion.div>
              )}

              <div className="flex gap-3">
                <Button onClick={handleImport} disabled={!json.trim() || importMut.isPending} className="flex-1 gap-2">
                  {importMut.isPending ? <><RefreshCw className="h-4 w-4 animate-spin" /> Importing...</> : <><Upload className="h-4 w-4" /> Import Questions</>}
                </Button>
                <Button variant="outline" onClick={() => { setJson(""); setResult(null); setParseError(null); }}>
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Schema + Result */}
          <div className="space-y-4">
            <AnimatePresence>
              {result && (
                <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
                  <Card className={`border ${result.failed === 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
                    <CardContent className="p-6">
                      <div className="flex items-center gap-3 mb-4">
                        {result.failed === 0
                          ? <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                          : <XCircle className="h-6 w-6 text-amber-400" />}
                        <h3 className="font-bold text-lg">Import {result.failed === 0 ? "Successful" : "Partial"}</h3>
                      </div>
                      <div className="grid grid-cols-3 gap-4 text-center mb-4">
                        <div>
                          <p className="text-2xl font-black font-mono text-emerald-400">{result.inserted}</p>
                          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Inserted</p>
                        </div>
                        <div>
                          <p className="text-2xl font-black font-mono text-destructive">{result.failed}</p>
                          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Failed</p>
                        </div>
                        <div>
                          <p className="text-2xl font-black font-mono">{result.total}</p>
                          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Total</p>
                        </div>
                      </div>
                      {result.errors && result.errors.length > 0 && (
                        <div className="mt-2 max-h-40 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5 p-3 space-y-1">
                          {result.errors.map((err, i) => (
                            <p key={i} className="text-xs text-destructive font-mono leading-relaxed">{err}</p>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>

            <Card className="glass-card border-border/50">
              <CardHeader className="border-b border-border/30 pb-4">
                <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Expected JSON Schema</CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-3">
                <div className="rounded-md border border-border/30 bg-muted/10 px-3 py-2 space-y-1">
                  <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Flexible field names</p>
                  <ul className="text-[11px] text-muted-foreground space-y-0.5">
                    <li><span className="font-mono text-primary">question</span> or <span className="font-mono text-primary">text</span> — question text (required)</li>
                    <li><span className="font-mono text-primary">options</span> — array of 4 strings (required)</li>
                    <li><span className="font-mono text-primary">correctAnswer</span> — 0-based index (required)</li>
                    <li><span className="font-mono text-primary">category</span> — exam slug (required)</li>
                    <li><span className="font-mono text-primary">subject</span>, <span className="font-mono text-primary">difficulty</span> — optional (default to "General", "medium")</li>
                  </ul>
                </div>
                <pre className="text-[11px] text-muted-foreground font-mono overflow-auto max-h-[280px] bg-muted/10 rounded-lg p-4">
                  {EXAMPLE}
                </pre>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                  onClick={() => { setJson(EXAMPLE); setParseError(null); setResult(null); }}
                >
                  Load example
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
