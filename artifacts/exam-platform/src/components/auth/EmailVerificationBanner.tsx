import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { MailWarning, X, CheckCircle2, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function EmailVerificationBanner() {
  const { user, sendVerificationEmail, refreshUser } = useAuth();
  const { toast } = useToast();
  const [dismissed, setDismissed] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  if (!user || user.emailVerified || dismissed) return null;

  const handleResend = async () => {
    setSending(true);
    try {
      await sendVerificationEmail();
      setSent(true);
      toast({
        title: "Verification email sent",
        description: "Check your inbox and click the link to verify your account.",
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Could not send email",
        description: "Please wait a moment before trying again.",
      });
    } finally {
      setSending(false);
    }
  };

  const handleCheckVerified = async () => {
    await refreshUser();
    if (user.emailVerified) {
      toast({ title: "Email verified", description: "Your account is now fully verified." });
    } else {
      toast({
        variant: "destructive",
        title: "Not yet verified",
        description: "We couldn't detect verification. Check your inbox and click the link.",
      });
    }
  };

  return (
    <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-3">
      <div className="max-w-screen-2xl mx-auto flex items-center gap-3 flex-wrap">
        <MailWarning className="h-4 w-4 text-amber-400 shrink-0" />
        <p className="text-sm text-amber-200 flex-1 min-w-0">
          Please verify your email address to unlock all features.
        </p>
        <div className="flex items-center gap-2 shrink-0">
          {sent ? (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-amber-300 hover:text-amber-200 px-2 gap-1"
              onClick={handleCheckVerified}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              I verified my email
            </Button>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-amber-300 hover:text-amber-200 px-2"
              onClick={handleResend}
              disabled={sending}
            >
              {sending && <Loader2 className="h-3 w-3 mr-1 animate-spin" />}
              {sending ? "Sending..." : "Resend email"}
            </Button>
          )}
          <button
            onClick={() => setDismissed(true)}
            className="text-amber-400/60 hover:text-amber-400 transition-colors"
            aria-label="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
