# tidepool

A tiny link-shortener API in TypeScript (Node 24, no runtime dependencies). It exists to have something realistic to run on [Depot CI](https://depot.dev/docs/ci/overview).

## API

| Method | Path           | What it does                                                          |
| ------ | -------------- | --------------------------------------------------------------------- |
| `POST` | `/links`       | Create a short link. Body: `{ "url": "...", "slug"?, "ttlSeconds"? }` |
| `GET`  | `/:slug`       | 302 redirect to the target and count a hit                            |
| `GET`  | `/links/:slug` | Link stats (hits, created, expires)                                   |
| `GET`  | `/healthz`     | Health check                                                          |

## Local development

```sh
npm install
npm run dev            # http://localhost:3000
npm test               # node:test, runs the .ts files directly
npm run lint && npm run typecheck && npm run format:check
npm run build && npm run smoke
```

## CI on Depot

The workflow lives in [`.depot/workflows/ci.yml`](.depot/workflows/ci.yml). Depot CI uses GitHub Actions syntax, but the file sits in `.depot/` rather than `.github/`, so GitHub Actions does not run it.

On every push to `main`, every pull request, and on manual dispatch, five jobs run in parallel on `depot-ubuntu-24.04` (2 vCPU / 8 GB, the smallest sandbox):

| Job         | Runs                                                               |
| ----------- | ------------------------------------------------------------------ |
| `lint`      | ESLint with typescript-eslint                                      |
| `format`    | Prettier check                                                     |
| `typecheck` | `tsc --noEmit`                                                     |
| `test`      | 25 unit and HTTP tests with coverage, plus a job summary           |
| `build`     | `tsc` build, a smoke test of the compiled server, `dist/` artifact |

`ci-ok` then waits for all five and acts as the single required check.

Useful commands with the [Depot CLI](https://depot.dev/docs/cli/installation):

```sh
depot ci run --workflow .depot/workflows/ci.yml             # run local, uncommitted changes
depot ci run --workflow .depot/workflows/ci.yml --job test  # run one job
depot ci run --workflow .depot/workflows/ci.yml --job build --ssh  # debug a job over SSH
depot ci status <run-id>
depot ci logs <job-id>
```
