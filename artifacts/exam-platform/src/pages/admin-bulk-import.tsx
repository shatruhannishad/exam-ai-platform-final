import { useState, useRef, useCallback, useEffect } from "react";
import Papa from "papaparse";
import * as XLSX from "xlsx";
import {
  useBulkImportQuestions,
  usePreviewBulkImport,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  Upload,
  CheckCircle2,
  XCircle,
  FileJson,
  FileSpreadsheet,
  RefreshCw,
  Eye,
  ArrowLeft,
  Download,
  File,
  AlertTriangle,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AdminShell from "@/components/AdminShell";

// ─── Types ───────────────────────────────────────────────────────────────────

type FileFormat = "csv" | "xlsx" | "json";
type Stage = "input" | "preview" | "result";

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

// ─── Sample data ─────────────────────────────────────────────────────────────

const CSV_HEADERS = [
  "question",
  "option1",
  "option2",
  "option3",
  "option4",
  "correctAnswer",
  "category",
  "subject",
  "difficulty",
  "explanation",
  "tags",
];

const SAMPLE_ROWS = [
  [
    "The capital of India is?",
    "Mumbai",
    "Delhi",
    "Kolkata",
    "Chennai",
    "2",
    "ssc",
    "Geography",
    "medium",
    "New Delhi is the capital of India.",
    "geography;india",
  ],
  [
    "Which planet is closest to the Sun?",
    "Venus",
    "Earth",
    "Mercury",
    "Mars",
    "3",
    "ssc",
    "Science",
    "easy",
    "",
    "",
  ],
  [
    "Who wrote the Indian Constitution?",
    "Jawaharlal Nehru",
    "B.R. Ambedkar",
    "Rajendra Prasad",
    "Sardar Patel",
    "2",
    "upsc",
    "Polity",
    "medium",
    "Dr. B.R. Ambedkar is known as the chief architect of the Indian Constitution.",
    "polity;constitution",
  ],
];

const JSON_EXAMPLE = JSON.stringify(
  [
    {
      question: "The capital of India is?",
      options: ["Mumbai", "Delhi", "Kolkata", "Chennai"],
      correctAnswer: 1,
      category: "ssc",
      subject: "Geography",
      explanation: "New Delhi is the capital of India.",
      tags: ["geography", "india"],
    },
    {
      question: "Which planet is closest to the Sun?",
      options: ["Venus", "Earth", "Mercury", "Mars"],
      correctAnswer: 2,
      category: "ssc",
      difficulty: "easy",
    },
  ],
  null,
  2,
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function normalizeSheetRow(
  row: Record<string, unknown>,
): Record<string, unknown> {
  const text = String(row["question"] ?? row["text"] ?? "").trim();
  const opts = [row["option1"], row["option2"], row["option3"], row["option4"]]
    .map((o) => String(o ?? "").trim())
    .filter(Boolean);
  const caRaw = parseInt(String(row["correctAnswer"] ?? "1"), 10);
  const correctAnswer = isNaN(caRaw) ? 0 : Math.max(0, caRaw - 1); // 1-based → 0-based
  const tagsRaw = String(row["tags"] ?? "").trim();
  const tags = tagsRaw
    ? tagsRaw
        .split(";")
        .map((t) => t.trim())
        .filter(Boolean)
    : [];
  return {
    text,
    options: opts,
    correctAnswer,
    category: String(row["category"] ?? "")
      .trim()
      .toLowerCase()
      .replace("ssc cgl", "ssc")
      .replace("ssc-cgl", "ssc")
      .replace("upsc cse", "upsc")
      .replace("upsc-prelims", "upsc")
      .replace("ibps po", "ibps")
      .replace("railway ntpc", "railway")
      .replace(/\s+/g, "-"),
    subject: String(row["subject"] ?? "General").trim() || "General",
    difficulty: String(row["difficulty"] ?? "medium").trim() || "medium",
    explanation: String(row["explanation"] ?? "").trim() || undefined,
    tags,
  };
}

function parseCSVText(text: string): { data: unknown[]; error: string | null } {
  const result = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim().toLowerCase().replace(/\s+/g, ""),
  });
  if (result.errors.length > 0 && result.data.length === 0) {
    return { data: [], error: result.errors[0].message };
  }
  return {
    data: result.data.map(normalizeSheetRow),
    error: null,
  };
}

