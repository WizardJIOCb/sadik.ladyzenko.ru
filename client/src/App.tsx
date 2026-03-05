import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './lib/auth';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppShell } from './components/layout/AppShell';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { Landing } from './pages/Landing';
import { Login } from './pages/Login';
import { Signup } from './pages/Signup';
import { Settings } from './pages/Settings';
import { GardensList } from './pages/GardensList';
import { GardenDetail } from './pages/GardenDetail';
import { PlanEditor } from './pages/PlanEditor';
import { PublicGardenPage } from './pages/PublicGardenPage';
import { PublicPlanPage } from './pages/PublicPlanPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/g/:gardenSlug" element={<PublicGardenPage />} />
              <Route path="/g/:gardenSlug/p/:planSlug" element={<PublicPlanPage />} />
            </Route>

            {/* Protected routes */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/app" element={<GardensList />} />
                <Route path="/app/g/:gardenId" element={<GardenDetail />} />
                <Route path="/app/settings" element={<Settings />} />
              </Route>
              {/* Editor has its own layout (no sidebar) */}
              <Route path="/app/g/:gardenId/plan/:planId" element={<PlanEditor />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
