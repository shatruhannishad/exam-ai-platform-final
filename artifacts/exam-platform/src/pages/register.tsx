import { useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { getAuthErrorMessage } from "@/lib/auth-errors";
import { PageMeta } from "@/components/PageMeta";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { BrainCircuit, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { AuthRoute } from "@/components/auth/ProtectedRoute";
import { useLocation } from "wouter";

const registerSchema = z.object({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }).max(60),
  email: z.string().email({ message: "Enter a valid email address." }),
  password: z
    .string()
    .min(8, { message: "Password must be at least 8 characters." })
    .max(128),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Passwords do not match.",
  path: ["confirmPassword"],
});

function getPasswordStrength(password: string): { score: number; label: string; color: string } {
  if (!password) return { score: 0, label: "", color: "" };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 1) return { score, label: "Weak", color: "bg-red-500" };
  if (score === 2) return { score, label: "Fair", color: "bg-amber-500" };
  if (score === 3) return { score, label: "Good", color: "bg-blue-500" };
  return { score, label: "Strong", color: "bg-green-500" };
}

function RegisterForm() {
  const { register, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [registered, setRegistered] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", password: "", confirmPassword: "" },
  });

  const passwordValue = form.watch("password");
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      await register(data.email, data.password, data.fullName);
      setRegisteredEmail(data.email);
      setRegistered(true);
      toast({ title: "Account created", description: "Check your inbox to verify your email." });
    } catch (error) {
      form.setError("root", { message: getAuthErrorMessage(error) });
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      toast({ title: "Account ready", description: "Signed in with Google." });
      setLocation("/dashboard");
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      if (!(error as any)?.code?.includes("popup-closed")) {
        toast({ variant: "destructive", title: "Google sign-in failed", description: msg });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  if (registered) {
    return (
      <Card className="w-full max-w-md bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl z-10 glass-card">
        <CardHeader className="space-y-4 text-center pb-6 pt-10">
          <div className="flex justify-center mb-2">
            <div className="h-14 w-14 bg-green-500/10 rounded-2xl flex items-center justify-center border border-green-500/20">
              <MailCheck className="h-7 w-7 text-green-400" />
            </div>
          </div>
          <CardTitle className="text-2xl font-extrabold tracking-tight">Verify your email</CardTitle>
          <CardDescription className="text-sm">
            We sent a verification link to{" "}
            <span className="font-semibold text-foreground">{registeredEmail}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="px-6 sm:px-8 text-center space-y-4 pb-2">
          <p className="text-sm text-muted-foreground">
            Click the link in the email to activate your account. You can still sign in while waiting.
          </p>
          <Button
            className="w-full h-11 font-bold shadow-lg shadow-primary/20"
            onClick={() => setLocation("/dashboard")}
          >
            Go to Dashboard
          </Button>
        </CardContent>
        <CardFooter className="flex justify-center border-t border-border/40 py-5 mt-4 bg-muted/10 rounded-b-xl">
          <p className="text-sm font-medium text-muted-foreground">
            Already have an account?{" "}
            <Link href="/login" className="text-primary hover:underline font-bold">
              Sign in
            </Link>
          </p>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl z-10 glass-card">
      <CardHeader className="space-y-4 text-center pb-6 pt-10">
        <div className="flex justify-center mb-2">
          <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
            <BrainCircuit className="h-7 w-7 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl font-extrabold tracking-tight">Create your account</CardTitle>
        <CardDescription className="text-sm">
          Start preparing for SSC, UPSC, Banking, Railway &amp; more.
        </CardDescription>
      </CardHeader>

      <CardContent className="px-6 sm:px-8">
        <Button
          variant="outline"
          className="w-full h-11 font-semibold border-border/50 hover:bg-muted/50 mb-6"
          onClick={handleGoogleLogin}
          disabled={googleLoading || form.formState.isSubmitting}
          data-testid="button-google-login"
        >
          {googleLoading
            ? <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            : <SiGoogle className="mr-2 h-4 w-4 text-muted-foreground" />}
          Continue with Google
        </Button>

        <div className="relative mb-6">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-border/50" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
            <span className="bg-card/60 px-4 text-muted-foreground">or sign up with email</span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">
                    Full Name
                  </FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ramesh Kumar"
                      className="h-11 bg-background/50 border-border/50"
                      autoComplete="name"
                      data-testid="input-full-name"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">
                    Email Address
                  </FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="you@example.com"
                      className="h-11 bg-background/50 border-border/50"
                      autoComplete="email"
                      data-testid="input-email"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">
                    Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="At least 8 characters"
                        className="h-11 bg-background/50 border-border/50 pr-10"
                        autoComplete="new-password"
                        data-testid="input-password"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  {passwordValue && (
                    <div className="mt-2 space-y-1">
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((i) => (
                          <div
                            key={i}
                            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                              strength.score >= i ? strength.color : "bg-border/40"
                            }`}
                          />
                        ))}
                      </div>
                      {strength.label && (
                        <p className="text-xs text-muted-foreground">
                          Strength: <span className="font-semibold text-foreground">{strength.label}</span>
                        </p>
                      )}
                    </div>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">
                    Confirm Password
                  </FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showConfirm ? "text" : "password"}
                        placeholder="••••••••"
                        className="h-11 bg-background/50 border-border/50 pr-10"
                        autoComplete="new-password"
                        data-testid="input-confirm-password"
                        {...field}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        tabIndex={-1}
                        aria-label={showConfirm ? "Hide password" : "Show password"}
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.formState.errors.root && (
              <div className="rounded-md bg-destructive/10 border border-destructive/20 px-4 py-3 text-sm text-destructive font-medium">
                {form.formState.errors.root.message}
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-11 font-bold tracking-wide text-base shadow-lg shadow-primary/20"
              disabled={form.formState.isSubmitting || googleLoading}
              data-testid="button-submit"
            >
              {form.formState.isSubmitting ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Creating account...</>
              ) : (
                "Create Account"
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground pt-1">
              By signing up you agree to our{" "}
              <Link href="/terms" className="text-primary hover:underline">Terms of Service</Link>
              {" "}and{" "}
              <Link href="/privacy" className="text-primary hover:underline">Privacy Policy</Link>.
            </p>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="flex justify-center border-t border-border/40 py-5 mt-4 bg-muted/10 rounded-b-xl">
        <p className="text-sm font-medium text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline font-bold" data-testid="link-login">
            Sign in
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function Register() {
  return (
    <AuthRoute>
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
        <PageMeta
          title="Create Account"
          description="Sign up for ExamAI and start preparing for SSC, UPSC, Banking, Railway, and more Indian competitive exams with AI-powered insights."
          noindex={true}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]" />
        <RegisterForm />
      </div>
    </AuthRoute>
  );
}