function parseExcelBuffer(buffer: ArrayBuffer): {
  data: unknown[];
  error: string | null;
} {
  try {
    const wb = XLSX.read(buffer, { type: "array" });
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) return { data: [], error: "No sheet found in workbook" };
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
      defval: "",
    });
    // Normalize headers: lowercase, remove spaces
    const normalised = rows.map((row) => {
      const mapped: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(row)) {
        mapped[k.trim().toLowerCase().replace(/\s+/g, "")] = v;
      }
      return normalizeSheetRow(mapped);
    });
    return { data: normalised, error: null };
  } catch (e) {
    return {
      data: [],
      error: e instanceof Error ? e.message : "Failed to parse Excel file",
    };
  }
}

function downloadSampleCSV() {
  const csv = Papa.unparse([CSV_HEADERS, ...SAMPLE_ROWS]);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sample-questions.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function downloadSampleExcel() {
  const data = [
    CSV_HEADERS,
    ...SAMPLE_ROWS.map((r) => [...r.slice(0, 5), Number(r[5]), ...r.slice(6)]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(data);
  // Set column widths
  ws["!cols"] = [
    { wch: 40 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 12 },
    { wch: 40 },
    { wch: 20 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Questions");
  XLSX.writeFile(wb, "sample-questions.xlsx");
}

function statusBadge(item: PreviewItem, upsertMode: boolean) {
  if (!item.valid) {
    return (
      <Badge className="text-[10px] bg-destructive/20 text-destructive border-destructive/30 font-semibold">
        Invalid
      </Badge>
    );
  }
  if (item.isDuplicate) {
    if (upsertMode) {
      return (
        <Badge className="text-[10px] bg-blue-500/15 text-blue-400 border-blue-500/30 font-semibold">
          Update
        </Badge>
      );
    }
    return (
      <Badge className="text-[10px] bg-amber-500/15 text-amber-400 border-amber-500/30 font-semibold">
        Duplicate
      </Badge>
    );
  }
  return (
    <Badge className="text-[10px] bg-emerald-500/15 text-emerald-400 border-emerald-500/30 font-semibold">
      Valid
    </Badge>
  );
}

function detectFormat(filename: string): FileFormat | null {
  const ext = filename.split(".").pop()?.toLowerCase();
  if (ext === "json") return "json";
  if (ext === "csv") return "csv";
  if (ext === "xlsx" || ext === "xls") return "xlsx";
  return null;
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function AdminBulkImport() {
  const [activeFormat, setActiveFormat] = useState<FileFormat>("csv");
  const [parsedQuestions, setParsedQuestions] = useState<unknown[] | null>(
    null,
  );
  const [jsonText, setJsonText] = useState("");
  const [fileName, setFileName] = useState<string>("");
  const [rowCount, setRowCount] = useState<number>(0);
  const [isDragOver, setIsDragOver] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("input");
  const [preview, setPreview] = useState<PreviewResult | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [upsertMode, setUpsertMode] = useState(false);
  const [importProgress, setImportProgress] = useState(0);

  const fileRef = useRef<HTMLInputElement>(null);
  const previewMut = usePreviewBulkImport();
  const importMut = useBulkImportQuestions();

  // Animate progress bar while import is running
  useEffect(() => {
    if (!importMut.isPending) return;
    setImportProgress(5);
    const id = setInterval(() => {
      setImportProgress((p) => {
        if (p >= 88) return p;
        return p + Math.random() * 6 + 1;
      });
    }, 180);
    return () => clearInterval(id);
  }, [importMut.isPending]);

  function resetInput() {
    setParsedQuestions(null);
    setJsonText("");
    setFileName("");
    setRowCount(0);
    setParseError(null);
  }

  function handleReset() {
    resetInput();
    setPreview(null);
    setResult(null);
    setStage("input");
    setImportProgress(0);
  }

  function processFile(file: File) {
    const fmt = detectFormat(file.name);
    if (!fmt) {
      setParseError(
        "Unsupported file type. Please upload .json, .csv, or .xlsx",
      );
      return;
    }
    setActiveFormat(fmt);
    setFileName(file.name);
    setParseError(null);
    setParsedQuestions(null);

    if (fmt === "json") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = (ev.target?.result as string) ?? "";
        setJsonText(text);
      };
      reader.readAsText(file);
    } else if (fmt === "csv") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = (ev.target?.result as string) ?? "";
        const { data, error } = parseCSVText(text);
        if (error) {
          setParseError(`CSV parse error: ${error}`);
          return;
        }
        if (data.length === 0) {
          setParseError(
            "CSV file has no data rows. Make sure the first row is the header.",
          );
          return;
        }
        setParsedQuestions(data);
        setRowCount(data.length);
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const buffer = ev.target?.result as ArrayBuffer;
        const { data, error } = parseExcelBuffer(buffer);
        if (error) {
          setParseError(`Excel parse error: ${error}`);
          return;
        }
        if (data.length === 0) {
          setParseError(
            "Excel file has no data rows. Make sure the first row is the header.",
          );
          return;
        }
        setParsedQuestions(data);
        setRowCount(data.length);
      };
      reader.readAsArrayBuffer(file);
    }
  }

  function handleFileInput(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }, []); // eslint-disable-line

  function getQuestionsArray(): unknown[] | null {
    if (activeFormat === "json") {
      let parsed: unknown;
      try {
        parsed = JSON.parse(jsonText);
      } catch {
        setParseError("Invalid JSON — please check your input.");
        return null;
      }
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { questions?: unknown[] }).questions)
          ? (parsed as { questions: unknown[] }).questions
          : null;
      if (!arr) {
        setParseError("Expected a JSON array (or { questions: [...] }).");
        return null;
      }
      return arr;
    }
    if (!parsedQuestions || parsedQuestions.length === 0) {
      setParseError("No questions loaded. Please upload a file first.");
      return null;
    }
    return parsedQuestions;
  }

  async function handlePreview() {
    setParseError(null);
    const arr = getQuestionsArray();
    if (!arr) return;
    try {
      const res = await previewMut.mutateAsync({
        data: { questions: arr as never[] },
      });
      setPreview(res as PreviewResult);
      setStage("preview");
    } catch (e) {
      const apiData = (e as { data?: { error?: string } }).data;
      setParseError(
        apiData?.error ?? (e instanceof Error ? e.message : "Preview failed"),
      );
    }
  }

  async function handleImport() {
    setParseError(null);
    const arr = getQuestionsArray();
    if (!arr) return;
    try {
      const res = await importMut.mutateAsync({
        data: { questions: arr as never[] },
        params: upsertMode ? { upsert: true } : undefined,
      });
      setImportProgress(100);
      setResult(res as ImportResult);
      setStage("result");
    } catch (e) {
      setImportProgress(0);
      const apiData = (e as { data?: { error?: string } }).data;
      setParseError(
        apiData?.error ?? (e instanceof Error ? e.message : "Import failed"),
      );
    }
  }

  const hasInput =
    activeFormat === "json"
      ? jsonText.trim().length > 0
      : (parsedQuestions?.length ?? 0) > 0;
  const successCount = (result?.inserted ?? 0) + (result?.upserted ?? 0);

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-6 md:py-8 space-y-5 px-4 md:px-6">
        {/* ─── Header ─── */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <Badge
              variant="outline"
              className="mb-2 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1"
            >
              Admin
            </Badge>
            <h1 className="text-2xl font-extrabold tracking-tight font-mono uppercase">
              Bulk Import
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Import questions from CSV, Excel, or JSON. Preview and validate
              before committing to the database.
            </p>
          </div>
          {/* Sample downloads */}
          {stage === "input" && (
            <div className="flex gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={downloadSampleCSV}
              >
                <Download className="h-3 w-3" /> Sample CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
                onClick={downloadSampleExcel}
              >
                <Download className="h-3 w-3" /> Sample Excel
              </Button>
            </div>
          )}
        </div>

        {/* ─── Stage indicator ─── */}
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground select-none">
          {(["input", "preview", "result"] as Stage[]).map((s, i) => (
            <span key={s} className="flex items-center gap-2">
              <span
                className={`font-bold uppercase tracking-widest transition-colors ${stage === s ? "text-primary" : "text-muted-foreground/40"}`}
              >
                {i + 1}.{" "}
                {s === "input"
                  ? "Upload"
                  : s === "preview"
                    ? "Preview"
                    : "Done"}
              </span>
              {i < 2 && <span className="text-muted-foreground/25">—</span>}
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait">
          {/* ══════════════════════════════════════════════════════════
               STAGE 1 — Upload / Input
          ══════════════════════════════════════════════════════════ */}
          {stage === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
                {/* Left: uploader (wider) */}
                <div className="lg:col-span-3 space-y-4">
                  <Card className="glass-card border-border/50">
                    <CardContent className="p-5 space-y-4">
                      {/* Format tabs */}
                      <Tabs
                        value={activeFormat}
                        onValueChange={(v) => {
                          setActiveFormat(v as FileFormat);
                          resetInput();
                        }}
                      >
                        <TabsList className="w-full grid grid-cols-3 h-9">
                          <TabsTrigger
                            value="csv"
                            className="text-xs gap-1.5 font-semibold"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5" /> CSV
                          </TabsTrigger>
                          <TabsTrigger
                            value="xlsx"
                            className="text-xs gap-1.5 font-semibold"
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                          </TabsTrigger>
                          <TabsTrigger
                            value="json"
                            className="text-xs gap-1.5 font-semibold"
                          >
                            <FileJson className="h-3.5 w-3.5" /> JSON
                          </TabsTrigger>
                        </TabsList>

                        {/* CSV tab */}
                        <TabsContent value="csv" className="mt-4">
                          <DropZone
                            accept=".csv"
                            isDragOver={isDragOver}
                            fileName={fileName}
                            rowCount={rowCount}
                            fileRef={fileRef}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragOver(true);
                            }}
                            onDragLeave={() => setIsDragOver(false)}
                            onDrop={handleDrop}
                            onFileInput={handleFileInput}
                            icon={<FileSpreadsheet className="h-9 w-9" />}
                            label="Drop CSV file here or click to browse"
                            sublabel="Column order: question, option1–4, correctAnswer (1-based), category, subject, difficulty, explanation, tags"
                          />
                        </TabsContent>

                        {/* Excel tab */}
                        <TabsContent value="xlsx" className="mt-4">
                          <DropZone
                            accept=".xlsx,.xls"
                            isDragOver={isDragOver}
                            fileName={fileName}
                            rowCount={rowCount}
                            fileRef={fileRef}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragOver(true);
                            }}
                            onDragLeave={() => setIsDragOver(false)}
                            onDrop={handleDrop}
                            onFileInput={handleFileInput}
                            icon={<FileSpreadsheet className="h-9 w-9" />}
                            label="Drop Excel file here or click to browse"
                            sublabel=".xlsx or .xls — first sheet is used, first row must be headers"
                          />
                        </TabsContent>

                        {/* JSON tab */}
                        <TabsContent value="json" className="mt-4 space-y-3">
                          <DropZone
                            accept=".json"
                            isDragOver={isDragOver}
                            fileName={fileName}
                            rowCount={0}
                            fileRef={fileRef}
                            onDragOver={(e) => {
                              e.preventDefault();
                              setIsDragOver(true);
                            }}
                            onDragLeave={() => setIsDragOver(false)}
                            onDrop={handleDrop}
                            onFileInput={handleFileInput}
                            icon={<FileJson className="h-9 w-9" />}
                            label="Drop JSON file here or click to browse"
                            sublabel="Or paste a JSON array directly below"
                            compact
                          />
                          <Textarea
                            value={jsonText}
                            onChange={(e) => {
                              setJsonText(e.target.value);
                              setParseError(null);
                            }}
                            placeholder="Paste JSON array here..."
                            className="font-mono text-xs min-h-[180px] resize-y bg-muted/10"
                          />
                        </TabsContent>
                      </Tabs>

                      {/* Error */}
                      <AnimatePresence>
                        {parseError && (
                          <motion.div
                            key="err"
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="flex items-start gap-2 text-destructive text-sm bg-destructive/8 border border-destructive/20 rounded-lg px-3 py-2.5"
                          >
                            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                            <span className="break-words">{parseError}</span>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Upsert toggle */}
                      <div className="flex items-center gap-3 rounded-lg border border-border/40 bg-muted/10 px-4 py-3">
                        <Switch
                          id="upsert-mode"
                          checked={upsertMode}
                          onCheckedChange={setUpsertMode}
                        />
                        <div>
                          <Label
                            htmlFor="upsert-mode"
                            className="text-xs font-semibold cursor-pointer"
                          >
                            Update existing questions
                          </Label>
                          <p className="text-[10px] text-muted-foreground mt-0.5">
                            When on, duplicate questions are updated instead of
                            skipped
                          </p>
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          onClick={handlePreview}
                          disabled={!hasInput || previewMut.isPending}
                          className="flex-1 gap-2"
                        >
                          {previewMut.isPending ? (
                            <>
                              <RefreshCw className="h-4 w-4 animate-spin" />{" "}
                              Validating...
                            </>
                          ) : (
                            <>
                              <Eye className="h-4 w-4" /> Preview &amp; Validate
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          onClick={handleReset}
                          className="sm:w-auto"
                        >
                          Clear
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Right: schema reference */}
                <div className="lg:col-span-2 space-y-4">
                  <Card className="glass-card border-border/50">
                    <CardHeader className="border-b border-border/30 pb-3 pt-4 px-5">
                      <CardTitle className="text-[11px] uppercase tracking-widest text-muted-foreground">
                        Column Reference
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="p-5 space-y-3">
                      <div className="space-y-1.5">
                        {[
                          { col: "question", note: "Question text", req: true },
                          {
                            col: "option1–4",
                            note: "4 answer choices",
                            req: true,
                          },
                          {
                            col: "correctAnswer",
                            note: "1-based index (1–4)",
                            req: true,
                          },
                          {
                            col: "category",
                            note: "Exam slug e.g. ssc-cgl",
                            req: true,
                          },
                          {
                            col: "subject",
                            note: "Default: General",
                            req: false,
                          },
                          {
                            col: "difficulty",
                            note: "easy / medium / hard",
                            req: false,
                          },
                          {
                            col: "explanation",
                            note: "Answer explanation",
                            req: false,
                          },
                          {
                            col: "tags",
                            note: "Semicolon-separated",
                            req: false,
                          },
                        ].map(({ col, note, req }) => (
                          <div
                            key={col}
                            className="flex items-start gap-2 text-[11px]"
                          >
                            <span className="font-mono text-primary shrink-0 w-28">
                              {col}
                            </span>
                            <span className="text-muted-foreground flex-1">
                              {note}
                            </span>
                            {req ? (
                              <Badge className="text-[9px] bg-primary/10 text-primary border-primary/20 shrink-0 px-1.5 py-0">
                                req
                              </Badge>
                            ) : (
                              <Badge className="text-[9px] bg-muted/40 text-muted-foreground border-border/30 shrink-0 px-1.5 py-0">
                                opt
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="border-t border-border/30 pt-3 space-y-2">
                        <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">
                          JSON format
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">
                          Array of objects. Use{" "}
                          <span className="font-mono text-primary">
                            correctAnswer
                          </span>{" "}
                          as 0-based index.
                          <span className="font-mono text-primary">
                            {" "}
                            question
                          </span>{" "}
                          and{" "}
                          <span className="font-mono text-primary">
                            text
                          </span>{" "}
                          are both accepted.
                        </p>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-xs h-7 px-2"
                          onClick={() => {
                            setActiveFormat("json");
                            setJsonText(JSON_EXAMPLE);
                            setParseError(null);
                          }}
                        >
                          Load JSON example
                        </Button>
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="glass-card border-border/50">
                    <CardContent className="p-5 space-y-2">
                      <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-widest">
                        Download Templates
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Pre-filled with sample data and correct column headers.
                      </p>
                      <div className="flex gap-2 pt-1">
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs flex-1"
                          onClick={downloadSampleCSV}
                        >
                          <Download className="h-3 w-3" /> CSV Template
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-xs flex-1"
                          onClick={downloadSampleExcel}
                        >
                          <Download className="h-3 w-3" /> Excel Template
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </motion.div>
          )}

          {/* ══════════════════════════════════════════════════════════
               STAGE 2 — Preview
          ══════════════════════════════════════════════════════════ */}
          {stage === "preview" && preview && (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="space-y-4"
            >
              {/* Summary bar */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex gap-4 sm:gap-8 flex-1 min-w-0">
                  {[
                    {
                      label: "Valid",
                      value: preview.validCount,
                      color: "text-emerald-400",
                    },
                    {
                      label: "Invalid",
                      value: preview.invalidCount,
                      color: "text-destructive",
                    },
                    {
                      label: upsertMode ? "Will Update" : "Duplicate",
                      value: preview.duplicateCount,
                      color: upsertMode ? "text-blue-400" : "text-amber-400",
                    },
                    {
                      label: "Total",
                      value: preview.items.length,
                      color: "text-foreground",
                    },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="text-center shrink-0">
                      <p className={`text-2xl font-black font-mono ${color}`}>
                        {value}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                        {label}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 text-xs"
                    onClick={() => {
                      setStage("input");
                      setParseError(null);
                    }}
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5 text-xs"
                    disabled={
                      (preview.validCount === 0 &&
                        (!upsertMode || preview.duplicateCount === 0)) ||
                      importMut.isPending
                    }
                    onClick={handleImport}
                  >
                    {importMut.isPending ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />{" "}
                        Importing...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Import
                        (
                        {upsertMode
                          ? preview.validCount + preview.duplicateCount
                          : preview.validCount}
                        )
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Import progress bar */}
              <AnimatePresence>
                {importMut.isPending && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>Importing to database…</span>
                      <span className="font-mono">
                        {Math.round(importProgress)}%
                      </span>
                    </div>
                    <Progress value={importProgress} className="h-1.5" />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Upsert note */}
              {upsertMode && preview.duplicateCount > 0 && (
                <div className="flex items-center gap-2 text-xs text-blue-400 bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-2">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Upsert mode — {preview.duplicateCount} duplicate
                    {preview.duplicateCount !== 1 ? "s" : ""} will be updated
                    with the incoming data.
                  </span>
                </div>
              )}

              {/* Error */}
              <AnimatePresence>
                {parseError && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-start gap-2 text-destructive text-sm"
                  >
                    <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{parseError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Preview table */}
              <Card className="glass-card border-border/50 overflow-hidden">
                <div className="overflow-auto max-h-[520px]">
                  <table className="w-full text-xs min-w-[600px]">
                    <thead className="sticky top-0 bg-card/95 backdrop-blur border-b border-border/30">
                      <tr>
                        {[
                          "#",
                          "Question",
                          "Category",
                          "Subject",
                          "Difficulty",
                          "Status",
                        ].map((h) => (
                          <th
                            key={h}
                            className="text-left px-4 py-2.5 text-muted-foreground font-semibold uppercase tracking-wider whitespace-nowrap first:w-10 last:w-24"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.items.map((item) => (
                        <tr
                          key={item.index}
                          className={`border-b border-border/20 transition-colors ${
                            !item.valid
                              ? "bg-destructive/5"
                              : item.isDuplicate
                                ? upsertMode
                                  ? "bg-blue-500/5"
                                  : "bg-amber-500/5"
                                : "bg-emerald-500/3"
                          }`}
                        >
                          <td className="px-4 py-2.5 font-mono text-muted-foreground">
                            {item.index + 1}
                          </td>
                          <td className="px-4 py-2.5">
                            <p className="font-medium text-foreground line-clamp-2 max-w-xs lg:max-w-md">
                              {item.text || (
                                <span className="text-muted-foreground italic">
                                  no text
                                </span>
                              )}
                            </p>
                            {item.errors.length > 0 && (
                              <p className="text-destructive mt-0.5 text-[10px] font-mono leading-relaxed">
                                {item.errors.join("; ")}
                              </p>
                            )}
                            {item.isDuplicate && (
                              <p
                                className={`mt-0.5 text-[10px] ${upsertMode ? "text-blue-400" : "text-amber-400"}`}
                              >
                                {upsertMode
                                  ? "Will be updated"
                                  : "Already exists in question bank"}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-2.5 font-mono text-muted-foreground truncate max-w-[7rem]">
                            {item.category}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground truncate max-w-[6rem]">
                            {item.subject}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {item.difficulty}
                          </td>
                          <td className="px-4 py-2.5">
                            {statusBadge(item, upsertMode)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </motion.div>
          )}

          {/* ══════════════════════════════════════════════════════════
               STAGE 3 — Result
          ══════════════════════════════════════════════════════════ */}
          {stage === "result" && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4 max-w-2xl"
            >
              {/* Progress complete */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Import complete</span>
                  <span className="font-mono text-emerald-400">100%</span>
                </div>
                <Progress
                  value={100}
                  className="h-1.5 [&>div]:bg-emerald-500"
                />
              </div>

              <Card
                className={`border ${result.failed === 0 ? "border-emerald-500/40 bg-emerald-500/5" : "border-amber-500/40 bg-amber-500/5"}`}
              >
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    {result.failed === 0 ? (
                      <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />
                    )}
                    <div>
                      <h3 className="font-bold text-base">
                        Import {result.failed === 0 ? "Successful" : "Partial"}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {result.failed === 0
                          ? "All questions were imported without errors."
                          : `${result.failed} question${result.failed !== 1 ? "s" : ""} could not be imported.`}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center mb-6">
                    <div>
                      <p className="text-3xl font-black font-mono text-emerald-400">
                        {result.inserted}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                        Inserted
                      </p>
                    </div>
                    {result.upserted !== undefined && result.upserted > 0 && (
                      <div>
                        <p className="text-3xl font-black font-mono text-blue-400">
                          {result.upserted}
                        </p>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Updated
                        </p>
                      </div>
                    )}
                    <div>
                      <p className="text-3xl font-black font-mono text-destructive">
                        {result.failed}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                        Failed
                      </p>
                    </div>
                    {result.duplicates !== undefined &&
                      result.duplicates > 0 &&
                      !upsertMode && (
                        <div>
                          <p className="text-3xl font-black font-mono text-amber-400">
                            {result.duplicates}
                          </p>
                          <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                            Duplicates
                          </p>
                        </div>
                      )}
                    <div>
                      <p className="text-3xl font-black font-mono">
                        {result.total}
                      </p>
                      <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                        Total
                      </p>
                    </div>
                  </div>

                  {successCount > 0 && (
                    <p className="text-xs text-muted-foreground mb-4">
                      {result.inserted > 0 && (
                        <>
                          {result.inserted} question
                          {result.inserted !== 1 ? "s" : ""} added to the
                          question bank.{" "}
                        </>
                      )}
                      {(result.upserted ?? 0) > 0 && (
                        <>
                          {result.upserted} question
                          {result.upserted !== 1 ? "s" : ""} updated.
                        </>
                      )}
                    </p>
                  )}

                  {result.errors && result.errors.length > 0 && (
                    <div className="mt-2 max-h-48 overflow-y-auto rounded-md border border-destructive/20 bg-destructive/5 p-3 space-y-1">
                      {result.errors.map((err, i) => (
                        <p
                          key={i}
                          className="text-xs text-destructive font-mono leading-relaxed"
                        >
                          {err}
                        </p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>

              <Button variant="outline" className="gap-2" onClick={handleReset}>
                <Upload className="h-4 w-4" /> Import More Questions
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AdminShell>
  );
}

// ─── Drop Zone sub-component ──────────────────────────────────────────────────

interface DropZoneProps {
  accept: string;
  isDragOver: boolean;
  fileName: string;
  rowCount: number;
  fileRef: React.RefObject<HTMLInputElement | null>;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
  onFileInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  icon: React.ReactNode;
  label: string;
  sublabel: string;
  compact?: boolean;
}

function DropZone({
  accept,
  isDragOver,
  fileName,
  rowCount,
  fileRef,
  onDragOver,
  onDragLeave,
  onDrop,
  onFileInput,
  icon,
  label,
  sublabel,
  compact,
}: DropZoneProps) {
  const hasFile = Boolean(fileName);

  return (
    <div
      className={`
        relative border-2 border-dashed rounded-xl transition-all cursor-pointer group select-none
        ${compact ? "p-4" : "p-7"}
        ${
          isDragOver
            ? "border-primary bg-primary/8 scale-[1.01]"
            : hasFile
              ? "border-emerald-500/50 bg-emerald-500/5 hover:border-emerald-400/70"
              : "border-border/50 hover:border-primary/50 hover:bg-primary/5"
        }
      `}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => fileRef.current?.click()}
    >
      <input
        ref={fileRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={onFileInput}
      />

      <AnimatePresence mode="wait">
        {hasFile ? (
          <motion.div
            key="file"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div className="h-10 w-10 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <File className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <p className="font-semibold text-sm text-foreground">
                {fileName}
              </p>
              {rowCount > 0 && (
                <p className="text-xs text-emerald-400 mt-0.5">
                  {rowCount} row{rowCount !== 1 ? "s" : ""} parsed successfully
                </p>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground">
              Click to replace
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div
              className={`transition-colors text-muted-foreground group-hover:text-primary ${isDragOver ? "text-primary" : ""}`}
            >
              {isDragOver ? (
                <Upload className={compact ? "h-7 w-7" : "h-9 w-9"} />
              ) : (
                icon
              )}
            </div>
            <p
              className={`font-semibold text-muted-foreground group-hover:text-foreground transition-colors ${compact ? "text-xs" : "text-sm"}`}
            >
              {isDragOver ? "Drop to upload" : label}
            </p>
            {!compact && (
              <p className="text-[10px] text-muted-foreground max-w-xs">
                {sublabel}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
