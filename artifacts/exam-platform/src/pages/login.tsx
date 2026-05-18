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
import { BrainCircuit, Eye, EyeOff, Loader2 } from "lucide-react";
import { SiGoogle } from "react-icons/si";
import { AuthRoute } from "@/components/auth/ProtectedRoute";
import { useLocation } from "wouter";

const loginSchema = z.object({
  email: z.string().email({ message: "Enter a valid email address." }),
  password: z.string().min(1, { message: "Password is required." }),
});

function LoginForm() {
  const { login, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const getRedirectPath = () => {
    const search = new URLSearchParams(window.location.search);
    const redirect = search.get("redirect");
    return redirect && redirect.startsWith("/") ? redirect : "/dashboard";
  };

  const onSubmit = async (data: z.infer<typeof loginSchema>) => {
    try {
      await login(data.email, data.password);
      toast({ title: "Welcome back", description: "You are now signed in." });
      setLocation(getRedirectPath());
    } catch (error) {
      form.setError("root", { message: getAuthErrorMessage(error) });
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
      toast({ title: "Welcome back", description: "Signed in with Google." });
      setLocation(getRedirectPath());
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      if (!(error as any)?.code?.includes("popup-closed")) {
        toast({ variant: "destructive", title: "Google sign-in failed", description: msg });
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-md bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl z-10 glass-card">
      <CardHeader className="space-y-4 text-center pb-6 pt-10">
        <div className="flex justify-center mb-2">
          <div className="h-14 w-14 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
            <BrainCircuit className="h-7 w-7 text-primary" />
          </div>
        </div>
        <CardTitle className="text-2xl font-extrabold tracking-tight">Sign in to ExamAI</CardTitle>
        <CardDescription className="text-sm">
          Prepare smarter. Rank higher.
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
            <span className="bg-card/60 px-4 text-muted-foreground">or sign in with email</span>
          </div>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
                  <div className="flex items-center justify-between">
                    <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">
                      Password
                    </FormLabel>
                    <Link
                      href="/forgot-password"
                      className="text-xs text-primary hover:underline font-medium"
                      data-testid="link-forgot-password"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <FormControl>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        className="h-11 bg-background/50 border-border/50 pr-10"
                        autoComplete="current-password"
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
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Signing in...</>
              ) : (
                "Sign In"
              )}
            </Button>
          </form>
        </Form>
      </CardContent>

      <CardFooter className="flex justify-center border-t border-border/40 py-5 mt-4 bg-muted/10 rounded-b-xl">
        <p className="text-sm font-medium text-muted-foreground">
          Don't have an account?{" "}
          <Link href="/register" className="text-primary hover:underline font-bold" data-testid="link-register">
            Create account
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
}

export default function Login() {
  return (
    <AuthRoute>
      <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
        <PageMeta
          title="Sign In"
          description="Sign in to your ExamAI account to access mock tests, study material, and your personalized dashboard."
          noindex={true}
        />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
        <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]" />
        <LoginForm />
      </div>
    </AuthRoute>
  );
}
