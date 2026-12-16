import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  signInWithGoogle,
  signInWithGoogleRedirect,
} from '../lib/firebase.ts';
import { t } from '../i18n/translations.ts';
import type { ExamLanguage } from '../types/exam.ts';

interface AuthPageProps {
  lang: ExamLanguage;
  onToggleLang: () => void;
  onBackHome: () => void;
  onAuthenticated: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  lang,
  onToggleLang,
  onBackHome,
  onAuthenticated,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showPopupRecovery, setShowPopupRecovery] = useState(false);

  const handleGoogleSignIn = async () => {
    if (loading) return;
    setLoading(true);
    setErrorMsg('');
    setShowPopupRecovery(false);
    try {
      await signInWithGoogle();
      onAuthenticated();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/popup-blocked' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setShowPopupRecovery(true);
        setErrorMsg(
          isRtl
            ? 'تم إغلاق أو حظر نافذة تسجيل الدخول المنبثقة داخل المعاينة. يمكنك الفتح في تبويب مستقل أو المتابعة عبر إعادة التوجيه.'
            : 'The Google sign-in popup was closed or blocked by the browser preview frame. Open in a new browser tab or use redirect sign-in below.',
        );
      } else if (code === 'auth/unauthorized-domain') {
        setShowPopupRecovery(true);
        setErrorMsg(
          isRtl
            ? 'النطاق الحالي غير مصرح به في إعدادات Firebase Auth، يرجى فتح التطبيق عبر رابط التشغيل الرسمي.'
            : 'This domain is not authorized in Firebase Auth settings.',
        );
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : isRtl
              ? 'تعذر تسجيل الدخول عبر Google'
              : 'Unable to sign in with Google',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      await signInWithGoogleRedirect();
    } catch (err) {
      setLoading(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : isRtl
            ? 'تعذر بدء تسجيل الدخول عبر إعادة التوجيه'
            : 'Unable to start redirect sign-in',
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#070d1a] flex flex-col justify-between p-6">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
        >
          {isRtl ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
          <span>{isRtl ? 'العودة للرئيسية' : 'Back to Home'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleLang}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
        >
          <Globe className="w-4 h-4" />
          <span>{lang === 'ar' ? 'English' : 'العربية'}</span>
        </button>
      </div>

      <div className="mx-auto w-full max-w-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-8">
        <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Examify AI
        </div>
        <h1 className="mt-4 text-2xl font-bold text-slate-900 dark:text-white">
          {copy.authTitle}
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {copy.authSubtitle}
        </p>

        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300 space-y-3"
          >
            <p>{errorMsg}</p>
            {showPopupRecovery && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '/'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>
                    {isRtl ? 'فتح في تبويب مستقل' : 'Open in New Tab'}
                  </span>
                </a>
                <button
                  type="button"
                  onClick={handleRedirectSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-violet-700 text-white hover:bg-violet-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {isRtl ? 'دخول عبر إعادة التوجيه' : 'Use Redirect Sign-In'}
                  </span>
                </button>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogleSignIn}
          className="mt-6 w-full inline-flex items-center justify-center gap-3 px-5 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <ShieldCheck className="w-4 h-4" />
          )}
          <span>{copy.signInGoogle}</span>
        </button>

        <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
          <p>
            {isRtl
              ? 'يتم إنشاء حساب معلم مستقل فورًا مع باقة Free المجانية (5 امتحانات شهريًا).'
              : 'An independent educator workspace is provisioned automatically on the Free plan.'}
          </p>
          <p>
            {isRtl
              ? 'تُحفظ جميع امتحاناتك وملفات المنهج بأمان في قاعدة البيانات السحابية.'
              : 'All generated exams, answer keys, and curriculum files persist in your PostgreSQL library.'}
          </p>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400">
        Examify AI · {isRtl ? 'بوابة المعلمين' : 'Educator Portal'}
      </div>
    </div>
  );
};
