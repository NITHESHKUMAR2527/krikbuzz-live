import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Footer, MobileBottomNav, Navbar } from '@/components/layout/Chrome';
import { ProtectedRoute } from '@/components/layout/ProtectedRoute';
import { LandingPage } from '@/pages/LandingPage';
import { LiveMatchesPage } from '@/pages/LiveMatchesPage';
import { MatchCentrePage } from '@/pages/MatchCentrePage';
import { PredictionsPage } from '@/pages/PredictionsPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { AiLabPage } from '@/pages/AiLabPage';
import { AboutPage } from '@/pages/AboutPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { LoginPage, SignupPage } from '@/pages/AuthPages';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2500,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#080D18] text-[#F8FAFC]">
          <Navbar />
          <main id="main-content" className="flex-1 focus:outline-none">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/matches" element={<LiveMatchesPage />} />
              <Route path="/match/:id" element={<MatchCentrePage />} />
              <Route path="/predictions" element={<PredictionsPage />} />
              <Route path="/leaderboard" element={<LeaderboardPage />} />
              <Route path="/ai-lab" element={<AiLabPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route path="*" element={<LandingPage />} />
            </Routes>
          </main>
          <Footer />
          <MobileBottomNav />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
