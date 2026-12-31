"""Harness tes berbasis hasil untuk pelajaran PySpark 2 dan CNN 3."""

import json
import re
from typing import Optional, Tuple

RESULT_MARKER = "__LAB_RESULT_JSON__"


def wrap_test_script(lesson_id: str, exercise_id: str, user_code: str) -> Tuple[Optional[str], bool]:
    """Mengembalikan (script_terbungkus, is_pyspark). None jika belum ada harness."""
    if lesson_id == "pyspark-02" and exercise_id == "pyspark-02-fill":
        harness = f"""
import json
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.master('local[*]').appName('uji_pyspark_02_fill').getOrCreate()
spark.sparkContext.setLogLevel('ERROR')
rows = [
    (1, 'A', 2, 15000),
    (2, 'B', 1, 25000),
    (3, 'A', 4, 12000),
    (4, 'C', 3, 18000),
    (5, 'B', 2, 22000),
]
df = spark.createDataFrame(rows, ['id', 'kategori', 'qty', 'harga'])

try:
{chr(10).join('    ' + line for line in user_code.splitlines())}
    collected = [(r['kategori'], int(r['total'])) for r in hasil.collect()] if 'total' in hasil.columns else []
    cols = list(hasil.columns)
    expected = [('C', 54000), ('B', 44000), ('A', 30000)]
    tests = [
        {{
            'id': 't1',
            'title': 'Jumlah baris hasil = 3 kategori',
            'passed': hasil.count() == 3,
            'message': 'Lolos: 3 kategori ditemukan.' if hasil.count() == 3 else f'Didapat {{hasil.count()}} baris.',
            'expected': '3 baris',
            'actual': f'{{hasil.count()}} baris',
        }},
        {{
            'id': 't2',
            'title': 'Kolom hasil adalah kategori dan total',
            'passed': cols == ['kategori', 'total'],
            'message': 'Lolos: nama kolom tepat.' if cols == ['kategori', 'total'] else f'Kolom saat ini: {{cols}}.',
            'expected': 'kategori, total',
            'actual': ', '.join(cols),
        }},
        {{
            'id': 't3',
            'title': 'Nilai dan urutan menurun sesuai: C=54000, B=44000, A=30000',
            'passed': collected == expected,
            'message': 'Lolos: nilai dan urutan tepat.' if collected == expected else f'Didapat {{collected}}.',
            'expected': str(expected),
            'actual': str(collected),
        }},
    ]
    table = {{'kind': 'table', 'title': 'Hasil eksekusi PySpark nyata', 'columns': cols, 'rows': [list(r) for r in hasil.collect()]}}
    print('{RESULT_MARKER}' + json.dumps({{'tests': tests, 'table': table}}))
finally:
    spark.stop()
"""
        return harness, True

    if lesson_id == "pyspark-02" and exercise_id == "pyspark-02-make":
        harness = f"""
import json
from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.master('local[*]').appName('uji_pyspark_02_make').getOrCreate()
spark.sparkContext.setLogLevel('ERROR')
rows_toko = [
    (1, 'Minuman', 5, 8000),
    (2, 'Makanan', 2, 25000),
    (3, 'Minuman', 1, 12000),
    (4, 'Alat', 3, 20000),
    (5, 'Makanan', 4, 15000),
    (6, 'Alat', 1, 35000),
]
df_toko = spark.createDataFrame(rows_toko, ['id', 'kategori', 'qty', 'harga'])

try:
{chr(10).join('    ' + line for line in user_code.splitlines())}
    if hasil is None:
        raise ValueError('Variabel hasil masih None.')
    cols = list(hasil.columns)
    raw_rows = [list(r) for r in hasil.collect()]
    expected_cols = ['kategori', 'total_nilai', 'total_qty', 'jumlah_trx']
    expected_rows = [
        ['Makanan', 110000, 6, 2],
        ['Alat', 60000, 3, 1],
        ['Minuman', 40000, 5, 1],
    ]
    total_trx = sum(int(r[3]) for r in raw_rows) if cols == expected_cols else 0
    tests = [
        {{
            'id': 't1',
            'title': 'Kolom ringkasan lengkap (4 kolom)',
            'passed': cols == expected_cols,
            'message': 'Lolos: seluruh kolom alias sesuai.' if cols == expected_cols else f'Kolom didapat: {{cols}}.',
            'expected': ', '.join(expected_cols),
            'actual': ', '.join(cols),
        }},
        {{
            'id': 't2',
            'title': 'Filter tepat membuang transaksi < 40000',
            'passed': total_trx == 4 and len(raw_rows) == 3,
            'message': 'Lolos: 4 transaksi tersisa.' if total_trx == 4 else f'Total transaksi tersisa: {{total_trx}}.',
            'expected': '4 transaksi (3 kategori)',
            'actual': f'{{total_trx}} transaksi',
        }},
        {{
            'id': 't3',
            'title': 'Nilai & urutan sesuai: Makanan 110000, Alat 60000, Minuman 40000',
            'passed': raw_rows == expected_rows,
            'message': 'Lolos: semua nilai dan urutan sesuai.' if raw_rows == expected_rows else f'Didapat {{raw_rows}}.',
            'expected': str(expected_rows),
            'actual': str(raw_rows),
        }},
    ]
    table = {{'kind': 'table', 'title': 'Hasil ringkasan df_toko (PySpark nyata)', 'columns': cols, 'rows': raw_rows}}
    print('{RESULT_MARKER}' + json.dumps({{'tests': tests, 'table': table}}))
finally:
    spark.stop()
"""
        return harness, True

    if lesson_id == "cnn-03" and exercise_id == "cnn-03-fill":
        harness = f"""
import json
import torch
import torch.nn as nn

{user_code}

shape_ok = tuple(h2.shape) == (1, 50, 9, 9)
total_params = sum(p.numel() for p in list(conv1.parameters()) + list(conv2.parameters()))
calc_val = hitung_ukuran(28, 3, 3, 0)
tests = [
    {{
        'id': 't1',
        'title': 'Shape keluaran h2 adalah (1, 50, 9, 9)',
        'passed': shape_ok,
        'message': 'Lolos: dimensi spasial sesuai.' if shape_ok else f'Didapat {{tuple(h2.shape)}}.',
        'expected': '(1, 50, 9, 9)',
        'actual': str(tuple(h2.shape)),
    }},
    {{
        'id': 't2',
        'title': 'Jumlah parameter conv1 + conv2 = 26570',
        'passed': total_params == 26570,
        'message': 'Lolos: total parameter tepat.' if total_params == 26570 else f'Didapat {{total_params}}.',
        'expected': '26570',
        'actual': str(total_params),
    }},
    {{
        'id': 't3',
        'title': 'Rumus hitung_ukuran tepat pada 28 -> 9',
        'passed': calc_val == 9,
        'message': 'Lolos: hitung_ukuran(28, 3, 3, 0) == 9.' if calc_val == 9 else f'Didapat {{calc_val}}.',
        'expected': '9',
        'actual': str(calc_val),
    }},
]
tensors = [
    {{'kind': 'tensor', 'title': 'Output h2', 'shape': str(tuple(h2.shape)), 'dimsLabel': 'Batch, Channel, H, W', 'paramsCount': total_params}},
]
print('{RESULT_MARKER}' + json.dumps({{'tests': tests, 'tensors': tensors}}))
"""
        return harness, False

    if lesson_id == "cnn-03" and exercise_id == "cnn-03-make":
        harness = f"""
import json
import torch
import torch.nn as nn

torch.manual_seed(42)

{user_code}

shape_ok = tuple(h2.shape) == (2, 16, 15, 15)
total_params = sum(p.numel() for p in list(conv1.parameters()) + list(conv2.parameters()))
params_ok = total_params == 1392

# Uji penurunan loss nyata pada 8 sampel sintetis kecil (CPU, 2 kelas bentuk sederhana)
loss_drop_ok = False
loss_msg = 'Shape belum sesuai sehingga training uji dilewati.'
loss_actual = 'dilewati'
if shape_ok:
    flat_dim = h2.numel() // h2.shape[0]
    head = nn.Linear(flat_dim, 2)
    params = list(conv1.parameters()) + list(conv2.parameters()) + list(head.parameters())
    opt = torch.optim.Adam(params, lr=0.01)
    crit = nn.CrossEntropyLoss()

    X_syn = torch.zeros(8, 3, 64, 64)
    y_syn = torch.tensor([0, 0, 0, 0, 1, 1, 1, 1])
    X_syn[:4, 0, 16:48, 16:48] = 1.0  # kotak merah
    X_syn[4:, 2, 24:40, 8:56] = 1.0   # garis biru horizontal

    losses = []
    for _ in range(8):
        opt.zero_grad()
        z = torch.relu(conv1(X_syn))
        z = pool(z)
        z = torch.relu(conv2(z))
        z = pool(z)
        logits = head(z.flatten(1))
        loss = crit(logits, y_syn)
        loss.backward()
        opt.step()
        losses.append(float(loss.item()))

    loss_drop_ok = losses[-1] < losses[0]
    loss_actual = f'awal {{losses[0]:.4f}} -> akhir {{losses[-1]:.4f}}'
    loss_msg = (
        f'Lolos: loss turun ({{loss_actual}}).'
        if loss_drop_ok
        else f'Loss tidak turun ({{loss_actual}}).'
    )

tests = [
    {{
        'id': 't1',
        'title': 'Shape keluaran h2 adalah (2, 16, 15, 15)',
        'passed': shape_ok,
        'message': 'Lolos: dimensi spasial sesuai.' if shape_ok else f'Didapat {{tuple(h2.shape)}}.',
        'expected': '(2, 16, 15, 15)',
        'actual': str(tuple(h2.shape)),
    }},
    {{
        'id': 't2',
        'title': 'Jumlah parameter conv1 + conv2 = 1392',
        'passed': params_ok,
        'message': 'Lolos: total parameter tepat.' if params_ok else f'Didapat {{total_params}}.',
        'expected': '1392',
        'actual': str(total_params),
    }},
    {{
        'id': 't3',
        'title': 'Loss menurun pada dataset sintetis kecil',
        'passed': loss_drop_ok,
        'message': loss_msg,
        'expected': 'Loss akhir < loss awal',
        'actual': loss_actual,
    }},
]
tensors = [
    {{'kind': 'tensor', 'title': 'Output h2', 'shape': str(tuple(h2.shape)), 'dimsLabel': 'Batch=2, C=16, 15x15', 'paramsCount': total_params}},
]
print('{RESULT_MARKER}' + json.dumps({{'tests': tests, 'tensors': tensors}}))
"""
        return harness, False

    return None, False


def extract_result_payload(stdout: str) -> Tuple[str, Optional[dict]]:
    """Pisahkan JSON marker hasil tes dari stdout biasa."""
    pattern = re.escape(RESULT_MARKER) + r"(\{.*\})\s*$"
    match = re.search(pattern, stdout, re.DOTALL)
    if not match:
        return stdout, None
    clean_stdout = stdout[: match.start()].rstrip()
    try:
        payload = json.loads(match.group(1))
    except json.JSONDecodeError:
        return clean_stdout, None
    return clean_stdout, payload
