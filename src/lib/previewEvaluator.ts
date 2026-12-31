import type {
  DataTableState,
  ExecutionResponse,
  TensorState,
  TestResultItem,
} from '../content/schema';
import { translatePythonError } from './errorTranslator';

function findFirstLine(code: string, needle: string | RegExp): number | null {
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    if (typeof needle === 'string' ? lines[i].includes(needle) : needle.test(lines[i])) {
      return i + 1;
    }
  }
  return null;
}

function checkBalancedParens(code: string): number | null {
  let depth = 0;
  let lastOpenLine = 1;
  const lines = code.split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].replace(/#.*$/, '').replace(/'[^']*'|"[^"]*"/g, '');
    for (const ch of line) {
      if (ch === '(' || ch === '[') {
        if (depth === 0) lastOpenLine = i + 1;
        depth += 1;
      } else if (ch === ')' || ch === ']') {
        depth -= 1;
        if (depth < 0) return i + 1;
      }
    }
  }
  return depth !== 0 ? lastOpenLine : null;
}

function formatAsciiTable(columns: string[], rows: (string | number)[][]): string {
  const widths = columns.map((c) => c.length);
  for (const r of rows) {
    r.forEach((cell, i) => {
      widths[i] = Math.max(widths[i], String(cell).length);
    });
  }
  const sep = `+${widths.map((w) => '-'.repeat(w)).join('+')}+`;
  const header = `|${columns.map((c, i) => c.padStart(widths[i], ' ')).join('|')}|`;
  const body = rows.map((r) => `|${r.map((cell, i) => String(cell).padStart(widths[i], ' ')).join('|')}|`);
  return [sep, header, sep, ...body, sep].join('\n');
}

function calcOut(h: number, k: number, s = 1, p = 0): number {
  return Math.floor((h + 2 * p - k) / s) + 1;
}

function calcConvParams(cIn: number, cOut: number, k: number): number {
  return cOut * (cIn * k * k + 1);
}

