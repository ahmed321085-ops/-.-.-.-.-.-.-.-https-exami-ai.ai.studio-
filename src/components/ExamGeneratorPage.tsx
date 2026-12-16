import React, { useEffect, useState } from 'react';
import {
  CheckSquare,
  FileUp,
  FolderOpen,
  Loader2,
  Sparkles,
  Square,
  Type,
  AlertCircle,
} from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import {
  QUESTION_TYPE_LABELS,
  TEMPLATE_LABELS,
  t,
} from '../i18n/translations.ts';
import { TEMPLATES_CATALOG } from '../lib/templates.ts';
import type {
  DifficultyLevel,
  ExamLanguage,
  ExamRecord,
  QuestionType,
  StoredFile,
  TemplateId,
  UserProfile,
} from '../types/exam.ts';

interface ExamGeneratorPageProps {
  lang: ExamLanguage;
  user: UserProfile;
  files: StoredFile[];
  preselectedFile?: StoredFile | null;
  preselectedTemplate?: TemplateId | null;
  onFileUploaded: (file: StoredFile) => void;
  onExamCreated: (exam: ExamRecord, updatedUser: UserProfile) => void;
  onUpgradeClick: () => void;
}

const ALL_QUESTION_TYPES: QuestionType[] = [
  'mcq',
  'true_false',
  'complete',
  'choose_correct',
  'essay',
  'short_answer',
  'matching',
  'problem_solving',
];

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const idx = result.indexOf(',');
      resolve(idx >= 0 ? result.slice(idx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export const ExamGeneratorPage: React.FC<ExamGeneratorPageProps> = ({
  lang,
  user,
  files,
  preselectedFile,
  preselectedTemplate,
  onFileUploaded,
  onExamCreated,
  onUpgradeClick,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';

  const [sourceMode, setSourceMode] = useState<'upload' | 'library' | 'manual'>(
    preselectedFile ? 'library' : 'upload',
  );
  const [selectedFileId, setSelectedFileId] = useState<number | null>(
    preselectedFile?.id ?? null,
  );
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [manualContent, setManualContent] = useState('');

  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState('');

  // Exam Settings
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(
    preselectedFile?.subject || user.defaultSubject || '',
  );
  const [gradeLevel, setGradeLevel] = useState(
    preselectedFile?.gradeLevel || user.defaultGrade || '',
  );
  const [unitOrLesson, setUnitOrLesson] = useState('');
  const [questionCount, setQuestionCount] = useState(10);
  const [totalMarks, setTotalMarks] = useState(20);
  const [durationMinutes, setDurationMinutes] = useState(45);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('mixed');
  const [examLang, setExamLang] = useState<ExamLanguage>(lang);
  const [templateId, setTemplateId] = useState<TemplateId>(
    preselectedTemplate || 'official',
  );
  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    'mcq',
    'true_false',
    'short_answer',
  ]);
  const [generateVariations, setGenerateVariations] = useState(true);

  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState('');
  const [quotaReached, setQuotaReached] = useState(false);

  useEffect(() => {
    if (preselectedFile) {
      setSourceMode('library');
      setSelectedFileId(preselectedFile.id);
      if (preselectedFile.subject) setSubject(preselectedFile.subject);
      if (preselectedFile.gradeLevel) setGradeLevel(preselectedFile.gradeLevel);
    }
  }, [preselectedFile]);

  useEffect(() => {
    if (preselectedTemplate) {
      setTemplateId(preselectedTemplate);
    }
  }, [preselectedTemplate]);

  const activeFile = files.find((f) => f.id === selectedFileId) ?? null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setUploadError('');

    try {
      const base64Data = await readFileAsBase64(file);
      const res = await authFetch('/api/files/upload', {
        method: 'POST',
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          base64Data,
          subject,
          gradeLevel,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }
      const saved: StoredFile = data.file;
      onFileUploaded(saved);
      setSelectedFileId(saved.id);
      setSourceMode('library');
      if (!subject && saved.subject) setSubject(saved.subject);
      if (!gradeLevel && saved.gradeLevel) setGradeLevel(saved.gradeLevel);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  };

  const toggleQuestionType = (qt: QuestionType) => {
    setSelectedTypes((prev) => {
      if (prev.includes(qt)) {
        return prev.length > 1 ? prev.filter((item) => item !== qt) : prev;
      }
      return [...prev, qt];
    });
  };

  const toggleUnit = (unitTitle: string) => {
    setSelectedUnits((prev) =>
      prev.includes(unitTitle)
        ? prev.filter((u) => u !== unitTitle)
        : [...prev, unitTitle],
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenError('');
    setQuotaReached(false);

    if (!subject.trim() || !gradeLevel.trim()) {
      setGenError(
        isRtl
          ? 'يرجى إدخال المادة الدراسية والصف الدراسي.'
          : 'Please specify both Subject and Grade Level.',
      );
      return;
    }

    setGenerating(true);
    try {
      const res = await authFetch('/api/exams/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim() || undefined,
          subject: subject.trim(),
          gradeLevel: gradeLevel.trim(),
          unitOrLesson: unitOrLesson.trim(),
          questionCount,
          totalMarks,
          durationMinutes,
          difficulty,
          language: examLang,
          questionTypes: selectedTypes,
          templateId,
          sourceFileId: selectedFileId,
          selectedUnitTitles: selectedUnits,
          manualContent: manualContent.trim(),
          generateVariations,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'QUOTA_EXCEEDED') {
          setQuotaReached(true);
        }
        throw new Error(data.error || 'Failed to generate exam');
      }
      onExamCreated(data.exam, data.user);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <form onSubmit={handleGenerate} className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {copy.genTitle}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          {copy.genSubtitle}
        </p>
      </div>

      {/* Section 1: Content Source */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            {copy.sourceSection}
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            {[
              { id: 'upload' as const, label: copy.uploadFileTab, icon: FileUp },
              { id: 'library' as const, label: copy.libraryFileTab, icon: FolderOpen },
              { id: 'manual' as const, label: copy.manualTextTab, icon: Type },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    sourceMode === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {sourceMode === 'upload' && (
          <div className="space-y-4">
            <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-violet-500 rounded-xl p-8 text-center cursor-pointer transition-colors">
              <input
                type="file"
                accept=".pdf,.docx,.txt,.md,image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={uploadingFile}
              />
              {uploadingFile ? (
                <div className="flex flex-col items-center gap-2 text-violet-700 dark:text-violet-400">
                  <Loader2 className="w-7 h-7 animate-spin" />
                  <span className="text-sm font-medium">{copy.analyzingFile}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <FileUp className="w-8 h-8 text-slate-400 mx-auto" />
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {isRtl
                      ? 'اضغط لرفع ملف PDF أو Word (.docx) أو صورة صفحة كتاب'
                      : 'Click to upload PDF, Word (.docx), or textbook page photo'}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {isRtl
                      ? 'سيقوم قارئ المنهج الذكي باستخراج النص وتقسيمه إلى وحدات تعليمية تلقائيًا'
                      : 'Smart Curriculum Reader will index the content into selectable units'}
                  </div>
                </div>
              )}
            </label>
            {uploadError && (
              <div className="text-sm text-red-600 dark:text-red-400">
                {uploadError}
              </div>
            )}
          </div>
        )}

        {sourceMode === 'library' && (
          <div className="space-y-4">
            {files.length === 0 ? (
              <div className="text-sm text-slate-500 dark:text-slate-400 py-4">
                {copy.noFilesYet}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {files.map((f) => {
                  const isSelected = f.id === selectedFileId;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setSelectedFileId(isSelected ? null : f.id);
                        setSelectedUnits([]);
                        if (!subject && f.subject) setSubject(f.subject);
                        if (!gradeLevel && f.gradeLevel) setGradeLevel(f.gradeLevel);
                      }}
                      className={`text-start p-4 rounded-lg border transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/30'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {f.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {f.subject || (isRtl ? 'عام' : 'General')} ·{' '}
                        {f.curriculumUnits?.length ?? 0}{' '}
                        {isRtl ? 'وحدات' : 'units'}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Smart Curriculum Reader Units Selector */}
        {activeFile && activeFile.curriculumUnits && activeFile.curriculumUnits.length > 0 && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              {copy.smartUnitsTitle}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {activeFile.curriculumUnits.map((unit) => {
                const checked = selectedUnits.includes(unit.unitTitle);
                return (
                  <button
                    key={unit.unitTitle}
                    type="button"
                    onClick={() => toggleUnit(unit.unitTitle)}
                    className={`flex items-start gap-2.5 text-start p-3 rounded-lg border text-xs transition-colors cursor-pointer ${
                      checked
                        ? 'border-violet-600 bg-violet-50/40 dark:bg-violet-950/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="w-4 h-4 text-violet-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {unit.unitTitle}
                      </div>
                      <div className="mt-0.5 text-slate-500 dark:text-slate-400 line-clamp-2">
                        {unit.summary}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {sourceMode === 'manual' && (
          <div>
            <textarea
              rows={6}
              value={manualContent}
              onChange={(e) => setManualContent(e.target.value)}
              placeholder={
                isRtl
                  ? 'الصق نص الدرس أو ملخص الوحدة أو اكتب النقاط التعليمية التي تود الالتزام بها في الأسئلة...'
                  : 'Paste lesson text, lecture notes, or specific syllabus points to ground the exam questions...'
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>
        )}
      </section>

      {/* Section 2: Exam Blueprint Settings */}
      <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-6 space-y-6">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">
          {copy.settingsSection}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.examTitleLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isRtl ? 'مثال: اختبار الشهر الأول - الفيزياء' : 'e.g. Unit 3 Physics Midterm'
              }
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.subjectLabel} *
            </label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={isRtl ? 'مثال: العلوم / الرياضيات / اللغة العربية' : 'e.g. Biology, Algebra'}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.gradeLabel} *
            </label>
            <input
              type="text"
              required
              value={gradeLevel}
              onChange={(e) => setGradeLevel(e.target.value)}
              placeholder={isRtl ? 'مثال: الصف الثاني الثانوي' : 'e.g. Grade 10'}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.unitLabel}
            </label>
            <input
              type="text"
              value={unitOrLesson}
              onChange={(e) => setUnitOrLesson(e.target.value)}
              placeholder={isRtl ? 'مثال: الوحدة الثانية - قوانين الحركة' : 'e.g. Chapter 4: Photosynthesis'}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.questionCountLabel}
            </label>
            <input
              type="number"
              min={1}
              max={40}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.totalMarksLabel}
            </label>
            <input
              type="number"
              min={5}
              max={200}
              value={totalMarks}
              onChange={(e) => setTotalMarks(Number(e.target.value))}
              className="w-full font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.durationLabel}
            </label>
            <input
              type="number"
              min={5}
              max={240}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full font-mono-num rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.difficultyLabel}
            </label>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              <option value="easy">{copy.easy}</option>
              <option value="medium">{copy.medium}</option>
              <option value="hard">{copy.hard}</option>
              <option value="mixed">{copy.mixed}</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
              {copy.examLangLabel}
            </label>
            <select
              value={examLang}
              onChange={(e) => setExamLang(e.target.value as ExamLanguage)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-600"
            >
              <option value="ar">{copy.arabic}</option>
              <option value="en">{copy.english}</option>
            </select>
          </div>
        </div>

        {/* Template Selector */}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            {copy.templateLabel}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {TEMPLATES_CATALOG.map((tpl) => {
              const meta = TEMPLATE_LABELS[tpl.id];
              const active = templateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => setTemplateId(tpl.id)}
                  className={`p-3 rounded-lg border text-xs font-medium text-start transition-colors cursor-pointer ${
                    active
                      ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/30 text-violet-900 dark:text-violet-200'
                      : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {isRtl ? meta.ar : meta.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Question Types */}
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
            {copy.questionTypesLabel}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {ALL_QUESTION_TYPES.map((qt) => {
              const checked = selectedTypes.includes(qt);
              const label = QUESTION_TYPE_LABELS[qt][isRtl ? 'ar' : 'en'];
              return (
                <button
                  key={qt}
                  type="button"
                  onClick={() => toggleQuestionType(qt)}
                  className={`flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    checked
                      ? 'border-violet-600 bg-violet-50/50 dark:bg-violet-950/30 text-slate-900 dark:text-white'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-violet-600 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Exam Variations Option */}
        <label className="flex items-center gap-3 pt-2 cursor-pointer text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={generateVariations}
            onChange={(e) => setGenerateVariations(e.target.checked)}
            className="w-4 h-4 rounded accent-violet-600"
          />
          <span>{copy.variantsToggle}</span>
        </label>
      </section>

      {genError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-4 flex flex-wrap items-center justify-between gap-4 text-sm text-red-700 dark:text-red-300"
        >
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{genError}</span>
          </div>
          {quotaReached && (
            <button
              type="button"
              onClick={onUpgradeClick}
              className="px-3.5 py-1.5 text-xs font-semibold bg-violet-700 text-white rounded-lg cursor-pointer"
            >
              {isRtl ? 'ترقية الباقة' : 'Upgrade Plan'}
            </button>
          )}
        </div>
      )}

      <div className="flex items-center justify-end gap-4">
        <button
          type="submit"
          disabled={generating}
          className="inline-flex items-center gap-2.5 px-7 py-3 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
        >
          {generating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{copy.generatingAction}</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>{copy.generateAction}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};
