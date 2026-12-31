import type { TranslatedError } from '../content/schema';

export function translatePythonError(rawError: string, fallbackLine: number | null = null): TranslatedError {
  const lineMatch = rawError.match(/line\s+(\d+)/i);
  const lineNumber = lineMatch ? Number(lineMatch[1]) : fallbackLine;

  if (/____/.test(rawError) || /masih ada bagian kosong/i.test(rawError)) {
    return {
      simpleMessage: 'Masih ada tanda kosong (____) yang belum diisi.',
      suggestion: 'Ganti seluruh tanda ____ dengan nama kolom, fungsi, atau angka yang tepat sesuai langkah proses.',
      lineNumber,
      rawError,
    };
  }

  if (/SyntaxError/i.test(rawError)) {
    return {
      simpleMessage: 'Penulisan sintaks Python belum lengkap atau tidak sesuai aturan.',
      suggestion: 'Periksa tanda kurung buka-tutup, tanda kutip string, titik dua (:), atau koma pada baris yang ditandai.',
      lineNumber,
      rawError,
    };
  }

  if (/IndentationError/i.test(rawError)) {
    return {
      simpleMessage: 'Spasi indentasi pada baris kode tidak sejajar.',
      suggestion: 'Gunakan 4 spasi secara konsisten untuk isi fungsi atau blok kode.',
      lineNumber,
      rawError,
    };
  }

  if (/NameError/i.test(rawError)) {
    const varMatch = rawError.match(/name '([^']+)' is not defined/i);
    const name = varMatch ? varMatch[1] : 'variabel/fungsi';
    return {
      simpleMessage: `Nama '${name}' belum dikenal atau salah ketik.`,
      suggestion: `Pastikan '${name}' sudah didefinisikan di atas atau sudah diimpor (misalnya F dari pyspark.sql.functions atau nn dari torch.nn).`,
      lineNumber,
      rawError,
    };
  }

  if (/AnalysisException|cannot resolve|UNRESOLVED_COLUMN/i.test(rawError)) {
    return {
      simpleMessage: 'Nama kolom pada DataFrame PySpark tidak ditemukan.',
      suggestion: 'Periksa ejaan nama kolom (huruf besar/kecil harus sama persis) dan pastikan kolom turunan sudah dibuat dengan withColumn sebelum dipakai.',
      lineNumber,
      rawError,
    };
  }

  if (/TypeError.*bool|PySparkValueError|Cannot convert column into bool/i.test(rawError)) {
    return {
      simpleMessage: 'Operator kondisi filter PySpark keliru.',
      suggestion: 'Gunakan operator & (dan) atau | (atau) dengan tanda kurung pada setiap syarat, misalnya (F.col("qty") >= 2) & (F.col("harga") >= 15000).',
      lineNumber,
      rawError,
    };
  }

  if (/RuntimeError.*channels|Expected.*channels|Given groups=1, weight of size/i.test(rawError)) {
    return {
      simpleMessage: 'Jumlah channel input dan output antar layer Conv2d tidak cocok.',
      suggestion: 'Pastikan in_channels pada layer Conv2d berikutnya sama persis dengan out_channels pada layer sebelumnya.',
      lineNumber,
      rawError,
    };
  }

  if (/ModuleNotFoundError/i.test(rawError)) {
    return {
      simpleMessage: 'Library Python yang dibutuhkan belum terpasang di environment ini.',
      suggestion: 'Jalankan backend FastAPI lokal menggunakan Dockerfile yang sudah menyediakan PySpark, PyTorch CPU, dan Java.',
      lineNumber,
      rawError,
    };
  }

  if (/TimeoutError|batas waktu/i.test(rawError)) {
    return {
      simpleMessage: 'Eksekusi melewati batas waktu lokal.',
      suggestion: 'Periksa apakah ada perulangan tanpa henti atau ukuran data/epoch terlalu besar untuk CPU lokal.',
      lineNumber,
      rawError,
    };
  }

  return {
    simpleMessage: 'Terjadi kesalahan saat menjalankan kode.',
    suggestion: 'Baca nomor baris yang ditandai, periksa input serta nama fungsi, atau buka pesan asli di bawah untuk detail teknis.',
    lineNumber,
    rawError,
  };
}
