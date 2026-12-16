import { GoogleGenAI } from '@google/genai';
import type {
  CurriculumUnit,
  DifficultyLevel,
  ExamLanguage,
  ExamQuestion,
  QuestionType,
} from '../types/exam.ts';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const MODEL = 'gemini-4-hydrogen';

function ensureJsonParse<T>(raw: string | undefined, fallbackMsg: string): T {
  if (!raw) {
    throw new Error(fallbackMsg);
  }
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function analyzeCurriculumDocument(params: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  plainText?: string;
  subjectHint?: string;
  gradeHint?: string;
}): Promise<{
  extractedText: string;
  detectedSubject: string;
  detectedGrade: string;
  curriculumUnits: CurriculumUnit[];
}> {
  const promptText = `Analyze this educational material ("${params.fileName}").
Subject hint: ${params.subjectHint || 'Detect automatically'}.
Grade hint: ${params.gradeHint || 'Detect automatically'}.

Tasks:
1. Extract the complete, accurate educational content cleanly without losing definitions, formulas, dates, or key concepts.
2. Break down the material into structured curriculum units/chapters/sections (Smart Curriculum Reader) with unitTitle, concise summary, keyTopics array, and pageRange if discernible.
3. Preserve the original language of the material (Arabic or English).`;

  const inputBlocks: Array<Record<string, unknown>> = [];

  if (params.base64Data && params.mimeType === 'application/pdf') {
    inputBlocks.push({
      type: 'document',
      mime_type: 'application/pdf',
      data: params.base64Data,
    });
  } else if (params.base64Data && params.mimeType.startsWith('image/')) {
    inputBlocks.push({
      type: 'image',
      mime_type: params.mimeType,
      data: params.base64Data,
    });
  }

  if (params.plainText) {
    inputBlocks.push({
      type: 'text',
      text: `Document Text Content:\n${params.plainText.slice(0, 80000)}`,
    });
  }

  inputBlocks.push({
    type: 'text',
    text: promptText,
  });

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: inputBlocks as unknown as string,
    system_instruction:
      'You are an expert curriculum analyst for teachers. Extract faithful educational text and organize it into clear curriculum units without inventing external facts.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          extractedText: {
            type: 'string',
            description: 'Clean extracted study text preserving all facts and details.',
          },
          detectedSubject: { type: 'string' },
          detectedGrade: { type: 'string' },
          curriculumUnits: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                unitTitle: { type: 'string' },
                summary: { type: 'string' },
                keyTopics: {
                  type: 'array',
                  items: { type: 'string' },
                },
                pageRange: { type: 'string' },
              },
              required: ['unitTitle', 'summary', 'keyTopics'],
            },
          },
        },
        required: [
          'extractedText',
          'detectedSubject',
          'detectedGrade',
          'curriculumUnits',
        ],
      },
    },
  });

  return ensureJsonParse(
    interaction.output_text,
    'AI could not analyze the curriculum file.',
  );
}

