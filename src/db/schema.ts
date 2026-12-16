import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';
import type {
  CurriculumUnit,
  ExamQuestion,
  ExamVariants,
  PrintSettings,
} from '../types/exam.ts';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default('Teacher'),
  avatarUrl: text('avatar_url').notNull().default(''),
  schoolName: text('school_name').notNull().default('Al-Noor Modern Academy'),
  schoolLogo: text('school_logo').notNull().default(''),
  watermarkLogo: text('watermark_logo').notNull().default(''),
  defaultSubject: text('default_subject').notNull().default(''),
  defaultGrade: text('default_grade').notNull().default(''),
  plan: text('plan').notNull().default('free'),
  examsGeneratedThisMonth: integer('exams_generated_this_month').notNull().default(0),
  monthlyLimit: integer('monthly_limit').notNull().default(5),
  preferredLang: text('preferred_lang').notNull().default('ar'),
  preferredTheme: text('preferred_theme').notNull().default('light'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const files = pgTable('files', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull().default(0),
  extractedText: text('extracted_text').notNull().default(''),
  subject: text('subject').notNull().default(''),
  gradeLevel: text('grade_level').notNull().default(''),
  curriculumUnits: jsonb('curriculum_units')
    .$type<CurriculumUnit[]>()
    .notNull()
    .default([]),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const exams = pgTable('exams', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  sourceFileId: integer('source_file_id').references(() => files.id, {
    onDelete: 'set null',
  }),
  title: text('title').notNull(),
  subject: text('subject').notNull(),
  gradeLevel: text('grade_level').notNull(),
  unitOrLesson: text('unit_or_lesson').notNull().default(''),
  language: text('language').notNull().default('ar'),
  difficulty: text('difficulty').notNull().default('medium'),
  durationMinutes: integer('duration_minutes').notNull().default(60),
  totalMarks: integer('total_marks').notNull().default(30),
  templateId: text('template_id').notNull().default('official'),
  schoolName: text('school_name').notNull().default(''),
  teacherName: text('teacher_name').notNull().default(''),
  schoolLogo: text('school_logo').notNull().default(''),
  watermarkLogo: text('watermark_logo').notNull().default(''),
  instructions: text('instructions').notNull().default(''),
  printSettings: jsonb('print_settings')
    .$type<PrintSettings>()
    .notNull()
    .default({
      paperSize: 'A4',
      marginMm: 16,
      fontSizePt: 11,
      lineHeight: 1.6,
      showStudentFields: true,
      showPageNumbers: true,
      showWatermark: true,
      watermarkOpacity: 0.09,
    }),
  questions: jsonb('questions').$type<ExamQuestion[]>().notNull().default([]),
  variants: jsonb('variants').$type<ExamVariants | null>(),
  isFavorite: boolean('is_favorite').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const favoriteTemplates = pgTable('favorite_templates', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  templateId: text('template_id').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const paymentOrders = pgTable('payment_orders', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  merchantRefNum: text('merchant_ref_num').notNull().unique(),
  plan: text('plan').notNull(),
  amountEgp: integer('amount_egp').notNull(),
  paymentMethod: text('payment_method').notNull().default('PAYATFAWRY'),
  status: text('status').notNull().default('PENDING'),
  fawryRefNumber: text('fawry_ref_number').notNull().default(''),
  customerMobile: text('customer_mobile').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  paidAt: timestamp('paid_at'),
});

export const usersRelations = relations(users, ({ many }) => ({
  files: many(files),
  exams: many(exams),
  favoriteTemplates: many(favoriteTemplates),
  paymentOrders: many(paymentOrders),
}));

export const filesRelations = relations(files, ({ one, many }) => ({
  owner: one(users, {
    fields: [files.userId],
    references: [users.id],
  }),
  exams: many(exams),
}));

export const examsRelations = relations(exams, ({ one }) => ({
  owner: one(users, {
    fields: [exams.userId],
    references: [users.id],
  }),
  sourceFile: one(files, {
    fields: [exams.sourceFileId],
    references: [files.id],
  }),
}));

export const favoriteTemplatesRelations = relations(favoriteTemplates, ({ one }) => ({
  owner: one(users, {
    fields: [favoriteTemplates.userId],
    references: [users.id],
  }),
}));

export const paymentOrdersRelations = relations(paymentOrders, ({ one }) => ({
  owner: one(users, {
    fields: [paymentOrders.userId],
    references: [users.id],
  }),
}));
