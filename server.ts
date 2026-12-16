import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import mammoth from 'mammoth';
import { createServer as createViteServer } from 'vite';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createExamRecord,
  createFileRecord,
  createPaymentOrder,
  deleteExamById,
  deleteFileById,
  getAdminPlatformStats,
  getExamById,
  getFileById,
  getOrCreateUser,
  getPaymentOrderById,
  incrementUserExamUsage,
  listAllPaymentOrdersForAdmin,
  listAllUsersForAdmin,
  listExamsForUser,
  listFavoriteTemplates,
  listFilesForUser,
  listPaymentOrdersForUser,
  markPaymentOrderPaidAndActivate,
  markPaymentOrderStatus,
  toggleFavoriteTemplate,
  updateExamRecord,
  updateUserPlan,
  updateUserProfile,
} from './src/db/queries.ts';
import {
  analyzeCurriculumDocument,
  detectDuplicateQuestionsWithAI,
  generateExamFromContent,
  regenerateOrRephraseQuestion,
} from './src/lib/gemini.ts';
import type {
  DifficultyLevel,
  ExamLanguage,
  ExamQuestion,
  ExamVariants,
  PlanTier,
  PrintSettings,
  QuestionType,
  TemplateId,
} from './src/types/exam.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use((_req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  next();
});
app.use(express.json({ limit: '25mb' }));

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildExamVariants(questions: ExamQuestion[]): ExamVariants {
  const makeShuffled = (): ExamQuestion[] => {
    const reordered = shuffleArray(questions);
    return reordered.map((q) => {
      if (
        (q.type === 'mcq' || q.type === 'choose_correct') &&
        Array.isArray(q.options) &&
        q.options.length > 1
      ) {
        return {
          ...q,
          options: shuffleArray(q.options),
        };
      }
      return { ...q };
    });
  };

  return {
    A: questions.map((q) => ({ ...q })),
    B: makeShuffled(),
    C: makeShuffled(),
  };
}

const PLAN_PRICES_EGP: Record<'free' | 'pro' | 'school', number> = {
  free: 0,
  pro: 200,
  school: 600,
};

const DEFAULT_OWNER_EMAIL = 'ahmed321085@gmail.com';

function isAdminEmail(email: string | undefined): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  const envAdmins = (process.env.ADMIN_EMAIL || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return clean === DEFAULT_OWNER_EMAIL || envAdmins.includes(clean);
}

function serializeUser<T extends { email: string }>(user: T) {
  return {
    ...user,
    isAdmin: isAdminEmail(user.email),
  };
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Current teacher profile
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const name = typeof req.user!.name === 'string' ? req.user!.name : undefined;
    const picture =
      typeof req.user!.picture === 'string' ? req.user!.picture : undefined;
    const user = await getOrCreateUser(uid, email, name, picture);
    res.json({ user: serializeUser(user) });
  } catch (error) {
    console.error('GET /api/me error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load profile',
    });
  }
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
    );
    const {
      displayName,
      avatarUrl,
      schoolName,
      schoolLogo,
      watermarkLogo,
      defaultSubject,
      defaultGrade,
      preferredLang,
      preferredTheme,
    } = req.body ?? {};

    const updated = await updateUserProfile(user.id, {
      ...(typeof displayName === 'string'
        ? { displayName: displayName.slice(0, 120) }
        : {}),
      ...(typeof avatarUrl === 'string'
        ? { avatarUrl: avatarUrl.slice(0, 1500000) }
        : {}),
      ...(typeof schoolName === 'string'
        ? { schoolName: schoolName.slice(0, 160) }
        : {}),
      ...(typeof schoolLogo === 'string'
        ? { schoolLogo: schoolLogo.slice(0, 1500000) }
        : {}),
      ...(typeof watermarkLogo === 'string'
        ? { watermarkLogo: watermarkLogo.slice(0, 1500000) }
        : {}),
      ...(typeof defaultSubject === 'string'
        ? { defaultSubject: defaultSubject.slice(0, 120) }
        : {}),
      ...(typeof defaultGrade === 'string'
        ? { defaultGrade: defaultGrade.slice(0, 120) }
        : {}),
      ...(preferredLang === 'ar' || preferredLang === 'en'
        ? { preferredLang }
        : {}),
      ...(preferredTheme === 'light' || preferredTheme === 'dark'
        ? { preferredTheme }
        : {}),
    });

    res.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error('PATCH /api/me error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update profile',
    });
  }
});

