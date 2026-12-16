import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  exams,
  favoriteTemplates,
  files,
  paymentOrders,
  users,
} from './schema.ts';
import type {
  CurriculumUnit,
  ExamQuestion,
  ExamVariants,
  PlanTier,
  PrintSettings,
} from '../types/exam.ts';

function dbError(message: string, error: unknown): Error {
  console.error(message, error);
  return new Error('Database operation failed. Please try again.', {
    cause: error,
  });
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string,
  pictureUrl?: string,
) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const updated = await db
        .update(users)
        .set({
          email,
          displayName: existing[0].displayName || displayName || 'Teacher',
          avatarUrl: existing[0].avatarUrl || pictureUrl || '',
        })
        .where(eq(users.uid, uid))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName || email.split('@')[0] || 'Teacher',
        avatarUrl: pictureUrl || '',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email },
      })
      .returning();
    return inserted[0];
  } catch (error) {
    throw dbError('Database user upsert failed:', error);
  }
}

export async function updateUserProfile(
  userId: number,
  patch: Partial<{
    displayName: string;
    avatarUrl: string;
    schoolName: string;
    schoolLogo: string;
    watermarkLogo: string;
    defaultSubject: string;
    defaultGrade: string;
    preferredLang: string;
    preferredTheme: string;
  }>,
) {
  try {
    const result = await db
      .update(users)
      .set(patch)
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  } catch (error) {
    throw dbError('Failed to update user profile:', error);
  }
}

export async function updateUserPlan(userId: number, plan: PlanTier) {
  const limits: Record<PlanTier, number> = {
    free: 5,
    pro: 150,
    school: 1000,
  };
  try {
    const result = await db
      .update(users)
      .set({
        plan,
        monthlyLimit: limits[plan],
      })
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  } catch (error) {
    throw dbError('Failed to update user plan:', error);
  }
}

export async function incrementUserExamUsage(userId: number, currentCount: number) {
  try {
    const result = await db
      .update(users)
      .set({ examsGeneratedThisMonth: currentCount + 1 })
      .where(eq(users.id, userId))
      .returning();
    return result[0];
  } catch (error) {
    throw dbError('Failed to increment usage counter:', error);
  }
}

export async function listFilesForUser(userId: number) {
  try {
    return await db
      .select()
      .from(files)
      .where(eq(files.userId, userId))
      .orderBy(desc(files.createdAt));
  } catch (error) {
    throw dbError('Failed to list files:', error);
  }
}

