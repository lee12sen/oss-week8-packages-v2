FROM node:26-alpine

LABEL org.opencontainers.image.source=https://github.com/lee12sen/oss-week8-packages-v2

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]