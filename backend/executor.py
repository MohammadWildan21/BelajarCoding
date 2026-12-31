"""Eksekutor kode Python dalam subprocess terpisah dengan batas waktu dan memori."""

import os
import resource
import shutil
import subprocess
import sys
import tempfile
import time
from typing import Tuple

MAX_CODE_CHARS = 20_000
MAX_OUTPUT_CHARS = 50_000
DEFAULT_TIMEOUT_SECONDS = int(os.environ.get("EXEC_TIMEOUT_SECONDS", "25"))
DEFAULT_MEMORY_MB = int(os.environ.get("EXEC_MEMORY_LIMIT_MB", "1536"))


def _make_limits(timeout_seconds: int, memory_mb: int, limit_address_space: bool):
    def _apply():
        # Batasi waktu CPU sesuai timeout + sedikit toleransi I/O
        resource.setrlimit(resource.RLIMIT_CPU, (timeout_seconds + 2, timeout_seconds + 2))
        if limit_address_space:
            mem_bytes = memory_mb * 1024 * 1024
            try:
                resource.setrlimit(resource.RLIMIT_AS, (mem_bytes, mem_bytes))
            except (ValueError, OSError):
                # Beberapa kernel/runtime JVM tidak mengizinkan RLIMIT_AS ketat
                pass
        # Hindari core dump besar
        try:
            resource.setrlimit(resource.RLIMIT_CORE, (0, 0))
        except (ValueError, OSError):
            pass

    return _apply


def _build_env(workdir: str) -> dict:
    env = {
        "PATH": os.environ.get("PATH", "/usr/local/bin:/usr/bin:/bin"),
        "HOME": workdir,
        "TMPDIR": workdir,
        "PYTHONUNBUFFERED": "1",
        "PYTHONDONTWRITEBYTECODE": "1",
        "PYSPARK_PYTHON": sys.executable,
        "PYSPARK_DRIVER_PYTHON": sys.executable,
        "OMP_NUM_THREADS": "2",
        "OPENBLAS_NUM_THREADS": "2",
    }
    if os.environ.get("JAVA_HOME"):
        env["JAVA_HOME"] = os.environ["JAVA_HOME"]
    return env


def run_isolated_python(
    script_source: str,
    timeout_seconds: int = DEFAULT_TIMEOUT_SECONDS,
    memory_mb: int = DEFAULT_MEMORY_MB,
    is_pyspark: bool = False,
) -> Tuple[int, str, str, int]:
    """Jalankan skrip Python dalam proses & direktori sementara terpisah.

    Catatan keamanan: isolasi ini ditujukan untuk pemakaian lokal di 127.0.0.1.
    Ini BUKAN sandbox kernel penuh (tidak aman untuk dipublikasikan ke internet).
    """
    if len(script_source) > MAX_CODE_CHARS:
        return (
            1,
            "",
            f"ValueError: Panjang kode melebihi batas {MAX_CODE_CHARS} karakter.",
            0,
        )

    workdir = tempfile.mkdtemp(prefix="lab_ipsd_")
    script_path = os.path.join(workdir, "submission.py")
    start = time.monotonic()
    try:
        with open(script_path, "w", encoding="utf-8") as fh:
            fh.write(script_source)

        # JVM PySpark melakukan mmap ruang alamat virtual besar, sehingga
        # RLIMIT_AS ketat bisa memicu crash JVM; batas memori utama dijaga Docker.
        proc = subprocess.Popen(
            [sys.executable, "-I", script_path],
            cwd=workdir,
            env=_build_env(workdir),
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            preexec_fn=_make_limits(
                timeout_seconds=timeout_seconds,
                memory_mb=memory_mb,
                limit_address_space=not is_pyspark,
            ),
        )
        try:
            stdout, stderr = proc.communicate(timeout=timeout_seconds)
            code = proc.returncode
        except subprocess.TimeoutExpired:
            proc.kill()
            stdout, stderr = proc.communicate()
            code = 124
            stderr = (
                f"{stderr}\nTimeoutError: Eksekusi dihentikan karena melewati batas waktu {timeout_seconds} detik."
            ).strip()

        duration_ms = int((time.monotonic() - start) * 1000)
        return (
            code,
            (stdout or "")[:MAX_OUTPUT_CHARS],
            (stderr or "")[:MAX_OUTPUT_CHARS],
            duration_ms,
        )
    finally:
        shutil.rmtree(workdir, ignore_errors=True)
