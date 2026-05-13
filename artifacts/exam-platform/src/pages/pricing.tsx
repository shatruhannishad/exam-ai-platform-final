import { useGetPremiumPlans } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, X } from "lucide-react";
import { motion } from "framer-motion";

export default function Pricing() {
  const { data: plans, isLoading } = useGetPremiumPlans();

  return (
    <div className="container max-w-screen-xl py-16 space-y-16">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-4xl font-extrabold tracking-tight">Simple, transparent pricing</h1>
        <p className="text-xl text-muted-foreground">
          Unlock your full potential with ExamAI Premium. Get access to all mock tests, premium notes, and AI-driven analytics.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
        {isLoading ? (
          Array.from({length: 3}).map((_, i) => (
            <Skeleton key={i} className="h-[500px] w-full rounded-2xl" />
          ))
        ) : plans?.map((plan, i) => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className={`relative h-full flex flex-col ${plan.isPopular ? 'border-primary shadow-xl shadow-primary/20 scale-105 z-10' : 'border-border/50'}`}>
              {plan.isPopular && (
                <div className="absolute -top-3 left-0 right-0 flex justify-center">
                  <Badge className="bg-primary text-primary-foreground shadow-sm">Most Popular</Badge>
                </div>
              )}
              <CardHeader className="text-center pb-8 pt-8">
                <CardTitle className="text-2xl mb-2">{plan.name}</CardTitle>
                <CardDescription className="h-10">{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <div className="mb-8 text-center">
                  <span className="text-5xl font-extrabold">₹{plan.price}</span>
                  {plan.originalPrice && (
                    <div className="text-muted-foreground line-through mt-1">₹{plan.originalPrice}</div>
                  )}
                  <div className="text-sm font-medium text-muted-foreground uppercase tracking-wider mt-2">
                    For {plan.duration} Days
                  </div>
                </div>
                <ul className="space-y-4">
                  {plan.features.map((feature, j) => (
                    <li key={j} className="flex items-start text-sm">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 mr-3 shrink-0" />
                      <span className="text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="pb-8">
                <Button className="w-full h-12 text-md font-semibold" variant={plan.isPopular ? "default" : "outline"}>
                  Get {plan.name}
                </Button>
              </CardFooter>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="max-w-4xl mx-auto pt-16 border-t border-border/40">
        <h2 className="text-2xl font-bold text-center mb-8">Compare Features</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/30 text-muted-foreground uppercase text-xs tracking-wider">
              <tr>
                <th className="px-6 py-4 rounded-tl-lg">Features</th>
                <th className="px-6 py-4 text-center">Free</th>
                <th className="px-6 py-4 text-center text-primary font-bold">Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              <tr>
                <td className="px-6 py-4 font-medium">Basic Mock Tests</td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium">Premium Mock Tests (Past Papers)</td>
                <td className="px-6 py-4 text-center"><X className="h-5 w-5 mx-auto text-muted-foreground/30" /></td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium">Subject-wise Analytics</td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium">AI Weakness Identification</td>
                <td className="px-6 py-4 text-center"><X className="h-5 w-5 mx-auto text-muted-foreground/30" /></td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium">Premium Study Material & PDFs</td>
                <td className="px-6 py-4 text-center"><X className="h-5 w-5 mx-auto text-muted-foreground/30" /></td>
                <td className="px-6 py-4 text-center"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
              <tr>
                <td className="px-6 py-4 font-medium rounded-bl-lg">Ad-free Experience</td>
                <td className="px-6 py-4 text-center"><X className="h-5 w-5 mx-auto text-muted-foreground/30" /></td>
                <td className="px-6 py-4 text-center rounded-br-lg"><CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}