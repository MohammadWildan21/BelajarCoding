FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DEBIAN_FRONTEND=noninteractive

# Pasang Java 17 (wajib untuk PySpark) dan alat dasar minimal
RUN apt-get update && \
    apt-get install -y --no-install-recommends openjdk-17-jre-headless procps && \
    rm -rf /var/lib/apt/lists/*

ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64
ENV PYSPARK_PYTHON=/usr/local/bin/python3
ENV PYSPARK_DRIVER_PYTHON=/usr/local/bin/python3

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY error_translator.py executor.py test_runner.py main.py ./

# Jalankan sebagai pengguna non-root
RUN useradd --create-home --shell /bin/bash labuser && \
    chown -R labuser:labuser /app
USER labuser

EXPOSE 8000

# Bind default ke 127.0.0.1 untuk pemakaian lokal.
# Saat dijalankan lewat docker-compose, override UVICORN_HOST=0.0.0.0
# sambil memetakan port host HANYA ke 127.0.0.1:8000:8000.
ENV UVICORN_HOST=127.0.0.1
ENV UVICORN_PORT=8000
CMD ["sh", "-c", "uvicorn main:app --host ${UVICORN_HOST} --port ${UVICORN_PORT}"]
