# Stage 1: Build with Maven
FROM maven:3.9.9-eclipse-temurin-21-alpine AS builder
WORKDIR /build
COPY pom.xml .
RUN mvn -B dependency:go-offline
COPY src ./src
RUN mvn -B clean package -DskipTests

# Stage 2: Runtime JRE
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
RUN addgroup -S nexdesk && adduser -S nexdesk -G nexdesk
RUN mkdir -p /app/uploads && chown -R nexdesk:nexdesk /app
COPY --from=builder /build/target/*.jar app.jar
USER nexdesk
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseContainerSupport", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
