import { Toaster } from '@/components/ui/toaster';
import { Toaster as Sonner } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import Index from './pages/Index';
import AuthPage from './pages/AuthPage';
import Dashboard from './pages/Dashboard';
import Booking from './pages/Booking';
import PlatformAdmin from './pages/PlatformAdmin';
import BusinessOnboarding from './pages/BusinessOnboarding';
import { LanguageProvider } from '@/lib/language';
import NotFound from './pages/NotFound';

const queryClient = new QueryClient();

function AdminOnboardingLink() {
  const { pathname } = useLocation();
  if (pathname !== '/platform-admin') return null;
  return <Link to="/platform-admin/onboard" className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white shadow-xl transition hover:bg-indigo-700"><UserPlus size={17}/> Onboard a business</Link>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider><TooltipProvider><Toaster /><Sonner /><BrowserRouter>
      <AdminOnboardingLink />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/signup" element={<AuthPage />} />
        <Route path="/dashboard/*" element={<Dashboard />} />
        <Route path="/platform-admin/onboard" element={<BusinessOnboarding />} />
        <Route path="/platform-admin" element={<PlatformAdmin />} />
        <Route path="/business/:slug" element={<Booking />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter></TooltipProvider></LanguageProvider>
  </QueryClientProvider>
);

export default App;
