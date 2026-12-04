FROM node:26.13.0-alpine3.24
WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 4000
CMD ["npx", "tsx", "src/server.ts"]
