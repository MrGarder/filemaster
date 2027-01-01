FROM node:22-slim AS web
WORKDIR /web
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM python:3.12-slim
WORKDIR /srv
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend backend
COPY --from=web /web/out out
CMD uvicorn main:app --app-dir backend --host 0.0.0.0 --port ${PORT:-10000}
