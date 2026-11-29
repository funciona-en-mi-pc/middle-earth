# =========================================================
# Imagen del backend, en dos etapas
# ---------------------------------------------------------
# ETAPA 1 (build): trae Maven y el JDK completo, y compila el
# .jar. Pesa cientos de MB, pero se descarta.
# ETAPA 2: solo el JRE (lo minimo para EJECUTAR Java) y el
# .jar. Es la imagen que de verdad se usa.
# =========================================================
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app

# Primero solo el pom: Docker guarda esta capa, y mientras el
# pom no cambie no vuelve a descargar las dependencias.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
RUN chmod +x mvnw && ./mvnw dependency:go-offline -B

COPY src ./src
RUN ./mvnw clean package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/target/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
