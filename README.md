# AI-Assisted Scanner

This repository develops a scanner-first document management application for
local, persistent operation. The main workflow captures paper, evaluates and
understands documents, prepares them for classification, and stores the result
in the selected archive.

The application is intended for a permanently running Mini-PC, optional
Ollama-based AI processing on a separate gaming PC, and NAS document storage.
Browser interaction is responsive and optional for the headless scanner workflow.

## Development areas

- [Project overview](.github/README.md)
- [Project documentation](project-documentation/README.md)
- [Implementation roadmap](project-documentation/ROADMAP.md)
- [Repository setup guide](repository-setup.md)
- [Project setup roadmap](project-setup-roadmap.md)
- [Contribution guidelines](contribution-guidelines/README.md)
- [Translation catalogs](translations/README.md)

## Repository boundaries

Local contribution checks are organized under [commit hooks](.husky/README.md).
The [Visual Studio Code integration](.vscode/README.md) supports the shared
development environment. GitHub automation is documented under
[.github/](.github/README.md). Optional template material remains under
[templates/](templates/README.md) until its setup is completed or it is removed.

## Run with Docker Compose

Start the application and its PostgreSQL service locally:

```sh
docker compose up --build -d
```

Open [https://documentmanager.test](https://documentmanager.test). The database uses a
named volume, and `translations/` is mounted read-only so catalog changes are
available without rebuilding the image. This Compose configuration binds the
web application to localhost; use a reverse proxy for remote access.

Stop the services with `docker compose down`. The database volume is retained
unless it is explicitly removed.
