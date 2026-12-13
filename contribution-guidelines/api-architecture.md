# API Architecture Guideline

This guideline is mandatory for all contributions, whether created by people
or AI agents.

## Internal functionality

Prefer internal functions over public APIs for functionality used within the
same application. When supported, prefer server functions for communication
between the application's interface and server-side functionality. Do not
expose an API solely for the application's own use. APIs are for communication
with other applications.

## API calls

Place all outgoing API calls inside facades. A facade handles authentication
and other shared request concerns and exposes functions to the rest of the
application. Code outside a facade must call those functions rather than
calling an API directly, including when using an API package.

Follow the [dependencies guideline](dependencies.md) when choosing packages
for API access. If no suitable package is available, make the necessary API
calls directly inside the facade.