// Subscription update (LOCKED: free downgrade only; paid plans require verified Vodafone Cash transfer)
app.post('/api/subscription', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
    );
    const plan = req.body?.plan as PlanTier;
    if (!['free', 'pro', 'school'].includes(plan)) {
      res.status(400).json({ error: 'Invalid subscription plan' });
      return;
    }
    if (plan !== 'free') {
      res.status(403).json({
        error:
          'Paid plans cannot be activated without a verified Vodafone Cash transfer.',
        code: 'PAYMENT_REQUIRED',
      });
      return;
    }
    const updated = await updateUserPlan(user.id, 'free');
    res.json({ user: serializeUser(updated) });
  } catch (error) {
    console.error('POST /api/subscription error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update plan',
    });
  }
});

const VODAFONE_CASH_NUMBER = (
  process.env.VODAFONE_CASH_NUMBER || '01062614132'
).trim();

function normalizeEgyptianMobile(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let digits = raw.replace(/[^\d]/g, '');
  if (digits.startsWith('201') && digits.length === 12) {
    digits = '0' + digits.slice(2);
  } else if (digits.startsWith('00201') && digits.length === 14) {
    digits = '0' + digits.slice(4);
  }
  return digits.slice(0, 11);
}

// Payment Channels Public Config & Orders (Vodafone Cash Only)
app.get('/api/payments/config', requireAuth, (_req, res) => {
  res.json({
    currency: 'EGP',
    prices: PLAN_PRICES_EGP,
    vodafoneCashNumber: VODAFONE_CASH_NUMBER,
  });
});

app.get('/api/payments/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const orders = await listPaymentOrdersForUser(user.id);
    res.json({ orders });
  } catch (error) {
    console.error('GET /api/payments/orders error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to load payment orders',
    });
  }
});

// Submit Vodafone Cash Transfer Request (01062614132) -> Notifies Owner on Platform
app.post('/api/payments/vodafone-cash', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const { plan, customerMobile, transactionRef, notes } =
      (req.body ?? {}) as Record<string, unknown>;

    if (plan !== 'pro' && plan !== 'school') {
      res.status(400).json({ error: 'Select a valid paid plan (pro or school).' });
      return;
    }

    const validPlan: 'pro' | 'school' = plan;
    const amountEgp = PLAN_PRICES_EGP[validPlan];
    const cleanMobile = normalizeEgyptianMobile(customerMobile);

    if (!/^01[0125]\d{8}$/.test(cleanMobile)) {
      res.status(400).json({
        error:
          user.preferredLang === 'ar'
            ? 'يرجى إدخال رقم فودافون كاش الذي تم التحويل منه (11 رقمًا، مثال: 010xxxxxxxx).'
            : 'Please enter a valid 11-digit Egyptian sender mobile number (e.g. 010xxxxxxxx).',
      });
      return;
    }

    const merchantRefNum = `VFC_${user.id}_${Date.now()}`;
    const cleanRef =
      typeof transactionRef === 'string'
        ? transactionRef.trim().slice(0, 64)
        : '';

    const order = await createPaymentOrder({
      userId: user.id,
      merchantRefNum,
      plan: validPlan,
      amountEgp,
      paymentMethod: 'VODAFONE_CASH',
      status: 'PENDING',
      fawryRefNumber: cleanRef,
      customerMobile: cleanMobile,
      notes: typeof notes === 'string' ? notes.trim().slice(0, 300) : '',
    });

    res.status(201).json({
      vodafoneCashNumber: VODAFONE_CASH_NUMBER,
      order,
    });
  } catch (error) {
    console.error('POST /api/payments/vodafone-cash error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to submit Vodafone Cash request',
    });
  }
});

// Admin Billing Verification Routes (Strict Owner Email Gate)
app.get('/api/admin/payments', requireAuth, async (req: AuthRequest, res) => {
  if (!isAdminEmail(req.user?.email)) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  try {
    const orders = await listAllPaymentOrdersForAdmin();
    res.json({ orders });
  } catch (error) {
    console.error('GET /api/admin/payments error:', error);
    res.status(500).json({ error: 'Failed to load payment orders' });
  }
});

