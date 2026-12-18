FROM python:3.12-slim
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt gunicorn \
    && useradd -m appuser \
    && mkdir -p /app/instance/geomservice \
    && chown -R appuser:appuser /app/instance

COPY main.py *.json ./
COPY templates/ templates/
COPY desktop/ desktop/
COPY geomservice/ geomservice/
COPY tools/sync_lives.py tools/
USER appuser
RUN python tools/sync_lives.py && python -c "from main import app; assert app.test_client().get('/').status_code == 200"

EXPOSE 8050
CMD ["gunicorn", "--bind", "0.0.0.0:8050", "--workers", "4", "--timeout", "120", "main:app"]
