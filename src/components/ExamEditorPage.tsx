import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Save,
  SearchCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import {
  QUESTION_TYPE_LABELS,
  TEMPLATE_LABELS,
  t,
} from '../i18n/translations.ts';
import { TEMPLATES_CATALOG } from '../lib/templates.ts';
import type {
  ExamLanguage,
  ExamQuestion,
  ExamRecord,
  QuestionType,
  TemplateId,
} from '../types/exam.ts';

interface ExamEditorPageProps {
  lang: ExamLanguage;
  exam: ExamRecord;
  onExamUpdated: (exam: ExamRecord) => void;
  onOpenPreview: (exam: ExamRecord) => void;
}

export const ExamEditorPage: React.FC<ExamEditorPageProps> = ({
  lang,
  exam,
  onExamUpdated,
  onOpenPreview,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';

  const [draft, setDraft] = useState<ExamRecord>(exam);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState('');
  const [aiBusyId, setAiBusyId] = useState<string | null>(null);
  const [checkingDupes, setCheckingDupes] = useState(false);
  const [dupeFindings, setDupeFindings] = useState<
    Array<{ questionIndexA: number; questionIndexB: number; reason: string }>
  >([]);
  const [dupeCheckedOnce, setDupeCheckedOnce] = useState(false);
  const [buildingVariants, setBuildingVariants] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const computedTotalMarks = draft.questions.reduce(
    (sum, q) => sum + (Number(q.marks) || 0),
    0,
  );

  const persistDraft = async (nextDraft: ExamRecord): Promise<ExamRecord | null> => {
    setSaving(true);
    setErrorMsg('');
    setSaveNotice('');
    try {
      const totalMarksToSave = nextDraft.questions.reduce(
        (sum, q) => sum + (Number(q.marks) || 0),
        0,
      );
      const res = await authFetch(`/api/exams/${nextDraft.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: nextDraft.title,
          subject: nextDraft.subject,
          gradeLevel: nextDraft.gradeLevel,
          unitOrLesson: nextDraft.unitOrLesson,
          language: nextDraft.language,
          durationMinutes: nextDraft.durationMinutes,
          totalMarks: totalMarksToSave,
          templateId: nextDraft.templateId,
          schoolName: nextDraft.schoolName,
          teacherName: nextDraft.teacherName,
          instructions: nextDraft.instructions,
          questions: nextDraft.questions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save exam');
      setDraft(data.exam);
      onExamUpdated(data.exam);
      setSaveNotice(copy.savedSuccess);
      return data.exam as ExamRecord;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Save failed');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const updateQuestion = (index: number, patch: Partial<ExamQuestion>) => {
    setDraft((prev) => {
      const next = [...prev.questions];
      next[index] = { ...next[index], ...patch };
      return { ...prev, questions: next };
    });
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.questions.length) return;
    setDraft((prev) => {
      const next = [...prev.questions];
      [next[index], next[target]] = [next[target], next[index]];
      return { ...prev, questions: next };
    });
  };

  const deleteQuestion = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  };

  const addManualQuestion = () => {
    const qLang = draft.language === 'en' ? 'en' : 'ar';
    const newQ: ExamQuestion = {
      id: `q_${Date.now()}`,
      type: 'mcq',
      prompt:
        qLang === 'ar'
          ? 'اكتب نص السؤال الجديد هنا...'
          : 'Enter your new question prompt here...',
      options:
        qLang === 'ar'
          ? ['الاختيار الأول', 'الاختيار الثاني', 'الاختيار الثالث', 'الاختيار الرابع']
          : ['Option A', 'Option B', 'Option C', 'Option D'],
      correctAnswer: qLang === 'ar' ? 'الاختيار الأول' : 'Option A',
      answerExplanation: '',
      marks: 2,
      difficulty: 'medium',
      cognitiveSkill: qLang === 'ar' ? 'الفهم' : 'Understand',
    };
    setDraft((prev) => ({
      ...prev,
      questions: [...prev.questions, newQ],
    }));
  };

  const handleQuestionImage = (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateQuestion(index, { imageUrl: String(reader.result || '') });
    };
    reader.readAsDataURL(file);
  };

  const handleAiQuestionAction = async (
    index: number,
    mode: 'regenerate' | 'rephrase',
  ) => {
    const q = draft.questions[index];
    setAiBusyId(`${q.id}_${mode}`);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/ai/question-action', {
        method: 'POST',
        body: JSON.stringify({
          mode,
          question: q,
          examId: draft.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'AI request failed');
      updateQuestion(index, data.question);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI action failed');
    } finally {
      setAiBusyId(null);
    }
  };

  const handleCheckDuplicates = async () => {
    setCheckingDupes(true);
    setErrorMsg('');
    try {
      const res = await authFetch('/api/ai/check-duplicates', {
        method: 'POST',
        body: JSON.stringify({
          questions: draft.questions,
          language: draft.language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Duplicate check failed');
      setDupeFindings(data.findings || []);
      setDupeCheckedOnce(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Duplicate scan failed');
    } finally {
      setCheckingDupes(false);
    }
  };

  const handleGenerateVariants = async () => {
    setBuildingVariants(true);
    setErrorMsg('');
    try {
      const saved = await persistDraft(draft);
      const targetId = saved?.id ?? draft.id;
      const res = await authFetch(`/api/exams/${targetId}/variations`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to build variations');
      setDraft(data.exam);
      onExamUpdated(data.exam);
      setSaveNotice(
        isRtl
          ? 'تم توليد نماذج A وB وC وحفظها بنجاح'
          : 'Generated and saved Forms A, B, and C',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed');
    } finally {
      setBuildingVariants(false);
    }
  };

  const handlePreviewClick = async () => {
    const saved = await persistDraft(draft);
    onOpenPreview(saved || draft);
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Sticky Editor Action Toolbar */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {draft.title}
          </h1>
          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono-num">
            {draft.questions.length} {isRtl ? 'سؤال' : 'questions'} ·{' '}
            {computedTotalMarks} {isRtl ? 'درجة' : 'pts'} · {draft.durationMinutes}{' '}
            {isRtl ? 'دقيقة' : 'min'}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={checkingDupes}
            onClick={handleCheckDuplicates}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {checkingDupes ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <SearchCheck className="w-3.5 h-3.5" />
            )}
            <span>{copy.checkDuplicates}</span>
          </button>

          <button
            type="button"
            disabled={buildingVariants}
            onClick={handleGenerateVariants}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {buildingVariants ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Layers className="w-3.5 h-3.5" />
            )}
            <span>{copy.generateVariants}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => persistDraft(draft)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            <span>{copy.saveChanges}</span>
          </button>

          <button
            type="button"
            onClick={handlePreviewClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{copy.openPreview}</span>
          </button>
        </div>
      </div>

      {saveNotice && (
        <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
          <Check className="w-4 h-4" />
          <span>{saveNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {dupeCheckedOnce && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 text-sm">
          {dupeFindings.length === 0 ? (
            <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
              <Check className="w-4 h-4" />
              <span>
                {isRtl
                  ? 'لم يتم العثور على أي أسئلة مكررة أو متشابهة.'
                  : 'No duplicate or overlapping questions detected.'}
              </span>
            </div>
          ) : (
            <div className="space-y-2 text-amber-700 dark:text-amber-300">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4" />
                <span>
                  {isRtl
                    ? 'تم اكتشاف تشابه بين بعض الأسئلة:'
                    : 'Potential overlapping questions detected:'}
                </span>
              </div>
              <ul className="list-disc ps-5 text-xs space-y-1">
                {dupeFindings.map((f, i) => (
                  <li key={i}>
                    Q{f.questionIndexA} & Q{f.questionIndexB}: {f.reason}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Header & Instructions Metadata Editor */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              {copy.examTitleLabel}
            </label>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              {isRtl ? 'اسم المدرسة' : 'School Name'}
            </label>
            <input
              type="text"
              value={draft.schoolName}
              onChange={(e) => setDraft({ ...draft, schoolName: e.target.value })}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              {copy.templateLabel}
            </label>
            <select
              value={draft.templateId}
              onChange={(e) =>
                setDraft({ ...draft, templateId: e.target.value as TemplateId })
              }
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            >
              {TEMPLATES_CATALOG.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {TEMPLATE_LABELS[tpl.id][isRtl ? 'ar' : 'en']}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">
              {copy.durationLabel}
            </label>
            <input
              type="number"
              min={5}
              value={draft.durationMinutes}
              onChange={(e) =>
                setDraft({ ...draft, durationMinutes: Number(e.target.value) })
              }
              className="w-full font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs text-slate-500 mb-1">
            {copy.examInstructions}
          </label>
          <textarea
            rows={2}
            value={draft.instructions}
            onChange={(e) => setDraft({ ...draft, instructions: e.target.value })}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Questions List */}
      <div className="space-y-4">
        {draft.questions.map((q, idx) => {
          const isBusy =
            aiBusyId === `${q.id}_regenerate` || aiBusyId === `${q.id}_rephrase`;
          return (
            <div
              key={q.id}
              className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4"
            >
              {/* Question Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono-num font-bold text-slate-900 dark:text-white">
                    #{idx + 1}
                  </span>
                  <span aria-hidden="true">·</span>
                  <select
                    value={q.type}
                    onChange={(e) =>
                      updateQuestion(idx, {
                        type: e.target.value as QuestionType,
                      })
                    }
                    className="rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs"
                  >
                    {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map(
                      (qt) => (
                        <option key={qt} value={qt}>
                          {QUESTION_TYPE_LABELS[qt][isRtl ? 'ar' : 'en']}
                        </option>
                      ),
                    )}
                  </select>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {q.cognitiveSkill} ({q.difficulty})
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAiQuestionAction(idx, 'rephrase')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {aiBusyId === `${q.id}_rephrase` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3 h-3" />
                    )}
                    <span>{copy.rephraseAI}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleAiQuestionAction(idx, 'regenerate')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-violet-700 dark:text-violet-400 border border-violet-200 dark:border-violet-800 rounded-md hover:bg-violet-50 dark:hover:bg-violet-950/30 cursor-pointer"
                  >
                    {aiBusyId === `${q.id}_regenerate` ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>{copy.regenerateAI}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, -1)}
                    disabled={idx === 0}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveQuestion(idx, 1)}
                    disabled={idx === draft.questions.length - 1}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteQuestion(idx)}
                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Prompt + Marks */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-10">
                  <textarea
                    rows={2}
                    value={q.prompt}
                    onChange={(e) => updateQuestion(idx, { prompt: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-slate-500 mb-1">
                    {copy.marksLabel}
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={q.marks}
                    onChange={(e) =>
                      updateQuestion(idx, { marks: Number(e.target.value) })
                    }
                    className="w-full font-mono-num rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Question Image Attachment */}
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>{copy.attachImage}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleQuestionImage(idx, e)}
                    className="hidden"
                  />
                </label>
                {q.imageUrl && (
                  <div className="flex items-center gap-2">
                    <img
                      src={q.imageUrl}
                      alt="Question diagram"
                      className="h-14 rounded border border-slate-200 dark:border-slate-700 object-contain bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => updateQuestion(idx, { imageUrl: undefined })}
                      className="text-xs text-red-600 hover:underline cursor-pointer"
                    >
                      {isRtl ? 'حذف الصورة' : 'Remove image'}
                    </button>
                  </div>
                )}
              </div>

              {/* Options Editor (MCQ / Choose / True-False) */}
              {(q.type === 'mcq' ||
                q.type === 'choose_correct' ||
                q.type === 'true_false') && (
                <div className="space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {(q.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = [...(q.options || [])];
                            nextOpts[optIdx] = e.target.value;
                            updateQuestion(idx, { options: nextOpts });
                          }}
                          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                        />
                        {q.type !== 'true_false' && (
                          <button
                            type="button"
                            onClick={() =>
                              updateQuestion(idx, {
                                options: (q.options || []).filter(
                                  (_, i) => i !== optIdx,
                                ),
                              })
                            }
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                  {q.type !== 'true_false' && (
                    <button
                      type="button"
                      onClick={() =>
                        updateQuestion(idx, {
                          options: [
                            ...(q.options || []),
                            isRtl ? 'خيار جديد' : 'New option',
                          ],
                        })
                      }
                      className="text-xs text-violet-700 dark:text-violet-400 hover:underline cursor-pointer"
                    >
                      + {isRtl ? 'إضافة اختيار' : 'Add option'}
                    </button>
                  )}
                </div>
              )}

              {/* Model Answer & Explanation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div>
                  <label className="block text-[11px] font-medium text-emerald-700 dark:text-emerald-400 mb-1">
                    {copy.modelAnswer}
                  </label>
                  <input
                    type="text"
                    value={q.correctAnswer}
                    onChange={(e) =>
                      updateQuestion(idx, { correctAnswer: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    {copy.gradingNote}
                  </label>
                  <input
                    type="text"
                    value={q.answerExplanation}
                    onChange={(e) =>
                      updateQuestion(idx, { answerExplanation: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addManualQuestion}
        className="w-full py-3 border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-violet-500 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>{copy.addQuestion}</span>
      </button>
    </div>
  );
};