app.post(
  '/api/admin/payments/:id/approve',
  requireAuth,
  async (req: AuthRequest, res) => {
    if (!isAdminEmail(req.user?.email)) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }
    try {
      const orderId = Number(req.params.id);
      if (!Number.isInteger(orderId)) {
        res.status(400).json({ error: 'Invalid order ID' });
        return;
      }
      const order = await getPaymentOrderById(orderId);
      if (!order) {
        res.status(404).json({ error: 'Order not found' });
        return;
      }
      const result = await markPaymentOrderPaidAndActivate(order.id);
      res.json({ order: result?.order });
    } catch (error) {
      console.error('POST /api/admin/payments/:id/approve error:', error);
      res.status(500).json({ error: 'Failed to approve payment' });
    }
  },
);

app.get('/api/admin/overview', requireAuth, async (req: AuthRequest, res) => {
  if (!isAdminEmail(req.user?.email)) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  try {
    const [stats, usersList, orders] = await Promise.all([
      getAdminPlatformStats(),
      listAllUsersForAdmin(),
      listAllPaymentOrdersForAdmin(),
    ]);
    res.json({
      stats,
      users: usersList,
      orders,
      paymentConfig: {
        vodafoneCashNumber: VODAFONE_CASH_NUMBER,
      },
    });
  } catch (error) {
    console.error('GET /api/admin/overview error:', error);
    res.status(500).json({ error: 'Failed to load owner console data' });
  }
});

app.patch(
  '/api/admin/users/:id/plan',
  requireAuth,
  async (req: AuthRequest, res) => {
    if (!isAdminEmail(req.user?.email)) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }
    try {
      const targetUserId = Number(req.params.id);
      if (!Number.isInteger(targetUserId)) {
        res.status(400).json({ error: 'Invalid user ID' });
        return;
      }
      const plan = req.body?.plan as PlanTier;
      if (plan !== 'free' && plan !== 'pro' && plan !== 'school') {
        res.status(400).json({ error: 'Invalid subscription plan' });
        return;
      }
      const updated = await updateUserPlan(targetUserId, plan);
      if (!updated) {
        res.status(404).json({ error: 'User not found' });
        return;
      }
      res.json({ user: serializeUser(updated) });
    } catch (error) {
      console.error('PATCH /api/admin/users/:id/plan error:', error);
      res.status(500).json({ error: 'Failed to update teacher plan' });
    }
  },
);

app.post(
  '/api/admin/payments/:id/not-received',
  requireAuth,
  async (req: AuthRequest, res) => {
    if (!isAdminEmail(req.user?.email)) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }
    try {
      const orderId = Number(req.params.id);
      if (!Number.isInteger(orderId)) {
        res.status(400).json({ error: 'Invalid order ID' });
        return;
      }
      const updated = await markPaymentOrderStatus(orderId, 'NOT_RECEIVED');
      res.json({ order: updated });
    } catch (error) {
      console.error('POST /api/admin/payments/:id/not-received error:', error);
      res.status(500).json({ error: 'Failed to update payment status' });
    }
  },
);

app.post(
  '/api/admin/payments/:id/reject',
  requireAuth,
  async (req: AuthRequest, res) => {
    if (!isAdminEmail(req.user?.email)) {
      res.status(403).json({ error: 'Admin access required' });
      return;
    }
    try {
      const orderId = Number(req.params.id);
      if (!Number.isInteger(orderId)) {
        res.status(400).json({ error: 'Invalid order ID' });
        return;
      }
      const updated = await markPaymentOrderStatus(orderId, 'FAILED');
      res.json({ order: updated });
    } catch (error) {
      console.error('POST /api/admin/payments/:id/reject error:', error);
      res.status(500).json({ error: 'Failed to reject payment' });
    }
  },
);

// Dashboard summary
app.get('/api/dashboard', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(
      req.user!.uid,
      req.user!.email ?? '',
      typeof req.user!.name === 'string' ? req.user!.name : undefined,
      typeof req.user!.picture === 'string' ? req.user!.picture : undefined,
    );
    const isAdmin = isAdminEmail(user.email);
    const [examRows, fileRows, favTemplates, adminStats] = await Promise.all([
      listExamsForUser(user.id),
      listFilesForUser(user.id),
      listFavoriteTemplates(user.id),
      isAdmin ? getAdminPlatformStats() : Promise.resolve(null),
    ]);

    res.json({
      user: serializeUser(user),
      pendingAdminOrdersCount: adminStats?.pendingOrdersCount ?? 0,
      stats: {
        totalExams: examRows.length,
        totalFiles: fileRows.length,
        favoriteExams: examRows.filter((e) => e.isFavorite).length,
        favoriteTemplatesCount: favTemplates.length,
        totalQuestionsGenerated: examRows.reduce(
          (acc, ex) => acc + (Array.isArray(ex.questions) ? ex.questions.length : 0),
          0,
        ),
      },
      recentExams: examRows.slice(0, 6),
      recentFiles: fileRows.slice(0, 5),
      favoriteTemplates: favTemplates,
    });
  } catch (error) {
    console.error('GET /api/dashboard error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load dashboard',
    });
  }
});

