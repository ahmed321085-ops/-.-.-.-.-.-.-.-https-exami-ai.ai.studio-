import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  Globe,
  Moon,
  Printer,
  ShieldCheck,
  Sliders,
  Sun,
} from 'lucide-react';
import { TEMPLATE_LABELS, t } from '../i18n/translations.ts';
import { TEMPLATES_CATALOG } from '../lib/templates.ts';
import type { ExamLanguage } from '../types/exam.ts';

interface LandingPageProps {
  lang: ExamLanguage;
  theme: 'light' | 'dark';
  isAuthenticated: boolean;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onNavigateAuth: () => void;
  onNavigateWorkspace: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  lang,
  theme,
  isAuthenticated,
  onToggleLang,
  onToggleTheme,
  onNavigateAuth,
  onNavigateWorkspace,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const ArrowIcon = isRtl ? ArrowLeft : ArrowRight;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070d1a] dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0b1324]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            {copy.brand}
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#capabilities"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navFeatures}
            </a>
            <a
              href="#workflow"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navWorkflow}
            </a>
            <a
              href="#templates"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navTemplates}
            </a>
            <a
              href="#pricing"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              {copy.navPricing}
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={isAuthenticated ? onNavigateWorkspace : onNavigateAuth}
              className="px-4 py-2 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAuthenticated ? copy.ctaDashboard : copy.ctaStart}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main id="top">
        <section className="mx-auto max-w-7xl px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{isRtl ? 'منصة المعلمين الذكية' : 'Educator Assessment Platform'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isRtl ? 'عربي RTL وإنجليزي LTR' : 'Arabic RTL & English LTR'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isRtl ? 'تصدير PDF و Word' : 'A4 PDF & Word Export'}</span>
                </div>

                <h1
                  className="font-bold tracking-tight text-slate-950 dark:text-white leading-[1.15]"
                  style={{
                    fontSize: 'clamp(2.25rem, 4vw, 3.5rem)',
                    textWrap: 'balance',
                  }}
                >
                  {copy.heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {copy.heroSubtitle}
                </p>
              </div>

              <div className="space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={isAuthenticated ? onNavigateWorkspace : onNavigateAuth}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 dark:bg-violet-600 dark:hover:bg-violet-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{copy.heroPrimaryBtn}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                  <a
                    href="#templates"
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {copy.heroSecondaryBtn}
                  </a>
                </div>

                {/* Inline Workspace Mode Preferences (outside top bar) */}
                <div className="flex items-center gap-4 pt-2 text-xs text-slate-500 dark:text-slate-400">
                  <button
                    type="button"
                    onClick={onToggleLang}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'English Interface' : 'الواجهة العربية'}</span>
                  </button>
                  <span aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'الوضع النهاري' : 'Light Mode'}</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5" />
                        <span>{isRtl ? 'الوضع الداكن' : 'Dark Mode'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] lg:min-h-[420px] overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900">
                <img
                  src="/src/assets/images/hero_examify_workspace_1797360351881.jpg"
                  alt={isRtl ? 'مساحة عمل المعلم لإنشاء الامتحانات' : 'Educator desk with printed A4 exam papers'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                <div className="absolute bottom-5 inset-x-5 flex flex-wrap items-center justify-between gap-4 text-white">
                  <p className="text-sm font-medium max-w-md">
                    {isRtl
                      ? 'تحليل مباشر للمنهج المرفوع مع الالتزام الحرفي بنصوص الكتاب وتوليد 3 نماذج A/B/C.'
                      : 'Curriculum-grounded AI parsing with A/B/C exam variants and instant answer keys.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column quantitative capability strip below hero */}
          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 rtl:lg:divide-x-reverse">
            <div className="p-6">
              <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                8
              </div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isRtl ? 'أنواع أسئلة مدعومة بالكامل' : 'Supported question formats'}
              </div>
            </div>
            <div className="p-6">
              <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                A / B / C
              </div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isRtl ? 'نماذج متكافئة لمنع الغش' : 'Shuffled equivalent exam forms'}
              </div>
            </div>
            <div className="p-6">
              <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                6
              </div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isRtl ? 'قوالب A4 مدرسية ووزارية' : 'Official A4 print templates'}
              </div>
            </div>
            <div className="p-6">
              <div className="font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                PDF + DOCX
              </div>
              <div className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {isRtl ? 'تصدير مباشر مع نموذج إجابة' : 'Direct export with answer key'}
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section
          id="workflow"
          className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1324] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="max-w-2xl mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {copy.proofTitle}
              </h2>
              <p className="mt-3 text-slate-600 dark:text-slate-300">
                {isRtl
                  ? 'مسار عمل واضح ينقل المعلم من ملف المنهج إلى أوراق امتحان مطبوعة في ثلاث خطوات.'
                  : 'A streamlined pipeline taking educators from raw textbook chapters to print-ready A4 papers.'}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-7 bg-slate-50/70 dark:bg-slate-900/60">
                <BookOpen className="w-5 h-5 text-violet-700 dark:text-violet-400 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {copy.step1Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {copy.step1Desc}
                </p>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-7 bg-slate-50/70 dark:bg-slate-900/60">
                <Sliders className="w-5 h-5 text-violet-700 dark:text-violet-400 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {copy.step2Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {copy.step2Desc}
                </p>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl p-7 bg-slate-50/70 dark:bg-slate-900/60">
                <Printer className="w-5 h-5 text-violet-700 dark:text-violet-400 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                  {copy.step3Title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {copy.step3Desc}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Bento */}
        <section id="capabilities" className="mx-auto max-w-7xl px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-8 flex flex-col justify-between">
              <div>
                <div className="text-xs font-medium text-violet-700 dark:text-violet-400 mb-2">
                  {isRtl ? 'ذكاء تربوي متخصص' : 'Pedagogical Intelligence'}
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {isRtl
                    ? 'قارئ المناهج الذكي وتصنيف بلوم للمهارات'
                    : 'Smart Curriculum Reader & Cognitive Skill Analysis'}
                </h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isRtl
                    ? 'بدلًا من الأسئلة العشوائية، يحلل Examify AI فصول الكتاب المرفوع ويسمح لك باختيار وحدات محددة، مع تصنيف كل سؤال حسب مستوى الصعوبة والمهارة (تذكر، فهم، تطبيق، تحليل) وكشف التكرار تلقائيًا.'
                    : 'Instead of generic trivia, Examify AI indexes your uploaded chapters into selectable curriculum units, tags every question by difficulty and Bloom cognitive level, and scans for duplicate items.'}
                </p>
              </div>

              <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-slate-200 dark:border-slate-800 text-sm">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span className="text-slate-700 dark:text-slate-200">
                    {isRtl
                      ? 'التزام تام بمحتوى المنهج المرفوع'
                      : 'Strict adherence to teacher-provided content'}
                  </span>
                </div>
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5" />
                  <span className="text-slate-700 dark:text-slate-200">
                    {isRtl
                      ? 'توزيع دقيق للدرجات على كل سؤال'
                      : 'Automatic mark allocation matching total score'}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl overflow-hidden flex flex-col">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
                <img
                  src="/src/assets/images/template_official_preview_1797360353830.jpg"
                  alt={isRtl ? 'نموذج ورقة امتحان رسمية ومفتاح إجابة' : 'Printed formal exam paper and answer key'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="p-6">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {isRtl ? 'ورقة إجابة نموذجية منفصلة' : 'Standalone Official Answer Key'}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  {isRtl
                    ? 'احصل على نموذج إجابة جاهز للتصحيح يضم الحلول النموذجية وتوزيع الدرجات لكل نسخة (A/B/C).'
                    : 'Export a separate grading key with exact solutions, explanations, and per-question marks.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Templates Preview */}
        <section
          id="templates"
          className="border-y border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1324] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                  {isRtl ? 'قوالب طباعة A4 احترافية' : 'Six Academic Print Templates'}
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  {isRtl
                    ? 'تنسيقات مخصصة للامتحانات الرسمية والاختبارات القصيرة وأوراق العمل مع شعار المدرسة.'
                    : 'Dedicated layouts for official institutional exams, quizzes, and classroom worksheets.'}
                </p>
              </div>
              <button
                type="button"
                onClick={isAuthenticated ? onNavigateWorkspace : onNavigateAuth}
                className="px-4 py-2 text-sm font-semibold text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-800 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-950/40 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isRtl ? 'جرّب القوالب الآن' : 'Open Template Library'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {TEMPLATES_CATALOG.map((tpl) => {
                const meta = TEMPLATE_LABELS[tpl.id];
                return (
                  <div
                    key={tpl.id}
                    className="border border-slate-200 dark:border-slate-800 rounded-xl p-6 bg-slate-50/60 dark:bg-slate-900/60"
                  >
                    <div className="text-xs font-mono-num text-slate-500 dark:text-slate-400 mb-2">
                      A4 · {tpl.recommendedDuration} {isRtl ? 'د' : 'min'} · {tpl.recommendedMarks}{' '}
                      {isRtl ? 'درجة' : 'pts'}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {isRtl ? meta.ar : meta.en}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {isRtl ? meta.descAr : meta.descEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section id="pricing" className="mx-auto max-w-7xl px-6 py-16 lg:py-24">
          <div className="max-w-2xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {isRtl ? 'خطط تناسب المعلم الفردي والمدارس' : 'Plans for Individual Teachers & Schools'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {isRtl
                ? 'ابدأ مجانًا وقم بالترقية عند حاجتك لنماذج متعددة ومكتبة مناهج موسعة.'
                : 'Start on the Free plan and upgrade when your classes require higher monthly volume.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                name: isRtl ? 'الباقة المجانية (Free)' : 'Free — Starter',
                audience: isRtl ? 'للمعلمين في البداية' : 'For trying Examify AI',
                price: isRtl ? '0 ج.م / شهريًا' : '0 EGP / month',
                limits: isRtl ? '5 امتحانات شهريًا' : '5 AI exams / month',
                features: isRtl
                  ? [
                      'رفع ملفات PDF وWord والصور',
                      'جميع أنواع الأسئلة الثمانية',
                      'معاينة وطباعة A4 مع نموذج الإجابة',
                    ]
                  : [
                      'PDF, Word & image curriculum upload',
                      'All 8 question formats',
                      'A4 PDF print & separate answer key',
                    ],
                featured: false,
              },
              {
                name: isRtl ? 'باقة المعلم المحترف (Pro)' : 'Pro — Educator',
                audience: isRtl ? 'للمعلمين النشطين يوميًا' : 'For active teachers',
                price: isRtl ? '200 ج.م / شهريًا' : '200 EGP / month',
                limits: isRtl ? '150 امتحانًا شهريًا' : '150 AI exams / month',
                features: isRtl
                  ? [
                      'توليد 3 نماذج A / B / C تلقائيًا',
                      'قارئ المنهج الذكي وفحص التكرار',
                      'تصدير Word (.docx) مع العلامة المائية',
                    ]
                  : [
                      'Automatic A / B / C exam variations',
                      'Smart Curriculum Reader & duplicate scan',
                      'Full RTL/LTR Word (.docx) export with watermark',
                    ],
                featured: true,
              },
              {
                name: isRtl ? 'باقة المدارس (School)' : 'School — Department',
                audience: isRtl ? 'للمدارس والمؤسسات التعليمية' : 'For schools & academies',
                price: isRtl ? '600 ج.م / شهريًا' : '600 EGP / month',
                limits: isRtl ? '1,000 امتحان شهريًا' : '1,000 AI exams / month',
                features: isRtl
                  ? [
                      'توحيد ترويسة وشعار المدرسة',
                      'مكتبة ملفات وقوالب مؤسسية مشتركة',
                      'دفع سهل ومباشر عبر فودافون كاش',
                    ]
                  : [
                      'Unified institutional header & branding',
                      'High-volume curriculum file library',
                      'Priority bilingual curriculum support',
                    ],
                featured: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={`rounded-xl p-7 border flex flex-col justify-between ${
                  tier.featured
                    ? 'border-violet-600 bg-white dark:bg-slate-900'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60'
                }`}
              >
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {tier.audience}
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {tier.name}
                  </h3>
                  <div className="mt-4 font-mono-num text-2xl font-bold text-slate-900 dark:text-white">
                    {tier.price}
                  </div>
                  <div className="mt-1 text-xs font-mono-num text-violet-700 dark:text-violet-400">
                    {tier.limits}
                  </div>

                  <ul className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={isAuthenticated ? onNavigateWorkspace : onNavigateAuth}
                  className={`mt-8 w-full py-2.5 px-4 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
                    tier.featured
                      ? 'bg-violet-700 hover:bg-violet-800 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white'
                  }`}
                >
                  {isAuthenticated ? copy.ctaDashboard : copy.ctaStart}
                </button>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1324] py-8">
        <div className="mx-auto max-w-7xl px-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            © {new Date().getFullYear()} Examify AI ·{' '}
            {isRtl ? 'منصة ذكية لإنشاء الامتحانات التعليمية' : 'Intelligent Academic Exam Platform'}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleLang}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {lang === 'ar' ? 'English' : 'العربية'}
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="hover:text-slate-900 dark:hover:text-white cursor-pointer"
            >
              {theme === 'dark'
                ? isRtl
                  ? 'الوضع النهاري'
                  : 'Light'
                : isRtl
                  ? 'الوضع الداكن'
                  : 'Dark'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
