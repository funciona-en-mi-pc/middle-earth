# =========================================================
# Imagen del frontend, en dos etapas
# ---------------------------------------------------------
# ETAPA 1: Node instala las dependencias y compila con Vite
#          (npm run build -> dist/).
# ETAPA 2: solo Nginx y la carpeta dist/. Node no viaja a la
#          imagen final: para servir archivos no hace falta.
# =========================================================
FROM node:22-alpine AS build
WORKDIR /app

# Primero solo package.json: mientras no cambie, Docker reusa
# la capa con node_modules y no vuelve a descargar nada.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
