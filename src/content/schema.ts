export type TrackId = 'cnn' | 'pyspark';

export type StageNumber = 1 | 2 | 3 | 4 | 5 | 6;

export interface CurriculumItem {
  id: string;
  track: TrackId;
  order: number;
  title: string;
  subtitle: string;
  available: boolean;
  durationMinutes: number;
}

export interface CurriculumIndex {
  version: string;
  timeSplit: {
    theoryPercent: number;
    examplePercent: number;
    practicePercent: number;
    totalMinutes: number;
  };
  tracks: {
    id: TrackId;
    title: string;
    description: string;
    datasetNote: string;
  }[];
  lessons: CurriculumItem[];
}

export interface DiagramNode {
  id: string;
  label: string;
  detail: string;
}

export interface TheoryCheck {
  question: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  explanation: string;
}

export interface DataTableState {
  kind: 'table';
  title: string;
  columns: string[];
  rows: (string | number | null)[][];
  note?: string;
}

export interface TensorState {
  kind: 'tensor';
  title: string;
  shape: string;
  dimsLabel: string;
  formula?: string;
  paramsCount?: number;
  note?: string;
}

export type DataState = DataTableState | TensorState;

export interface CodeBlockExplanation {
  id: string;
  label: string;
  startLine: number;
  endLine: number;
  whatItDoes: string;
  whyNeeded: string;
  librarySyntax: string;
  dataBefore?: DataState;
  dataAfter: DataState;
}

export interface PredictOption {
  id: string;
  label: string;
  preview: string;
}

export interface ParsonsItem {
  id: string;
  text: string;
  code?: string;
}

export interface ExerciseTestSpec {
  id: string;
  title: string;
  description: string;
  type: 'table_exact' | 'table_order' | 'row_count' | 'columns_exist' | 'shape_exact' | 'param_count' | 'loss_drop' | 'value_match';
  expected: unknown;
}

export interface ExerciseSpec {
  id: string;
  title: string;
  level: 'lengkapi' | 'ubah_buat';
  prompt: string;
  inputSpec: string;
  processSteps: string[];
  expectedOutputSpec: string;
  starterCode: string;
  solutionCode: string;
  hints: [string, string, string];
  tests: ExerciseTestSpec[];
  correctionNote?: string;
  previewKey: string;
  sampleOutput: string;
}

export interface LessonData {
  id: string;
  track: TrackId;
  order: number;
  title: string;
  sourceReference: string;
  durationMinutes: {
    total: number;
    theory: number;
    predict: number;
    investigate: number;
    algorithm: number;
    fillCode: number;
    modifyMake: number;
  };
  stages: {
    theory: {
      summary: string;
      wordCount: number;
      diagramTitle: string;
      diagramType: 'pyspark-pipeline' | 'cnn-dimensions';
      diagramNodes: DiagramNode[];
      calloutNote?: string;
      check: TheoryCheck;
    };
    predict: {
      prompt: string;
      code: string;
      options: PredictOption[];
      correctOptionId: string;
      actualOutput: string;
      explanation: string;
    };
    investigate: {
      prompt: string;
      code: string;
      runOutput: string;
      blocks: CodeBlockExplanation[];
      resultTable?: DataTableState;
      resultTensors?: TensorState[];
    };
    algorithm: {
      problemSummary: string;
      stepOrderPrompt: string;
      steps: ParsonsItem[];
      correctStepOrder: string[];
      stepOrderExplanation: string;
      codeOrderPrompt: string;
      codeSnippets: ParsonsItem[];
      correctCodeOrder: string[];
      codeOrderExplanation: string;
    };
    fillCode: ExerciseSpec;
    modifyMake: ExerciseSpec;
  };
}

export interface LessonProgress {
  completedStages: StageNumber[];
  currentStage: StageNumber;
  theoryAnswerId?: string;
  theoryCorrect?: boolean;
  predictAnswerId?: string;
  predictSubmitted?: boolean;
  inspectedBlockIds: string[];
  stepOrderAttempts: number;
  stepOrderSolved: boolean;
  stepOrderRevealed: boolean;
  codeOrderAttempts: number;
  codeOrderSolved: boolean;
  codeOrderRevealed: boolean;
  fillAttempts: number;
  fillPassed: boolean;
  fillUsedSolution: boolean;
  fillHintLevel: number;
  fillDraftCode?: string;
  makeAttempts: number;
  makePassed: boolean;
  makeUsedSolution: boolean;
  makeHintLevel: number;
  makeDraftCode?: string;
  updatedAt: string;
}

export interface TestResultItem {
  id: string;
  title: string;
  passed: boolean;
  message: string;
  expected?: string;
  actual?: string;
}

export interface TranslatedError {
  simpleMessage: string;
  suggestion: string;
  lineNumber: number | null;
  rawError: string;
}

export interface ExecutionResponse {
  ok: boolean;
  mode: 'fastapi' | 'preview';
  stdout: string;
  stderr: string;
  durationMs: number;
  tests?: TestResultItem[];
  allPassed?: boolean;
  error?: TranslatedError | null;
  table?: DataTableState;
  tensors?: TensorState[];
}
