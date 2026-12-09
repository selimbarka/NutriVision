# syntax=docker/dockerfile:1

# --- Stage 1: Build Spring Boot fat JAR ---
FROM eclipse-temurin:21-jdk-noble AS builder
WORKDIR /build

COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src/ src/
RUN ./mvnw package -DskipTests -B

# --- Stage 2: Node.js 22 runtime (optional MCP Open Food Facts stdio support) ---
FROM node:22-bookworm-slim AS node-runtime

# --- Stage 3: Minimal JRE 21 production image ---
FROM eclipse-temurin:21-jre-noble

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl fontconfig fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

# Expose node/npm/npx so ITADAKI_MCP_ENABLED=true works out of the box inside Docker
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s /usr/local/lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s /usr/local/lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx

RUN useradd --system --create-home --home-dir /app --shell /usr/sbin/nologin itadaki
WORKDIR /app

COPY --from=builder /build/target/*.jar /app/app.jar
RUN mkdir -p /app/data/uploads /app/.npm && chown -R itadaki:itadaki /app

USER itadaki

ENV JAVA_OPTS="-Djava.awt.headless=true -XX:MaxRAMPercentage=75.0" \
    NPM_CONFIG_CACHE="/app/.npm"

EXPOSE 8080

HEALTHCHECK --interval=15s --timeout=5s --start-period=25s --retries=5 \
    CMD curl -fsS http://127.0.0.1:8080/v3/api-docs > /dev/null || exit 1

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/app.jar"]