// Files CRUD & Smart Curriculum Reader
app.get('/api/files', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const rows = await listFilesForUser(user.id);
    res.json({ files: rows });
  } catch (error) {
    console.error('GET /api/files error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load files',
    });
  }
});

app.post('/api/files/upload', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const { name, mimeType, sizeBytes, base64Data, plainText, subject, gradeLevel } =
      req.body ?? {};

    if (!name || typeof name !== 'string') {
      res.status(400).json({ error: 'File name is required' });
      return;
    }

    let extractedPlain = typeof plainText === 'string' ? plainText : '';
    const isDocx =
      mimeType ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      name.toLowerCase().endsWith('.docx');

    if (isDocx && typeof base64Data === 'string' && base64Data.length > 0) {
      const buffer = Buffer.from(base64Data, 'base64');
      const mammothResult = await mammoth.extractRawText({ buffer });
      extractedPlain = mammothResult.value || '';
    } else if (
      !extractedPlain &&
      typeof base64Data === 'string' &&
      (mimeType === 'text/plain' || name.toLowerCase().endsWith('.txt') || name.toLowerCase().endsWith('.md'))
    ) {
      extractedPlain = Buffer.from(base64Data, 'base64').toString('utf-8');
    }

    const analysis = await analyzeCurriculumDocument({
      fileName: name,
      mimeType: mimeType || 'text/plain',
      base64Data:
        mimeType === 'application/pdf' || (mimeType && mimeType.startsWith('image/'))
          ? base64Data
          : undefined,
      plainText: extractedPlain || undefined,
      subjectHint: typeof subject === 'string' ? subject : undefined,
      gradeHint: typeof gradeLevel === 'string' ? gradeLevel : undefined,
    });

    const saved = await createFileRecord({
      userId: user.id,
      name: name.slice(0, 200),
      mimeType: typeof mimeType === 'string' ? mimeType : 'application/octet-stream',
      sizeBytes: typeof sizeBytes === 'number' ? sizeBytes : 0,
      extractedText: analysis.extractedText || extractedPlain,
      subject: (subject || analysis.detectedSubject || '').slice(0, 120),
      gradeLevel: (gradeLevel || analysis.detectedGrade || '').slice(0, 120),
      curriculumUnits: analysis.curriculumUnits || [],
    });

    res.status(201).json({ file: saved });
  } catch (error) {
    console.error('POST /api/files/upload error:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to upload and analyze file',
    });
  }
});

app.delete('/api/files/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const fileId = Number(req.params.id);
    if (!Number.isInteger(fileId)) {
      res.status(400).json({ error: 'Invalid file ID' });
      return;
    }
    const deleted = await deleteFileById(user.id, fileId);
    if (!deleted) {
      res.status(404).json({ error: 'File not found' });
      return;
    }
    res.json({ deletedId: fileId });
  } catch (error) {
    console.error('DELETE /api/files/:id error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete file',
    });
  }
});

// Exams CRUD + AI Generator
app.get('/api/exams', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const rows = await listExamsForUser(user.id);
    res.json({ exams: rows });
  } catch (error) {
    console.error('GET /api/exams error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to list exams',
    });
  }
});

app.get('/api/exams/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId)) {
      res.status(400).json({ error: 'Invalid exam ID' });
      return;
    }
    const exam = await getExamById(user.id, examId);
    if (!exam) {
      res.status(404).json({ error: 'Exam not found' });
      return;
    }
    res.json({ exam });
  } catch (error) {
    console.error('GET /api/exams/:id error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to load exam',
    });
  }
});

