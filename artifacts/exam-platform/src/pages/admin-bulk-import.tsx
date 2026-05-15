import { useRef, useState } from "react";
import { useBulkImportQuestions, usePreviewBulkImport } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Upload, CheckCircle2, XCircle, FileJson, RefreshCw, Eye, ArrowLeft } from "lucide-react";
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
  },
], null, 2);

type PreviewItem = {
  index: number;
  text: string;
  category: string;
  subject: string;
  difficulty: string;
  valid: boolean;
  errors: string[];
  isDuplicate: boolean;
};

type PreviewResult = {
  items: PreviewItem[];
  validCount: number;
  invalidCount: number;
  duplicateCount: number;
};

type ImportResult = {
  inserted: number;
  upserted?: number;
  failed: number;
  total: number;
  duplicates?: number;
  errors?: string[];
};

type Stage = "input" | "preview" | "result";

function statusBadge(item: PreviewItem) {
  if (!item.valid) {
    return <Badge className="text-[10px] bg-destructive/20 text-destructive border-destructive/30 font-semibold">Invalid</Badge>;
  }
  if (item.isDuplicate) {
    return <Badge className="text-[10px] bg-amber-500/15 text-amber-400 border-amber-500/30 font-semibold">Duplicate</Badge>;
  }
  return <Badge className="text-[10px] bg-emerald-500/15 text-emerald-400 border-emerald-500/30 font-semibold">Valid</Badge>;
}

