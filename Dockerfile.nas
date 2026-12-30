# Single-stage NAS build (skips node:20-alpine, uses pre-built frontend/dist)
FROM python:3.12-slim
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DATA_DIR=/app/data \
    MOUNT_DIR=/app/mount

COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -i https://pypi.tuna.tsinghua.edu.cn/simple -r backend/requirements.txt

COPY backend/ ./backend/

RUN mkdir -p /app/data/media/audio /app/data/media/images /app/mount/poem_audio /app/frontend/dist

EXPOSE 8080

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8080", "--app-dir", "backend"]
