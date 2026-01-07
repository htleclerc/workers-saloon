FROM golang:1.21-alpine AS build
WORKDIR /app

# Install dependencies
RUN apk add --no-cache git

# Copy go mod files
COPY go.mod go.sum ./
RUN go mod download

# Copy source code
COPY . .

# Update go.sum if needed
RUN go mod tidy

# Build the application
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o calculator ./cmd/calculator
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o notification ./cmd/notification

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/

# Copy binaries
COPY --from=build /app/calculator .
COPY --from=build /app/notification .

EXPOSE 8081 8082
CMD ["./calculator"]


