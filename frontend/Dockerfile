FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy app files
COPY . .

# Expose Expo default ports
EXPOSE 19000 19001 19002

# Start Expo
CMD ["npm", "start"]
