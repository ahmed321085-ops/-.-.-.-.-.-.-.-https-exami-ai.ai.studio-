import type { TemplateId } from '../types/exam.ts';

export interface TemplateConfig {
  id: TemplateId;
  headerStyle: 'institutional' | 'compact' | 'double_frame' | 'banner' | 'minimal' | 'worksheet_grid';
  accentColor: string;
  borderStyle: string;
  recommendedDuration: number;
  recommendedMarks: number;
}

export const TEMPLATES_CATALOG: TemplateConfig[] = [
  {
    id: 'official',
    headerStyle: 'institutional',
    accentColor: '#0F172A',
    borderStyle: 'border-2 border-slate-900',
    recommendedDuration: 90,
    recommendedMarks: 50,
  },
  {
    id: 'monthly',
    headerStyle: 'compact',
    accentColor: '#1E3A8A',
    borderStyle: 'border border-slate-800',
    recommendedDuration: 45,
    recommendedMarks: 20,
  },
  {
    id: 'midterm',
    headerStyle: 'double_frame',
    accentColor: '#0B162C',
    borderStyle: 'border-2 border-double border-slate-900',
    recommendedDuration: 90,
    recommendedMarks: 40,
  },
  {
    id: 'final',
    headerStyle: 'banner',
    accentColor: '#312E81',
    borderStyle: 'border-2 border-indigo-950',
    recommendedDuration: 120,
    recommendedMarks: 100,
  },
  {
    id: 'quiz',
    headerStyle: 'minimal',
    accentColor: '#4C1D95',
    borderStyle: 'border border-slate-300',
    recommendedDuration: 15,
    recommendedMarks: 10,
  },
  {
    id: 'worksheet',
    headerStyle: 'worksheet_grid',
    accentColor: '#1E293B',
    borderStyle: 'border border-dashed border-slate-400',
    recommendedDuration: 30,
    recommendedMarks: 15,
  },
];
