import React, { useState } from 'react';
import { Edit3, Printer, Search, Star, Trash2, FileText } from 'lucide-react';
import { TEMPLATE_LABELS, t } from '../i18n/translations.ts';
import type { ExamLanguage, ExamRecord, TemplateId } from '../types/exam.ts';

interface SavedExamsPageProps {
  lang: ExamLanguage;
  exams: ExamRecord[];
  onOpenEditor: (exam: ExamRecord) => void;
  onOpenPreview: (exam: ExamRecord) => void;
  onToggleFavorite: (exam: ExamRecord) => void;
  onDeleteExam: (examId: number) => void;
  onCreateNew: () => void;
}

export const SavedExamsPage: React.FC<SavedExamsPageProps> = ({
  lang,
  exams,
  onOpenEditor,
  onOpenPreview,
  onToggleFavorite,
  onDeleteExam,
  onCreateNew,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'favorites'>('all');

  const filtered = exams.filter((ex) => {
    if (filterMode === 'favorites' && !ex.isFavorite) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      ex.title.toLowerCase().includes(q) ||
      ex.subject.toLowerCase().includes(q) ||
      ex.gradeLevel.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {copy.menuExams}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isRtl
              ? 'جميع الامتحانات التي قمت بإنشائها وحفظها في قاعدة البيانات.'
              : 'All generated and customized exams stored in your workspace.'}
          </p>
        </div>
        <button
          type="button"
          onClick={onCreateNew}
          className="px-4 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
        >
          {copy.newExamBtn}
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full ps-9 pe-4 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filterMode === 'all'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isRtl ? 'الكل' : 'All'} ({exams.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterMode('favorites')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              filterMode === 'favorites'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {isRtl ? 'المفضلة' : 'Favorites'}
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-12 text-center space-y-3">
          <FileText className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {copy.noExamsYet}
          </p>
        </div>
      ) : (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/50">
                <tr>
                  <th className="py-3 px-4 font-medium text-start">
                    {isRtl ? 'عنوان الامتحان' : 'Title'}
                  </th>
                  <th className="py-3 px-4 font-medium text-start">
                    {copy.subjectLabel}
                  </th>
                  <th className="py-3 px-4 font-medium text-start">
                    {copy.templateLabel}
                  </th>
                  <th className="py-3 px-4 font-medium text-end">
                    {isRtl ? 'الأسئلة' : 'Questions'}
                  </th>
                  <th className="py-3 px-4 font-medium text-end">
                    {copy.totalMarksLabel}
                  </th>
                  <th className="py-3 px-4 font-medium text-end">
                    {isRtl ? 'الإجراءات' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filtered.map((ex) => {
                  const tplName =
                    TEMPLATE_LABELS[ex.templateId as TemplateId]?.[
                      isRtl ? 'ar' : 'en'
                    ] || ex.templateId;
                  return (
                    <tr
                      key={ex.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">
                        {ex.title}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        {ex.subject} · {ex.gradeLevel}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        {tplName}
                      </td>
                      <td className="py-3.5 px-4 text-end font-mono-num">
                        {ex.questions?.length ?? 0}
                      </td>
                      <td className="py-3.5 px-4 text-end font-mono-num">
                        {ex.totalMarks}
                      </td>
                      <td className="py-3.5 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(ex)}
                            title={isRtl ? 'تفضيل' : 'Favorite'}
                            className={`p-1.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer ${
                              ex.isFavorite
                                ? 'text-amber-500'
                                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                            }`}
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenEditor(ex)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>{copy.edit}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPreview(ex)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-violet-600 rounded-md cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{copy.preview}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteExam(ex.id)}
                            title={copy.delete}
                            className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
