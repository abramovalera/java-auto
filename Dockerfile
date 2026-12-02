# Сервер курса: JDK 21 нужен и чтобы запустить сам сервер, и чтобы компилировать решения ученика.
FROM eclipse-temurin:21-jdk

WORKDIR /app

# git — для кнопки «🔄 Обновить сейчас»: сервер сам скачивает обновление в папку курса (она подключена на запись).
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && git config --global --add safe.directory '*'

# Библиотеки для модулей про автотесты: JUnit 5 (запуск тестов ученика) и AssertJ (красивые проверки).
# Качаются с Maven Central один раз при сборке образа.
ADD https://repo1.maven.org/maven2/org/junit/platform/junit-platform-console-standalone/1.11.4/junit-platform-console-standalone-1.11.4.jar /app/lib/junit-platform-console-standalone.jar
ADD https://repo1.maven.org/maven2/org/assertj/assertj-core/3.27.3/assertj-core-3.27.3.jar /app/lib/assertj-core.jar
ADD https://repo1.maven.org/maven2/net/bytebuddy/byte-buddy/1.15.11/byte-buddy-1.15.11.jar /app/lib/byte-buddy.jar

# Встроенная копия сервера — запасной вариант, если свежий код из папки курса вдруг не соберётся.
COPY server/ /app/server/
RUN javac -encoding UTF-8 -d /app/classes /app/server/*.java

ENV LANG=C.UTF-8 \
    SITE_DIR=/app/site \
    TASKS_DIR=/app/tasks \
    STARTER_DIR=/app/starter \
    LIB_DIR=/app/lib \
    WORKSPACE_DIR=/workspace \
    PORT=7070
EXPOSE 7070
# При каждом запуске сервер собирается заново из папки курса (/app/course/server). Кнопка «Обновить» скачивает
# обновление и перезапускает контейнер — и он сразу работает на новом коде. Образ пересобирать нужно, только если
# поменялся этот Dockerfile или docker-compose.yml.
CMD ["sh", "-c", "rm -rf /tmp/srv; if [ -d /app/course/server ] && javac -encoding UTF-8 -nowarn -d /tmp/srv /app/course/server/*.java; then CP=/tmp/srv; else echo 'Сервер из папки курса не собрался — запускаю встроенную копию'; CP=/app/classes; fi; exec java -Dfile.encoding=UTF-8 -Dstdout.encoding=UTF-8 -cp $CP CourseServer"]