app.post('/api/exams/generate', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');

    if (!isAdminEmail(user.email) && user.examsGeneratedThisMonth >= user.monthlyLimit) {
      res.status(403).json({
        error:
          'Monthly exam generation limit reached for your current plan. Please upgrade to continue.',
        code: 'QUOTA_EXCEEDED',
      });
      return;
    }

    const {
      title,
      subject,
      gradeLevel,
      unitOrLesson,
      questionCount,
      totalMarks,
      durationMinutes,
      difficulty,
      language,
      questionTypes,
      templateId,
      sourceFileId,
      selectedUnitTitles,
      manualContent,
      generateVariations,
      inlinePdfBase64,
      inlineImageBase64,
      inlineImageMimeType,
    } = req.body ?? {};

    if (!subject || !gradeLevel) {
      res.status(400).json({ error: 'Subject and grade level are required.' });
      return;
    }

    let curriculumText = typeof manualContent === 'string' ? manualContent : '';
    let resolvedFileId: number | null = null;

    if (typeof sourceFileId === 'number') {
      const file = await getFileById(user.id, sourceFileId);
      if (file) {
        resolvedFileId = file.id;
        curriculumText = [file.extractedText, curriculumText]
          .filter(Boolean)
          .join('\n\n');
      }
    }

    const safeCount = Math.min(Math.max(Number(questionCount) || 10, 1), 40);
    const safeMarks = Math.min(Math.max(Number(totalMarks) || 20, 5), 200);
    const safeDuration = Math.min(Math.max(Number(durationMinutes) || 45, 5), 240);
    const safeLang: ExamLanguage = language === 'en' ? 'en' : 'ar';
    const safeDiff: DifficultyLevel = ['easy', 'medium', 'hard', 'mixed'].includes(
      difficulty,
    )
      ? difficulty
      : 'medium';
    const safeTemplate: TemplateId = [
      'official',
      'monthly',
      'midterm',
      'final',
      'quiz',
      'worksheet',
    ].includes(templateId)
      ? templateId
      : 'official';
    const safeTypes: QuestionType[] =
      Array.isArray(questionTypes) && questionTypes.length > 0
        ? questionTypes
        : ['mcq', 'true_false', 'short_answer'];

    const examTitle =
      typeof title === 'string' && title.trim()
        ? title.trim()
        : safeLang === 'ar'
          ? `اختبار ${subject} - ${gradeLevel}`
          : `${subject} Exam - ${gradeLevel}`;

    const generated = await generateExamFromContent({
      title: examTitle,
      subject,
      gradeLevel,
      unitOrLesson: typeof unitOrLesson === 'string' ? unitOrLesson : '',
      questionCount: safeCount,
      totalMarks: safeMarks,
      durationMinutes: safeDuration,
      difficulty: safeDiff,
      language: safeLang,
      questionTypes: safeTypes,
      curriculumText,
      selectedUnitTitles: Array.isArray(selectedUnitTitles)
        ? selectedUnitTitles
        : undefined,
      pdfBase64: typeof inlinePdfBase64 === 'string' ? inlinePdfBase64 : undefined,
      imageBase64:
        typeof inlineImageBase64 === 'string' ? inlineImageBase64 : undefined,
      imageMimeType:
        typeof inlineImageMimeType === 'string'
          ? inlineImageMimeType
          : undefined,
    });

    const defaultPrintSettings: PrintSettings = {
      paperSize: 'A4',
      marginMm: 16,
      fontSizePt: 11,
      lineHeight: 1.65,
      showStudentFields: true,
      showPageNumbers: true,
      showWatermark: Boolean(user.watermarkLogo || user.schoolLogo),
      watermarkOpacity: 0.09,
    };

    const variants = generateVariations
      ? buildExamVariants(generated.questions)
      : null;

    const savedExam = await createExamRecord({
      userId: user.id,
      sourceFileId: resolvedFileId,
      title: examTitle,
      subject,
      gradeLevel,
      unitOrLesson: typeof unitOrLesson === 'string' ? unitOrLesson : '',
      language: safeLang,
      difficulty: safeDiff,
      durationMinutes: safeDuration,
      totalMarks: safeMarks,
      templateId: safeTemplate,
      schoolName: user.schoolName,
      teacherName: user.displayName,
      schoolLogo: user.schoolLogo,
      watermarkLogo: user.watermarkLogo || user.schoolLogo,
      instructions: generated.instructions,
      printSettings: defaultPrintSettings,
      questions: generated.questions,
      variants,
    });

    const updatedUser = await incrementUserExamUsage(
      user.id,
      user.examsGeneratedThisMonth,
    );

    res.status(201).json({ exam: savedExam, user: serializeUser(updatedUser) });
  } catch (error) {
    console.error('POST /api/exams/generate error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to generate exam',
    });
  }
});