export default function AdminBulkImport() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [json, setJson] = useState("");
  const [stage, setStage] = useState<Stage>("input");
  const [parseError, setParseError] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [upsertMode, setUpsertMode] = useState(false);

  const previewMut = usePreviewBulkImport();
  const importMut = useBulkImportQuestions();

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const text = ev.target?.result as string;
      setJson(text);
      setParseError(null);
      setPreview(null);
      setResult(null);
      setStage("input");
    };
    reader.readAsText(file);
  }

  function parseJson(): unknown[] | null {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      setParseError("Invalid JSON. Please check your input.");
      return null;
    }
    const arr = Array.isArray(parsed) ? parsed : Array.isArray((parsed as { questions?: unknown[] }).questions) ? (parsed as { questions: unknown[] }).questions : null;
    if (!arr) {
      setParseError("Expected a JSON array of questions (or { questions: [...] }).");
      return null;
    }
    return arr;
  }

  async function handlePreview() {
    setParseError(null);
    const arr = parseJson();
    if (!arr) return;
    try {
      const res = await previewMut.mutateAsync({ data: { questions: arr as never[] } });
      setPreview(res as PreviewResult);
      setStage("preview");
    } catch (e) {
      let message = e instanceof Error ? e.message : "Preview failed";
      const apiData = (e as { data?: { error?: string } }).data;
      if (apiData?.error) message = apiData.error;
      setParseError(message);
    }
  }

  async function handleImport() {
    setParseError(null);
    const arr = parseJson();
    if (!arr) return;
    try {
      const res = await importMut.mutateAsync({
        data: { questions: arr as never[] },
        params: upsertMode ? { upsert: true } : undefined,
      });
      setResult(res as ImportResult);
      setStage("result");
    } catch (e) {
      let message = e instanceof Error ? e.message : "Import failed";
      const apiData = (e as { data?: { error?: string } }).data;
      if (apiData?.error) message = apiData.error;
      setParseError(message);
    }
  }

  function handleReset() {
    setJson("");
    setParseError(null);
    setPreview(null);
    setResult(null);
    setStage("input");
  }

  const successCount = (result?.inserted ?? 0) + (result?.upserted ?? 0);

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-6">
        <div>
          <Badge variant="outline" className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1">Admin</Badge>
          <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">Bulk Import</h1>
          <p className="text-sm text-muted-foreground mt-1">Import questions in bulk from a JSON file or paste directly. Preview and validate before committing.</p>
        </div>

        {/* Stage indicator */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {(["input", "preview", "result"] as Stage[]).map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              <span className={`font-semibold uppercase tracking-widest ${stage === s ? "text-primary" : "text-muted-foreground/50"}`}>
                {i + 1}. {s === "input" ? "JSON Input" : s === "preview" ? "Preview" : "Result"}
              </span>
              {i < 2 && <span className="text-muted-foreground/30">—</span>}
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* ─── STAGE 1: Input ─── */}
          {stage === "input" && (
            <motion.div key="input" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
                      onChange={e => { setJson(e.target.value); setParseError(null); }}
                      placeholder="Paste JSON array here..."
                      className="font-mono text-xs min-h-[220px] resize-y bg-muted/10"
                      data-testid="textarea-json-input"
                    />

                    {parseError && (
                      <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="flex items-start gap-2 text-destructive text-sm">
                        <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                        <span className="break-words">{parseError}</span>
                      </motion.div>
                    )}

                    {/* Upsert toggle */}
                    <div className="flex items-center gap-3 rounded-lg border border-border/40 bg-muted/10 px-4 py-3">
                      <Switch
                        id="upsert-mode"
                        checked={upsertMode}
                        onCheckedChange={setUpsertMode}
                        data-testid="switch-upsert-mode"
                      />
                      <div>
                        <Label htmlFor="upsert-mode" className="text-xs font-semibold cursor-pointer">
                          Update existing questions
                        </Label>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          When on, duplicate questions are updated with new data instead of being skipped
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <Button onClick={handlePreview} disabled={!json.trim() || previewMut.isPending} className="flex-1 gap-2" data-testid="btn-preview-import">
                        {previewMut.isPending ? <><RefreshCw className="h-4 w-4 animate-spin" /> Validating...</> : <><Eye className="h-4 w-4" /> Preview & Validate</>}
                      </Button>
                      <Button variant="outline" onClick={handleReset}>Clear</Button>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass-card border-border/50">
                  <CardHeader className="border-b border-border/30 pb-4">
                    <CardTitle className="text-xs uppercase tracking-widest text-muted-foreground">Expected JSON Schema</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    <div className="rounded-md border border-border/30 bg-muted/10 px-3 py-2 space-y-1">
                      <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Flexible field names</p>
                      <ul className="text-[11px] text-muted-foreground space-y-0.5">
                        <li><span className="font-mono text-primary">question</span> or <span className="font-mono text-primary">text</span> — question text (required)</li>
                        <li><span className="font-mono text-primary">options</span> — array of strings (required)</li>
                        <li><span className="font-mono text-primary">correctAnswer</span> — 0-based index (required)</li>
                        <li><span className="font-mono text-primary">category</span> — exam slug (required)</li>
                        <li><span className="font-mono text-primary">subject</span>, <span className="font-mono text-primary">difficulty</span> — optional (default: "General", "medium")</li>
                      </ul>
                    </div>
                    <pre className="text-[11px] text-muted-foreground font-mono overflow-auto max-h-[260px] bg-muted/10 rounded-lg p-4">
                      {EXAMPLE}
                    </pre>
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setJson(EXAMPLE); setParseError(null); }}>
                      Load example
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </motion.div>
          )}

          {/* ─── STAGE 2: Preview ─── */}
          {stage === "preview" && preview && (
            <motion.div key="preview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="space-y-4" data-testid="preview-results">
              {/* Summary bar */}
              <div className="flex flex-wrap gap-3 items-center">
                <div className="flex gap-6 flex-1">
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono text-emerald-400">{preview.validCount}</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Valid</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono text-destructive">{preview.invalidCount}</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Invalid</p>
                  </div>
                  <div className="text-center">
                    <p className={`text-2xl font-black font-mono ${upsertMode ? "text-blue-400" : "text-amber-400"}`}>{preview.duplicateCount}</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">{upsertMode ? "Will Update" : "Duplicate"}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-black font-mono">{preview.items.length}</p>
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Total</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="gap-2" onClick={() => { setStage("input"); setParseError(null); }}>
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </Button>
                  <Button
                    size="sm"
                    className="gap-2"
                    disabled={(preview.validCount === 0 && (!upsertMode || preview.duplicateCount === 0)) || importMut.isPending}
                    onClick={handleImport}
                  >
                    {importMut.isPending
                      ? <><RefreshCw className="h-3.5 w-3.5 animate-spin" /> Importing...</>
                      : upsertMode
                        ? <><CheckCircle2 className="h-3.5 w-3.5" /> Confirm Import ({preview.validCount + preview.duplicateCount} questions)</>
                        : <><CheckCircle2 className="h-3.5 w-3.5" /> Confirm Import ({preview.validCount} valid)</>}
                  </Button>
                </div>
              </div>

              {upsertMode && preview.duplicateCount > 0 && (
                <div className="flex items-center gap-2 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Upsert mode is on — {preview.duplicateCount} duplicate{preview.duplicateCount !== 1 ? "s" : ""} will be updated with the incoming data.</span>
                </div>
              )}

              {parseError && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-start gap-2 text-destructive text-sm">
                  <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{parseError}</span>
                </motion.div>
              )}

              {/* Preview table */}
              <Card className="glass-card border-border/50 overflow-hidden">
                <div className="overflow-auto max-h-[520px]">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 bg-card/95 backdrop-blur border-b border-border/30">
                      <tr>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider w-10">#</th>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider">Question</th>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider w-28">Category</th>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider w-24">Subject</th>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider w-20">Difficulty</th>
                        <th className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider w-24">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.items.map((item) => (
                        <tr
                          key={item.index}
                          className={`border-b border-border/20 ${
                            !item.valid ? "bg-destructive/5" : item.isDuplicate ? (upsertMode ? "bg-blue-500/5" : "bg-amber-500/5") : "bg-emerald-500/3"
                          }`}
                        >
                          <td className="px-4 py-2.5 font-mono text-muted-foreground">{item.index + 1}</td>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-foreground line-clamp-2 max-w-xs lg:max-w-md">
                              {item.text || <span className="text-muted-foreground italic">no text</span>}
                            </p>
                            {item.errors.length > 0 && (
                              <p className="text-destructive mt-0.5 text-[10px] font-mono leading-relaxed">
                                {item.errors.join("; ")}
                              </p>
                            )}
                            {item.isDuplicate && (
                              <p className={`mt-0.5 text-[10px] ${upsertMode ? "text-blue-400" : "text-amber-400"}`}>
                                {upsertMode ? "Will be updated" : "Already exists in question bank"}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-muted-foreground truncate max-w-[7rem]">{item.category}</td>
                          <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[6rem]">{item.subject}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{item.difficulty}</td>
                          <td className="px-4 py-2.5">
                            {item.isDuplicate && upsertMode
                              ? <Badge className="text-[10px] bg-blue-500/15 text-blue-400 border-blue-500/30 font-semibold">Update</Badge>
                              : statusBadge(item)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {/* ─── STAGE 3: Result ─── */}
          {stage === "result" && result && (
            <motion.div key="result" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              <Card className={`border ${result.failed === 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}>
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    {result.failed === 0
                      ? <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                      : <XCircle className="h-6 w-6 text-amber-400" />}
                    <h3 className="font-bold text-lg">Import {result.failed === 0 ? "Successful" : "Partial"}</h3>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center mb-6">
                    <div>
                      <p className="text-3xl font-black font-mono text-emerald-400">{result.inserted}</p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Inserted</p>
                    </div>
                    {(result.upserted !== undefined && result.upserted > 0) && (
                      <div>
                        <p className="text-3xl font-black font-mono text-blue-400">{result.upserted}</p>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Updated</p>
                      </div>
                    )}
                    <div>
                      <p className="text-3xl font-black font-mono text-destructive">{result.failed}</p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Failed</p>
                    </div>
                    {(result.duplicates !== undefined && result.duplicates > 0 && !upsertMode) && (
                      <div>
                        <p className="text-3xl font-black font-mono text-amber-400">{result.duplicates}</p>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Duplicates</p>
                      </div>
                    )}
                    <div>
                      <p className="text-3xl font-black font-mono">{result.total}</p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Total</p>
                    </div>
                  </div>
                  {successCount > 0 && (
                    <p className="text-xs text-muted-foreground mb-4">
                      {result.inserted > 0 && <>{result.inserted} question{result.inserted !== 1 ? "s" : ""} added to the question bank. </>}
                      {result.upserted !== undefined && result.upserted > 0 && <>{result.upserted} question{result.upserted !== 1 ? "s" : ""} updated.</>}
                    </p>
                  )}
                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-2 max-h-48 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5 p-3 space-y-1">
                      {result.errors.map((err, i) => (
                        <p key={i} className="text-xs text-destructive font-mono leading-relaxed">{err}</p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button variant="outline" className="gap-2" onClick={handleReset}>
                <RefreshCw className="h-4 w-4" /> Import More Questions
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AdminShell>
  );
}
