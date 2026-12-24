import { Preferences } from './context/Preferences';
import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PortfolioDataProvider } from './context/PortfolioDataContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './pages/HomePage';
import { GameDetailPage } from './pages/GameDetailPage';
import { NovelDetailPage } from './pages/NovelDetailPage';
import { NovelChapterPage } from './pages/NovelChapterPage';
import { IS_STUDIO_ENABLED } from './utils/studioAccess';

const EditorPage = lazy(() =>
  import('./pages/EditorPage').then((m) => ({ default: m.EditorPage }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <Preferences><PortfolioDataProvider>
      <HashRouter>
        <ScrollToTop />
        <div className="flex min-h-screen flex-col bg-page text-ink">
          <Navbar />
          <div className="flex-1">
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/game/:slug" element={<GameDetailPage />} />
              <Route path="/novel/:slug" element={<NovelDetailPage />} />
              <Route
                path="/novel/:slug/chapter/:chapterNumber"
                element={<NovelChapterPage />}
              />
              {IS_STUDIO_ENABLED && (
                <Route
                  path="/editor"
                  element={
                    <Suspense
                      fallback={
                        <div className="mx-auto max-w-5xl px-4 py-20 text-center text-sm text-slate-400">
                          Memuat Studio Data Owner...
                        </div>
                      }
                    >
                      <EditorPage />
                    </Suspense>
                  }
                />
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
          <Footer />
        </div>
      </HashRouter>
    </PortfolioDataProvider></Preferences>
  );
}

export default App;
