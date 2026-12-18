# Anteprima della sede 3D: build con Vite, servita da nginx.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# indirizzo del servizio biglietto (variabile del servizio Railway, passata al build)
ARG VITE_BIGLIETTO_URL
ENV VITE_BIGLIETTO_URL=$VITE_BIGLIETTO_URL
RUN npx tsc --noEmit -p . && npx vite build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV PORT=8080
