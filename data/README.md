# Folder Dataset CNN

## 1. Dataset Utama (Kaggle)
Unduh dataset **simple dinosurus dataset** (5 kelas) dari Kaggle secara manual, lalu ekstrak ke struktur folder berikut:

```text
data/
  dino/
    train/
      <kelas_1>/
      <kelas_2>/
      <kelas_3>/
      <kelas_4>/
      <kelas_5>/
    test/
      <kelas_1>/
      <kelas_2>/
      <kelas_3>/
      <kelas_4>/
      <kelas_5>/
```

Pastikan pemisahan train/test dilakukan **80/20 berstrata** sejak awal. Folder `test/` hanya dipakai saat evaluasi akhir dan **tidak boleh** dipakai untuk melatih model.

## 2. Dataset Sintetis Kecil (Tes Otomatis)
Jalankan generator lokal (membutuhkan `pillow==11.0.0`, sudah ada di `backend/requirements.txt`):

```bash
python3 data/generate_synthetic.py
```

Generator ini membuat 50 gambar RGB `100x100` (5 kelas bentuk sederhana: lingkaran, persegi, segitiga, silang, belah_ketupat) yang terbagi otomatis menjadi **40 gambar `train/`** dan **10 gambar `test/`** di `data/synthetic/`.
