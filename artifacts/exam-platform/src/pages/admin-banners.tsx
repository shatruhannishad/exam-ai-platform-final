import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Megaphone,
  Plus,
  Pencil,
  Trash2,
  Upload,
  Loader2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  XCircle,
  Calendar,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Image,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";
import AdminShell from "@/components/AdminShell";
import { motion, AnimatePresence } from "framer-motion";

interface BannerData {
  id: string;
  title: string;
  message: string;
  imageUrl: string | null;
  colour: string;
  ctaUrl: string | null;
  ctaLabel: string | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

interface BannerFormState {
  title: string;
  message: string;
  imageUrl: string;
  colour: string;
  ctaLabel: string;
  ctaUrl: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: number;
}

const COLOUR_OPTIONS = [
  {
    value: "blue",
    label: "Ocean Blue",
    gradient: "from-blue-900 via-indigo-900 to-blue-800",
  },
  {
    value: "violet",
    label: "Deep Violet",
    gradient: "from-violet-900 via-purple-900 to-violet-800",
  },
  {
    value: "emerald",
    label: "Forest Green",
    gradient: "from-emerald-900 via-teal-900 to-emerald-800",
  },
  {
    value: "amber",
    label: "Golden Amber",
    gradient: "from-amber-900 via-orange-900 to-amber-800",
  },
  {
    value: "rose",
    label: "Rose Red",
    gradient: "from-rose-900 via-pink-900 to-rose-800",
  },
  {
    value: "slate",
    label: "Dark Slate",
    gradient: "from-slate-800 via-slate-900 to-slate-800",
  },
];

const COLOUR_GRADIENT: Record<string, string> = Object.fromEntries(
  COLOUR_OPTIONS.map((c) => [c.value, c.gradient]),
);

function getGradient(colour: string): string {
  return COLOUR_GRADIENT[colour] ?? COLOUR_GRADIENT["blue"];
}

const EMPTY_FORM: BannerFormState = {
  title: "",
  message: "",
  imageUrl: "",
  colour: "blue",
  ctaLabel: "",
  ctaUrl: "",
  startsAt: "",
  endsAt: "",
  isActive: true,
  sortOrder: 0,
};

async function authFetch(
  url: string,
  user: { getIdToken: () => Promise<string> } | null,
  options: RequestInit = {},
) {
  const token = await user?.getIdToken();
  const isJsonBody = options.body && typeof options.body === "string";
  return fetch(url, {
    ...options,
    headers: {
      ...(options.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(isJsonBody ? { "Content-Type": "application/json" } : {}),
    },
  });
}

async function uploadToCloudinary(
  file: File,
  user: { getIdToken: () => Promise<string> } | null,
): Promise<string> {
  const public_id = `banner_${Date.now()}`;
  const sigRes = await authFetch(
    `/api/admin/cloudinary-image-signature?public_id=${encodeURIComponent(public_id)}`,
    user,
  );
  if (!sigRes.ok) throw new Error("Could not get upload signature");
  const { signature, timestamp, apiKey, cloudName, folder } =
    (await sigRes.json()) as {
      signature: string;
      timestamp: number;
      apiKey: string;
      cloudName: string;
      folder: string;
    };
  const fd = new FormData();
  fd.append("file", file);
  fd.append("api_key", apiKey);
  fd.append("timestamp", String(timestamp));
  fd.append("signature", signature);
  fd.append("public_id", public_id);
  fd.append("folder", folder);
  const up = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      body: fd,
    },
  );
  if (!up.ok) throw new Error("Image upload failed");
  const data = (await up.json()) as { secure_url: string };
  return data.secure_url;
}

