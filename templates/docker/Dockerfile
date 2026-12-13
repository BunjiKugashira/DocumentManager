FROM alpine:3.22 AS common

# Replace this placeholder with a real application health check.
HEALTHCHECK CMD ["false"]

# The template must not produce an image until adapted to an application.
RUN echo "Configure the application and health check before building." >&2 && exit 1

FROM common AS develop

# Add development dependencies and the hot-reload command.

FROM common AS production

# Add only the files and runtime dependencies needed in production.
