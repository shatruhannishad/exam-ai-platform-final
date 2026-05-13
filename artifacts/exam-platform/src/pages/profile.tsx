import { useAuth } from "@/lib/auth-context";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Settings, Award, Trophy, Star, Shield, Target } from "lucide-react";
import { useGetUserDashboardStats } from "@workspace/api-client-react";

export default function Profile() {
  const { user } = useAuth();
  const { data: stats } = useGetUserDashboardStats(user?.uid || 'demo-user', {
    query: { enabled: !!user, queryKey: ['getUserDashboardStats', user?.uid || 'demo-user'] }
  });

  return (
    <div className="container max-w-screen-xl py-12 space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Profile Info */}
        <Card className="md:col-span-1 border-border/50">
          <CardContent className="pt-8 flex flex-col items-center text-center space-y-4">
            <div className="relative">
              <Avatar className="h-32 w-32 border-4 border-card shadow-xl">
                <AvatarImage src={user?.photoURL || ''} alt={user?.displayName || 'User'} />
                <AvatarFallback className="text-4xl">{user?.email?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
              </Avatar>
              {user?.isPremium && (
                <div className="absolute -bottom-2 -right-2 bg-amber-500 text-white p-1.5 rounded-full border-2 border-card shadow-sm">
                  <Star className="h-5 w-5 fill-current" />
                </div>
              )}
            </div>
            
            <div>
              <h2 className="text-2xl font-bold tracking-tight">{user?.displayName || 'Student Aspirant'}</h2>
              <p className="text-muted-foreground">{user?.email}</p>
            </div>

            <div className="flex gap-2 justify-center w-full pt-2">
              <Badge variant="secondary" className="capitalize">{user?.role}</Badge>
              {user?.isPremium ? (
                <Badge className="bg-amber-500 hover:bg-amber-600">Premium Active</Badge>
              ) : (
                <Badge variant="outline">Free Tier</Badge>
              )}
            </div>

            <div className="w-full grid grid-cols-2 gap-4 pt-6 border-t border-border/40">
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Global Rank</p>
                <p className="text-2xl font-bold text-primary">#{stats?.rank || '-'}</p>
              </div>
              <div className="text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total XP</p>
                <p className="text-2xl font-bold text-amber-500">{stats?.xp?.toLocaleString() || 0}</p>
              </div>
            </div>

            <div className="w-full pt-4">
              <Button variant="outline" className="w-full"><Settings className="mr-2 h-4 w-4" /> Edit Profile</Button>
            </div>
          </CardContent>
        </Card>

        {/* Achievements & Badges */}
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Award className="h-5 w-5 text-primary" /> Achievements</CardTitle>
              <CardDescription>Badges earned through consistent preparation</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="flex flex-col items-center p-4 border border-border/50 rounded-xl bg-primary/5 text-center">
                  <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center mb-3">
                    <Trophy className="h-6 w-6 text-primary" />
                  </div>
                  <h4 className="font-semibold text-sm">First Blood</h4>
                  <p className="text-xs text-muted-foreground mt-1">Completed first mock test</p>
                </div>
                
                <div className="flex flex-col items-center p-4 border border-border/50 rounded-xl bg-orange-500/5 text-center">
                  <div className="h-12 w-12 rounded-full bg-orange-500/20 flex items-center justify-center mb-3">
                    <Shield className="h-6 w-6 text-orange-500" />
                  </div>
                  <h4 className="font-semibold text-sm">Unbroken</h4>
                  <p className="text-xs text-muted-foreground mt-1">Maintained a 7-day streak</p>
                </div>

                <div className="flex flex-col items-center p-4 border border-border/50 rounded-xl bg-emerald-500/5 text-center">
                  <div className="h-12 w-12 rounded-full bg-emerald-500/20 flex items-center justify-center mb-3">
                    <Target className="h-6 w-6 text-emerald-500" />
                  </div>
                  <h4 className="font-semibold text-sm">Sharpshooter</h4>
                  <p className="text-xs text-muted-foreground mt-1">Achieved 90%+ accuracy</p>
                </div>

                <div className="flex flex-col items-center p-4 border border-border/50 rounded-xl bg-muted/50 text-center opacity-50 grayscale">
                  <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center mb-3">
                    <Award className="h-6 w-6 text-muted-foreground" />
                  </div>
                  <h4 className="font-semibold text-sm">Century</h4>
                  <p className="text-xs text-muted-foreground mt-1">Complete 100 tests</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between py-2 border-b border-border/40">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{user?.email}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border/40">
                <span className="text-muted-foreground">Member Since</span>
                <span className="font-medium">Jan 2024</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Current Plan</span>
                <span className="font-medium">{user?.isPremium ? 'Premium (Active)' : 'Free Plan'}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}