"""Penerjemah pesan error Python/PySpark/PyTorch ke bahasa Indonesia sederhana."""

import re
from typing import Optional


def translate_error(raw_error: str, fallback_line: Optional[int] = None) -> dict:
    line_match = re.search(r'line\s+(\d+)', raw_error, re.IGNORECASE)
    line_number = int(line_match.group(1)) if line_match else fallback_line

    if "____" in raw_error or "masih ada bagian kosong" in raw_error.lower():
        return {
            "simpleMessage": "Masih ada tanda kosong (____) yang belum diisi.",
            "suggestion": "Ganti seluruh tanda ____ dengan nama kolom, fungsi, atau angka sesuai langkah proses.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if "SyntaxError" in raw_error:
        return {
            "simpleMessage": "Penulisan sintaks Python belum lengkap atau tidak sesuai aturan.",
            "suggestion": "Periksa tanda kurung buka-tutup, tanda kutip string, titik dua (:), dan koma pada baris tersebut.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if "IndentationError" in raw_error:
        return {
            "simpleMessage": "Spasi indentasi pada baris kode tidak sejajar.",
            "suggestion": "Gunakan 4 spasi secara konsisten untuk isi fungsi atau blok kode.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if "NameError" in raw_error:
        m = re.search(r"name '([^']+)' is not defined", raw_error)
        name = m.group(1) if m else "variabel/fungsi"
        return {
            "simpleMessage": f"Nama '{name}' belum dikenal atau salah ketik.",
            "suggestion": f"Pastikan '{name}' sudah didefinisikan sebelumnya atau sudah diimpor.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if any(k in raw_error for k in ("AnalysisException", "UNRESOLVED_COLUMN", "cannot resolve")):
        return {
            "simpleMessage": "Nama kolom pada DataFrame PySpark tidak ditemukan.",
            "suggestion": "Periksa huruf besar/kecil nama kolom dan pastikan kolom turunan sudah dibuat dengan withColumn.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if any(k in raw_error for k in ("Cannot convert column into bool", "PySparkValueError")):
        return {
            "simpleMessage": "Operator logika filter PySpark keliru.",
            "suggestion": "Gunakan '&' (dan) atau '|' (atau) dengan tanda kurung pada setiap kondisi.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if any(k in raw_error for k in ("Given groups=1, weight of size", "expected input to have")):
        return {
            "simpleMessage": "Jumlah channel antar layer Conv2d tidak cocok.",
            "suggestion": "Samakan in_channels layer Conv2d berikutnya dengan out_channels layer sebelumnya.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if "TimeoutError" in raw_error or "batas waktu" in raw_error.lower():
        return {
            "simpleMessage": "Eksekusi kode melewati batas waktu lokal.",
            "suggestion": "Periksa apakah ada perulangan tanpa henti atau beban data terlalu besar.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    if "MemoryError" in raw_error:
        return {
            "simpleMessage": "Penggunaan memori melebihi batas aman proses lokal.",
            "suggestion": "Kurangi ukuran batch atau hindari membuat tensor/data yang terlalu besar.",
            "lineNumber": line_number,
            "rawError": raw_error,
        }

    return {
        "simpleMessage": "Terjadi kesalahan saat menjalankan kode.",
        "suggestion": "Periksa baris yang ditandai atau buka pesan error asli untuk detail lengkap.",
        "lineNumber": line_number,
        "rawError": raw_error,
    }
