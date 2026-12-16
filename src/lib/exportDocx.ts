import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import type { ExamQuestion, ExamRecord } from '../types/exam.ts';
import { QUESTION_TYPE_LABELS } from '../i18n/translations.ts';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  try {
    const parts = dataUrl.split(',');
    if (parts.length < 2) return null;
    const bin = atob(parts[1]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function exportExamToDocx(
  exam: ExamRecord,
  variantKey: 'A' | 'B' | 'C' = 'A',
) {
  const isRtl = exam.language === 'ar';
  const questions: ExamQuestion[] =
    exam.variants && exam.variants[variantKey]
      ? exam.variants[variantKey]
      : exam.questions;

  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;
  const optionLetters = isRtl ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];

  const children: Array<Paragraph | Table> = [];

  // Optional School Logo
  if (exam.schoolLogo) {
    const logoBytes = dataUrlToUint8Array(exam.schoolLogo);
    if (logoBytes) {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [
            new ImageRun({
              data: logoBytes,
              transformation: { width: 58, height: 58 },
              type: 'png',
            }),
          ],
        }),
      );
    }
  }

  // Title Header
  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isRtl,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: exam.schoolName || (isRtl ? 'المدرسة الأكاديمية' : 'Academic Institution'),
          bold: true,
          size: 26,
          font: isRtl ? 'Cairo' : 'Calibri',
          rightToLeft: isRtl,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isRtl,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: `${exam.title}${exam.variants ? ` (${isRtl ? 'نموذج' : 'Form'} ${variantKey})` : ''}`,
          bold: true,
          size: 30,
          color: '0F172A',
          font: isRtl ? 'Cairo' : 'Calibri',
          rightToLeft: isRtl,
        }),
      ],
    }),
  );

  // Metadata Table
  const cellBorder = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };
  const borders = {
    top: cellBorder,
    bottom: cellBorder,
    left: cellBorder,
    right: cellBorder,
  };

  const makeMetaCell = (label: string, value: string) =>
    new TableCell({
      borders,
      width: { size: 33, type: WidthType.PERCENTAGE },
      children: [
        new Paragraph({
          alignment: align,
          bidirectional: isRtl,
          spacing: { before: 60, after: 60 },
          children: [
            new TextRun({
              text: `${label}: `,
              bold: true,
              size: 20,
              rightToLeft: isRtl,
            }),
            new TextRun({
              text: value,
              size: 20,
              rightToLeft: isRtl,
            }),
          ],
        }),
      ],
    });

  children.push(
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      visuallyRightToLeft: isRtl,
      rows: [
        new TableRow({
          children: [
            makeMetaCell(isRtl ? 'المادة' : 'Subject', exam.subject),
            makeMetaCell(isRtl ? 'الصف' : 'Grade', exam.gradeLevel),
            makeMetaCell(
              isRtl ? 'الزمن' : 'Time',
              `${exam.durationMinutes} ${isRtl ? 'دقيقة' : 'min'}`,
            ),
          ],
        }),
        new TableRow({
          children: [
            makeMetaCell(isRtl ? 'المعلم' : 'Teacher', exam.teacherName || '—'),
            makeMetaCell(
              isRtl ? 'التاريخ' : 'Date',
              new Date().toLocaleDateString(isRtl ? 'ar-EG' : 'en-US'),
            ),
            makeMetaCell(
              isRtl ? 'الدرجة الكلية' : 'Total Marks',
              `${exam.totalMarks}`,
            ),
          ],
        }),
      ],
    }),
  );

  if (exam.printSettings?.showStudentFields !== false) {
    children.push(
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { before: 160, after: 160 },
        children: [
          new TextRun({
            text: isRtl
              ? 'اسم الطالب: ............................................................   الشعبة / الفصل: ....................'
              : 'Student Name: ........................................................   Class / Section: ....................',
            bold: true,
            size: 22,
            rightToLeft: isRtl,
          }),
        ],
      }),
    );
  }

  if (exam.instructions) {
    children.push(
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { before: 80, after: 200 },
        children: [
          new TextRun({
            text: `${isRtl ? 'تعليمات الامتحان: ' : 'Instructions: '}`,
            bold: true,
            size: 20,
            rightToLeft: isRtl,
          }),
          new TextRun({
            text: exam.instructions,
            size: 20,
            color: '334155',
            rightToLeft: isRtl,
          }),
        ],
      }),
    );
  }

  // Questions
  questions.forEach((q, idx) => {
    const typeLabel = QUESTION_TYPE_LABELS[q.type]?.[isRtl ? 'ar' : 'en'] || q.type;

    children.push(
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { before: 200, after: 80 },
        children: [
          new TextRun({
            text: `${idx + 1}. `,
            bold: true,
            size: 23,
            rightToLeft: isRtl,
          }),
          new TextRun({
            text: q.prompt,
            bold: true,
            size: 22,
            rightToLeft: isRtl,
          }),
          new TextRun({
            text: `   [${typeLabel} · ${q.marks} ${isRtl ? 'درجة' : 'pts'}]`,
            size: 18,
            color: '64748B',
            rightToLeft: isRtl,
          }),
        ],
      }),
    );

    if (q.imageUrl) {
      const imgBytes = dataUrlToUint8Array(q.imageUrl);
      if (imgBytes) {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 100 },
            children: [
              new ImageRun({
                data: imgBytes,
                transformation: { width: 220, height: 140 },
                type: 'png',
              }),
            ],
          }),
        );
      }
    }

    if (q.options && q.options.length > 0) {
      q.options.forEach((opt, optIdx) => {
        children.push(
          new Paragraph({
            alignment: align,
            bidirectional: isRtl,
            indent: isRtl ? { right: 360 } : { left: 360 },
            spacing: { after: 60 },
            children: [
              new TextRun({
                text: `${optionLetters[optIdx] || optIdx + 1}) ${opt}`,
                size: 21,
                rightToLeft: isRtl,
              }),
            ],
          }),
        );
      });
    } else if (q.type === 'matching' && q.matchingPairs && q.matchingPairs.length > 0) {
      const rightShuffled = [...q.matchingPairs].reverse();
      children.push(
        new Table({
          width: { size: 95, type: WidthType.PERCENTAGE },
          visuallyRightToLeft: isRtl,
          rows: q.matchingPairs.map(
            (pair, pIdx) =>
              new TableRow({
                children: [
                  new TableCell({
                    borders,
                    children: [
                      new Paragraph({
                        alignment: align,
                        bidirectional: isRtl,
                        children: [
                          new TextRun({
                            text: `${pIdx + 1}. ${pair.left}`,
                            size: 20,
                            rightToLeft: isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                  new TableCell({
                    borders,
                    children: [
                      new Paragraph({
                        alignment: align,
                        bidirectional: isRtl,
                        children: [
                          new TextRun({
                            text: `${optionLetters[pIdx] || pIdx + 1}. ${rightShuffled[pIdx]?.right || ''}`,
                            size: 20,
                            rightToLeft: isRtl,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
          ),
        }),
      );
    } else if (q.type === 'essay' || q.type === 'problem_solving') {
      for (let line = 0; line < 3; line++) {
        children.push(
          new Paragraph({
            alignment: align,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: '___________________________________________________________________________',
                color: 'CBD5E1',
                size: 18,
              }),
            ],
          }),
        );
      }
    } else if (q.type === 'short_answer') {
      children.push(
        new Paragraph({
          alignment: align,
          spacing: { after: 140 },
          children: [
            new TextRun({
              text: '___________________________________________________________________________',
              color: 'CBD5E1',
              size: 18,
            }),
          ],
        }),
      );
    }
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: {
              top: (exam.printSettings?.marginMm ?? 16) * 56.7,
              bottom: (exam.printSettings?.marginMm ?? 16) * 56.7,
              left: (exam.printSettings?.marginMm ?? 16) * 56.7,
              right: (exam.printSettings?.marginMm ?? 16) * 56.7,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              ...(exam.printSettings?.showWatermark &&
              (exam.watermarkLogo || exam.schoolLogo)
                ? (() => {
                    const wmBytes = dataUrlToUint8Array(
                      exam.watermarkLogo || exam.schoolLogo,
                    );
                    return wmBytes
                      ? [
                          new Paragraph({
                            alignment: AlignmentType.CENTER,
                            children: [
                              new ImageRun({
                                data: wmBytes,
                                transformation: { width: 32, height: 32 },
                                type: 'png',
                              }),
                            ],
                          }),
                        ]
                      : [];
                  })()
                : []),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: `${exam.subject} · ${exam.gradeLevel}`,
                    size: 16,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: [
                      isRtl ? 'صفحة ' : 'Page ',
                      PageNumber.CURRENT,
                      isRtl ? ' من ' : ' of ',
                      PageNumber.TOTAL_PAGES,
                    ],
                    size: 16,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = exam.title.replace(/[^\w\u0600-\u06FF-]+/g, '_');
  downloadBlob(blob, `${safeName}_Form_${variantKey}.docx`);
}

export async function exportAnswerKeyToDocx(
  exam: ExamRecord,
  variantKey: 'A' | 'B' | 'C' = 'A',
) {
  const isRtl = exam.language === 'ar';
  const questions: ExamQuestion[] =
    exam.variants && exam.variants[variantKey]
      ? exam.variants[variantKey]
      : exam.questions;

  const align = isRtl ? AlignmentType.RIGHT : AlignmentType.LEFT;

  const children: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isRtl,
      spacing: { after: 100 },
      children: [
        new TextRun({
          text: isRtl
            ? `نموذج الإجابة الرسمي — ${exam.title} (نموذج ${variantKey})`
            : `Official Answer Key — ${exam.title} (Form ${variantKey})`,
          bold: true,
          size: 28,
          color: '0F172A',
          rightToLeft: isRtl,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      bidirectional: isRtl,
      spacing: { after: 220 },
      children: [
        new TextRun({
          text: `${exam.subject} · ${exam.gradeLevel} · ${isRtl ? 'الدرجة الكلية:' : 'Total:'} ${exam.totalMarks}`,
          size: 20,
          color: '475569',
          rightToLeft: isRtl,
        }),
      ],
    }),
  ];

  questions.forEach((q, idx) => {
    children.push(
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { before: 140, after: 40 },
        children: [
          new TextRun({
            text: `${idx + 1}. ${q.prompt} `,
            bold: true,
            size: 21,
            rightToLeft: isRtl,
          }),
          new TextRun({
            text: `(${q.marks} ${isRtl ? 'درجة' : 'pts'} · ${q.cognitiveSkill})`,
            size: 18,
            color: '6D28D9',
            rightToLeft: isRtl,
          }),
        ],
      }),
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: `${isRtl ? 'الإجابة: ' : 'Answer: '}`,
            bold: true,
            size: 20,
            color: '15803D',
            rightToLeft: isRtl,
          }),
          new TextRun({
            text: q.correctAnswer,
            bold: true,
            size: 20,
            rightToLeft: isRtl,
          }),
        ],
      }),
      new Paragraph({
        alignment: align,
        bidirectional: isRtl,
        spacing: { after: 120 },
        children: [
          new TextRun({
            text: `${isRtl ? 'التفسير: ' : 'Explanation: '}${q.answerExplanation}`,
            size: 19,
            color: '475569',
            rightToLeft: isRtl,
          }),
        ],
      }),
    );
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          page: { size: { width: 11906, height: 16838 } },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeName = exam.title.replace(/[^\w\u0600-\u06FF-]+/g, '_');
  downloadBlob(blob, `${safeName}_AnswerKey_Form_${variantKey}.docx`);
}