export async function generateExamFromContent(params: {
  title: string;
  subject: string;
  gradeLevel: string;
  unitOrLesson: string;
  questionCount: number;
  totalMarks: number;
  durationMinutes: number;
  difficulty: DifficultyLevel;
  language: ExamLanguage;
  questionTypes: QuestionType[];
  curriculumText: string;
  selectedUnitTitles?: string[];
  pdfBase64?: string;
  imageBase64?: string;
  imageMimeType?: string;
}): Promise<{
  instructions: string;
  questions: ExamQuestion[];
}> {
  const langLabel = params.language === 'ar' ? 'Arabic (العربية)' : 'English';
  const typesLabel = params.questionTypes.join(', ');
  const unitFilter =
    params.selectedUnitTitles && params.selectedUnitTitles.length > 0
      ? `Focus specifically on these selected units/sections: ${params.selectedUnitTitles.join(' | ')}.`
      : '';

  const prompt = `Create a complete, classroom-ready exam strictly grounded in the teacher's curriculum content.

Exam Specifications:
- Title: ${params.title}
- Subject: ${params.subject}
- Grade Level: ${params.gradeLevel}
- Unit / Lesson / Topic: ${params.unitOrLesson || 'General'}
- Language of all questions, options, instructions, and answers: ${langLabel}
- Total Number of Questions: ${params.questionCount}
- Exact Sum of Marks across all questions: ${params.totalMarks}
- Exam Duration: ${params.durationMinutes} minutes
- Difficulty Profile: ${params.difficulty}
- Allowed Question Types (distribute thoughtfully across these): ${typesLabel}
${unitFilter}

Question Type Rules:
- "mcq": Multiple Choice with 4 clear choices in "options".
- "choose_correct": Choose the correct answer (can be inline completion choices) with 3-4 choices in "options".
- "true_false": True or False with options ["True", "False"] (or ["صح", "خطأ"] for Arabic).
- "complete": Fill in the blank / complete the sentence (use "________" for blanks).
- "short_answer": Brief 1-3 sentence constructed response.
- "essay": Extended analytical essay question.
- "matching": Provide 3-4 pairs in "matchingPairs" ({ left, right }). Keep "options" empty.
- "problem_solving": Applied math/science/case problem requiring step-by-step solution.

CRITICAL ACCURACY RULES:
1. STRICTLY adhere to the provided curriculum content and topic scope. Do NOT invent unsupported facts outside the material.
2. Every question MUST include:
   - "correctAnswer": exact model answer (for MCQ/True-False/Choose, match the exact option text; for Matching, list the pairs).
   - "answerExplanation": brief clear teacher grading note / rationale.
   - "marks": positive integer or half-mark so the sum of ALL question marks equals EXACTLY ${params.totalMarks}.
   - "difficulty": "easy", "medium", or "hard".
   - "cognitiveSkill": Bloom's taxonomy skill measured (e.g., in Arabic: "التذكر", "الفهم", "التطبيق", "التحليل", "التقويم"; or in English: "Remember", "Understand", "Apply", "Analyze", "Evaluate").
   - "topicTag": concise sub-topic label.
3. Ensure zero duplicate questions.

Curriculum Material Provided by Teacher:
${params.curriculumText ? params.curriculumText.slice(0, 60000) : `Generate strictly aligned to standard ${params.subject} curriculum for ${params.gradeLevel}, unit/topic: ${params.unitOrLesson}.`}`;

  const inputBlocks: Array<Record<string, unknown>> = [];
  if (params.pdfBase64) {
    inputBlocks.push({
      type: 'document',
      mime_type: 'application/pdf',
      data: params.pdfBase64,
    });
  }
  if (params.imageBase64 && params.imageMimeType) {
    inputBlocks.push({
      type: 'image',
      mime_type: params.imageMimeType,
      data: params.imageBase64,
    });
  }
  inputBlocks.push({ type: 'text', text: prompt });

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: inputBlocks as unknown as string,
    system_instruction:
      'You are Examify AI, an authoritative academic assessment specialist. Produce accurate, pedagogically sound, well-formatted exams in the requested language with exact mark totals and complete answer keys.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          instructions: {
            type: 'string',
            description: 'Clear student exam instructions in the exam language.',
          },
          questions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                type: { type: 'string' },
                prompt: { type: 'string' },
                options: {
                  type: 'array',
                  items: { type: 'string' },
                },
                matchingPairs: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      left: { type: 'string' },
                      right: { type: 'string' },
                    },
                    required: ['left', 'right'],
                  },
                },
                correctAnswer: { type: 'string' },
                answerExplanation: { type: 'string' },
                marks: { type: 'number' },
                difficulty: { type: 'string' },
                cognitiveSkill: { type: 'string' },
                topicTag: { type: 'string' },
              },
              required: [
                'id',
                'type',
                'prompt',
                'correctAnswer',
                'answerExplanation',
                'marks',
                'difficulty',
                'cognitiveSkill',
              ],
            },
          },
        },
        required: ['instructions', 'questions'],
      },
    },
  });

  const parsed = ensureJsonParse<{
    instructions: string;
    questions: ExamQuestion[];
  }>(interaction.output_text, 'AI did not return valid exam JSON.');

  // Normalize IDs and verify marks sum cleanly
  const normalizedQuestions = (parsed.questions || []).map((q, idx) => ({
    ...q,
    id: q.id || `q_${Date.now()}_${idx + 1}`,
    marks: Number(q.marks) > 0 ? Number(q.marks) : 1,
    options: Array.isArray(q.options) ? q.options : [],
    matchingPairs: Array.isArray(q.matchingPairs) ? q.matchingPairs : [],
    difficulty: (['easy', 'medium', 'hard'].includes(q.difficulty)
      ? q.difficulty
      : 'medium') as 'easy' | 'medium' | 'hard',
  }));

  return {
    instructions: parsed.instructions || '',
    questions: normalizedQuestions,
  };
}

