# Multi-stage ARM64-compatible React/Vite build served by Nginx reverse proxy
FROM node:20-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=/api/v1
ARG VITE_USE_PROTOTYPE_DATA=false
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}
ENV VITE_USE_PROTOTYPE_DATA=${VITE_USE_PROTOTYPE_DATA}

RUN npm run build

FROM nginx:1.27-alpine
WORKDIR /usr/share/nginx/html
RUN rm -rf /usr/share/nginx/html/*
COPY --from=build /app/dist ./
EXPOSE 80 443
CMD ["nginx", "-g", "daemon off;"]
