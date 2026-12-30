FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PORT=8000

WORKDIR /app

# Create non-root runtime user
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser

COPY requirements.txt ./
RUN pip install --upgrade pip && pip install -r requirements.txt

COPY alembic.ini pyproject.toml start.sh ./
COPY alembic ./alembic
COPY app ./app

RUN mkdir -p /app/app/uploads && \
    chown -R appuser:appgroup /app && \
    chmod +x /app/start.sh

USER appuser

EXPOSE 8000

CMD ["/app/start.sh"]
