FROM node:22-alpine AS frontend-build

WORKDIR /build/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

RUN apt-get update \
    && apt-get install -y --no-install-recommends gettext-base nginx supervisor \
    && rm -rf /var/lib/apt/lists/* /etc/nginx/sites-enabled/default

WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend/ ./backend/
COPY --from=frontend-build /build/frontend/dist/ /usr/share/nginx/html/
COPY deploy/nginx.conf.template /etc/nginx/templates/urbantwin.conf.template
COPY deploy/supervisord.conf /etc/supervisor/conf.d/urbantwin.conf
COPY deploy/start.sh /app/deploy/start.sh

# Keep all mutable application data beneath one mount point. The symlinks
# preserve the paths used by the existing application and Docker Compose setup.
RUN rm -rf /app/backend/data /app/backend/static/uploads /app/backend/generated \
    && mkdir -p /data /app/backend/static \
    && ln -s /data/database /app/backend/data \
    && ln -s /data/uploads /app/backend/static/uploads \
    && ln -s /data/generated /app/backend/generated \
    && chmod +x /app/deploy/start.sh

VOLUME ["/data"]
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen('http://127.0.0.1:' + os.getenv('PORT', '8080') + '/api/health', timeout=3)"

CMD ["/app/deploy/start.sh"]
