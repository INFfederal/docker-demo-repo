# Development image: runs the Vite dev server with hot reload.
FROM node:20-alpine

WORKDIR /app

# Same trick as the backend: install dependencies first so they are cached.
COPY package*.json ./
RUN npm ci

COPY . .

EXPOSE 5173
CMD ["npm", "run", "dev"]
