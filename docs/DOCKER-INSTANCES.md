# Two instances on one machine (Alish and Elsa)

This fork runs two isolated JobNavigator stacks from one checkout. Each has its own Compose project,
database, logins, backups and ports. Both read the same `.env`.

| | Alish | Elsa |
|---|---|---|
| Override file | `docker-compose.alish.yml` | `docker-compose.elsa.yml` |
| Compose project | `jobnavigator-alish` | `jobnavigator-elsa` |
| App (Caddy) | `http://localhost:8082` | `http://192.168.178.47:8081` |
| Reachable from | this computer | the local network |
| Caddy HTTPS port (not served yet: the Caddyfile has only `:80`) | 18443 | 18444 |
| PostgreSQL | `127.0.0.1:15432` | `127.0.0.1:15433` |
| Raw API | `127.0.0.1:18000` | `127.0.0.1:18001` |
| Frontend without Caddy | `127.0.0.1:13000` | `127.0.0.1:13001` |
| Adminer | `127.0.0.1:18080` | `127.0.0.1:18081` |
| Backups | `backups-alish/` | `backups-elsa/` |
| LinkedIn session | `backend/.linkedin_api-alish/` | `backend/.linkedin_api-elsa/` |

Only Caddy may listen on the network. Keep the database, the raw API, the frontend and Adminer on
`127.0.0.1`: the raw API trusts the `X-Forwarded-For` header that Caddy sets, so a client that reaches it
directly can avoid the limit on wrong passwords. Browsers and the Chrome extension use the app address.

The session folders hold live LinkedIn cookies. Git and the image build ignore them; do not add them by hand.

## Start or update

Run from the checkout. Build once, then start each instance:

```powershell
docker compose -p jobnavigator-alish -f docker-compose.yml -f docker-compose.alish.yml up -d --build
docker compose -p jobnavigator-elsa -f docker-compose.yml -f docker-compose.elsa.yml up -d --build
```

Do not run `docker compose pull` for the backend, frontend or runner manager. The images keep upstream's
names, so a pull replaces the fork's build with upstream's release: the dashboard then loses the fork's features.

Named volumes keep the database and the CLI logins when containers are recreated. `down` is safe;
`down -v` deletes both. Take a backup first (Settings › System) before an upgrade.

Runners for Codex, Claude Code and Antigravity start on their own, see [CLI-RUNNERS.md](CLI-RUNNERS.md).

## Running commit in a Git worktree

The update check reads the running commit from `.git`. In a worktree `.git` is a file that points to a path
the container cannot see, so set two values in `.env`. A plain clone needs neither.

```powershell
git rev-parse --path-format=absolute --git-common-dir --git-dir
```

The first line is `JN_GIT_COMMON_DIR`. The last folder name of the second line completes `JN_GIT_DIR`; it can
differ from the checkout's folder name. For example:

```dotenv
JN_GIT_COMMON_DIR=E:/Projects/JobNavigator/.git
JN_GIT_DIR=/app/.git-common/worktrees/JobNavigator
```

Recreate the backend containers with the start commands above. This prints the commit, or `None` when the
values are wrong:

```powershell
docker exec jobnavigator-alish-backend-1 python -c "from backend.update_check import read_local_commit; print(read_local_commit())"
```
