import { lazy, Suspense } from "react";
import { Switch, Route } from "wouter";
import { AppLayout } from "@/components/layout/AppLayout";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AuthProvider } from "@/lib/auth-context";
import { Toaster } from "@/components/ui/toaster";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { HelmetProvider } from "react-helmet-async";
import { ErrorBoundary, AdminErrorBoundary } from "@/components/ErrorBoundary";
import { PageSkeleton } from "@/components/PageSkeleton";

const Home = lazy(() => import("@/pages/home"));
const Exams = lazy(() => import("@/pages/exams"));
const MockTests = lazy(() => import("@/pages/mock-tests"));
const Notes = lazy(() => import("@/pages/notes"));
const Leaderboard = lazy(() => import("@/pages/leaderboard"));
const Pricing = lazy(() => import("@/pages/pricing"));
const Login = lazy(() => import("@/pages/login"));
const Register = lazy(() => import("@/pages/register"));
const ForgotPassword = lazy(() => import("@/pages/forgot-password"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Profile = lazy(() => import("@/pages/profile"));
const Exam = lazy(() => import("@/pages/exam"));
const Result = lazy(() => import("@/pages/result"));
const AdminOverview = lazy(() => import("@/pages/admin"));
const AdminQuestions = lazy(() => import("@/pages/admin-questions"));
const AdminMockTests = lazy(() => import("@/pages/admin-mock-tests"));
const AdminNotes = lazy(() => import("@/pages/admin-notes"));
const AdminCategories = lazy(() => import("@/pages/admin-categories"));
const AdminRevenuePage = lazy(() => import("@/pages/admin-revenue"));
const AdminPricing = lazy(() => import("@/pages/admin-pricing"));
const AdminBulkImport = lazy(() => import("@/pages/admin-bulk-import"));
const AdminPurchasesPage = lazy(() => import("@/pages/admin-purchases"));
const AdminCoupons = lazy(() => import("@/pages/admin-coupons"));
const AdminUsers = lazy(() => import("@/pages/admin-users"));
const AdminBanners = lazy(() => import("@/pages/admin-banners"));
const AdminTickets = lazy(() => import("@/pages/admin-tickets"));
const AdminAIGenerator = lazy(() => import("@/pages/admin-ai-generator"));
const SubscriptionPage = lazy(() => import("@/pages/subscription"));
const ExamDetail = lazy(() => import("@/pages/exam-detail"));
const CategoryPage = lazy(() => import("@/pages/category"));
const Practice = lazy(() => import("@/pages/practice"));
const NotFound = lazy(() => import("@/pages/not-found"));

const queryClient = new QueryClient();

function Router() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Switch>
        <Route path="/" component={Home} />

        <Route path="/exams" component={Exams} />
        <Route path="/exams/:slug" component={ExamDetail} />
        <Route path="/mock-tests" component={MockTests} />
        <Route path="/notes" component={Notes} />
        <Route path="/leaderboard" component={Leaderboard} />
        <Route path="/pricing" component={Pricing} />
        <Route path="/subscription">
          <ProtectedRoute>
            <SubscriptionPage />
          </ProtectedRoute>
        </Route>

        {/* Auth pages — redirect away if already signed in */}
        <Route path="/login" component={Login} />
        <Route path="/register" component={Register} />
        <Route path="/forgot-password" component={ForgotPassword} />

        {/* Protected Routes */}
        <Route path="/dashboard">
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        </Route>
        <Route path="/profile">
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        </Route>
        <Route path="/exam/:id">
          <ProtectedRoute>
            <Exam />
          </ProtectedRoute>
        </Route>
        <Route path="/results/:id">
          <ProtectedRoute>
            <Result />
          </ProtectedRoute>
        </Route>

        {/* Category & Practice */}
        <Route path="/category/:slug" component={CategoryPage} />
        <Route path="/practice/:category">
          <ProtectedRoute>
            <Practice />
          </ProtectedRoute>
        </Route>

        {/* Admin Routes */}
        <Route path="/admin">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminOverview />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/categories">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminCategories />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/questions">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminQuestions />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/mock-tests">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminMockTests />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/notes">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminNotes />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/pricing">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminPricing />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/bulk-import">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminBulkImport />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/purchases">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminPurchasesPage />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/revenue">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminRevenuePage />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/coupons">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminCoupons />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/users">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminUsers />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/banners">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminBanners />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/ai-generator">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminAIGenerator />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>
        <Route path="/admin/tickets">
          <ProtectedRoute requireAdmin>
            <AdminErrorBoundary>
              <AdminTickets />
            </AdminErrorBoundary>
          </ProtectedRoute>
        </Route>

        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <HelmetProvider>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <TooltipProvider>
              <ErrorBoundary>
                <AppLayout>
                  <Router />
                </AppLayout>
              </ErrorBoundary>
              <Toaster />
            </TooltipProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </HelmetProvider>
  );
}

export default App;
