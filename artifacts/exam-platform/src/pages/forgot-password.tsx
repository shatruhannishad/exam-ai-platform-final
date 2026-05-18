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
import { BrainCircuit, ArrowLeft, MailCheck, Loader2 } from "lucide-react";

const schema = z.object({
  email: z.string().email({ message: "Enter a valid email address." }),
});

export default function ForgotPassword() {
  const { sendPasswordReset } = useAuth();
  const [sent, setSent] = useState(false);
  const [sentTo, setSentTo] = useState("");

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (data: z.infer<typeof schema>) => {
    try {
      await sendPasswordReset(data.email);
      setSentTo(data.email);
      setSent(true);
    } catch (error) {
      form.setError("email", { message: getAuthErrorMessage(error) });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-background">
      <PageMeta
        title="Reset Password"
        description="Reset your ExamAI account password."
        noindex={true}
      />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      <div className="absolute left-0 right-0 top-0 -z-10 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]" />

      <Card className="w-full max-w-md bg-card/60 backdrop-blur-xl border-border/50 shadow-2xl z-10 glass-card">
        {sent ? (
          <>
            <CardHeader className="space-y-4 text-center pb-6 pt-10">
              <div className="flex justify-center mb-2">
                <div className="h-16 w-16 bg-green-500/10 rounded-2xl flex items-center justify-center border border-green-500/20">
                  <MailCheck className="h-8 w-8 text-green-400" />
                </div>
              </div>
              <CardTitle className="text-2xl font-extrabold tracking-tight">Check your inbox</CardTitle>
              <CardDescription className="text-base">
                We sent a password reset link to{" "}
                <span className="font-semibold text-foreground">{sentTo}</span>
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8 pb-2 space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                Click the link in the email to choose a new password. The link expires in 1 hour.
              </p>
              <p className="text-sm text-muted-foreground">
                Did not receive it? Check your spam folder, or{" "}
                <button
                  onClick={() => { setSent(false); form.reset(); }}
                  className="text-primary hover:underline font-semibold"
                >
                  try again
                </button>
                .
              </p>
            </CardContent>
            <CardFooter className="flex justify-center border-t border-border/40 py-6 mt-4 bg-muted/10 rounded-b-xl">
              <Link href="/login" className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </CardFooter>
          </>
        ) : (
          <>
            <CardHeader className="space-y-4 text-center pb-8 pt-10">
              <div className="flex justify-center mb-2">
                <div className="h-16 w-16 bg-primary/10 rounded-2xl flex items-center justify-center border border-primary/20">
                  <BrainCircuit className="h-8 w-8 text-primary" />
                </div>
              </div>
              <CardTitle className="text-2xl font-extrabold tracking-tight">Reset Password</CardTitle>
              <CardDescription className="text-base">
                Enter your email and we will send you a reset link.
              </CardDescription>
            </CardHeader>
            <CardContent className="px-8">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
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
                            className="h-12 bg-background/50 border-border/50"
                            autoComplete="email"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    className="w-full h-12 font-bold tracking-wide text-base shadow-lg shadow-primary/20"
                    disabled={form.formState.isSubmitting}
                  >
                    {form.formState.isSubmitting ? (
                      <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending...</>
                    ) : (
                      "Send Reset Link"
                    )}
                  </Button>
                </form>
              </Form>
            </CardContent>
            <CardFooter className="flex justify-center border-t border-border/40 py-6 mt-4 bg-muted/10 rounded-b-xl">
              <Link href="/login" className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  );
}
