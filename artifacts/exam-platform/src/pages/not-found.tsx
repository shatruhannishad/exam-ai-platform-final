import { Card, CardContent } from "@/components/ui/card";
import { AlertTriangle, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function NotFound() {
  return (
    <div className="min-h-[80vh] w-full flex items-center justify-center px-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
      
      <Card className="w-full max-w-lg glass-card border-border/50 shadow-2xl relative z-10 text-center py-12">
        <CardContent className="flex flex-col items-center justify-center space-y-6">
          <div className="relative">
            <div className="absolute -inset-4 bg-destructive/20 rounded-full blur-xl animate-pulse"></div>
            <div className="h-24 w-24 bg-card border border-destructive/30 rounded-2xl flex items-center justify-center relative z-10 shadow-lg shadow-destructive/10">
              <AlertTriangle className="h-12 w-12 text-destructive" />
            </div>
          </div>
          
          <div className="space-y-2">
            <h1 className="text-5xl font-black tracking-tighter text-foreground font-mono">404</h1>
            <h2 className="text-xl font-bold uppercase tracking-widest text-muted-foreground">Sector Not Found</h2>
          </div>

          <p className="text-sm text-muted-foreground font-medium max-w-sm mx-auto leading-relaxed">
            The requested coordinates do not exist in the current grid. The page may have been relocated or classified.
          </p>

          <div className="pt-4">
            <Link href="/">
              <Button size="lg" className="font-bold tracking-widest uppercase text-xs h-12 px-8 shadow-md" data-testid="btn-home-return">
                <Home className="h-4 w-4 mr-2" /> Return to Base
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
