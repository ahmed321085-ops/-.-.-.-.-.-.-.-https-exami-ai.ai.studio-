import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import { auth, authFetch, checkRedirectSignIn, logOut } from './lib/firebase.ts';
import { LandingPage } from './components/LandingPage.tsx';
import { AuthPage } from './components/AuthPage.tsx';
import {
  WorkspaceShell,
  type WorkspaceView,
} from './components/WorkspaceShell.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';
import { OwnerAdminPage } from './components/OwnerAdminPage.tsx';
import { ExamGeneratorPage } from './components/ExamGeneratorPage.tsx';
import { ExamEditorPage } from './components/ExamEditorPage.tsx';
import { ExamPreviewPage } from './components/ExamPreviewPage.tsx';
import { SavedExamsPage } from './components/SavedExamsPage.tsx';
import { FileLibraryPage } from './components/FileLibraryPage.tsx';
import { TemplatesLibraryPage } from './components/TemplatesLibraryPage.tsx';
import {
  PricingPage,
  UserSettingsPage,
} from './components/PricingSettingsPages.tsx';
import type {
  ExamLanguage,
  ExamRecord,
  StoredFile,
  TemplateId,
  UserProfile,
} from './types/exam.ts';

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [route, setRoute] = useState<'landing' | 'auth' | 'workspace'>('landing');
  const [workspaceView, setWorkspaceView] = useState<WorkspaceView>('dashboard');

  const [lang, setLang] = useState<ExamLanguage>('ar');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [exams, setExams] = useState<ExamRecord[]>([]);
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [favoriteTemplates, setFavoriteTemplates] = useState<string[]>([]);
  const [stats, setStats] = useState({
    totalExams: 0,
    totalFiles: 0,
    favoriteExams: 0,
    favoriteTemplatesCount: 0,
    totalQuestionsGenerated: 0,
  });
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [workspaceError, setWorkspaceError] = useState('');

  const [activeExam, setActiveExam] = useState<ExamRecord | null>(null);
  const [preselectedFile, setPreselectedFile] = useState<StoredFile | null>(null);
  const [preselectedTemplate, setPreselectedTemplate] =
    useState<TemplateId | null>(null);
  const [pendingAdminCount, setPendingAdminCount] = useState(0);
  const hasAutoRoutedOwnerRef = useRef(false);

  // Sync HTML dir/lang and .dark class
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }, [theme]);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingWorkspace(true);
    setWorkspaceError('');
    try {
      const [dashRes, examsRes, filesRes] = await Promise.all([
        authFetch('/api/dashboard'),
        authFetch('/api/exams'),
        authFetch('/api/files'),
      ]);

      const dashData = await dashRes.json();
      const examsData = await examsRes.json();
      const filesData = await filesRes.json();

      if (!dashRes.ok) throw new Error(dashData.error || 'Dashboard error');

      setProfile(dashData.user);
      setPendingAdminCount(dashData.pendingAdminOrdersCount ?? 0);
      setStats(dashData.stats);
      setFavoriteTemplates(dashData.favoriteTemplates || []);
      setExams(examsData.exams || []);
      setFiles(filesData.files || []);

      if (dashData.user?.isAdmin && !hasAutoRoutedOwnerRef.current) {
        hasAutoRoutedOwnerRef.current = true;
        setWorkspaceView('admin');
      }

      if (dashData.user?.preferredLang === 'en' || dashData.user?.preferredLang === 'ar') {
        setLang(dashData.user.preferredLang);
      }
      if (dashData.user?.preferredTheme === 'dark' || dashData.user?.preferredTheme === 'light') {
        setTheme(dashData.user.preferredTheme);
      }
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'Failed to load workspace',
      );
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    checkRedirectSignIn()
      .then((result) => {
        if (result?.user) {
          setRoute('workspace');
          setWorkspaceView('dashboard');
        }
      })
      .catch(() => {
        // Ignore redirect check errors when not returning from redirect
      });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        loadWorkspaceData();
        setRoute((prev) => (prev === 'auth' ? 'workspace' : prev));
      } else {
        setProfile(null);
        setExams([]);
        setFiles([]);
      }
    });
    return () => unsubscribe();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (!profile?.isAdmin || !firebaseUser) return;
    const timer = setInterval(async () => {
      try {
        const res = await authFetch('/api/admin/overview');
        if (res.ok) {
          const json = await res.json();
          setPendingAdminCount(json?.stats?.pendingOrdersCount ?? 0);
        }
      } catch {
        // non-blocking
      }
    }, 25000);
    return () => clearInterval(timer);
  }, [profile?.isAdmin, firebaseUser]);

  const toggleLang = async () => {
    const next: ExamLanguage = lang === 'ar' ? 'en' : 'ar';
    setLang(next);
    if (firebaseUser) {
      try {
        await authFetch('/api/me', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLang: next }),
        });
      } catch {
        // non-blocking
      }
    }
  };

  const toggleTheme = async () => {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (firebaseUser) {
      try {
        await authFetch('/api/me', {
          method: 'PATCH',
          body: JSON.stringify({ preferredTheme: next }),
        });
      } catch {
        // non-blocking
      }
    }
  };

  const handleSignOut = async () => {
    await logOut();
    hasAutoRoutedOwnerRef.current = false;
    setRoute('landing');
    setWorkspaceView('dashboard');
  };

  const handleExamCreated = (newExam: ExamRecord, updatedUser: UserProfile) => {
    setExams((prev) => [newExam, ...prev]);
    setProfile(updatedUser);
    setStats((prev) => ({
      ...prev,
      totalExams: prev.totalExams + 1,
      totalQuestionsGenerated:
        prev.totalQuestionsGenerated + (newExam.questions?.length ?? 0),
    }));
    setActiveExam(newExam);
    setWorkspaceView('editor');
  };

  const handleExamUpdated = (updated: ExamRecord) => {
    setExams((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setActiveExam(updated);
  };

  const handleDeleteExam = async (examId: number) => {
    try {
      const res = await authFetch(`/api/exams/${examId}`, { method: 'DELETE' });
      if (res.ok) {
        setExams((prev) => prev.filter((e) => e.id !== examId));
        setStats((prev) => ({
          ...prev,
          totalExams: Math.max(0, prev.totalExams - 1),
        }));
      }
    } catch {
      // ignore
    }
  };

  const handleToggleExamFavorite = async (exam: ExamRecord) => {
    try {
      const res = await authFetch(`/api/exams/${exam.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isFavorite: !exam.isFavorite }),
      });
      if (res.ok) {
        const data = await res.json();
        setExams((prev) =>
          prev.map((e) => (e.id === exam.id ? data.exam : e)),
        );
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteFile = async (fileId: number) => {
    try {
      const res = await authFetch(`/api/files/${fileId}`, { method: 'DELETE' });
      if (res.ok) {
        setFiles((prev) => prev.filter((f) => f.id !== fileId));
        setStats((prev) => ({
          ...prev,
          totalFiles: Math.max(0, prev.totalFiles - 1),
        }));
      }
    } catch {
      // ignore
    }
  };

  const handleToggleFavoriteTemplate = async (templateId: TemplateId) => {
    try {
      const res = await authFetch('/api/templates/favorites', {
        method: 'POST',
        body: JSON.stringify({ templateId }),
      });
      if (res.ok) {
        const data = await res.json();
        setFavoriteTemplates(data.favorites || []);
        setStats((prev) => ({
          ...prev,
          favoriteTemplatesCount: (data.favorites || []).length,
        }));
      }
    } catch {
      // ignore
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#070d1a]">
        <Loader2 className="w-7 h-7 animate-spin text-violet-600" />
      </div>
    );
  }

  if (route === 'landing') {
    return (
      <LandingPage
        lang={lang}
        theme={theme}
        isAuthenticated={Boolean(firebaseUser)}
        onToggleLang={toggleLang}
        onToggleTheme={toggleTheme}
        onNavigateAuth={() => setRoute('auth')}
        onNavigateWorkspace={() => {
          setRoute('workspace');
          setWorkspaceView(profile?.isAdmin ? 'admin' : 'dashboard');
        }}
      />
    );
  }

  if (route === 'auth' || !firebaseUser) {
    return (
      <AuthPage
        lang={lang}
        onToggleLang={toggleLang}
        onBackHome={() => setRoute('landing')}
        onAuthenticated={() => {
          setRoute('workspace');
          setWorkspaceView(profile?.isAdmin ? 'admin' : 'dashboard');
        }}
      />
    );
  }

  return (
    <WorkspaceShell
      activeView={workspaceView}
      onSelectView={(view) => setWorkspaceView(view)}
      lang={lang}
      theme={theme}
      user={profile}
      onToggleLang={toggleLang}
      onToggleTheme={toggleTheme}
      onSignOut={handleSignOut}
      pendingAdminCount={pendingAdminCount}
    >
      {workspaceError && (
        <div className="mb-6 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-700 dark:text-red-300 flex items-center justify-between">
          <span>{workspaceError}</span>
          <button
            type="button"
            onClick={loadWorkspaceData}
            className="underline font-medium cursor-pointer"
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      )}

      {workspaceView === 'admin' && profile && profile.isAdmin && (
        <OwnerAdminPage
          lang={lang}
          user={profile}
          onUserUpdated={(u) => setProfile(u)}
          onPendingCountChange={(c) => setPendingAdminCount(c)}
          onOpenGenerator={() => {
            setPreselectedFile(null);
            setPreselectedTemplate(null);
            setWorkspaceView('generator');
          }}
        />
      )}

      {workspaceView === 'dashboard' && profile && (
        <TeacherDashboard
          lang={lang}
          user={profile}
          stats={stats}
          recentExams={exams.slice(0, 6)}
          recentFiles={files.slice(0, 5)}
          favoriteTemplates={favoriteTemplates}
          loading={loadingWorkspace}
          onCreateNewExam={() => {
            setPreselectedFile(null);
            setPreselectedTemplate(null);
            setWorkspaceView('generator');
          }}
          onOpenExamEditor={(ex) => {
            setActiveExam(ex);
            setWorkspaceView('editor');
          }}
          onOpenExamPreview={(ex) => {
            setActiveExam(ex);
            setWorkspaceView('preview');
          }}
          onOpenFiles={() => setWorkspaceView('files')}
          onOpenTemplates={() => setWorkspaceView('templates')}
          onGenerateFromFile={(f) => {
            setPreselectedFile(f);
            setWorkspaceView('generator');
          }}
          onOpenAdmin={() => setWorkspaceView('admin')}
        />
      )}

      {workspaceView === 'generator' && profile && (
        <ExamGeneratorPage
          lang={lang}
          user={profile}
          files={files}
          preselectedFile={preselectedFile}
          preselectedTemplate={preselectedTemplate}
          onFileUploaded={(f) => {
            setFiles((prev) => [f, ...prev]);
            setStats((prev) => ({ ...prev, totalFiles: prev.totalFiles + 1 }));
          }}
          onExamCreated={handleExamCreated}
          onUpgradeClick={() => setWorkspaceView('pricing')}
        />
      )}

      {workspaceView === 'editor' && activeExam && (
        <ExamEditorPage
          lang={lang}
          exam={activeExam}
          onExamUpdated={handleExamUpdated}
          onOpenPreview={(ex) => {
            setActiveExam(ex);
            setWorkspaceView('preview');
          }}
        />
      )}

      {workspaceView === 'preview' && activeExam && (
        <ExamPreviewPage
          lang={lang}
          exam={activeExam}
          onBackToEditor={() => setWorkspaceView('editor')}
          onExamUpdated={handleExamUpdated}
        />
      )}

      {workspaceView === 'exams' && (
        <SavedExamsPage
          lang={lang}
          exams={exams}
          onOpenEditor={(ex) => {
            setActiveExam(ex);
            setWorkspaceView('editor');
          }}
          onOpenPreview={(ex) => {
            setActiveExam(ex);
            setWorkspaceView('preview');
          }}
          onToggleFavorite={handleToggleExamFavorite}
          onDeleteExam={handleDeleteExam}
          onCreateNew={() => setWorkspaceView('generator')}
        />
      )}

      {workspaceView === 'files' && (
        <FileLibraryPage
          lang={lang}
          files={files}
          onFileUploaded={(f) => {
            setFiles((prev) => [f, ...prev]);
            setStats((prev) => ({ ...prev, totalFiles: prev.totalFiles + 1 }));
          }}
          onDeleteFile={handleDeleteFile}
          onGenerateFromFile={(f) => {
            setPreselectedFile(f);
            setWorkspaceView('generator');
          }}
        />
      )}

      {workspaceView === 'templates' && (
        <TemplatesLibraryPage
          lang={lang}
          favoriteTemplates={favoriteTemplates}
          onToggleFavorite={handleToggleFavoriteTemplate}
          onUseTemplate={(tid) => {
            setPreselectedTemplate(tid);
            setWorkspaceView('generator');
          }}
        />
      )}

      {workspaceView === 'pricing' && profile && (
        <PricingPage
          lang={lang}
          user={profile}
          onUserUpdated={(u) => setProfile(u)}
        />
      )}

      {workspaceView === 'settings' && profile && (
        <UserSettingsPage
          lang={lang}
          theme={theme}
          user={profile}
          onUserUpdated={(u) => setProfile(u)}
          onChangeLang={(l) => setLang(l)}
          onChangeTheme={(th) => setTheme(th)}
        />
      )}
    </WorkspaceShell>
  );
}
