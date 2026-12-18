FROM node:22-alpine AS js
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src src
RUN npm run rules
FROM golang:1.26 AS build
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY server server
COPY --from=js /app/server/rules.js server/rules.js
RUN CGO_ENABLED=0 go build -trimpath -o /arena ./server
FROM scratch
COPY --from=build /arena /arena
USER 65532
EXPOSE 8080
ENTRYPOINT ["/arena"]
