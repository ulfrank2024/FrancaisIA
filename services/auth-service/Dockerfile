FROM node:20-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY prisma ./prisma
COPY services/auth-service/package*.json ./
RUN npm install
RUN npx prisma generate
COPY services/auth-service/ .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
RUN apk add --no-cache openssl
COPY prisma ./prisma
COPY services/auth-service/package*.json ./
RUN npm install --omit=dev
RUN npx prisma generate
COPY --from=builder /app/dist ./dist
EXPOSE 4001
CMD ["node", "dist/index.js"]