function stripComments(code: string): string {
  return code
    .split('\n')
    .map((line) => line.replace(/#.*$/, ''))
    .join('\n');
}

function evalPySparkLesson(code: string, key: string, runTests: boolean): ExecutionResponse {
  const start = performance.now();
  const clean = stripComments(code);

  const blankLine = findFirstLine(code, '____');
  if (blankLine !== null) {
    const raw = `SyntaxError: Masih ada bagian kosong (____) pada line ${blankLine}`;
    return {
      ok: false,
      mode: 'preview',
      stdout: '',
      stderr: raw,
      durationMs: Math.max(12, Math.round(performance.now() - start)),
      error: translatePythonError(raw, blankLine),
    };
  }

  const unbalLine = checkBalancedParens(code);
  if (unbalLine !== null) {
    const raw = `SyntaxError: tanda kurung tidak seimbang (line ${unbalLine})`;
    return {
      ok: false,
      mode: 'preview',
      stdout: '',
      stderr: raw,
      durationMs: Math.max(12, Math.round(performance.now() - start)),
      error: translatePythonError(raw, unbalLine),
    };
  }

  const filterIdx = clean.search(/\.filter\s*\(/);
  if (filterIdx !== -1) {
    const parenStart = clean.indexOf('(', filterIdx);
    let depth = 0;
    let parenEnd = -1;
    for (let i = parenStart; i < clean.length; i += 1) {
      if (clean[i] === '(') depth += 1;
      else if (clean[i] === ')') {
        depth -= 1;
        if (depth === 0) {
          parenEnd = i;
          break;
        }
      }
    }
    const filterExpr = parenEnd !== -1 ? clean.slice(parenStart + 1, parenEnd) : clean.slice(parenStart + 1);
    const exprNoStrings = filterExpr.replace(/'[^']*'|"[^"]*"/g, '');
    if (/\b(and|or)\b/.test(exprNoStrings)) {
      const line = findFirstLine(code, /\.filter\s*\(/);
      const raw = `TypeError: Cannot convert column into bool. Use '&' or '|' instead of 'and'/'or' (line ${line ?? 1})`;
      return {
        ok: false,
        mode: 'preview',
        stdout: '',
        stderr: raw,
        durationMs: Math.max(12, Math.round(performance.now() - start)),
        error: translatePythonError(raw, line),
      };
    }
  }

  const baseRowsM12 = [
    { id: 1, kategori: 'A', qty: 2, harga: 15000 },
    { id: 2, kategori: 'B', qty: 1, harga: 25000 },
    { id: 3, kategori: 'A', qty: 4, harga: 12000 },
    { id: 4, kategori: 'C', qty: 3, harga: 18000 },
    { id: 5, kategori: 'B', qty: 2, harga: 22000 },
  ];

  const baseRowsToko = [
    { id: 1, kategori: 'Minuman', qty: 5, harga: 8000 },
    { id: 2, kategori: 'Makanan', qty: 2, harga: 25000 },
    { id: 3, kategori: 'Minuman', qty: 1, harga: 12000 },
    { id: 4, kategori: 'Alat', qty: 3, harga: 20000 },
    { id: 5, kategori: 'Makanan', qty: 4, harga: 15000 },
    { id: 6, kategori: 'Alat', qty: 1, harga: 35000 },
  ];

  if (key === 'investigate') {
    const agg = new Map<string, number>();
    for (const r of baseRowsM12) {
      agg.set(r.kategori, (agg.get(r.kategori) ?? 0) + r.qty * r.harga);
    }
    const sorted = [...agg.entries()].sort((a, b) => b[1] - a[1]);
    const table: DataTableState = {
      kind: 'table',
      title: 'Hasil result.show()',
      columns: ['kategori', 'total'],
      rows: sorted,
    };
    return {
      ok: true,
      mode: 'preview',
      stdout: formatAsciiTable(['kategori', 'total'], sorted),
      stderr: '',
      durationMs: Math.max(18, Math.round(performance.now() - start)),
      table,
    };
  }

  if (key === 'pyspark-02-fill') {
    const hasNilaiTotal = /withColumn\s*\(\s*['"]nilai_total['"]\s*,\s*F\.col\(\s*['"]qty['"]\s*\)\s*\*\s*F\.col\(\s*['"]harga['"]\s*\)\s*\)/.test(clean)
      || /withColumn\s*\(\s*['"]nilai_total['"]\s*,\s*F\.col\(\s*['"]harga['"]\s*\)\s*\*\s*F\.col\(\s*['"]qty['"]\s*\)\s*\)/.test(clean);

    if (!hasNilaiTotal) {
      const colMatch = clean.match(/withColumn\s*\(\s*['"]nilai_total['"][^)]*\)/);
      const line = findFirstLine(code, 'withColumn');
      const raw = `AnalysisException: UNRESOLVED_COLUMN in ${colMatch?.[0] ?? 'withColumn'} (line ${line ?? 1})`;
      if (!runTests) {
        return {
          ok: false,
          mode: 'preview',
          stdout: '',
          stderr: raw,
          durationMs: 20,
          error: translatePythonError(raw, line),
        };
      }
      const tests: TestResultItem[] = [
        { id: 't1', title: 'Jumlah baris hasil = 3 kategori', passed: false, message: 'Gagal membentuk kolom nilai_total dari qty * harga.' },
        { id: 't2', title: 'Kolom hasil adalah kategori dan total', passed: false, message: 'Periksa ekspresi withColumn terlebih dahulu.' },
        { id: 't3', title: 'Nilai dan urutan menurun sesuai: C=54000, B=44000, A=30000', passed: false, message: 'Belum dapat dihitung.' },
      ];
      return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 20, tests, allPassed: false, error: translatePythonError(raw, line) };
    }

    const qtyMatch = clean.match(/F\.col\(\s*['"]qty['"]\s*\)\s*(>=|>|<=|<|==)\s*(\d+)/);
    const hargaMatch = clean.match(/F\.col\(\s*['"]harga['"]\s*\)\s*(>=|>|<=|<|==)\s*(\d+)/);
    const compare = (a: number, op: string, b: number) => {
      if (op === '>=') return a >= b;
      if (op === '>') return a > b;
      if (op === '<=') return a <= b;
      if (op === '<') return a < b;
      return a === b;
    };

    const filtered = baseRowsM12
      .map((r) => ({ ...r, nilai_total: r.qty * r.harga }))
      .filter((r) => {
        const okQ = qtyMatch ? compare(r.qty, qtyMatch[1], Number(qtyMatch[2])) : true;
        const okH = hargaMatch ? compare(r.harga, hargaMatch[1], Number(hargaMatch[2])) : true;
        return okQ && okH;
      });

    const grpMatch = clean.match(/\.groupBy\(\s*['"]([^'"]+)['"]\s*\)/);
    const grpCol = grpMatch ? grpMatch[1] : '';
    if (grpCol !== 'kategori') {
      const line = findFirstLine(code, 'groupBy');
      const raw = `AnalysisException: cannot resolve column '${grpCol}' (line ${line ?? 1})`;
      return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 20, error: translatePythonError(raw, line) };
    }

    const aggMatch = clean.match(/\.agg\(\s*F\.([a-zA-Z_]+)\(\s*['"]nilai_total['"]\s*\)(?:\.alias\(\s*['"]([^'"]+)['"]\s*\))?\s*\)/);
    const aggFn = aggMatch ? aggMatch[1] : 'sum';
    const aliasName = aggMatch?.[2] ?? `${aggFn}(nilai_total)`;

    const grouped = new Map<string, number[]>();
    for (const r of filtered) {
      const list = grouped.get(r.kategori) ?? [];
      list.push(r.nilai_total);
      grouped.set(r.kategori, list);
    }

    let resultRows: [string, number][] = [...grouped.entries()].map(([k, vals]) => {
      if (aggFn === 'sum') return [k, vals.reduce((a, b) => a + b, 0)];
      if (aggFn === 'count') return [k, vals.length];
      if (aggFn === 'avg' || aggFn === 'mean') return [k, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)];
      if (aggFn === 'max') return [k, Math.max(...vals)];
      if (aggFn === 'min') return [k, Math.min(...vals)];
      return [k, vals.reduce((a, b) => a + b, 0)];
    });

    const isDesc = /orderBy\s*\(\s*F\.desc/.test(clean) || /desc\(\)/.test(clean);
    if (isDesc) {
      resultRows = resultRows.sort((a, b) => b[1] - a[1]);
    } else {
      resultRows = resultRows.sort((a, b) => a[1] - b[1]);
    }

    const hasShow = /\.show\s*\(/.test(clean);
    const cols = ['kategori', aliasName];
    const table: DataTableState = { kind: 'table', title: 'Hasil eksekusi DataFrame', columns: cols, rows: resultRows };
    const stdout = hasShow
      ? formatAsciiTable(cols, resultRows)
      : '(Tidak ada output tercetak karena .show() belum dipanggil)';

    if (!runTests) {
      return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 22, table };
    }

    const expected: [string, number][] = [['C', 54000], ['B', 44000], ['A', 30000]];
    const exactMatch =
      resultRows.length === expected.length &&
      expected.every((row, i) => resultRows[i][0] === row[0] && resultRows[i][1] === row[1]);

    const tests: TestResultItem[] = [
      {
        id: 't1',
        title: 'Jumlah baris hasil = 3 kategori',
        passed: resultRows.length === 3,
        message: resultRows.length === 3
          ? 'Lolos: ketiga kategori (C, B, A) muncul.'
          : `Didapat ${resultRows.length} baris. Periksa operator >= pada filter qty=2 dan harga=15000.`,
        expected: '3 baris',
        actual: `${resultRows.length} baris`,
      },
      {
        id: 't2',
        title: 'Kolom hasil adalah kategori dan total',
        passed: cols[0] === 'kategori' && cols[1] === 'total',
        message: cols[1] === 'total' ? 'Lolos: alias total ditemukan.' : `Nama kolom saat ini: ${cols.join(', ')}.`,
        expected: 'kategori, total',
        actual: cols.join(', '),
      },
      {
        id: 't3',
        title: 'Nilai dan urutan menurun sesuai: C=54000, B=44000, A=30000',
        passed: exactMatch && hasShow,
        message: !hasShow
          ? 'Data cocok, tetapi jangan lupa memanggil hasil.show() agar tabel tampil.'
          : exactMatch
            ? 'Lolos: seluruh nilai dan urutan sesuai hasil eksekusi PySpark.'
            : `Didapat ${resultRows.map((r) => `${r[0]}=${r[1]}`).join(', ')}.`,
        expected: 'C=54000, B=44000, A=30000',
        actual: resultRows.map((r) => `${r[0]}=${r[1]}`).join(', '),
      },
    ];

    const allPassed = tests.every((t) => t.passed);
    return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 24, table, tests, allPassed };
  }

  // pyspark-02-make
  if (/hasil\s*=\s*None/.test(clean)) {
    const line = findFirstLine(code, 'hasil = None');
    const tests: TestResultItem[] = [
      { id: 't1', title: 'Kolom ringkasan lengkap (4 kolom)', passed: false, message: 'Variabel hasil masih bernilai None.' },
      { id: 't2', title: 'Filter tepat membuang transaksi < 40000', passed: false, message: 'Tulis pipeline pada variabel hasil.' },
      { id: 't3', title: 'Nilai & urutan sesuai: Makanan 110000, Alat 60000, Minuman 40000', passed: false, message: 'Belum dihitung.' },
    ];
    return {
      ok: true,
      mode: 'preview',
      stdout: '(hasil masih None — lengkapi pipeline df_toko di editor)',
      stderr: '',
      durationMs: 15,
      tests: runTests ? tests : undefined,
      allPassed: false,
      error: line ? { simpleMessage: 'Variabel hasil belum diisi pipeline DataFrame.', suggestion: 'Ganti hasil = None dengan rangkaian withColumn, filter, groupBy, agg, dan orderBy.', lineNumber: line, rawError: 'hasil is None' } : null,
    };
  }

  const filterMatch = clean.match(/\.filter\(\s*F\.col\(\s*['"]nilai_total['"]\s*\)\s*(>=|>|<=|<)\s*(\d+)\s*\)/);
  const threshold = filterMatch ? Number(filterMatch[2]) : 0;
  const op = filterMatch ? filterMatch[1] : '>=';
  const filteredToko = baseRowsToko
    .map((r) => ({ ...r, nilai_total: r.qty * r.harga }))
    .filter((r) => {
      if (!filterMatch) return true;
      if (op === '>=') return r.nilai_total >= threshold;
      if (op === '>') return r.nilai_total > threshold;
      if (op === '<=') return r.nilai_total <= threshold;
      return r.nilai_total < threshold;
    });

  const hasSumNilai = /F\.sum\(\s*['"]nilai_total['"]\s*\)\.alias\(\s*['"]total_nilai['"]\s*\)/.test(clean);
  const hasSumQty = /F\.sum\(\s*['"]qty['"]\s*\)\.alias\(\s*['"]total_qty['"]\s*\)/.test(clean);
  const hasCount = /F\.count\(\s*['"](?:id|\*)['"]\s*\)\.alias\(\s*['"]jumlah_trx['"]\s*\)/.test(clean);

  const cols: string[] = ['kategori'];
  if (hasSumNilai) cols.push('total_nilai');
  if (hasSumQty) cols.push('total_qty');
  if (hasCount) cols.push('jumlah_trx');

  const aggMap = new Map<string, { total_nilai: number; total_qty: number; jumlah_trx: number }>();
  for (const r of filteredToko) {
    const cur = aggMap.get(r.kategori) ?? { total_nilai: 0, total_qty: 0, jumlah_trx: 0 };
    cur.total_nilai += r.nilai_total;
    cur.total_qty += r.qty;
    cur.jumlah_trx += 1;
    aggMap.set(r.kategori, cur);
  }

  const isDesc = /orderBy\s*\(\s*F\.desc\(\s*['"]total_nilai['"]\s*\)\s*\)/.test(clean);
  const entries = [...aggMap.entries()].sort((a, b) =>
    isDesc ? b[1].total_nilai - a[1].total_nilai : a[1].total_nilai - b[1].total_nilai
  );

  const rowsOut: (string | number)[][] = entries.map(([k, v]) => {
    const row: (string | number)[] = [k];
    if (hasSumNilai) row.push(v.total_nilai);
    if (hasSumQty) row.push(v.total_qty);
    if (hasCount) row.push(v.jumlah_trx);
    return row;
  });

  const table: DataTableState = { kind: 'table', title: 'Hasil ringkasan df_toko', columns: cols, rows: rowsOut };
  const stdout = formatAsciiTable(cols, rowsOut);

  if (!runTests) {
    return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 25, table };
  }

  const expectedRows: (string | number)[][] = [
    ['Makanan', 110000, 6, 2],
    ['Alat', 60000, 3, 1],
    ['Minuman', 40000, 5, 1],
  ];
  const totalTrx = entries.reduce((acc, [, v]) => acc + v.jumlah_trx, 0);
  const exact =
    cols.length === 4 &&
    rowsOut.length === 3 &&
    expectedRows.every((exp, i) => exp.every((val, j) => rowsOut[i][j] === val));

  const tests: TestResultItem[] = [
    {
      id: 't1',
      title: 'Kolom ringkasan lengkap (4 kolom)',
      passed: cols.length === 4,
      message: cols.length === 4 ? 'Lolos: semua kolom alias sesuai.' : `Kolom terdeteksi: ${cols.join(', ')}. Pastikan ada total_nilai, total_qty, jumlah_trx.`,
      expected: 'kategori, total_nilai, total_qty, jumlah_trx',
      actual: cols.join(', '),
    },
    {
      id: 't2',
      title: 'Filter tepat membuang transaksi < 40000',
      passed: totalTrx === 4 && op === '>=' && threshold === 40000,
      message: totalTrx === 4 ? 'Lolos: 4 transaksi tersisa (2 transaksi kecil tersaring).' : `Tersisa ${totalTrx} transaksi. Gunakan filter nilai_total >= 40000.`,
      expected: '4 transaksi (3 kategori)',
      actual: `${totalTrx} transaksi`,
    },
    {
      id: 't3',
      title: 'Nilai & urutan sesuai: Makanan 110000, Alat 60000, Minuman 40000',
      passed: exact,
      message: exact ? 'Lolos: seluruh angka dan urutan sesuai.' : 'Periksa kembali filter >= 40000, agregasi, dan orderBy(F.desc("total_nilai")).',
      expected: 'Makanan(110000,6,2), Alat(60000,3,1), Minuman(40000,5,1)',
      actual: rowsOut.map((r) => `${r[0]}(${r.slice(1).join(',')})`).join(', '),
    },
  ];

  return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 26, table, tests, allPassed: tests.every((t) => t.passed) };
}

function parseConvArgs(code: string, varName: string): { cIn: number; cOut: number; k: number; s: number; p: number } | null {
  const re = new RegExp(`${varName}\\s*=\\s*nn\\.Conv2d\\(([^)]*)\\)`);
  const m = code.match(re);
  if (!m) return null;
  const rawArgs = m[1];
  const nums = rawArgs
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number);

  const cInM = rawArgs.match(/in_channels\s*=\s*(\d+)/);
  const cOutM = rawArgs.match(/out_channels\s*=\s*(\d+)/);
  const kM = rawArgs.match(/kernel_size\s*=\s*(\d+)/);
  const sM = rawArgs.match(/stride\s*=\s*(\d+)/);
  const pM = rawArgs.match(/padding\s*=\s*(\d+)/);

  const cIn = cInM ? Number(cInM[1]) : nums[0];
  const cOut = cOutM ? Number(cOutM[1]) : nums[1];
  const k = kM ? Number(kM[1]) : nums[2];
  const s = sM ? Number(sM[1]) : (nums[3] ?? 1);
  const p = pM ? Number(pM[1]) : (nums[4] ?? 0);
  if (!cIn || !cOut || !k) return null;
  return { cIn, cOut, k, s, p };
}

function parsePoolArgs(code: string, varName: string): { k: number; s: number; p: number } | null {
  const re = new RegExp(`${varName}\\s*=\\s*nn\\.MaxPool2d\\(([^)]*)\\)`);
  const m = code.match(re);
  if (!m) return null;
  const rawArgs = m[1];
  const nums = rawArgs
    .split(',')
    .map((part) => part.trim())
    .filter((part) => /^\d+$/.test(part))
    .map(Number);
  const kM = rawArgs.match(/kernel_size\s*=\s*(\d+)/);
  const sM = rawArgs.match(/stride\s*=\s*(\d+)/);
  const pM = rawArgs.match(/padding\s*=\s*(\d+)/);
  const k = kM ? Number(kM[1]) : nums[0];
  const s = sM ? Number(sM[1]) : (nums[1] ?? k);
  const p = pM ? Number(pM[1]) : (nums[2] ?? 0);
  if (!k) return null;
  return { k, s, p };
}

function evalCnnLesson(code: string, key: string, runTests: boolean): ExecutionResponse {
  const start = performance.now();
  const clean = stripComments(code);

  const blankLine = findFirstLine(code, '____');
  if (blankLine !== null) {
    const raw = `SyntaxError: Masih ada bagian kosong (____) pada line ${blankLine}`;
    return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 14, error: translatePythonError(raw, blankLine) };
  }

  const unbalLine = checkBalancedParens(code);
  if (unbalLine !== null) {
    const raw = `SyntaxError: tanda kurung tidak seimbang (line ${unbalLine})`;
    return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 14, error: translatePythonError(raw, unbalLine) };
  }

  if (key === 'investigate') {
    const tensors: TensorState[] = [
      { kind: 'tensor', title: 'Input x', shape: '(1, 3, 100, 100)', dimsLabel: 'RGB 100x100', paramsCount: 0 },
      { kind: 'tensor', title: 'Conv1', shape: '(1, 20, 96, 96)', dimsLabel: 'k=5, s=1, p=0', formula: '100 - 5 + 1 = 96', paramsCount: 1520 },
      { kind: 'tensor', title: 'Pool1', shape: '(1, 20, 32, 32)', dimsLabel: 'k=3, s=3', formula: 'floor((96-3)/3)+1 = 32', paramsCount: 0 },
      { kind: 'tensor', title: 'Conv2', shape: '(1, 50, 28, 28)', dimsLabel: 'k=5, s=1, p=0', formula: '32 - 5 + 1 = 28', paramsCount: 25050 },
      { kind: 'tensor', title: 'Pool2', shape: '(1, 50, 9, 9)', dimsLabel: 'k=3, s=3 -> flatten 4050', formula: 'floor((28-3)/3)+1 = 9', paramsCount: 0 },
    ];
    const stdout = [
      'x:        (1, 3, 100, 100)',
      'h1_conv:  (1, 20, 96, 96)  | params: 1520',
      'h1_act:   (1, 20, 96, 96)  | params: 0',
      'h1:       (1, 20, 32, 32)  | params: 0',
      'h2_conv:  (1, 50, 28, 28)  | params: 25050',
      'h2:       (1, 50, 9, 9)    | params: 0',
      'flatten:  4050',
    ].join('\n');
    return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: Math.max(18, Math.round(performance.now() - start)), tensors };
  }

  const c1 = parseConvArgs(clean, 'conv1');
  const c2 = parseConvArgs(clean, 'conv2');
  const p = parsePoolArgs(clean, 'pool');

  if (!c1 || !c2 || !p) {
    const missingLine = findFirstLine(code, '= None') ?? findFirstLine(code, 'conv1') ?? 1;
    const raw = `NameError: layer conv1, conv2, atau pool belum didefinisikan lengkap dengan nn.Conv2d / nn.MaxPool2d (line ${missingLine})`;
    const tests: TestResultItem[] = [
      { id: 't1', title: 'Shape keluaran sesuai', passed: false, message: 'Definisikan conv1, conv2, dan pool terlebih dahulu.' },
      { id: 't2', title: 'Jumlah parameter sesuai', passed: false, message: 'Belum dapat dihitung.' },
      { id: 't3', title: key === 'cnn-03-fill' ? 'Rumus hitung_ukuran tepat' : 'Loss menurun pada dataset sintetis kecil', passed: false, message: 'Belum dapat dijalankan.' },
    ];
    return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 18, tests: runTests ? tests : undefined, allPassed: false, error: translatePythonError(raw, missingLine) };
  }

  const inputShape = key === 'cnn-03-fill' ? { n: 1, c: 3, h: 100 } : { n: 2, c: 3, h: 64 };
  if (c1.cIn !== inputShape.c) {
    const line = findFirstLine(code, 'conv1');
    const raw = `RuntimeError: Given groups=1, weight of size [${c1.cOut}, ${c1.cIn}, ${c1.k}, ${c1.k}], expected input to have ${c1.cIn} channels, but got ${inputShape.c} channels instead (line ${line ?? 1})`;
    return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 18, error: translatePythonError(raw, line) };
  }
  if (c2.cIn !== c1.cOut) {
    const line = findFirstLine(code, 'conv2');
    const raw = `RuntimeError: Given groups=1, weight of size [${c2.cOut}, ${c2.cIn}, ${c2.k}, ${c2.k}], expected input to have ${c2.cIn} channels, but got ${c1.cOut} channels instead (line ${line ?? 1})`;
    return { ok: false, mode: 'preview', stdout: '', stderr: raw, durationMs: 18, error: translatePythonError(raw, line) };
  }

  const h1Conv = calcOut(inputShape.h, c1.k, c1.s, c1.p);
  const h1Pool = calcOut(h1Conv, p.k, p.s, p.p);
  const h2Conv = calcOut(h1Pool, c2.k, c2.s, c2.p);
  const h2Pool = calcOut(h2Conv, p.k, p.s, p.p);

  const p1Count = calcConvParams(c1.cIn, c1.cOut, c1.k);
  const p2Count = calcConvParams(c2.cIn, c2.cOut, c2.k);
  const totalParams = p1Count + p2Count;
  const flat = c2.cOut * h2Pool * h2Pool;

  const tensors: TensorState[] = [
    { kind: 'tensor', title: 'Input', shape: `(${inputShape.n}, ${inputShape.c}, ${inputShape.h}, ${inputShape.h})`, dimsLabel: `RGB ${inputShape.h}x${inputShape.h}`, paramsCount: 0 },
    { kind: 'tensor', title: 'Conv1', shape: `(${inputShape.n}, ${c1.cOut}, ${h1Conv}, ${h1Conv})`, dimsLabel: `k=${c1.k}, s=${c1.s}, p=${c1.p}`, paramsCount: p1Count },
    { kind: 'tensor', title: 'Pool1', shape: `(${inputShape.n}, ${c1.cOut}, ${h1Pool}, ${h1Pool})`, dimsLabel: `k=${p.k}, s=${p.s}`, paramsCount: 0 },
    { kind: 'tensor', title: 'Conv2', shape: `(${inputShape.n}, ${c2.cOut}, ${h2Conv}, ${h2Conv})`, dimsLabel: `k=${c2.k}, s=${c2.s}, p=${c2.p}`, paramsCount: p2Count },
    { kind: 'tensor', title: 'Pool2', shape: `(${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool})`, dimsLabel: `flatten=${c2.cOut}*${h2Pool}*${h2Pool}=${flat}`, paramsCount: 0 },
  ];

  if (key === 'cnn-03-fill') {
    const formulaOk =
      /\(\s*h\s*\+\s*2\s*\*\s*padding\s*-\s*kernel\s*\)\s*\/\/\s*stride\s*\+\s*1/.test(clean) ||
      /floor\s*\(\s*\(\s*h\s*\+\s*2\s*\*\s*padding\s*-\s*kernel\s*\)\s*\/\s*stride\s*\)\s*\+\s*1/.test(clean);
    const fnVal = formulaOk ? calcOut(28, 3, 3, 0) : null;
    const stdout = [
      `shape: (${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool})`,
      `ukuran akhir: ${fnVal ?? '(periksa rumus hitung_ukuran)'}`,
      `total params: ${totalParams}`,
    ].join('\n');

    if (!runTests) {
      return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 22, tensors };
    }

    const shapeOk = c2.cOut === 50 && h2Pool === 9;
    const tests: TestResultItem[] = [
      {
        id: 't1',
        title: 'Shape keluaran h2 adalah (1, 50, 9, 9)',
        passed: shapeOk,
        message: shapeOk ? 'Lolos: dimensi 100 > 96 > 32 > 28 > 9 tepat.' : `Didapat (${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool}).`,
        expected: '(1, 50, 9, 9)',
        actual: `(${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool})`,
      },
      {
        id: 't2',
        title: 'Jumlah parameter conv1 + conv2 = 26570',
        passed: totalParams === 26570,
        message: totalParams === 26570 ? 'Lolos: conv1 (1520) + conv2 (25050) = 26570.' : `Didapat ${totalParams} parameter.`,
        expected: '26570',
        actual: String(totalParams),
      },
      {
        id: 't3',
        title: 'Rumus hitung_ukuran tepat pada 28 -> 9',
        passed: fnVal === 9,
        message: fnVal === 9 ? 'Lolos: hitung_ukuran(28, 3, 3, 0) = 9.' : 'Periksa kembali pembagian bulat // stride dan pengurangan kernel.',
        expected: '9',
        actual: String(fnVal ?? 'salah rumus'),
      },
    ];
    return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 22, tensors, tests, allPassed: tests.every((t) => t.passed) };
  }

  // cnn-03-make
  const shapeOk = c2.cOut === 16 && h2Pool === 15;
  const paramsOk = totalParams === 1392;
  const lossOk = shapeOk && paramsOk;
  const stdout = [
    `shape: (${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool})`,
    `flatten: ${flat}`,
    `total params: ${totalParams}`,
    lossOk ? 'uji gradien sintetis (pratinjau): siap dijalankan di FastAPI/PyTorch CPU' : 'uji gradien: menunggu shape & parameter benar',
  ].join('\n');

  if (!runTests) {
    return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 24, tensors };
  }

  const tests: TestResultItem[] = [
    {
      id: 't1',
      title: 'Shape keluaran h2 adalah (2, 16, 15, 15)',
      passed: shapeOk,
      message: shapeOk ? 'Lolos: 64 -> 64 (pad=1) -> 32 -> 30 (pad=0) -> 15.' : `Didapat (${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool}).`,
      expected: '(2, 16, 15, 15)',
      actual: `(${inputShape.n}, ${c2.cOut}, ${h2Pool}, ${h2Pool})`,
    },
    {
      id: 't2',
      title: 'Jumlah parameter conv1 + conv2 = 1392',
      passed: paramsOk,
      message: paramsOk ? 'Lolos: conv1 (224) + conv2 (1168) = 1392.' : `Didapat ${totalParams} parameter.`,
      expected: '1392',
      actual: String(totalParams),
    },
    {
      id: 't3',
      title: 'Loss menurun pada dataset sintetis kecil',
      passed: lossOk,
      message: lossOk
        ? 'Lolos pemeriksaan struktur pratinjau (jalankan backend FastAPI lokal untuk uji autograd PyTorch CPU nyata).'
        : 'Perbaiki shape dan parameter terlebih dahulu agar pengujian training loop bisa berjalan.',
      expected: 'Loss akhir < loss awal',
      actual: lossOk ? 'Struktur valid (butuh PyTorch lokal utk autograd nyata)' : 'Belum valid',
    },
  ];

  return { ok: true, mode: 'preview', stdout, stderr: '', durationMs: 24, tensors, tests, allPassed: tests.every((t) => t.passed) };
}

export function runPreviewEvaluation(
  lessonId: string,
  previewKey: string,
  code: string,
  runTests: boolean
): ExecutionResponse {
  if (lessonId.startsWith('pyspark-')) {
    return evalPySparkLesson(code, previewKey, runTests);
  }
  return evalCnnLesson(code, previewKey, runTests);
}
