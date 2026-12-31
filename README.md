# Lab Data IPSD — Belajar CNN (PyTorch) & PySpark

Website belajar coding berbahasa Indonesia untuk mahasiswa yang sudah memahami dasar Python, dengan porsi waktu **Teori 20% (6 mnt) · Contoh Kode 30% (9 mnt) · Latihan 50% (15 mnt)** per pelajaran.

> **PERINGATAN KEAMANAN — HANYA UNTUK PEMAKAIAN LOKAL**
> Aplikasi dan backend FastAPI di repositori ini **belum aman untuk dipublikasikan ke internet publik**.
> Server menjalankan kode Python secara langsung melalui subprocess lokal yang di-bind ke `127.0.0.1:8000` tanpa sistem akun, rate limiting, atau isolasi kernel penuh (seperti Firecracker/gVisor). Gunakan hanya di komputer pribadi Anda sendiri dan jangan ekspos port `8000` ke LAN atau internet.

## Status Materi Saat Ini
Sesuai tahapan pengembangan, **2 pelajaran telah selesai penuh** untuk diuji terlebih dahulu sebelum membuat 12 pelajaran lainnya:
- **PySpark Pelajaran 2**: `select`, `filter`, `withColumn`, `groupBy` (`src/content/lessons/pyspark-02.json`)
- **CNN Pelajaran 3**: `Conv2d`, `ReLU`, `MaxPool`, dan hitungan ukuran `100 > 96 > 32 > 28 > 9` (`src/content/lessons/cnn-03.json`)

## Cara Menjalankan di Komputer Lokal

### 1. Frontend (React + TypeScript + Vite + CodeMirror)
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`. Jika backend FastAPI belum berjalan, aplikasi tetap dapat dipakai dalam **Mode pratinjau deterministik** (ditandai jelas di header dan panel output).

### 2. Backend Lokal (FastAPI + PySpark + PyTorch CPU)
Opsi disarankan menggunakan Docker (sudah berisi Java 17 dan versi library dikunci):
```bash
cd backend
docker compose up --build
```
Port hanya dipetakan ke **`127.0.0.1:8000:8000`**.

Opsi tanpa Docker (pastikan Java 17 dan Python 3.11 terpasang):
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```

### 3. Dataset CNN
Lihat instruksi lengkap di `data/README.md`:
- Unduh **simple dinosurus dataset** (Kaggle, 5 kelas) ke `data/dino/`.
- Atau buat dataset sintetis kecil untuk tes otomatis:
```bash
python3 data/generate_synthetic.py
```

## Menjalankan Pengujian
```bash
npx tsx --test src/lib/lessonUtils.test.ts
python3 -m py_compile backend/*.py data/generate_synthetic.py
npm run build
```

## Progres & Penyimpanan
Semua progres tahap, draf kode, jumlah percobaan, petunjuk yang dibuka, dan pilihan tema terang/gelap disimpan di `localStorage` peramban.