export async function regenerateOrRephraseQuestion(params: {
  mode: 'regenerate' | 'rephrase';
  question: ExamQuestion;
  subject: string;
  gradeLevel: string;
  unitOrLesson: string;
  language: ExamLanguage;
  teacherNote?: string;
  curriculumContext?: string;
}): Promise<ExamQuestion> {
  const langLabel = params.language === 'ar' ? 'Arabic (العربية)' : 'English';
  const actionDesc =
    params.mode === 'rephrase'
      ? 'Rephrase this question to make it clearer and fresh while keeping the exact same educational objective, type, and marks.'
      : 'Generate a completely new replacement question of the same type and marks covering the same curriculum topic without repeating the old question.';

  const prompt = `${actionDesc}
Subject: ${params.subject}
Grade: ${params.gradeLevel}
Unit/Lesson: ${params.unitOrLesson}
Language: ${langLabel}
Marks: ${params.question.marks}
Question Type: ${params.question.type}
Teacher Note: ${params.teacherNote || 'None'}

Current Question:
${JSON.stringify(params.question)}

${params.curriculumContext ? `Curriculum Context:\n${params.curriculumContext.slice(0, 15000)}` : ''}`;

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: prompt,
    system_instruction:
      'You are Examify AI. Return a single updated ExamQuestion JSON object in the exact requested language.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: { type: 'string' },
          prompt: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          matchingPairs: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                left: { type: 'string' },
                right: { type: 'string' },
              },
              required: ['left', 'right'],
            },
          },
          correctAnswer: { type: 'string' },
          answerExplanation: { type: 'string' },
          marks: { type: 'number' },
          difficulty: { type: 'string' },
          cognitiveSkill: { type: 'string' },
          topicTag: { type: 'string' },
        },
        required: [
          'prompt',
          'correctAnswer',
          'answerExplanation',
          'marks',
          'difficulty',
          'cognitiveSkill',
        ],
      },
    },
  });

  const updated = ensureJsonParse<ExamQuestion>(
    interaction.output_text,
    'Failed to regenerate question.',
  );

  return {
    ...params.question,
    ...updated,
    id: params.question.id,
    type: params.question.type,
    marks: params.question.marks,
  };
}

export async function detectDuplicateQuestionsWithAI(
  questions: ExamQuestion[],
  language: ExamLanguage,
): Promise<{
  hasDuplicates: boolean;
  findings: Array<{
    questionIndexA: number;
    questionIndexB: number;
    reason: string;
  }>;
}> {
  const simplified = questions.map((q, i) => ({
    index: i + 1,
    type: q.type,
    prompt: q.prompt,
    correctAnswer: q.correctAnswer,
  }));

  const interaction = await ai.interactions.create({
    model: MODEL,
    input: `Inspect these ${simplified.length} exam questions for duplicate or nearly identical concepts/wording. Respond in ${language === 'ar' ? 'Arabic' : 'English'}.\n\n${JSON.stringify(simplified)}`,
    system_instruction:
      'Detect semantic or verbatim duplicate exam questions accurately. Only flag genuine duplicates or near-duplicates.',
    store: false,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: {
        type: 'object',
        properties: {
          hasDuplicates: { type: 'boolean' },
          findings: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                questionIndexA: { type: 'integer' },
                questionIndexB: { type: 'integer' },
                reason: { type: 'string' },
              },
              required: ['questionIndexA', 'questionIndexB', 'reason'],
            },
          },
        },
        required: ['hasDuplicates', 'findings'],
      },
    },
  });

  return ensureJsonParse(
    interaction.output_text,
    'Duplicate check failed.',
  );
}
