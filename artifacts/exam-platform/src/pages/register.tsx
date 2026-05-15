import { useAuth } from "@/lib/auth-context";
import { PageMeta } from "@/components/PageMeta";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { BrainCircuit } from "lucide-react";
import { SiGoogle } from "react-icons/si";

const registerSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string()
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export default function Register() {
  const { register, loginWithGoogle } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", password: "", confirmPassword: "" },
  });

  const onSubmit = async (data: z.infer<typeof registerSchema>) => {
    try {
      await register(data.email, data.password);
      toast({ title: "Account Initialized", description: "Your command center is ready." });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({ variant: "destructive", title: "Initialization Failed", description: error.message || "Failed to create account." });
    }
  };

  const handleGoogleLogin = async () => {
    try {
      await loginWithGoogle();
      toast({ title: "Account Initialized", description: "Authenticated via Google." });
      setLocation("/dashboard");
    } catch (error: any) {
      toast({ variant: "destructive", title: "Initialization Failed", description: error.message || "Google login failed." });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <PageMeta
        title="Create Account"
        description="Sign up for ExamAI and start preparing for SSC, UPSC, Banking, Railway, and more Indian competitive exams with AI-powered insights."
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
      <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]"></div>
      
      <Card className="w-full max-w-md bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl z-10 glass-card">
        <CardHeader className="space-y-4 text-center pb-8 pt-10">
          <div className="flex justify-center mb-2">
            <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
              <BrainCircuit className="h-8 w-8 text-primary" />
            </div>
          </div>
          <CardTitle className="text-3xl font-extrabold tracking-tight">New Operative</CardTitle>
          <CardDescription className="text-base font-medium">Initialize your preparation sequence</CardDescription>
        </CardHeader>
        <CardContent className="px-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Email Address</FormLabel>
                    <FormControl><Input placeholder="agent@examai.com" className="h-12 bg-background/50 border-border/50" {...field} data-testid="input-email" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Passcode</FormLabel>
                    <FormControl><Input type="password" placeholder="••••••••" className="h-12 bg-background/50 border-border/50" {...field} data-testid="input-password" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs uppercase tracking-widest font-bold text-muted-foreground">Verify Passcode</FormLabel>
                    <FormControl><Input type="password" placeholder="••••••••" className="h-12 bg-background/50 border-border/50" {...field} data-testid="input-confirm-password" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full h-12 font-bold tracking-wide text-base mt-2 shadow-lg shadow-primary/20" disabled={form.formState.isSubmitting} data-testid="button-submit">
                {form.formState.isSubmitting ? "Initializing..." : "Create Identity"}
              </Button>
            </form>
          </Form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-border/50" /></div>
            <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-widest">
              <span className="bg-card/60 px-4 text-muted-foreground">External Auth</span>
            </div>
          </div>

          <Button variant="outline" className="w-full h-12 font-semibold border-border/50 hover:bg-muted/50" onClick={handleGoogleLogin} data-testid="button-google-login">
            <SiGoogle className="mr-3 h-4 w-4 text-muted-foreground" /> Continue with Google
          </Button>
        </CardContent>
        <CardFooter className="flex justify-center border-t border-border/40 py-6 mt-4 bg-muted/10 rounded-b-xl">
          <p className="text-sm font-medium text-muted-foreground">
            Already registered? <Link href="/login" className="text-primary hover:underline font-bold" data-testid="link-login">Access System</Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
