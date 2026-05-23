import { useGetPremiumPlans } from "@workspace/api-client-react";
import { useEffect } from "react";
import { PageMeta } from "@/components/PageMeta";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, X } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

export default function Pricing() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
  }, []);
  const { data: plans, isLoading } = useGetPremiumPlans();

  const SITE_URL =
    (import.meta.env.VITE_SITE_URL as string | undefined) ??
    "https://examai.in";
  const pricingSchema: Record<string, unknown> | undefined =
    plans && plans.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "Product",
          name: "ExamAI Premium",
          description:
            "Unlimited mock tests, premium notes, and AI-powered analytics for competitive exam preparation",
          brand: { "@type": "Brand", name: "ExamAI" },
          offers: plans.map((plan) => ({
            "@type": "Offer",
            name: plan.name,
            price: String(plan.price),
            priceCurrency: "INR",
            availability: "https://schema.org/InStock",
            url: `${SITE_URL}/pricing`,
          })),
        }
      : undefined;

  return (
    <div className="container max-w-screen-xl py-16 space-y-20">
      <PageMeta
        title="Pricing & Premium Plans"
        description="Unlock unlimited mock tests, premium notes, and AI-powered analytics with ExamAI Premium. Affordable plans for serious exam aspirants — SSC, UPSC, Banking, Railway and more."
        keywords="ExamAI premium, exam preparation subscription, mock test subscription, competitive exam premium plan, UPSC preparation plan"
        canonical="/pricing"
        schema={pricingSchema}
      />
      <div className="text-center max-w-3xl mx-auto space-y-6">
        <Badge
          variant="outline"
          className="px-3 py-1 text-sm border-primary/20 bg-primary/10 text-primary uppercase tracking-widest font-semibold"
        >
          Clear Pricing
        </Badge>
        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight">
          Invest in your preparation.
        </h1>
        <p className="text-xl text-muted-foreground">
          Unlock your full potential with ExamAI Premium. Get access to all mock
          tests, premium notes, and AI-driven analytics.
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton
              key={i}
              className="h-[500px] w-full rounded-2xl glass-card"
              data-testid={`skeleton-plan-${i}`}
            />
          ))}
        </div>
      ) : (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto"
        >
          {plans?.map((plan) => (
            <motion.div
              key={plan.id}
              variants={itemVariants}
              className="h-full"
            >
              <Card
                className={`relative h-full flex flex-col glass-card transition-all duration-300 ${plan.isPopular ? "border-primary shadow-2xl shadow-primary/20 scale-100 md:scale-105 z-10" : "border-border/50 hover:border-primary/50"}`}
                data-testid={`card-plan-${plan.id}`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3.5 left-0 right-0 flex justify-center">
                    <Badge className="bg-primary text-primary-foreground shadow-sm uppercase tracking-widest text-[10px] font-bold px-4 py-1.5 border-none">
                      Most Popular
                    </Badge>
                  </div>
                )}
                <CardHeader className="text-center pb-8 pt-10">
                  <CardTitle className="text-3xl mb-2 font-extrabold tracking-tight">
                    {plan.name}
                  </CardTitle>
                  <CardDescription className="h-10 font-medium">
                    {plan.description}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 px-8">
                  <div className="mb-10 text-center">
                    <span className="text-5xl font-black text-foreground">
                      ₹{plan.price}
                    </span>
                    {plan.originalPrice && (
                      <div className="text-muted-foreground line-through mt-2 font-medium">
                        ₹{plan.originalPrice}
                      </div>
                    )}
                    <div className="text-xs font-bold text-muted-foreground uppercase tracking-widest mt-4 bg-muted/50 py-1.5 rounded-full inline-block px-4">
                      For {plan.duration} Days
                    </div>
                  </div>
                  <ul className="space-y-4">
                    {plan.features.map((feature, j) => (
                      <li
                        key={j}
                        className="flex items-start text-sm font-semibold text-muted-foreground"
                      >
                        <CheckCircle2 className="h-5 w-5 text-primary mr-3 shrink-0" />
                        <span className="leading-snug">{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
                <CardFooter className="pb-8 px-8">
                  <Link href="/register" className="w-full">
                    <Button
                      onClick={() => {
                        const options = {
                          key: "rzp_live_SraoTRULZnTVzT",
                          amount: 9900,
                          currency: "INR",
                          name: "Exam AI Platform",
                          description: "Basic Plan",
                          handler: function (response: any) {
                            alert("Payment Successful!");
                            console.log(response);
                          },
                          theme: {
                            color: "#7c3aed",
                          },
                        };

                        const rzp = new (window as any).Razorpay(options);
                        rzp.open();
                      }}
                      className="w-full h-14 text-base font-bold shadow-sm"
                      variant={plan.isPopular ? "default" : "outline"}
                      data-testid={`btn-get-plan-${plan.id}`}
                    >
                      Get {plan.name}
                    </Button>
                  </Link>
                </CardFooter>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}

      <div className="max-w-4xl mx-auto pt-20 border-t border-border/40">
        <h2 className="text-3xl font-extrabold text-center mb-10 tracking-tight">
          Compare Features
        </h2>
        <div className="overflow-x-auto rounded-xl border border-border/50 bg-card/30 backdrop-blur-sm glass-card">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 text-muted-foreground uppercase text-xs tracking-widest border-b border-border/50">
              <tr>
                <th className="px-6 py-5 font-bold">Features</th>
                <th className="px-6 py-5 text-center font-bold">Free</th>
                <th className="px-6 py-5 text-center text-primary font-black">
                  Premium
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              <tr className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-5 font-semibold text-foreground">
                  Basic Mock Tests
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
              </tr>
              <tr className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-5 font-semibold text-foreground">
                  Premium Mock Tests (Past Papers)
                </td>
                <td className="px-6 py-5 text-center">
                  <X className="h-5 w-5 mx-auto text-muted-foreground/30" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
              </tr>
              <tr className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-5 font-semibold text-foreground">
                  Subject-wise Analytics
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
              </tr>
              <tr className="hover:bg-muted/20 transition-colors bg-primary/5">
                <td className="px-6 py-5 font-semibold text-primary">
                  AI Weakness Identification
                </td>
                <td className="px-6 py-5 text-center">
                  <X className="h-5 w-5 mx-auto text-muted-foreground/30" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-primary" />
                </td>
              </tr>
              <tr className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-5 font-semibold text-foreground">
                  Premium Study Material & PDFs
                </td>
                <td className="px-6 py-5 text-center">
                  <X className="h-5 w-5 mx-auto text-muted-foreground/30" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
              </tr>
              <tr className="hover:bg-muted/20 transition-colors">
                <td className="px-6 py-5 font-semibold text-foreground">
                  Ad-free Experience
                </td>
                <td className="px-6 py-5 text-center">
                  <X className="h-5 w-5 mx-auto text-muted-foreground/30" />
                </td>
                <td className="px-6 py-5 text-center">
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
