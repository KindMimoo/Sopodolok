# Multi-stage production build configuration for SopoDolok POS
# Stage 1: Build phase
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency catalogs
COPY package*.json ./

# Install pristine builds dependencies
RUN npm ci

# Copy full application tree
COPY . .

# Compile optimized static bundle
RUN npm run build

# Stage 2: Serve phase
FROM node:20-alpine AS runner

WORKDIR /app

# Install lightweight static server
RUN npm install -g serve

# Copy compiled files from builder
COPY --from=builder /app/dist ./dist

# Expose responsive port 3000 for server
EXPOSE 3000

# Start static host
CMD ["serve", "-s", "dist", "-l", "3000"]
