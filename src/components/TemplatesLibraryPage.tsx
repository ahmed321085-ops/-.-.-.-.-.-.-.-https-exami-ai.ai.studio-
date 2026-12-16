import React from 'react';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { TEMPLATE_LABELS, t } from '../i18n/translations.ts';
import { TEMPLATES_CATALOG } from '../lib/templates.ts';
import type { ExamLanguage, TemplateId } from '../types/exam.ts';

interface TemplatesLibraryPageProps {
  lang: ExamLanguage;
  favoriteTemplates: string[];
  onToggleFavorite: (templateId: TemplateId) => void;
  onUseTemplate: (templateId: TemplateId) => void;
}

export const TemplatesLibraryPage: React.FC<TemplatesLibraryPageProps> = ({
  lang,
  favoriteTemplates,
  onToggleFavorite,
  onUseTemplate,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {copy.menuTemplates}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {isRtl
            ? 'اختر قالب الطباعة الملائم لنوع الاختبار، أو احفظه في مفضلتك.'
            : 'Choose an A4 academic template for your exam format or bookmark favorites.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {TEMPLATES_CATALOG.map((tpl) => {
          const meta = TEMPLATE_LABELS[tpl.id];
          const isFav = favoriteTemplates.includes(tpl.id);
          return (
            <div
              key={tpl.id}
              className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 flex flex-col justify-between space-y-5"
            >
              <div>
                {/* Mini Structural Wireframe Preview */}
                <div className="h-32 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 mb-4 flex flex-col justify-between">
                  <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
                    <div className="h-2.5 w-20 bg-slate-800 dark:bg-slate-200 rounded-sm" />
                    <div className="h-2 w-10 bg-violet-600 rounded-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full bg-slate-200 dark:bg-slate-800 rounded-sm" />
                    <div className="h-2 w-4/5 bg-slate-200 dark:bg-slate-800 rounded-sm" />
                    <div className="h-2 w-3/5 bg-slate-200 dark:bg-slate-800 rounded-sm" />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono-num text-slate-400">
                    <span>A4</span>
                    <span>{tpl.recommendedMarks} pts</span>
                  </div>
                </div>

                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    {isRtl ? meta.ar : meta.en}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(tpl.id)}
                    aria-label="Favorite template"
                    className={`p-1 rounded-md cursor-pointer ${
                      isFav ? 'text-amber-500' : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <Star className="w-4 h-4" />
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {isRtl ? meta.descAr : meta.descEn}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onUseTemplate(tpl.id)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors cursor-pointer"
              >
                <span>{isRtl ? 'استخدام القالب' : 'Use Template'}</span>
                <ArrowIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
