import React from 'react';
import {
  FileText,
  FolderOpen,
  LayoutTemplate,
  Plus,
  Printer,
  Edit3,
  BookOpen,
  ShieldCheck,
} from 'lucide-react';
import { TEMPLATE_LABELS, t } from '../i18n/translations.ts';
import type {
  ExamLanguage,
  ExamRecord,
  StoredFile,
  TemplateId,
  UserProfile,
} from '../types/exam.ts';

interface TeacherDashboardProps {
  lang: ExamLanguage;
  user: UserProfile;
  stats: {
    totalExams: number;
    totalFiles: number;
    favoriteExams: number;
    favoriteTemplatesCount: number;
    totalQuestionsGenerated: number;
  };
  recentExams: ExamRecord[];
  recentFiles: StoredFile[];
  favoriteTemplates: string[];
  loading: boolean;
  onCreateNewExam: () => void;
  onOpenExamEditor: (exam: ExamRecord) => void;
  onOpenExamPreview: (exam: ExamRecord) => void;
  onOpenFiles: () => void;
  onOpenTemplates: () => void;
  onGenerateFromFile: (file: StoredFile) => void;
  onOpenAdmin?: () => void;
}

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({
  lang,
  user,
  stats,
  recentExams,
  recentFiles,
  favoriteTemplates,
  loading,
  onCreateNewExam,
  onOpenExamEditor,
  onOpenExamPreview,
  onOpenFiles,
  onOpenTemplates,
  onGenerateFromFile,
  onOpenAdmin,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800" />
          ))}
        </div>
        <div className="h-64 rounded-xl bg-slate-200 dark:bg-slate-800" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner & Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {user.schoolName || 'Examify AI'} ·{' '}
            {user.isAdmin ? (
              <span className="font-semibold text-violet-700 dark:text-violet-400">
                {isRtl ? 'مالك المنصة (OWNER)' : 'PLATFORM OWNER'}
              </span>
            ) : (
              user.plan.toUpperCase()
            )}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {isRtl ? `مرحبًا، ${user.displayName}` : `Welcome back, ${user.displayName}`}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {user.isAdmin
              ? isRtl
                ? `صلاحيات مالك كاملة · أنشأت ${user.examsGeneratedThisMonth} امتحانًا بدون حد أقصى.`
                : `Full owner privileges · ${user.examsGeneratedThisMonth} exams created (unlimited).`
              : isRtl
                ? `استهلكت ${user.examsGeneratedThisMonth} من أصل ${user.monthlyLimit} امتحان متاح هذا الشهر.`
                : `You have generated ${user.examsGeneratedThisMonth} of ${user.monthlyLimit} exams available this month.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {user.isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold border border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-950/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isRtl ? 'لوحة تحكم المالك' : 'Owner Console'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCreateNewExam}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{isRtl ? 'إنشاء امتحان جديد' : 'Create New Exam'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {copy.totalExams}
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalExams}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {copy.uploadedFiles}
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalFiles}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {copy.generatedQuestions}
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {stats.totalQuestionsGenerated}
          </div>
        </div>

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {copy.favoriteTemplates}
          </div>
          <div className="mt-2 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
            {stats.favoriteTemplatesCount}
          </div>
        </div>
      </div>

      {/* Recent Exams + Files Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              {copy.recentExams}
            </h2>
            <button
              type="button"
              onClick={onCreateNewExam}
              className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
            >
              {isRtl ? '+ جديد' : '+ New'}
            </button>
          </div>

          {recentExams.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                {copy.noExamsYet}
              </p>
              <button
                type="button"
                onClick={onCreateNewExam}
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-violet-600 rounded-lg cursor-pointer"
              >
                {copy.heroPrimaryBtn}
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {recentExams.map((exam) => (
                <div
                  key={exam.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-sm text-slate-900 dark:text-white truncate">
                      {exam.title}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 font-mono-num">
                      <span>{exam.subject}</span>
                      <span aria-hidden="true">·</span>
                      <span>{exam.gradeLevel}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {exam.questions?.length ?? 0} {isRtl ? 'سؤال' : 'Q'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {exam.totalMarks} {isRtl ? 'درجة' : 'pts'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenExamEditor(exam)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{copy.edit}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenExamPreview(exam)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-violet-600 rounded-md hover:bg-slate-800 dark:hover:bg-violet-500 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{copy.preview}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Recent Files */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {copy.recentFiles}
              </h2>
              <button
                type="button"
                onClick={onOpenFiles}
                className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                {isRtl ? 'إدارة الملفات' : 'View All'}
              </button>
            </div>

            {recentFiles.length === 0 ? (
              <div className="py-6 text-center space-y-2">
                <FolderOpen className="w-7 h-7 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {copy.noFilesYet}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {recentFiles.map((file) => (
                  <div
                    key={file.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {file.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {file.subject || (isRtl ? 'مادة عامة' : 'General')} ·{' '}
                        {file.curriculumUnits?.length ?? 0}{' '}
                        {isRtl ? 'وحدات' : 'units'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onGenerateFromFile(file)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-800 rounded-md hover:bg-violet-50 dark:hover:bg-violet-950/40 cursor-pointer shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إنشاء اختبار' : 'Create'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Favorite Templates */}
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {copy.favoriteTemplates}
              </h2>
              <button
                type="button"
                onClick={onOpenTemplates}
                className="text-xs font-medium text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
              >
                {isRtl ? 'كل القوالب' : 'Library'}
              </button>
            </div>
            {favoriteTemplates.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isRtl
                  ? 'يمكنك تفضيل القوالب الرسمية من مكتبة القوالب للوصول السريع.'
                  : 'Star templates in the Templates Library for quick access.'}
              </p>
            ) : (
              <div className="space-y-2">
                {favoriteTemplates.map((tid) => {
                  const meta = TEMPLATE_LABELS[tid as TemplateId];
                  if (!meta) return null;
                  return (
                    <div
                      key={tid}
                      className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                    >
                      <span className="flex items-center gap-2 text-slate-800 dark:text-slate-200">
                        <LayoutTemplate className="w-3.5 h-3.5 text-violet-600" />
                        <span>{isRtl ? meta.ar : meta.en}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
