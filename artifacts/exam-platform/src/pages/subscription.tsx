import { useState, useEffect, useCallback } from "react";
import { PageMeta } from "@/components/PageMeta";
import { useAuth, type AppUser } from "@/lib/auth-context";
import { useGetPremiumPlans } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { CheckCircle2, Crown, CalendarDays, Zap, Tag, Clock, History, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const RAZORPAY_KEY = import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined;

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window !== "undefined" && (window as unknown as Record<string, unknown>)["Razorpay"]) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface HistoryRecord {
  id: string;
  type: "subscription" | "pdf";
  planName: string;
  amount: number;
  discountPercent: number;
  couponCode: string | null;
  razorpayPaymentId: string | null;
  status: string;
  startsAt: string;
  expiresAt: string | null;
  createdAt: string;
  noteId: string | null;
}

async function bearerHeaders(user: AppUser): Promise<HeadersInit> {
  const token = await user.getIdToken();
  return { "Content-Type": "application/json", "Authorization": `Bearer ${token}` };
}

export default function SubscriptionPage() {
  const { user, refreshUser } = useAuth();
  const { data: plans, isLoading } = useGetPremiumPlans();
  const { toast } = useToast();

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountPercent: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);
  const [trialLoading, setTrialLoading] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [history, setHistory] = useState<HistoryRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const now = new Date();
  const expiry = user?.premiumExpiry ? new Date(user.premiumExpiry) : null;
  const isActive = !!(user?.isPremium && expiry && expiry > now);
  const daysLeft = expiry && expiry > now
    ? Math.ceil((expiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : null;

  const fetchHistory = useCallback(async () => {
    if (!user) return;
    setHistoryLoading(true);
    try {
      const token = await user.getIdToken();
      const res = await fetch(`/api/payments/subscriptions/${user.uid}`, {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json() as HistoryRecord[];
        setHistory(data);
      }
    } catch {
      // silently ignore
    } finally {
      setHistoryLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  async function handleValidateCoupon() {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const res = await fetch("/api/payments/validate-coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim() }),
      });
      const data = await res.json() as { valid: boolean; discountPercent: number; code: string; message?: string };
      if (data.valid) {
        setAppliedCoupon({ code: data.code, discountPercent: data.discountPercent });
        toast({ title: "Coupon applied", description: data.message });
      } else {
        setAppliedCoupon(null);
        toast({ title: "Invalid coupon", description: data.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to validate coupon", variant: "destructive" });
    } finally {
      setCouponLoading(false);
    }
  }

  async function handleSubscribe(planId: string, planName: string) {
    if (!user) return;
    if (!RAZORPAY_KEY) {
      toast({ title: "Payment not available", description: "Razorpay is not configured.", variant: "destructive" });
      return;
    }

    setPayingPlanId(planId);
    try {
      const loaded = await loadRazorpay();
      if (!loaded) {
        toast({ title: "Error", description: "Failed to load payment gateway.", variant: "destructive" });
        return;
      }

      const orderRes = await fetch("/api/payments/subscribe", {
        method: "POST",
        headers: await bearerHeaders(user),
        body: JSON.stringify({ planId, userId: user.uid, couponCode: appliedCoupon?.code }),
      });

      if (!orderRes.ok) {
        const err = await orderRes.json() as { error?: string };
        toast({ title: "Order failed", description: err.error ?? "Could not create order", variant: "destructive" });
        return;
      }

      const order = await orderRes.json() as {
        orderId: string;
        amount: number;
        currency: string;
        subscriptionId: string;
        discountPercent: number;
      };

      const RazorpayClass = (window as unknown as Record<string, unknown>)["Razorpay"] as new (opts: unknown) => { open(): void };
      const rzp = new RazorpayClass({
        key: RAZORPAY_KEY,
        amount: order.amount,
        currency: order.currency,
        name: "ExamAI Premium",
        description: planName,
        order_id: order.orderId,
        prefill: { email: user.email ?? "" },
        theme: { color: "#6366f1" },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          try {
            const verifyRes = await fetch("/api/payments/verify-subscription", {
              method: "POST",
              headers: await bearerHeaders(user),
              body: JSON.stringify({
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
                subscriptionId: order.subscriptionId,
                userId: user.uid,
              }),
            });

            const result = await verifyRes.json() as { success: boolean; premiumExpiry?: string; message?: string };

            if (result.success) {
              await refreshUser();
              await fetchHistory();
              toast({ title: "Subscription activated", description: result.message ?? "You now have Premium access!" });
            } else {
              toast({ title: "Verification failed", description: "Please contact support.", variant: "destructive" });
            }
          } catch {
            toast({ title: "Error", description: "Payment verification failed.", variant: "destructive" });
          }
        },
      });

      rzp.open();
    } catch {
      toast({ title: "Error", description: "Something went wrong.", variant: "destructive" });
    } finally {
      setPayingPlanId(null);
    }
  }

  async function handleActivateTrial() {
    if (!user) return;
    setTrialLoading(true);
    try {
      const res = await fetch("/api/payments/activate-trial", {
        method: "POST",
        headers: await bearerHeaders(user),
        body: JSON.stringify({ userId: user.uid }),
      });
      const data = await res.json() as { success?: boolean; message?: string; error?: string };
      if (res.ok && data.success) {
        await refreshUser();
        await fetchHistory();
        toast({ title: "Trial activated", description: data.message });
      } else {
        toast({ title: "Trial unavailable", description: data.error ?? data.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to activate trial.", variant: "destructive" });
    } finally {
      setTrialLoading(false);
    }
  }

  async function handleCancel() {
    if (!user) return;
    setCancelLoading(true);
    try {
      const res = await fetch("/api/payments/cancel-subscription", {
        method: "POST",
        headers: await bearerHeaders(user),
        body: JSON.stringify({ userId: user.uid }),
      });
      const data = await res.json() as { success?: boolean; message?: string; error?: string };
      if (res.ok && data.success) {
        await refreshUser();
        await fetchHistory();
        toast({ title: "Subscription cancelled", description: "Your premium access has ended." });
      } else {
        toast({ title: "Error", description: data.error ?? "Failed to cancel subscription.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to cancel subscription.", variant: "destructive" });
    } finally {
      setCancelLoading(false);
    }
  }

  return (
    <div className="container max-w-screen-lg py-12 space-y-10">
      <PageMeta
        title="Manage Subscription"
        description="Manage your ExamAI premium subscription, view plan details, and upgrade or renew your access to unlock all features."
        noindex={true}
      />
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">Manage Subscription</h1>
        <p className="text-muted-foreground">Choose a plan or manage your current subscription.</p>
      </div>

      {user?.isPremium && (
        <Card className="glass-card border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 border border-primary/20 shrink-0">
                <Crown className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <p className="font-bold text-foreground">{user.premiumPlan ?? "Premium"}</p>
                  <Badge variant="outline" className="border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest">
                    {isActive ? "Active" : "Expired"}
                  </Badge>
                </div>
                {expiry && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    <span>
                      {isActive
                        ? `Expires ${expiry.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · ${daysLeft} day${daysLeft === 1 ? "" : "s"} left`
                        : `Expired on ${expiry.toLocaleDateString("en-IN")}`}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                {!isActive && (
                  <Link href="#plans">
                    <Button size="sm" className="font-bold">Renew Plan</Button>
                  </Link>
                )}
                {isActive && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="font-bold border-destructive/40 text-destructive hover:bg-destructive/10"
                    onClick={handleCancel}
                    disabled={cancelLoading}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />
                    {cancelLoading ? "Cancelling..." : "Cancel"}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {!user?.trialUsed && !isActive && (
        <Card className="glass-card border-dashed border-primary/30">
          <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 border border-emerald-500/20 shrink-0">
              <Clock className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-foreground">Start your 7-day free trial</p>
              <p className="text-sm text-muted-foreground mt-0.5">Get full Premium access for 7 days, no payment required. One per account.</p>
            </div>
            <Button
              variant="outline"
              className="font-bold border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 shrink-0"
              onClick={handleActivateTrial}
              disabled={trialLoading}
            >
              {trialLoading ? "Activating..." : "Activate Free Trial"}
            </Button>
          </CardContent>
        </Card>
      )}

      <div id="plans" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 space-y-1">
            <h2 className="text-xl font-bold tracking-tight">Available Plans</h2>
            <p className="text-sm text-muted-foreground">All plans include full access to premium mock tests, notes, and AI analytics.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto max-w-xs">
            <Input
              placeholder="Coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="h-9 text-sm font-mono"
              onKeyDown={(e) => e.key === "Enter" && handleValidateCoupon()}
            />
            <Button
              size="sm"
              variant="outline"
              className="shrink-0 font-bold gap-1.5"
              onClick={handleValidateCoupon}
              disabled={couponLoading || !couponCode.trim()}
            >
              <Tag className="h-3.5 w-3.5" />
              Apply
            </Button>
          </div>
        </div>

        {appliedCoupon && (
          <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 text-sm text-emerald-400 font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Coupon <span className="font-mono font-bold">{appliedCoupon.code}</span> applied — {appliedCoupon.discountPercent}% off</span>
            <button
              className="ml-auto text-xs underline opacity-60 hover:opacity-100"
              onClick={() => { setAppliedCoupon(null); setCouponCode(""); }}
            >
              Remove
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-64 rounded-xl glass-card" />
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-6"
          >
            {plans?.map((plan) => {
              const originalPaise = Math.round(plan.price * 100);
              const discountedPaise = appliedCoupon
                ? Math.round(originalPaise * (1 - appliedCoupon.discountPercent / 100))
                : originalPaise;
              const finalPrice = discountedPaise / 100;

              return (
                <Card
                  key={plan.id}
                  className={`relative flex flex-col glass-card ${plan.isPopular ? "border-primary shadow-lg shadow-primary/10" : "border-border/50"}`}
                >
                  {plan.isPopular && (
                    <div className="absolute -top-3 left-0 right-0 flex justify-center">
                      <Badge className="bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-widest px-3 py-1">
                        Most Popular
                      </Badge>
                    </div>
                  )}
                  <CardHeader className="pt-8 pb-4">
                    <CardTitle className="text-lg font-extrabold">{plan.name}</CardTitle>
                    <CardDescription className="text-xs">{plan.description}</CardDescription>
                    <div className="mt-3">
                      <div className="flex items-baseline gap-2">
                        <span className="text-3xl font-black">₹{finalPrice}</span>
                        {appliedCoupon && (
                          <span className="text-sm text-muted-foreground line-through">₹{plan.price}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">For {plan.duration} days</p>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <ul className="space-y-2">
                      {plan.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                          <CheckCircle2 className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                  <CardFooter className="pb-6">
                    <Button
                      className="w-full font-bold gap-2"
                      variant={plan.isPopular ? "default" : "outline"}
                      onClick={() => handleSubscribe(plan.id, plan.name)}
                      disabled={payingPlanId === plan.id}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {payingPlanId === plan.id ? "Processing..." : isActive ? "Switch Plan" : `Get ${plan.name}`}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </motion.div>
        )}
      </div>

      <Separator className="border-border/40" />

      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight">What's Included</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            ["Premium Mock Tests", "Past year papers and full-length sectional tests"],
            ["AI Weakness Analysis", "Personalised study recommendations based on your performance"],
            ["Premium Study Notes", "Comprehensive PDFs and curated material for all exams"],
            ["Ad-free Experience", "No interruptions — focus entirely on your preparation"],
            ["Advanced Analytics", "Deep subject-wise charts, accuracy trends, and time analysis"],
            ["Priority Support", "Get help from our exam experts within 24 hours"],
          ].map(([title, desc]) => (
            <div key={title} className="flex items-start gap-3 rounded-lg border border-border/40 bg-card/30 px-4 py-3">
              <CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-foreground">{title}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Separator className="border-border/40" />

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-muted-foreground" />
          <h2 className="text-xl font-bold tracking-tight">Purchase History</h2>
        </div>
        {historyLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-lg" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-border/50 rounded-xl bg-muted/5">
            <History className="h-8 w-8 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground font-medium">No purchase history yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-border/40 bg-card/30 px-5 py-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-foreground text-sm">{item.planName}</span>
                    {item.type === "pdf" && (
                      <Badge variant="outline" className="text-[10px] font-bold border-violet-500/30 text-violet-400 bg-violet-500/10">
                        PDF
                      </Badge>
                    )}
                    <Badge
                      variant="outline"
                      className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 ${
                        item.status === "active" || item.status === "paid"
                          ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/10"
                          : item.status === "cancelled"
                          ? "border-destructive/30 text-destructive bg-destructive/10"
                          : "border-border/50 text-muted-foreground bg-muted/30"
                      }`}
                    >
                      {item.status}
                    </Badge>
                    {item.couponCode && (
                      <Badge variant="outline" className="text-[10px] font-mono border-amber-500/30 text-amber-500 bg-amber-500/10">
                        {item.couponCode} -{item.discountPercent}%
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground font-medium">
                    <span>₹{item.amount}</span>
                    <span>·</span>
                    <span>{new Date(item.startsAt).toLocaleDateString("en-IN")}</span>
                    {item.expiresAt && (
                      <>
                        <span>·</span>
                        <span>Expires {new Date(item.expiresAt).toLocaleDateString("en-IN")}</span>
                      </>
                    )}
                  </div>
                </div>
                {item.razorpayPaymentId && (
                  <span className="text-[10px] font-mono text-muted-foreground/60 truncate max-w-[180px]">
                    {item.razorpayPaymentId}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
