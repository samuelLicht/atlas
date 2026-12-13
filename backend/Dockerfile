# Build
FROM eclipse-temurin:21-jdk AS build
WORKDIR /app
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -B -q dependency:go-offline
COPY src src
RUN ./mvnw -B -q package -DskipTests

# Run
FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 1001 atlas
COPY --from=build /app/target/*.jar app.jar
USER atlas
# Free hosting plans give about 512 MB of memory.
# TLS 1.2 avoids handshake failures with the Supabase pooler.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+UseSerialGC -Djdk.tls.client.protocols=TLSv1.2"
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
