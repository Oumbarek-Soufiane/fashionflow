# ── Stage 1: Build ────────────────────────────────────────
FROM eclipse-temurin:21-jdk-alpine AS builder
WORKDIR /build

# Cache Maven dependencies
COPY mvnw pom.xml ./
COPY .mvn .mvn
RUN ./mvnw dependency:go-offline -q

# Build application
COPY src ./src
RUN ./mvnw package -DskipTests -q

# ── Stage 2: Extract layers ───────────────────────────────
FROM builder AS extractor
WORKDIR /build
RUN java -Djarmode=layertools -jar target/*.jar extract

# ── Stage 3: Runtime (distroless for security) ────────────
FROM gcr.io/distroless/java21-debian12:nonroot
WORKDIR /app

# Copy layered jar contents (optimises Docker layer caching)
COPY --from=extractor /build/dependencies/          ./
COPY --from=extractor /build/spring-boot-loader/    ./
COPY --from=extractor /build/snapshot-dependencies/ ./
COPY --from=extractor /build/application/           ./

EXPOSE 8080

# Non-root user (distroless nonroot = uid 65532)
USER nonroot

ENTRYPOINT ["java", \
  "-XX:+UseContainerSupport", \
  "-XX:MaxRAMPercentage=75.0", \
  "-Djava.security.egd=file:/dev/./urandom", \
  "org.springframework.boot.loader.launch.JarLauncher"]