export async function getFileById(userId: number, fileId: number) {
  try {
    const rows = await db
      .select()
      .from(files)
      .where(and(eq(files.id, fileId), eq(files.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to fetch file:', error);
  }
}

export async function createFileRecord(params: {
  userId: number;
  name: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  subject: string;
  gradeLevel: string;
  curriculumUnits: CurriculumUnit[];
}) {
  try {
    const rows = await db.insert(files).values(params).returning();
    return rows[0];
  } catch (error) {
    throw dbError('Failed to save file record:', error);
  }
}

export async function deleteFileById(userId: number, fileId: number) {
  try {
    const deleted = await db
      .delete(files)
      .where(and(eq(files.id, fileId), eq(files.userId, userId)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    throw dbError('Failed to delete file:', error);
  }
}

export async function listExamsForUser(userId: number) {
  try {
    return await db
      .select()
      .from(exams)
      .where(eq(exams.userId, userId))
      .orderBy(desc(exams.updatedAt));
  } catch (error) {
    throw dbError('Failed to list exams:', error);
  }
}

export async function getExamById(userId: number, examId: number) {
  try {
    const rows = await db
      .select()
      .from(exams)
      .where(and(eq(exams.id, examId), eq(exams.userId, userId)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to load exam:', error);
  }
}

export async function createExamRecord(params: {
  userId: number;
  sourceFileId: number | null;
  title: string;
  subject: string;
  gradeLevel: string;
  unitOrLesson: string;
  language: string;
  difficulty: string;
  durationMinutes: number;
  totalMarks: number;
  templateId: string;
  schoolName: string;
  teacherName: string;
  schoolLogo: string;
  watermarkLogo: string;
  instructions: string;
  printSettings: PrintSettings;
  questions: ExamQuestion[];
  variants: ExamVariants | null;
}) {
  try {
    const rows = await db.insert(exams).values(params).returning();
    return rows[0];
  } catch (error) {
    throw dbError('Failed to save exam:', error);
  }
}

export async function updateExamRecord(
  userId: number,
  examId: number,
  patch: Partial<{
    title: string;
    subject: string;
    gradeLevel: string;
    unitOrLesson: string;
    language: string;
    difficulty: string;
    durationMinutes: number;
    totalMarks: number;
    templateId: string;
    schoolName: string;
    teacherName: string;
    schoolLogo: string;
    watermarkLogo: string;
    instructions: string;
    printSettings: PrintSettings;
    questions: ExamQuestion[];
    variants: ExamVariants | null;
    isFavorite: boolean;
  }>,
) {
  try {
    const rows = await db
      .update(exams)
      .set({ ...patch, updatedAt: new Date() })
      .where(and(eq(exams.id, examId), eq(exams.userId, userId)))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to update exam:', error);
  }
}

export async function deleteExamById(userId: number, examId: number) {
  try {
    const rows = await db
      .delete(exams)
      .where(and(eq(exams.id, examId), eq(exams.userId, userId)))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to delete exam:', error);
  }
}

export async function listFavoriteTemplates(userId: number) {
  try {
    const rows = await db
      .select()
      .from(favoriteTemplates)
      .where(eq(favoriteTemplates.userId, userId));
    return rows.map((r) => r.templateId);
  } catch (error) {
    throw dbError('Failed to list favorite templates:', error);
  }
}

export async function toggleFavoriteTemplate(userId: number, templateId: string) {
  try {
    const existing = await db
      .select()
      .from(favoriteTemplates)
      .where(
        and(
          eq(favoriteTemplates.userId, userId),
          eq(favoriteTemplates.templateId, templateId),
        ),
      );
    if (existing.length > 0) {
      await db
        .delete(favoriteTemplates)
        .where(
          and(
            eq(favoriteTemplates.userId, userId),
            eq(favoriteTemplates.templateId, templateId),
          ),
        );
      return false;
    }
    await db.insert(favoriteTemplates).values({ userId, templateId });
    return true;
  } catch (error) {
    throw dbError('Failed to toggle template favorite:', error);
  }
}

export async function createPaymentOrder(params: {
  userId: number;
  merchantRefNum: string;
  plan: PlanTier;
  amountEgp: number;
  paymentMethod: string;
  status: 'PENDING' | 'NOT_RECEIVED' | 'PAID' | 'FAILED' | 'EXPIRED';
  fawryRefNumber?: string;
  customerMobile?: string;
  notes?: string;
}) {
  try {
    const rows = await db
      .insert(paymentOrders)
      .values({
        userId: params.userId,
        merchantRefNum: params.merchantRefNum,
        plan: params.plan,
        amountEgp: params.amountEgp,
        paymentMethod: params.paymentMethod,
        status: params.status,
        fawryRefNumber: params.fawryRefNumber || '',
        customerMobile: params.customerMobile || '',
        notes: params.notes || '',
      })
      .returning();
    return rows[0];
  } catch (error) {
    throw dbError('Failed to create payment order:', error);
  }
}

export async function listPaymentOrdersForUser(userId: number) {
  try {
    return await db
      .select()
      .from(paymentOrders)
      .where(eq(paymentOrders.userId, userId))
      .orderBy(desc(paymentOrders.createdAt));
  } catch (error) {
    throw dbError('Failed to list user payment orders:', error);
  }
}

export async function listAllPaymentOrdersForAdmin() {
  try {
    return await db
      .select({
        id: paymentOrders.id,
        userId: paymentOrders.userId,
        merchantRefNum: paymentOrders.merchantRefNum,
        plan: paymentOrders.plan,
        amountEgp: paymentOrders.amountEgp,
        paymentMethod: paymentOrders.paymentMethod,
        status: paymentOrders.status,
        fawryRefNumber: paymentOrders.fawryRefNumber,
        customerMobile: paymentOrders.customerMobile,
        notes: paymentOrders.notes,
        createdAt: paymentOrders.createdAt,
        paidAt: paymentOrders.paidAt,
        userEmail: users.email,
        userName: users.displayName,
      })
      .from(paymentOrders)
      .innerJoin(users, eq(paymentOrders.userId, users.id))
      .orderBy(desc(paymentOrders.createdAt));
  } catch (error) {
    throw dbError('Failed to list admin payment orders:', error);
  }
}

export async function getPaymentOrderByMerchantRef(merchantRefNum: string) {
  try {
    const rows = await db
      .select()
      .from(paymentOrders)
      .where(eq(paymentOrders.merchantRefNum, merchantRefNum))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to fetch payment order:', error);
  }
}

export async function getPaymentOrderById(orderId: number) {
  try {
    const rows = await db
      .select()
      .from(paymentOrders)
      .where(eq(paymentOrders.id, orderId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to fetch payment order:', error);
  }
}

export async function markPaymentOrderPaidAndActivate(
  orderId: number,
  fawryRefNumber?: string,
) {
  try {
    const existing = await getPaymentOrderById(orderId);
    if (!existing) return null;

    const updatedOrder = await db
      .update(paymentOrders)
      .set({
        status: 'PAID',
        paidAt: new Date(),
        ...(fawryRefNumber ? { fawryRefNumber } : {}),
      })
      .where(eq(paymentOrders.id, orderId))
      .returning();

    const updatedUser = await updateUserPlan(
      existing.userId,
      existing.plan as PlanTier,
    );

    return { order: updatedOrder[0], user: updatedUser };
  } catch (error) {
    throw dbError('Failed to mark payment order paid:', error);
  }
}

export async function markPaymentOrderStatus(
  orderId: number,
  status: 'PENDING' | 'NOT_RECEIVED' | 'FAILED' | 'EXPIRED',
) {
  try {
    const rows = await db
      .update(paymentOrders)
      .set({ status })
      .where(eq(paymentOrders.id, orderId))
      .returning();
    return rows[0] ?? null;
  } catch (error) {
    throw dbError('Failed to update payment status:', error);
  }
}

export async function listAllUsersForAdmin() {
  try {
    return await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        schoolName: users.schoolName,
        plan: users.plan,
        monthlyLimit: users.monthlyLimit,
        examsGeneratedThisMonth: users.examsGeneratedThisMonth,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));
  } catch (error) {
    throw dbError('Failed to list users for admin:', error);
  }
}

export async function getAdminPlatformStats() {
  try {
    const [usersAgg, examsAgg, filesAgg, pendingAgg, paidAgg] =
      await Promise.all([
        db.select({ count: sql<number>`count(*)::int` }).from(users),
        db.select({ count: sql<number>`count(*)::int` }).from(exams),
        db.select({ count: sql<number>`count(*)::int` }).from(files),
        db
          .select({ count: sql<number>`count(*)::int` })
          .from(paymentOrders)
          .where(eq(paymentOrders.status, 'PENDING')),
        db
          .select({
            count: sql<number>`count(*)::int`,
            revenue: sql<number>`coalesce(sum(${paymentOrders.amountEgp}), 0)::int`,
          })
          .from(paymentOrders)
          .where(eq(paymentOrders.status, 'PAID')),
      ]);

    return {
      totalUsers: usersAgg[0]?.count ?? 0,
      totalExams: examsAgg[0]?.count ?? 0,
      totalFiles: filesAgg[0]?.count ?? 0,
      pendingOrdersCount: pendingAgg[0]?.count ?? 0,
      paidOrdersCount: paidAgg[0]?.count ?? 0,
      totalRevenueEgp: paidAgg[0]?.revenue ?? 0,
    };
  } catch (error) {
    throw dbError('Failed to aggregate platform stats:', error);
  }
}
