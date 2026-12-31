import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import type { CurriculumIndex, LessonData } from '../content/schema.ts';
import { translatePythonError } from './errorTranslator.ts';
import {
  calculateTimeBreakdown,
  checkOrderMatch,
  countWords,
  createInitialProgress,
  getLessonStatus,
  markStageCompleted,
  moveItemInOrder,
} from './lessonUtils.ts';
import { runPreviewEvaluation } from './previewEvaluator.ts';

function readJson<T>(relPath: string): T {
  const full = path.resolve(process.cwd(), relPath);
  return JSON.parse(fs.readFileSync(full, 'utf-8')) as T;
}

const curriculum = readJson<CurriculumIndex>('src/content/curriculum.json');
const pyspark02 = readJson<LessonData>('src/content/lessons/pyspark-02.json');
const cnn03 = readJson<LessonData>('src/content/lessons/cnn-03.json');

describe('lessonUtils', () => {
  it('enforces 20/30/50 time split totaling 30 minutes', () => {
    const split = calculateTimeBreakdown();
    assert.equal(split.theoryMinutes, 6);
    assert.equal(split.exampleMinutes, 9);
    assert.equal(split.practiceMinutes, 15);
    assert.equal(split.theoryPercent, 20);
    assert.equal(split.examplePercent, 30);
    assert.equal(split.practicePercent, 50);
  });

  it('tracks lesson status across belum, proses, and selesai', () => {
    let p = createInitialProgress();
    assert.equal(getLessonStatus(undefined), 'belum');
    assert.equal(getLessonStatus(p), 'belum');

    p = markStageCompleted(p, 1);
    assert.equal(getLessonStatus(p), 'proses');
    p = markStageCompleted(p, 1);
    assert.deepEqual(p.completedStages, [1]);

    for (const s of [2, 3, 4, 5, 6] as const) {
      p = markStageCompleted(p, s);
    }
    assert.equal(getLessonStatus(p), 'selesai');
  });

  it('checks order match and swaps items safely', () => {
    assert.equal(checkOrderMatch(['a', 'b', 'c'], ['a', 'b', 'c']), true);
    assert.equal(checkOrderMatch(['a', 'c', 'b'], ['a', 'b', 'c']), false);
    assert.equal(checkOrderMatch(['a', 'b'], ['a', 'b', 'c']), false);

    assert.deepEqual(moveItemInOrder(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
    assert.deepEqual(moveItemInOrder(['a', 'b', 'c'], 2, 1), ['a', 'b', 'c']);
    assert.deepEqual(moveItemInOrder(['a', 'b', 'c'], 1, -1), ['b', 'a', 'c']);
    assert.deepEqual(moveItemInOrder(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
  });
});

describe('curriculum & lesson JSON acceptance rules', () => {
  it('enables only pyspark-02 and cnn-03 in initial curriculum', () => {
    assert.equal(curriculum.lessons.length, 14);
    const availableIds = curriculum.lessons.filter((l) => l.available).map((l) => l.id).sort();
    assert.deepEqual(availableIds, ['cnn-03', 'pyspark-02']);
  });

  for (const lesson of [pyspark02, cnn03]) {
    it(`${lesson.id} satisfies theory <= 200 words, 6 stages, >= 3 tests, and 3 hints`, () => {
      const words = countWords(lesson.stages.theory.summary);
      assert.ok(words > 20 && words <= 200, `Expected <= 200 words, got ${words}`);
      assert.ok(lesson.stages.theory.diagramNodes.length >= 3);
      assert.ok(lesson.stages.investigate.blocks.length >= 5);
      assert.equal(lesson.stages.algorithm.steps.length, lesson.stages.algorithm.correctStepOrder.length);
      assert.equal(lesson.stages.algorithm.codeSnippets.length, lesson.stages.algorithm.correctCodeOrder.length);

      for (const ex of [lesson.stages.fillCode, lesson.stages.modifyMake]) {
        assert.ok(ex.inputSpec.length > 0);
        assert.ok(ex.processSteps.length >= 2);
        assert.ok(ex.expectedOutputSpec.length > 0);
        assert.equal(ex.hints.length, 3);
        assert.ok(ex.tests.length >= 3);
      }
    });
  }
});

describe('errorTranslator', () => {
  it('extracts line number and translates common Python/PySpark/PyTorch errors', () => {
    const e1 = translatePythonError("SyntaxError: invalid syntax (line 4)");
    assert.equal(e1.lineNumber, 4);
    assert.match(e1.simpleMessage, /sintaks/i);

    const e2 = translatePythonError("TypeError: Cannot convert column into bool (line 2)");
    assert.equal(e2.lineNumber, 2);
    assert.match(e2.suggestion, /&/);

    const e3 = translatePythonError("RuntimeError: Given groups=1, weight of size [50, 16, 5, 5], expected input to have 16 channels, but got 20 channels instead (line 3)");
    assert.equal(e3.lineNumber, 3);
    assert.match(e3.simpleMessage, /channel/i);
  });
});

describe('previewEvaluator for pyspark-02 & cnn-03', () => {
  it('passes pyspark-02 fillCode and modifyMake official solutions (3/3 tests)', () => {
    const fillRes = runPreviewEvaluation('pyspark-02', 'pyspark-02-fill', pyspark02.stages.fillCode.solutionCode, true);
    assert.equal(fillRes.ok, true);
    assert.equal(fillRes.allPassed, true);
    assert.equal(fillRes.tests?.length, 3);
    assert.deepEqual(fillRes.table?.rows, [['C', 54000], ['B', 44000], ['A', 30000]]);

    const makeRes = runPreviewEvaluation('pyspark-02', 'pyspark-02-make', pyspark02.stages.modifyMake.solutionCode, true);
    assert.equal(makeRes.ok, true);
    assert.equal(makeRes.allPassed, true);
    assert.deepEqual(makeRes.table?.rows, [
      ['Makanan', 110000, 6, 2],
      ['Alat', 60000, 3, 1],
      ['Minuman', 40000, 5, 1],
    ]);
  });

  it('rejects blanks, Python "and" in filter, and strict > dropping boundary row A=30000', () => {
    const blankRes = runPreviewEvaluation('pyspark-02', 'pyspark-02-fill', pyspark02.stages.fillCode.starterCode, true);
    assert.equal(blankRes.ok, false);
    assert.ok(blankRes.error?.simpleMessage.includes('____'));

    const andCode = pyspark02.stages.fillCode.solutionCode.replace('&', 'and');
    const andRes = runPreviewEvaluation('pyspark-02', 'pyspark-02-fill', andCode, true);
    assert.equal(andRes.ok, false);
    assert.match(andRes.error?.suggestion ?? '', /&/);

    const strictCode = pyspark02.stages.fillCode.solutionCode.replace('>= 15000', '> 15000');
    const strictRes = runPreviewEvaluation('pyspark-02', 'pyspark-02-fill', strictCode, true);
    assert.equal(strictRes.allPassed, false);
    assert.equal(strictRes.tests?.[0].passed, false);
  });

  it('passes cnn-03 fillCode and modifyMake official solutions (3/3 tests)', () => {
    const fillRes = runPreviewEvaluation('cnn-03', 'cnn-03-fill', cnn03.stages.fillCode.solutionCode, true);
    assert.equal(fillRes.ok, true);
    assert.equal(fillRes.allPassed, true);
    assert.equal(fillRes.tests?.[1].actual, '26570');

    const makeRes = runPreviewEvaluation('cnn-03', 'cnn-03-make', cnn03.stages.modifyMake.solutionCode, true);
    assert.equal(makeRes.ok, true);
    assert.equal(makeRes.allPassed, true);
    assert.equal(makeRes.tests?.[1].actual, '1392');
  });

  it('catches Conv2d channel mismatch in cnn-03', () => {
    const bad = cnn03.stages.fillCode.solutionCode.replace('nn.Conv2d(20, 50, kernel_size=5)', 'nn.Conv2d(16, 50, kernel_size=5)');
    const res = runPreviewEvaluation('cnn-03', 'cnn-03-fill', bad, true);
    assert.equal(res.ok, false);
    assert.match(res.error?.simpleMessage ?? '', /channel/i);
  });
});
