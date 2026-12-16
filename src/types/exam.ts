export type QuestionType =
  | 'mcq'
  | 'true_false'
  | 'complete'
  | 'choose_correct'
  | 'essay'
  | 'short_answer'
  | 'matching'
  | 'problem_solving';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'mixed';
export type ExamLanguage = 'ar' | 'en';
export type TemplateId =
  | 'official'
  | 'monthly'
  | 'midterm'
  | 'final'
  | 'quiz'
  | 'worksheet';

export type PlanTier = 'free' | 'pro' | 'school';

export interface MatchingPair {
  left: string;
  right: string;
}

export interface ExamQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  matchingPairs?: MatchingPair[];
  correctAnswer: string;
  answerExplanation: string;
  marks: number;
  difficulty: 'easy' | 'medium' | 'hard';
  cognitiveSkill: string;
  topicTag?: string;
  imageUrl?: string;
}

export interface ExamVariants {
  A: ExamQuestion[];
  B: ExamQuestion[];
  C: ExamQuestion[];
}

export interface PrintSettings {
  paperSize: 'A4';
  marginMm: number;
  fontSizePt: number;
  lineHeight: number;
  showStudentFields: boolean;
  showPageNumbers: boolean;
  showWatermark?: boolean;
  watermarkOpacity?: number;
}

export interface CurriculumUnit {
  unitTitle: string;
  summary: string;
  keyTopics: string[];
  pageRange?: string;
}

export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  avatarUrl: string;
  schoolName: string;
  schoolLogo: string;
  watermarkLogo: string;
  defaultSubject: string;
  defaultGrade: string;
  plan: PlanTier;
  examsGeneratedThisMonth: number;
  monthlyLimit: number;
  preferredLang: ExamLanguage;
  preferredTheme: 'light' | 'dark';
  isAdmin?: boolean;
  createdAt: string;
}

export interface StoredFile {
  id: number;
  userId: number;
  name: string;
  mimeType: string;
  sizeBytes: number;
  extractedText: string;
  subject: string;
  gradeLevel: string;
  curriculumUnits: CurriculumUnit[];
  createdAt: string;
}

export interface ExamRecord {
  id: number;
  userId: number;
  sourceFileId: number | null;
  title: string;
  subject: string;
  gradeLevel: string;
  unitOrLesson: string;
  language: ExamLanguage;
  difficulty: DifficultyLevel;
  durationMinutes: number;
  totalMarks: number;
  templateId: TemplateId;
  schoolName: string;
  teacherName: string;
  schoolLogo: string;
  watermarkLogo: string;
  instructions: string;
  printSettings: PrintSettings;
  questions: ExamQuestion[];
  variants: ExamVariants | null;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentOrder {
  id: number;
  userId: number;
  merchantRefNum: string;
  plan: PlanTier;
  amountEgp: number;
  paymentMethod: string;
  status: 'PENDING' | 'NOT_RECEIVED' | 'PAID' | 'FAILED' | 'EXPIRED';
  fawryRefNumber: string;
  customerMobile: string;
  notes: string;
  createdAt: string;
  paidAt: string | null;
  userEmail?: string;
  userName?: string;
}

export interface AdminUserSummary {
  id: number;
  email: string;
  displayName: string;
  schoolName: string;
  plan: PlanTier;
  monthlyLimit: number;
  examsGeneratedThisMonth: number;
  createdAt: string;
}

export interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalExams: number;
    totalFiles: number;
    pendingOrdersCount: number;
    paidOrdersCount: number;
    totalRevenueEgp: number;
  };
  users: AdminUserSummary[];
  orders: PaymentOrder[];
  paymentConfig: {
    vodafoneCashNumber: string;
  };
}

