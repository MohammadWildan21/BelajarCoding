"""FastAPI backend lokal untuk Lab Data IPSD.

PERINGATAN KEAMANAN:
Aplikasi ini dirancang HANYA untuk pemakaian lokal pada 127.0.0.1.
Belum aman untuk dipublikasikan ke internet tanpa sandbox container per eksekusi,
autentikasi, pembatasan laju, dan isolasi jaringan ketat.
"""

import os
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from error_translator import translate_error
from executor import MAX_CODE_CHARS, run_isolated_python
from test_runner import extract_result_payload, wrap_test_script

app = FastAPI(
    title="Lab Data IPSD — Backend Lokal",
    version="1.0.0",
    docs_url="/api/docs",
)

allowed_origins = [
    origin.strip()
    for origin in os.environ.get(
        "ALLOWED_ORIGINS",
        "http://127.0.0.1:3000,http://localhost:3000,http://127.0.0.1:5173,http://localhost:5173",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)


class CodeRequest(BaseModel):
    lesson_id: str = Field(..., max_length=64)
    exercise_id: Optional[str] = Field(default=None, max_length=64)
    code: str = Field(..., max_length=MAX_CODE_CHARS)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "engine": "Python 3.11 · PySpark local[*] · PyTorch CPU",
        "local_only": True,
    }


@app.post("/api/execute")
def execute_code(req: CodeRequest):
    is_pyspark = req.lesson_id.startswith("pyspark-")
    returncode, stdout, stderr, duration_ms = run_isolated_python(
        req.code,
        is_pyspark=is_pyspark,
    )
    ok = returncode == 0
    return {
        "ok": ok,
        "mode": "fastapi",
        "stdout": stdout,
        "stderr": stderr,
        "durationMs": duration_ms,
        "error": None if ok else translate_error(stderr),
    }


@app.post("/api/test")
def test_code(req: CodeRequest):
    exercise_id = req.exercise_id or ""
    wrapped, is_pyspark = wrap_test_script(req.lesson_id, exercise_id, req.code)
    if wrapped is None:
        return execute_code(req)

    returncode, raw_stdout, stderr, duration_ms = run_isolated_python(
        wrapped,
        is_pyspark=is_pyspark,
    )
    stdout, payload = extract_result_payload(raw_stdout)

    if returncode != 0 or payload is None:
        return {
            "ok": False,
            "mode": "fastapi",
            "stdout": stdout,
            "stderr": stderr,
            "durationMs": duration_ms,
            "tests": [],
            "allPassed": False,
            "error": translate_error(stderr or "Eksekusi tes gagal tanpa output hasil."),
        }

    tests = payload.get("tests", [])
    return {
        "ok": True,
        "mode": "fastapi",
        "stdout": stdout,
        "stderr": stderr,
        "durationMs": duration_ms,
        "tests": tests,
        "allPassed": bool(tests) and all(bool(t.get("passed")) for t in tests),
        "table": payload.get("table"),
        "tensors": payload.get("tensors"),
        "error": None,
    }
