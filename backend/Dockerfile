# FindBack Pakistan backend — production image (Render Docker deploy)
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Install dependencies first (better layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Run as non-root; uploads dir exists for PHOTO_STORAGE=file fallback
RUN useradd --create-home appuser && mkdir -p uploads && chown -R appuser:appuser /app
USER appuser

# Render provides $PORT; default 8000 for local docker runs.
EXPOSE 8000

# Apply migrations, then serve (no --reload in production).
CMD ["sh", "-c", "python -m alembic upgrade head && python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
