import React, { useState } from 'react';
import { BookOpen, FileUp, FolderOpen, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { authFetch } from '../lib/firebase.ts';
import { t } from '../i18n/translations.ts';
import type { ExamLanguage, StoredFile } from '../types/exam.ts';

interface FileLibraryPageProps {
  lang: ExamLanguage;
  files: StoredFile[];
  onFileUploaded: (file: StoredFile) => void;
  onDeleteFile: (fileId: number) => void;
  onGenerateFromFile: (file: StoredFile) => void;
}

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

export const FileLibraryPage: React.FC<FileLibraryPageProps> = ({
  lang,
  files,
  onFileUploaded,
  onDeleteFile,
  onGenerateFromFile,
}) => {
  const copy = t(lang);
  const isRtl = lang === 'ar';
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [expandedFileId, setExpandedFileId] = useState<number | null>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setErrorMsg('');

    try {
      const base64Data = await readFileAsBase64(file);
      const res = await authFetch('/api/files/upload', {
        method: 'POST',
        body: JSON.stringify({
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          base64Data,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');
      onFileUploaded(data.file);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {copy.menuFiles}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {isRtl
              ? 'ارفع ملفات PDF أو Word أو صور صفحات الكتب، ليتم تحليلها وتنظيم وحداتها عبر قارئ المنهج الذكي.'
              : 'Upload PDF textbooks, Word documents, or book page images for Smart Curriculum Reader indexing.'}
          </p>
        </div>

        <label className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer transition-colors">
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md,image/*"
            onChange={handleUpload}
            className="hidden"
            disabled={uploading}
          />
          {uploading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>{copy.analyzingFile}</span>
            </>
          ) : (
            <>
              <FileUp className="w-4 h-4" />
              <span>{isRtl ? 'رفع ملف جديد' : 'Upload File'}</span>
            </>
          )}
        </label>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:border-red-900/60 dark:bg-red-950/30 p-3 text-sm text-red-700 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {files.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-12 text-center space-y-3">
          <FolderOpen className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto" />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {copy.noFilesYet}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {files.map((file) => {
            const expanded = expandedFileId === file.id;
            return (
              <div
                key={file.id}
                className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {file.name}
                    </h3>
                    <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 font-mono-num flex flex-wrap items-center gap-2">
                      <span>{file.subject || (isRtl ? 'غير مصنف' : 'Uncategorized')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{file.gradeLevel || (isRtl ? 'كل الصفوف' : 'All Grades')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{Math.max(1, Math.round(file.sizeBytes / 1024))} KB</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {file.curriculumUnits?.length ?? 0} {isRtl ? 'وحدات' : 'units'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedFileId(expanded ? null : file.id)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {expanded
                          ? isRtl
                            ? 'إخفاء الوحدات'
                            : 'Hide Units'
                          : isRtl
                            ? 'عرض الوحدات'
                            : 'Read Units'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onGenerateFromFile(file)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-800 rounded-lg cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isRtl ? 'إنشاء امتحان' : 'Generate Exam'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteFile(file.id)}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    {file.curriculumUnits && file.curriculumUnits.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {file.curriculumUnits.map((u, idx) => (
                          <div
                            key={idx}
                            className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                          >
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {u.unitTitle}
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                              {u.summary}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 whitespace-pre-line line-clamp-6">
                        {file.extractedText}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
