# Rencana Arsitektur — Lab Data IPSD

## 1. Struktur Folder

```text
/
  index.html                  # Judul & font Plus Jakarta Sans + IBM Plex Mono
  metadata.json               # Metadata aplikasi
  vite.config.ts              # Vite + proxy /api -> http://127.0.0.1:8000
  src/
    App.tsx                   # Ruang kerja 3 panel desktop & tab ponsel
    index.css                 # Tailwind v4 + mode terang/gelap + ukuran kode 14px
    content/
      schema.ts               # Skema TypeScript untuk kurikulum, pelajaran, progres
      curriculum.json         # Indeks 14 pelajaran (8 PySpark, 6 CNN)
      lessons/
        pyspark-02.json       # Pelajaran PySpark 2 (selesai penuh)
        cnn-03.json           # Pelajaran CNN 3 (selesai penuh)
    components/
      Header.tsx              # Header 1 baris (menu, status backend, tema)
      Sidebar.tsx             # Daftar pelajaran 2 jalur + drawer ponsel
      StageBar.tsx            # Indikator 6 tahap & porsi 20/30/50
      FlowDiagram.tsx         # Diagram alur data/dimensi SVG
      DataTableView.tsx       # Tabel DataFrame & tampilan shape tensor
      CodeEditor.tsx          # Editor CodeMirror 6 (klik baris & sorot error)
      StageViews.tsx          # Tampilan Tahap 1–6 (PRIMM + Parsons + hint)
      OutputPanel.tsx         # Output konsol, hasil tes, & error sederhana
      MobileTabs.tsx          # Tab Materi / Kode / Output di layar < 1024px
    lib/
      lessonUtils.ts          # Logika murni tahap, urutan Parsons, hitung waktu
      errorTranslator.ts      # Penerjemah error Python/PySpark/PyTorch
      previewEvaluator.ts     # Evaluator pratinjau deterministik (tanpa backend)
      runnerClient.ts         # Klien FastAPI lokal + fallback pratinjau jujur
      storage.ts              # Simpan progres, draf kode, dan tema di localStorage
      lessonUtils.test.ts     # Unit test (node:test via tsx)
  backend/
    main.py                   # FastAPI: /api/health, /api/execute, /api/test
    executor.py               # Eksekusi subprocess terpisah + batas waktu/memori
    test_runner.py            # Harness tes berbasis hasil (PySpark & PyTorch CPU)
    error_translator.py       # Penerjemah error di sisi server
    requirements.txt          # Versi library dikunci
    Dockerfile                # python:3.11-slim + Java 17 + PySpark + PyTorch CPU
    docker-compose.yml        # Port hanya 127.0.0.1:8000:8000
  data/
    generate_synthetic.py     # Generator dataset sintetis 5 kelas 80/20 berstrata
    README.md                 # Panduan unduh dataset Kaggle dino ke data/dino/
```

## 2. Kontrak API Backend (`127.0.0.1:8000`)

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Mengembalikan `{ status: "ok", engine, local_only: true }`. |
| `POST` | `/api/execute` | Menjalankan kode Python/PySpark/PyTorch CPU di subprocess terpisah. Input: `{ lesson_id, exercise_id?, code }`. |
| `POST` | `/api/test` | Menjalankan harness tes berbasis hasil (>= 3 tes). Mengembalikan `stdout`, `tests[]`, `allPassed`, `table`/`tensors`, dan `error` sederhana. |

## 3. Skema JSON Pelajaran (Ringkas)

Setiap file `src/content/lessons/<id>.json` mengikuti `LessonData` di `src/content/schema.ts`:
- Metadata: `id`, `track` (`pyspark` | `cnn`), `order`, `title`, `sourceReference`, `durationMinutes` (total 30 mnt: teori 6 / 20%, prediksi 2 + bedah 7 / 30%, alur 4 + lengkapi 5 + buat 6 / 50%).
- `stages.theory`: `summary` (maks. 200 kata), `diagramTitle`, `diagramType`, `diagramNodes[]`, `calloutNote?`, `check`.
- `stages.predict`: `prompt`, `code`, `options[]`, `correctOptionId`, `actualOutput`, `explanation`.
- `stages.investigate`: `prompt`, `code`, `runOutput`, `blocks[]` (masing-masing punya `startLine`, `endLine`, `whatItDoes`, `whyNeeded`, `librarySyntax`, `dataBefore?`, `dataAfter`), `resultTable?` / `resultTensors?`.
- `stages.algorithm`: `steps[]` + `correctStepOrder[]` dan `codeSnippets[]` + `correctCodeOrder[]` (Parsons).
- `stages.fillCode` & `stages.modifyMake`: `inputSpec`, `processSteps[]`, `expectedOutputSpec`, `starterCode`, `solutionCode`, `hints` (3 tingkat), `tests[]` (>= 3 tes berbasis hasil).
