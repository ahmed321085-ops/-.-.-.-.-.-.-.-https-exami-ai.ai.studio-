import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  KeyRound,
  Layers,
  Loader2,
  Printer,
  Upload,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import {
  exportAnswerKeyToDocx,
  exportExamToDocx,
} from '../lib/exportDocx.ts';
import {
  QUESTION_TYPE_LABELS,
  TEMPLATE_LABELS,
  t,
} from '../i18n/translations.ts';
import type { ExamLanguage, ExamRecord, PrintSettings } from '../types/exam.ts';

interface ExamPreviewPageProps {
  lang: ExamLanguage;
  exam: ExamRecord;
  onBackToEditor: () => void;
  onExamUpdated: (exam: ExamRecord) => void;
}

export const ExamPreviewPage: React.FC<ExamPreviewPageProps> = ({
  lang,
  exam,
  onBackToEditor,
  onExamUpdated,
}) => {
  const copy = t(lang);
  const isUiRtl = lang === 'ar';
  const isExamRtl = exam.language === 'ar';

  const [viewMode, setViewMode] = useState<'exam' | 'answer_key'>('exam');
  const [variantKey, setVariantKey] = useState<'A' | 'B' | 'C'>('A');
  const [settings, setSettings] = useState<PrintSettings>({
    paperSize: 'A4',
    marginMm: exam.printSettings?.marginMm ?? 16,
    fontSizePt: exam.printSettings?.fontSizePt ?? 11,
    lineHeight: exam.printSettings?.lineHeight ?? 1.65,
    showStudentFields: exam.printSettings?.showStudentFields ?? true,
    showPageNumbers: exam.printSettings?.showPageNumbers ?? true,
    showWatermark:
      exam.printSettings?.showWatermark ??
      Boolean(exam.watermarkLogo || exam.schoolLogo),
    watermarkOpacity: exam.printSettings?.watermarkOpacity ?? 0.09,
  });
  const [watermarkLogo, setWatermarkLogo] = useState(
    exam.watermarkLogo || exam.schoolLogo || '',
  );
  const [generatingVariants, setGeneratingVariants] = useState(false);

  const handleWatermarkUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result || '');
      setWatermarkLogo(dataUrl);
      const nextSettings = { ...settings, showWatermark: true };
      setSettings(nextSettings);
      try {
        const res = await authFetch(`/api/exams/${exam.id}`, {
          method: 'PATCH',
          body: JSON.stringify({
            watermarkLogo: dataUrl,
            printSettings: nextSettings,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          onExamUpdated(data.exam);
        }
      } catch {
        // non-blocking
      }
    };
    reader.readAsDataURL(file);
  };

  const activeQuestions =
    exam.variants && exam.variants[variantKey]
      ? exam.variants[variantKey]
      : exam.questions;

  const optionLetters = isExamRtl
    ? ['أ', 'ب', 'ج', 'د', 'هـ']
    : ['A', 'B', 'C', 'D', 'E'];

  const updatePrintSetting = async (patch: Partial<PrintSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    try {
      const res = await authFetch(`/api/exams/${exam.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ printSettings: next }),
      });
      if (res.ok) {
        const data = await res.json();
        onExamUpdated(data.exam);
      }
    } catch {
      // Non-blocking preference save
    }
  };

  const handleCreateVariants = async () => {
    setGeneratingVariants(true);
    try {
      const res = await authFetch(`/api/exams/${exam.id}/variations`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok && data.exam) {
        onExamUpdated(data.exam);
      }
    } finally {
      setGeneratingVariants(false);
    }
  };

  const templateMeta = TEMPLATE_LABELS[exam.templateId];

  return (
    <div className="space-y-6">
      {/* Control Toolbar (Hidden on Print) */}
      <div className="no-print border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBackToEditor}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {isUiRtl ? (
                <ArrowRight className="w-3.5 h-3.5" />
              ) : (
                <ArrowLeft className="w-3.5 h-3.5" />
              )}
              <span>{copy.backToEditor}</span>
            </button>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('exam')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'exam'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{copy.viewExamPaper}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('answer_key')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'answer_key'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{copy.viewAnswerKey}</span>
              </button>
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => exportExamToDocx(exam, variantKey)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.exportWordExam}</span>
            </button>
            <button
              type="button"
              onClick={() => exportAnswerKeyToDocx(exam, variantKey)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{copy.exportWordKey}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{copy.printPdf}</span>
            </button>
          </div>
        </div>

        {/* Layout & Variant Controls */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-slate-500">{copy.paperMargins}:</span>
              <input
                type="range"
                min={8}
                max={26}
                value={settings.marginMm}
                onChange={(e) =>
                  updatePrintSetting({ marginMm: Number(e.target.value) })
                }
                className="w-20 accent-violet-600"
              />
              <span className="font-mono-num w-8">{settings.marginMm}mm</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">{copy.fontSize}:</span>
              <input
                type="range"
                min={9}
                max={14}
                step={0.5}
                value={settings.fontSizePt}
                onChange={(e) =>
                  updatePrintSetting({ fontSizePt: Number(e.target.value) })
                }
                className="w-20 accent-violet-600"
              />
              <span className="font-mono-num w-8">{settings.fontSizePt}pt</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-slate-500">{copy.lineSpacing}:</span>
              <input
                type="range"
                min={1.3}
                max={2.0}
                step={0.05}
                value={settings.lineHeight}
                onChange={(e) =>
                  updatePrintSetting({ lineHeight: Number(e.target.value) })
                }
                className="w-20 accent-violet-600"
              />
              <span className="font-mono-num w-8">{settings.lineHeight}</span>
            </div>

            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showStudentFields}
                onChange={(e) =>
                  updatePrintSetting({ showStudentFields: e.target.checked })
                }
                className="accent-violet-600"
              />
              <span>{copy.showStudentBox}</span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.showPageNumbers}
                onChange={(e) =>
                  updatePrintSetting({ showPageNumbers: e.target.checked })
                }
                className="accent-violet-600"
              />
              <span>{copy.showPageNums}</span>
            </label>

            <label className="inline-flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(settings.showWatermark)}
                onChange={(e) =>
                  updatePrintSetting({ showWatermark: e.target.checked })
                }
                className="accent-violet-600"
              />
              <span>{isUiRtl ? 'علامة مائية' : 'Watermark'}</span>
            </label>

            <label className="inline-flex items-center gap-1 px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-md cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
              <Upload className="w-3 h-3" />
              <span>{isUiRtl ? 'لوجو العلامة المائية' : 'Watermark Logo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleWatermarkUpload}
                className="hidden"
              />
            </label>

            {settings.showWatermark && watermarkLogo && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500">
                  {isUiRtl ? 'الشفافية:' : 'Opacity:'}
                </span>
                <input
                  type="range"
                  min={0.04}
                  max={0.25}
                  step={0.01}
                  value={settings.watermarkOpacity ?? 0.09}
                  onChange={(e) =>
                    updatePrintSetting({
                      watermarkOpacity: Number(e.target.value),
                    })
                  }
                  className="w-16 accent-violet-600"
                />
                <span className="font-mono-num">
                  {Math.round((settings.watermarkOpacity ?? 0.09) * 100)}%
                </span>
              </div>
            )}
          </div>

          {/* A/B/C Variant Switcher */}
          <div className="flex items-center gap-2">
            {exam.variants ? (
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {(['A', 'B', 'C'] as const).map((vk) => (
                  <button
                    key={vk}
                    type="button"
                    onClick={() => setVariantKey(vk)}
                    className={`px-2.5 py-1 rounded text-xs font-mono-num font-semibold cursor-pointer ${
                      variantKey === vk
                        ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-400 shadow-sm'
                        : 'text-slate-500'
                    }`}
                  >
                    {copy.variantLabel} {vk}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                disabled={generatingVariants}
                onClick={handleCreateVariants}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-400 rounded-lg cursor-pointer"
              >
                {generatingVariants ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Layers className="w-3.5 h-3.5" />
                )}
                <span>{copy.generateVariants}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* A4 Sheet Canvas */}
      <div className="print-only-container flex justify-center pb-12">
        <div
          dir={isExamRtl ? 'rtl' : 'ltr'}
          lang={isExamRtl ? 'ar' : 'en'}
          style={{
            padding: `${settings.marginMm}mm`,
            fontSize: `${settings.fontSizePt}pt`,
            lineHeight: settings.lineHeight,
          }}
          className="exam-print-sheet relative overflow-hidden w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 border border-slate-300 shadow-sm flex flex-col justify-between"
        >
          {settings.showWatermark && watermarkLogo && (
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-0"
            >
              <img
                src={watermarkLogo}
                alt=""
                style={{ opacity: settings.watermarkOpacity ?? 0.09 }}
                className="w-[340px] max-w-[65%] max-h-[340px] object-contain"
              />
            </div>
          )}

          <div className="relative z-10">
            {/* Template-aware Institutional Header */}
            <header
              className={`pb-4 mb-5 ${
                exam.templateId === 'midterm'
                  ? 'border-b-4 border-double border-slate-900'
                  : exam.templateId === 'final'
                    ? 'border-b-2 border-indigo-950 bg-slate-50 p-4 rounded'
                    : 'border-b-2 border-slate-900'
              }`}
            >
              <div className="flex items-center justify-between gap-4">
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold text-sm text-slate-900">
                    {exam.schoolName || (isExamRtl ? 'المدرسة الأكاديمية' : 'Academic Institution')}
                  </div>
                  <div className="text-slate-600">
                    {isExamRtl ? 'المعلم:' : 'Teacher:'} {exam.teacherName || '—'}
                  </div>
                  <div className="text-slate-500">
                    {templateMeta?.[isExamRtl ? 'ar' : 'en']}
                  </div>
                </div>

                <div className="text-center">
                  {exam.schoolLogo && (
                    <img
                      src={exam.schoolLogo}
                      alt="School Logo"
                      className="h-14 w-14 object-contain mx-auto mb-1"
                    />
                  )}
                  <h1 className="text-lg font-bold text-slate-950">
                    {viewMode === 'answer_key'
                      ? isExamRtl
                        ? `نموذج الإجابة — ${exam.title}`
                        : `Official Answer Key — ${exam.title}`
                      : exam.title}
                  </h1>
                  {exam.variants && (
                    <div className="text-xs font-mono-num font-bold text-violet-800">
                      {isExamRtl ? `نموذج (${variantKey})` : `Form (${variantKey})`}
                    </div>
                  )}
                </div>

                <div className="text-xs space-y-0.5 text-end font-mono-num">
                  <div>
                    {isExamRtl ? 'المادة:' : 'Subject:'} <strong>{exam.subject}</strong>
                  </div>
                  <div>
                    {isExamRtl ? 'الصف:' : 'Grade:'} <strong>{exam.gradeLevel}</strong>
                  </div>
                  <div>
                    {isExamRtl ? 'الزمن:' : 'Time:'} {exam.durationMinutes}{' '}
                    {isExamRtl ? 'دقيقة' : 'min'}
                  </div>
                  <div>
                    {isExamRtl ? 'الدرجة:' : 'Marks:'} <strong>{exam.totalMarks}</strong>
                  </div>
                </div>
              </div>

              {/* Student Fields Row */}
              {viewMode === 'exam' && settings.showStudentFields && (
                <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-12 gap-3 text-xs">
                  <div className="col-span-6">
                    {isExamRtl ? 'اسم الطالب:' : 'Student Name:'}{' '}
                    <span className="inline-block border-b border-dotted border-slate-400 w-40" />
                  </div>
                  <div className="col-span-3">
                    {isExamRtl ? 'الشعبة:' : 'Section:'}{' '}
                    <span className="inline-block border-b border-dotted border-slate-400 w-16" />
                  </div>
                  <div className="col-span-3 text-end font-mono-num">
                    {isExamRtl ? 'التاريخ:' : 'Date:'}{' '}
                    {new Date().toLocaleDateString(isExamRtl ? 'ar-EG' : 'en-US')}
                  </div>
                </div>
              )}
            </header>

            {/* Instructions */}
            {viewMode === 'exam' && exam.instructions && (
              <div className="mb-5 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700">
                <strong>{isExamRtl ? 'تعليمات الامتحان: ' : 'Instructions: '}</strong>
                {exam.instructions}
              </div>
            )}

            {/* Questions or Answer Key */}
            {viewMode === 'exam' ? (
              <div className="space-y-5">
                {activeQuestions.map((q, idx) => {
                  const typeLabel =
                    QUESTION_TYPE_LABELS[q.type]?.[isExamRtl ? 'ar' : 'en'] ||
                    q.type;
                  return (
                    <div key={q.id} className="exam-question-block space-y-2">
                      <div className="flex items-baseline justify-between gap-3">
                        <div className="font-semibold text-slate-950">
                          <span className="font-mono-num me-1.5">{idx + 1}.</span>
                          {q.prompt}
                        </div>
                        <span className="text-[11px] font-mono-num text-slate-500 whitespace-nowrap shrink-0">
                          [{typeLabel} · {q.marks} {isExamRtl ? 'د' : 'pts'}]
                        </span>
                      </div>

                      {q.imageUrl && (
                        <div className="py-1">
                          <img
                            src={q.imageUrl}
                            alt="Question illustration"
                            className="max-h-44 object-contain border border-slate-200 rounded p-1"
                          />
                        </div>
                      )}

                      {q.options && q.options.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 ps-5 text-[0.95em]">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx}>
                              <span className="font-semibold me-1.5">
                                {optionLetters[optIdx] || optIdx + 1})
                              </span>
                              <span>{opt}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {q.type === 'matching' &&
                        q.matchingPairs &&
                        q.matchingPairs.length > 0 && (
                          <table className="w-[92%] ms-5 mt-2 border-collapse text-xs">
                            <thead>
                              <tr className="bg-slate-100">
                                <th className="border border-slate-300 px-3 py-1.5 text-start">
                                  {isExamRtl ? 'العمود (أ)' : 'Column A'}
                                </th>
                                <th className="border border-slate-300 px-3 py-1.5 text-start">
                                  {isExamRtl ? 'العمود (ب)' : 'Column B'}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {q.matchingPairs.map((pair, pIdx) => {
                                const rev =
                                  q.matchingPairs![
                                    q.matchingPairs!.length - 1 - pIdx
                                  ];
                                return (
                                  <tr key={pIdx}>
                                    <td className="border border-slate-300 px-3 py-1.5">
                                      {pIdx + 1}. {pair.left}
                                    </td>
                                    <td className="border border-slate-300 px-3 py-1.5">
                                      {optionLetters[pIdx] || pIdx + 1}.{' '}
                                      {rev?.right || pair.right}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        )}

                      {(q.type === 'essay' || q.type === 'problem_solving') && (
                        <div className="ps-5 pt-2 space-y-4">
                          <div className="border-b border-dotted border-slate-300 h-4" />
                          <div className="border-b border-dotted border-slate-300 h-4" />
                          <div className="border-b border-dotted border-slate-300 h-4" />
                        </div>
                      )}

                      {q.type === 'short_answer' && (
                        <div className="ps-5 pt-2">
                          <div className="border-b border-dotted border-slate-300 h-4" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Separate Answer Key View */
              <div className="space-y-4">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800">
                      <th className="border border-slate-300 px-3 py-2 text-start w-12">
                        #
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-start">
                        {isExamRtl ? 'السؤال' : 'Question'}
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-start">
                        {isExamRtl ? 'الإجابة النموذجية' : 'Model Answer'}
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center w-20">
                        {isExamRtl ? 'الدرجة' : 'Marks'}
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-start w-28">
                        {isExamRtl ? 'المهارة' : 'Cognitive'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeQuestions.map((q, idx) => (
                      <tr key={q.id} className="align-top">
                        <td className="border border-slate-300 px-3 py-2 font-mono-num font-bold">
                          {idx + 1}
                        </td>
                        <td className="border border-slate-300 px-3 py-2">
                          <div className="font-medium text-slate-900">{q.prompt}</div>
                          {q.answerExplanation && (
                            <div className="mt-1 text-[11px] text-slate-500">
                              {q.answerExplanation}
                            </div>
                          )}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 font-semibold text-emerald-800">
                          {q.correctAnswer}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center font-mono-num font-bold">
                          {q.marks}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-[11px] text-slate-600">
                          {q.cognitiveSkill}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* A4 Footer with Page Numbering */}
          {settings.showPageNumbers && (
            <footer className="mt-8 pt-3 border-t border-slate-200 flex items-center justify-between text-[10px] text-slate-500 font-mono-num">
              <span>
                {exam.subject} · {exam.gradeLevel}
              </span>
              <span>
                {isExamRtl ? 'صفحة 1' : 'Page 1'} · {isExamRtl ? 'نهاية الأسئلة' : 'End of Paper'}
              </span>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
};
