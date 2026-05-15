import { Switch, Route } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthProvider } from "@/lib/auth-context";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import Home from "@/pages/home";
import Exams from "@/pages/exams";
import MockTests from "@/pages/mock-tests";
import Notes from "@/pages/notes";
import Leaderboard from "@/pages/leaderboard";
import Pricing from "@/pages/pricing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import Profile from "@/pages/profile";
import Exam from "@/pages/exam";
import Result from "@/pages/result";
import AdminOverview from "@/pages/admin";
import AdminQuestions from "@/pages/admin-questions";
import AdminMockTests from "@/pages/admin-mock-tests";
import AdminNotes from "@/pages/admin-notes";
import AdminCategories from "@/pages/admin-categories";
import AdminRevenuePage from "@/pages/admin-revenue";
import AdminPricing from "@/pages/admin-pricing";
import AdminBulkImport from "@/pages/admin-bulk-import";
import AdminPurchasesPage from "@/pages/admin-purchases";
import AdminCoupons from "@/pages/admin-coupons";
import AdminUsers from "@/pages/admin-users";
import AdminBanners from "@/pages/admin-banners";
import AdminTickets from "@/pages/admin-tickets";
import SubscriptionPage from "@/pages/subscription";
import ExamDetail from "@/pages/exam-detail";
import CategoryPage from "@/pages/category";
import Practice from "@/pages/practice";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/exams" component={Exams} />
      <Route path="/exams/:slug" component={ExamDetail} />
      <Route path="/mock-tests" component={MockTests} />
      <Route path="/notes" component={Notes} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/pricing" component={Pricing} />
      <Route path="/subscription">
        <ProtectedRoute><SubscriptionPage /></ProtectedRoute>
      </Route>
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      
      {/* Protected Routes */}
      <Route path="/dashboard">
        <ProtectedRoute><Dashboard /></ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute><Profile /></ProtectedRoute>
      </Route>
      <Route path="/exam/:id">
        <ProtectedRoute><Exam /></ProtectedRoute>
      </Route>
      <Route path="/results/:id">
        <ProtectedRoute><Result /></ProtectedRoute>
      </Route>

      {/* Category & Practice */}
      <Route path="/category/:slug" component={CategoryPage} />
      <Route path="/practice/:category">
        <ProtectedRoute><Practice /></ProtectedRoute>
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute requireAdmin><AdminOverview /></ProtectedRoute>
      </Route>
      <Route path="/admin/categories">
        <ProtectedRoute requireAdmin><AdminCategories /></ProtectedRoute>
      </Route>
      <Route path="/admin/questions">
        <ProtectedRoute requireAdmin><AdminQuestions /></ProtectedRoute>
      </Route>
      <Route path="/admin/mock-tests">
        <ProtectedRoute requireAdmin><AdminMockTests /></ProtectedRoute>
      </Route>
      <Route path="/admin/notes">
        <ProtectedRoute requireAdmin><AdminNotes /></ProtectedRoute>
      </Route>
      <Route path="/admin/pricing">
        <ProtectedRoute requireAdmin><AdminPricing /></ProtectedRoute>
      </Route>
      <Route path="/admin/bulk-import">
        <ProtectedRoute requireAdmin><AdminBulkImport /></ProtectedRoute>
      </Route>
      <Route path="/admin/purchases">
        <ProtectedRoute requireAdmin><AdminPurchasesPage /></ProtectedRoute>
      </Route>
      <Route path="/admin/revenue">
        <ProtectedRoute requireAdmin><AdminRevenuePage /></ProtectedRoute>
      </Route>
      <Route path="/admin/coupons">
        <ProtectedRoute requireAdmin><AdminCoupons /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute requireAdmin><AdminUsers /></ProtectedRoute>
      </Route>
      <Route path="/admin/banners">
        <ProtectedRoute requireAdmin><AdminBanners /></ProtectedRoute>
      </Route>
      <Route path="/admin/tickets">
        <ProtectedRoute requireAdmin><AdminTickets /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <TooltipProvider>
            <AppLayout>
              <Router />
            </AppLayout>
            <Toaster />
          </TooltipProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