function BannerPreview({ form }: { form: BannerFormState }) {
  const gradient = getGradient(form.colour);
  return (
    <div
      className={`relative w-full rounded-xl overflow-hidden border border-white/10 shadow-lg h-36 flex items-center
        ${!form.imageUrl ? `bg-gradient-to-br ${gradient}` : ""}`}
      style={
        form.imageUrl
          ? {
              backgroundImage: `url(${form.imageUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : {}
      }
    >
      {form.imageUrl && (
        <div
          className={`absolute inset-0 bg-gradient-to-r ${gradient} opacity-65`}
        />
      )}
      <div className="relative z-10 px-6 py-4 space-y-1 max-w-md">
        <p className="text-[9px] uppercase tracking-widest font-bold text-white/40">
          Preview
        </p>
        <h3 className="text-lg font-extrabold text-white leading-tight">
          {form.title || (
            <span className="italic text-white/30">Banner title</span>
          )}
        </h3>
        {form.message && (
          <p className="text-xs text-white/65 leading-snug">{form.message}</p>
        )}
        {form.ctaLabel && (
          <span className="inline-block mt-1.5 px-3 py-1 rounded-lg bg-white/20 text-white text-xs font-bold border border-white/25">
            {form.ctaLabel}
          </span>
        )}
      </div>
    </div>
  );
}

function ImageUploader({
  value,
  onChange,
  uploading,
  onUpload,
}: {
  value: string;
  onChange: (url: string) => void;
  uploading: boolean;
  onUpload: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file?.type.startsWith("image/")) onUpload(file);
  };

  return (
    <div className="space-y-2">
      <div
        className={`border-2 border-dashed rounded-xl transition-colors cursor-pointer
          ${
            uploading
              ? "border-primary/40 bg-primary/5 cursor-default"
              : "border-border/60 hover:border-primary/50 hover:bg-muted/20"
          }`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onUpload(f);
          }}
        />
        {value ? (
          <div className="relative h-28 rounded-xl overflow-hidden">
            <img
              src={value}
              alt="Banner"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
              <span className="text-white text-xs font-semibold">
                Click to replace
              </span>
            </div>
          </div>
        ) : (
          <div className="h-28 flex flex-col items-center justify-center gap-2">
            {uploading ? (
              <>
                <Loader2 className="h-5 w-5 text-primary animate-spin" />
                <span className="text-xs text-muted-foreground">
                  Uploading...
                </span>
              </>
            ) : (
              <>
                <Upload className="h-5 w-5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  Drop image or click to browse
                </span>
                <span className="text-[10px] text-muted-foreground/50">
                  PNG, JPG, WEBP — max 10 MB
                </span>
              </>
            )}
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste an image URL..."
          className="text-xs h-8 font-mono"
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
            onClick={() => onChange("")}
          >
            <XCircle className="h-4 w-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

export default function AdminBanners() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<BannerData | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BannerData | null>(null);
  const [form, setForm] = useState<BannerFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);

  const { data: banners, isLoading } = useQuery({
    queryKey: ["admin-banners"],
    queryFn: async (): Promise<BannerData[]> => {
      const res = await authFetch("/api/admin/banners", user);
      if (!res.ok) throw new Error("Failed to fetch banners");
      return res.json() as Promise<BannerData[]>;
    },
    enabled: !!user,
  });

  const invalidate = () =>
    void qc.invalidateQueries({ queryKey: ["admin-banners"] });

  const createMut = useMutation({
    mutationFn: async (data: BannerFormState): Promise<BannerData> => {
      const res = await authFetch("/api/admin/banners", user, {
        method: "POST",
        body: JSON.stringify({
          title: data.title,
          message: data.message,
          imageUrl: data.imageUrl || null,
          colour: data.colour,
          ctaLabel: data.ctaLabel || null,
          ctaUrl: data.ctaUrl || null,
          startsAt: data.startsAt || null,
          endsAt: data.endsAt || null,
          isActive: data.isActive,
          sortOrder: data.sortOrder,
        }),
      });
      if (!res.ok) {
        const e = (await res.json()) as { error?: string };
        throw new Error(e.error ?? "Failed");
      }
      return res.json() as Promise<BannerData>;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: "Banner created" });
      setDialogOpen(false);
    },
    onError: (e: Error) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateMut = useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<BannerFormState>;
    }): Promise<BannerData> => {
      const res = await authFetch(`/api/admin/banners/${id}`, user, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const e = (await res.json()) as { error?: string };
        throw new Error(e.error ?? "Failed");
      }
      return res.json() as Promise<BannerData>;
    },
    onSuccess: () => {
      invalidate();
      toast({ title: "Banner updated" });
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (e: Error) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const res = await authFetch(`/api/admin/banners/${id}`, user, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
    },
    onSuccess: () => {
      invalidate();
      toast({ title: "Banner deleted" });
      setDeleteTarget(null);
    },
    onError: (e: Error) =>
      toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const toggleActive = (b: BannerData) =>
    updateMut.mutate({ id: b.id, data: { isActive: !b.isActive } });

  const openCreate = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, sortOrder: banners?.length ?? 0 });
    setDialogOpen(true);
  };

  const openEdit = (b: BannerData) => {
    setEditing(b);
    setForm({
      title: b.title,
      message: b.message,
      imageUrl: b.imageUrl ?? "",
      colour: b.colour,
      ctaLabel: b.ctaLabel ?? "",
      ctaUrl: b.ctaUrl ?? "",
      startsAt: b.startsAt ? b.startsAt.slice(0, 16) : "",
      endsAt: b.endsAt ? b.endsAt.slice(0, 16) : "",
      isActive: b.isActive,
      sortOrder: b.sortOrder,
    });
    setDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!form.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    if (!form.message.trim()) {
      toast({
        title: "Subtitle / message is required",
        variant: "destructive",
      });
      return;
    }
    if (editing) updateMut.mutate({ id: editing.id, data: form });
    else createMut.mutate(form);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file, user);
      setForm((f) => ({ ...f, imageUrl: url }));
      toast({ title: "Image uploaded" });
    } catch (err) {
      toast({
        title: "Upload failed",
        description: (err as Error).message,
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const moveBanner = (b: BannerData, dir: "up" | "down") => {
    const sorted = [...(banners ?? [])].sort(
      (a, x) => a.sortOrder - x.sortOrder,
    );
    const idx = sorted.findIndex((x) => x.id === b.id);
    const swapIdx = dir === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const swap = sorted[swapIdx];
    updateMut.mutate({ id: b.id, data: { sortOrder: swap.sortOrder } });
    updateMut.mutate({ id: swap.id, data: { sortOrder: b.sortOrder } });
  };

  const sortedBanners = [...(banners ?? [])].sort(
    (a, b) => a.sortOrder - b.sortOrder,
  );
  const activeBanners = (sortedBanners || []).filter((b) => b.isActive);
  const safePreviewIdx =
    activeBanners.length > 0 ? previewIdx % activeBanners.length : 0;
  const currentPreview = activeBanners[safePreviewIdx];
  const isPending = createMut.isPending || updateMut.isPending;

  return (
    <AdminShell>
      <div className="container max-w-screen-xl py-8 space-y-8">
        {/* ── Page Header ── */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Badge
              variant="outline"
              className="mb-3 uppercase tracking-widest font-bold text-[10px] border-primary/30 text-primary bg-primary/5 px-3 py-1"
            >
              Banner Management
            </Badge>
            <h1 className="text-3xl font-extrabold tracking-tight font-mono uppercase">
              Banners
            </h1>
            <p className="text-muted-foreground font-medium mt-1">
              Manage promotional banners displayed in the homepage carousel.
            </p>
          </div>
          <Button
            onClick={openCreate}
            className="shrink-0 font-bold"
            data-testid="btn-create-banner"
          >
            <Plus className="h-4 w-4 mr-2" /> Create Banner
          </Button>
        </div>

        {/* ── Live Carousel Preview ── */}
        {activeBanners.length > 0 && (
          <Card className="glass-card border-border/50 shadow-md overflow-hidden">
            <CardHeader className="bg-muted/5 border-b border-border/30 pb-3">
              <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Eye className="h-4 w-4" /> Homepage Carousel Preview
                <Badge
                  variant="secondary"
                  className="ml-auto font-mono text-xs"
                >
                  {activeBanners.length} active
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="relative">
                <AnimatePresence mode="wait">
                  {currentPreview && (
                    <motion.div
                      key={currentPreview.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.28 }}
                    >
                      <div
                        className={`relative w-full rounded-xl overflow-hidden border border-white/10 shadow-lg h-52 flex items-center
                          ${!currentPreview.imageUrl ? `bg-gradient-to-br ${getGradient(currentPreview.colour)}` : ""}`}
                        style={
                          currentPreview.imageUrl
                            ? {
                                backgroundImage: `url(${currentPreview.imageUrl})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                            : {}
                        }
                      >
                        {currentPreview.imageUrl && (
                          <div
                            className={`absolute inset-0 bg-gradient-to-r ${getGradient(currentPreview.colour)} opacity-65`}
                          />
                        )}
                        <div className="relative z-10 px-10 py-6 space-y-2 max-w-2xl">
                          <h3 className="text-2xl font-extrabold text-white leading-tight">
                            {currentPreview.title}
                          </h3>
                          <p className="text-sm text-white/70 leading-snug">
                            {currentPreview.message}
                          </p>
                          {currentPreview.ctaLabel && (
                            <div className="pt-1">
                              <span className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-white/20 text-white text-sm font-bold border border-white/25 backdrop-blur-sm">
                                {currentPreview.ctaLabel}
                                {currentPreview.ctaUrl && (
                                  <ExternalLink className="h-3 w-3" />
                                )}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {activeBanners.length > 1 && (
                  <>
                    <button
                      onClick={() =>
                        setPreviewIdx(
                          (i) =>
                            (i - 1 + activeBanners.length) %
                            activeBanners.length,
                        )
                      }
                      className="absolute left-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/50 border border-white/20 flex items-center justify-center hover:bg-black/70 transition-colors"
                    >
                      <ChevronLeft className="h-4 w-4 text-white" />
                    </button>
                    <button
                      onClick={() =>
                        setPreviewIdx((i) => (i + 1) % activeBanners.length)
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/50 border border-white/20 flex items-center justify-center hover:bg-black/70 transition-colors"
                    >
                      <ChevronRight className="h-4 w-4 text-white" />
                    </button>
                    <div className="flex justify-center gap-1.5 mt-3">
                      {activeBanners.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setPreviewIdx(i)}
                          className={`h-1.5 rounded-full transition-all duration-300 ${i === safePreviewIdx ? "w-5 bg-primary" : "w-1.5 bg-border"}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* ── Banner List ── */}
        <Card className="glass-card border-border/50 shadow-md">
          <CardHeader className="bg-muted/5 border-b border-border/30">
            <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Megaphone className="h-4 w-4" /> All Banners
              {banners && (
                <Badge
                  variant="secondary"
                  className="ml-auto font-mono text-xs"
                >
                  {banners.length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-6 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            ) : sortedBanners.length === 0 ? (
              <div className="p-16 flex flex-col items-center gap-4 text-center">
                <div className="h-14 w-14 rounded-2xl bg-muted/40 flex items-center justify-center">
                  <Megaphone className="h-7 w-7 text-muted-foreground" />
                </div>
                <div>
                  <p className="font-bold text-lg tracking-tight">
                    No banners yet
                  </p>
                  <p className="text-sm text-muted-foreground mt-1">
                    Create your first banner to promote events or announcements
                    on the homepage.
                  </p>
                </div>
                <Button onClick={openCreate} className="font-bold mt-2">
                  <Plus className="h-4 w-4 mr-2" /> Create Banner
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/30">
                {sortedBanners.map((b, idx) => {
                  const gradient = getGradient(b.colour);
                  return (
                    <motion.div
                      key={b.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.22, delay: idx * 0.04 }}
                      className="flex items-start gap-4 p-4 hover:bg-muted/10 transition-colors group"
                      data-testid={`banner-row-${b.id}`}
                    >
                      {/* Thumbnail */}
                      <div
                        className={`shrink-0 h-20 w-32 rounded-lg overflow-hidden border border-white/10
                          ${!b.imageUrl ? `bg-gradient-to-br ${gradient}` : ""}`}
                        style={
                          b.imageUrl
                            ? {
                                backgroundImage: `url(${b.imageUrl})`,
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                              }
                            : {}
                        }
                      >
                        {!b.imageUrl && (
                          <div className="h-full flex items-center justify-center">
                            <Image className="h-6 w-6 text-white/25" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2 mb-0.5">
                          <span className="font-bold text-sm truncate">
                            {b.title}
                          </span>
                          <Badge
                            className={`text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                              b.isActive
                                ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                                : "bg-muted/40 text-muted-foreground border-border"
                            }`}
                          >
                            {b.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {b.message}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground pt-1">
                          {b.ctaLabel && (
                            <span className="flex items-center gap-1">
                              <ExternalLink className="h-3 w-3" /> {b.ctaLabel}
                              {b.ctaUrl && (
                                <span className="text-muted-foreground/50 truncate max-w-[120px]">
                                  {b.ctaUrl}
                                </span>
                              )}
                            </span>
                          )}
                          {b.startsAt && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(b.startsAt).toLocaleDateString()}
                              {b.endsAt &&
                                ` — ${new Date(b.endsAt).toLocaleDateString()}`}
                            </span>
                          )}
                          <span className="font-mono text-muted-foreground/60">
                            #{b.sortOrder}
                          </span>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => moveBanner(b, "up")}
                          disabled={idx === 0 || updateMut.isPending}
                          title="Move up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => moveBanner(b, "down")}
                          disabled={
                            idx === sortedBanners.length - 1 ||
                            updateMut.isPending
                          }
                          title="Move down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>

                        <div className="flex items-center gap-1.5 px-2">
                          {b.isActive ? (
                            <Eye className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                          <Switch
                            checked={b.isActive}
                            onCheckedChange={() => toggleActive(b)}
                            disabled={updateMut.isPending}
                            data-testid={`toggle-active-${b.id}`}
                          />
                        </div>

                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                          onClick={() => openEdit(b)}
                          data-testid={`btn-edit-${b.id}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => setDeleteTarget(b)}
                          data-testid={`btn-delete-${b.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Create / Edit Dialog ── */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDialogOpen(false);
            setEditing(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto bg-card border-border/60">
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-wider text-sm font-bold flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-primary" />
              {editing ? "Edit Banner" : "Create Banner"}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* Live preview */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                Preview
              </Label>
              <BannerPreview form={form} />
            </div>

            {/* Image upload */}
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                Banner Image
              </Label>
              <ImageUploader
                value={form.imageUrl}
                onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
                uploading={uploading}
                onUpload={handleImageUpload}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Title */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label
                  htmlFor="f-title"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Title <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="f-title"
                  value={form.title}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, title: e.target.value }))
                  }
                  placeholder="e.g. SSC CGL 2026 — Enrolment Open"
                  data-testid="input-banner-title"
                />
              </div>

              {/* Message */}
              <div className="space-y-1.5 sm:col-span-2">
                <Label
                  htmlFor="f-message"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Subtitle / Message <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="f-message"
                  value={form.message}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, message: e.target.value }))
                  }
                  placeholder="Short description shown beneath the title"
                  rows={2}
                  data-testid="input-banner-message"
                />
              </div>

              {/* CTA label */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="f-cta-label"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Button Text
                </Label>
                <Input
                  id="f-cta-label"
                  value={form.ctaLabel}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, ctaLabel: e.target.value }))
                  }
                  placeholder="e.g. Enrol Now"
                />
              </div>

              {/* CTA URL */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="f-cta-url"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Redirect URL
                </Label>
                <Input
                  id="f-cta-url"
                  value={form.ctaUrl}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, ctaUrl: e.target.value }))
                  }
                  placeholder="/mock-tests or https://..."
                />
              </div>

              {/* Colour */}
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground">
                  Colour Theme
                </Label>
                <Select
                  value={form.colour}
                  onValueChange={(v) => setForm((f) => ({ ...f, colour: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COLOUR_OPTIONS.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        <div className="flex items-center gap-2">
                          <div
                            className={`h-3 w-3 rounded-full bg-gradient-to-r ${c.gradient}`}
                          />
                          {c.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sort order */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="f-sort"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Sort Order
                </Label>
                <Input
                  id="f-sort"
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      sortOrder: Number(e.target.value),
                    }))
                  }
                />
              </div>

              {/* Schedule */}
              <div className="space-y-1.5">
                <Label
                  htmlFor="f-starts"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Show From (optional)
                </Label>
                <Input
                  id="f-starts"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, startsAt: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-1.5">
                <Label
                  htmlFor="f-ends"
                  className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground"
                >
                  Hide After (optional)
                </Label>
                <Input
                  id="f-ends"
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, endsAt: e.target.value }))
                  }
                />
              </div>
            </div>

            {/* Active toggle */}
            <div className="flex items-center justify-between px-4 py-3 rounded-xl border border-border/50 bg-muted/20">
              <div>
                <p className="font-semibold text-sm">Active</p>
                <p className="text-xs text-muted-foreground">
                  Visible on the homepage when active and within the schedule
                  window.
                </p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm((f) => ({ ...f, isActive: v }))}
                data-testid="switch-banner-active"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                setEditing(null);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isPending || uploading}
              data-testid="btn-save-banner"
            >
              {isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving...
                </>
              ) : editing ? (
                <>
                  <CheckCircle2 className="h-4 w-4 mr-2" /> Save Changes
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" /> Create Banner
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Delete Confirmation ── */}
      <Dialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-sm bg-card border-border/60">
          <DialogHeader>
            <DialogTitle className="font-mono uppercase tracking-wider text-sm flex items-center gap-2">
              <Trash2 className="h-4 w-4 text-destructive" /> Delete Banner
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will permanently delete{" "}
            <span className="font-bold text-foreground">
              "{deleteTarget?.title}"
            </span>
            . This action cannot be undone.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteTarget && deleteMut.mutate(deleteTarget.id)}
              disabled={deleteMut.isPending}
              data-testid="btn-confirm-delete"
            >
              {deleteMut.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminShell>
  );
}