app.patch('/api/exams/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId)) {
      res.status(400).json({ error: 'Invalid exam ID' });
      return;
    }

    const allowedFields = [
      'title',
      'subject',
      'gradeLevel',
      'unitOrLesson',
      'language',
      'difficulty',
      'durationMinutes',
      'totalMarks',
      'templateId',
      'schoolName',
      'teacherName',
      'schoolLogo',
      'watermarkLogo',
      'instructions',
      'printSettings',
      'questions',
      'variants',
      'isFavorite',
    ];

    const patch: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (req.body && key in req.body) {
        patch[key] = req.body[key];
      }
    }

    const updated = await updateExamRecord(user.id, examId, patch);
    if (!updated) {
      res.status(404).json({ error: 'Exam not found' });
      return;
    }
    res.json({ exam: updated });
  } catch (error) {
    console.error('PATCH /api/exams/:id error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to save exam',
    });
  }
});

app.post('/api/exams/:id/variations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId)) {
      res.status(400).json({ error: 'Invalid exam ID' });
      return;
    }
    const exam = await getExamById(user.id, examId);
    if (!exam) {
      res.status(404).json({ error: 'Exam not found' });
      return;
    }
    const variants = buildExamVariants(exam.questions || []);
    const updated = await updateExamRecord(user.id, examId, { variants });
    res.json({ exam: updated });
  } catch (error) {
    console.error('POST /api/exams/:id/variations error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to build variations',
    });
  }
});

app.delete('/api/exams/:id', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const examId = Number(req.params.id);
    if (!Number.isInteger(examId)) {
      res.status(400).json({ error: 'Invalid exam ID' });
      return;
    }
    const deleted = await deleteExamById(user.id, examId);
    if (!deleted) {
      res.status(404).json({ error: 'Exam not found' });
      return;
    }
    res.json({ deletedId: examId });
  } catch (error) {
    console.error('DELETE /api/exams/:id error:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete exam',
    });
  }
});

// AI Editor Helpers
app.post('/api/ai/question-action', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const { mode, question, examId, teacherNote } = req.body ?? {};
    if (!question || (mode !== 'regenerate' && mode !== 'rephrase')) {
      res.status(400).json({ error: 'Invalid question action payload' });
      return;
    }
    const exam = examId ? await getExamById(user.id, Number(examId)) : null;
    let curriculumContext = '';
    if (exam?.sourceFileId) {
      const file = await getFileById(user.id, exam.sourceFileId);
      if (file) curriculumContext = file.extractedText;
    }

    const updatedQuestion = await regenerateOrRephraseQuestion({
      mode,
      question,
      subject: exam?.subject || 'General',
      gradeLevel: exam?.gradeLevel || 'General',
      unitOrLesson: exam?.unitOrLesson || '',
      language: (exam?.language === 'en' ? 'en' : 'ar') as ExamLanguage,
      teacherNote: typeof teacherNote === 'string' ? teacherNote : undefined,
      curriculumContext,
    });

    res.json({ question: updatedQuestion });
  } catch (error) {
    console.error('POST /api/ai/question-action error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to process question',
    });
  }
});

app.post('/api/ai/check-duplicates', requireAuth, async (req: AuthRequest, res) => {
  try {
    await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const { questions, language } = req.body ?? {};
    if (!Array.isArray(questions) || questions.length < 2) {
      res.json({ hasDuplicates: false, findings: [] });
      return;
    }
    const result = await detectDuplicateQuestionsWithAI(
      questions,
      language === 'en' ? 'en' : 'ar',
    );
    res.json(result);
  } catch (error) {
    console.error('POST /api/ai/check-duplicates error:', error);
    res.status(500).json({
      error:
        error instanceof Error ? error.message : 'Failed to check duplicates',
    });
  }
});

// Favorite Templates
app.get('/api/templates/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const favorites = await listFavoriteTemplates(user.id);
    res.json({ favorites });
  } catch (error) {
    console.error('GET /api/templates/favorites error:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to load favorite templates',
    });
  }
});

app.post('/api/templates/favorites', requireAuth, async (req: AuthRequest, res) => {
  try {
    const user = await getOrCreateUser(req.user!.uid, req.user!.email ?? '');
    const templateId = req.body?.templateId;
    if (typeof templateId !== 'string') {
      res.status(400).json({ error: 'templateId is required' });
      return;
    }
    const isFavorite = await toggleFavoriteTemplate(user.id, templateId);
    const favorites = await listFavoriteTemplates(user.id);
    res.json({ isFavorite, favorites });
  } catch (error) {
    console.error('POST /api/templates/favorites error:', error);
    res.status(500).json({
      error:
        error instanceof Error
          ? error.message
          : 'Failed to toggle favorite template',
    });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Examify AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
