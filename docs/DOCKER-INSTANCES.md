# Two instances on one machine (Alish and Elsa)

This fork runs two isolated JobNavigator stacks from one checkout. Each has its own Compose project,
database, logins, backups and ports. Both read the same `.env`.

| | Alish | Elsa |
|---|---|---|
| Override file | `docker-compose.alish.yml` | `docker-compose.elsa.yml` |
| Compose project | `jobnavigator-alish` | `jobnavigator-elsa` |
| App on this computer (Caddy) | `http://localhost:8082` | `http://localhost:8081` |
| App from any device | `https://aisystem.fritz.box:8446` | `https://aisystem.fritz.box:8447` |
| Caddy HTTPS port (not served yet: the Caddyfile has only `:80`) | 18443 | 18444 |
| PostgreSQL | `127.0.0.1:15432` | `127.0.0.1:15433` |
| Raw API | `127.0.0.1:18000` | `127.0.0.1:18001` |
| Frontend without Caddy | `127.0.0.1:13000` | `127.0.0.1:13001` |
| Adminer | `127.0.0.1:18080` | `127.0.0.1:18081` |
| Backups | `backups-alish/` | `backups-elsa/` |
| LinkedIn session | `backend/.linkedin_api-alish/` | `backend/.linkedin_api-elsa/` |

Every port stays on `127.0.0.1`. Other devices come in through the HTTPS gateway of this computer
(`D:\Tools\https-gateway`), which passes 8446 and 8447 on to the two Caddy ports. Do not open a port on the
network: the raw API and Caddy trust the `X-Forwarded-*` headers of the proxy before them
(`JN_TRUSTED_PROXIES`), so a client that reaches them directly can avoid the limit on wrong passwords.

## Connect from another device

- **Certificate:** each device needs the gateway's root certificate (`aisystem-root.crt`) as a trusted root.
- **Browser and Chrome extension:** open the address in the browser once. In the extension, set Settings ›
  Server URL to the same address, enter that instance's Dashboard API Key and pick the account again.
- **MCP client:** `https://aisystem.fritz.box:8446/api/mcp` (Elsa: 8447), see [MCP.md](MCP.md). A client on
  Node.js reads the root certificate from `NODE_EXTRA_CA_CERTS`.
- **Gmail:** Google must know the redirect address of the page you connect from, for example
  `https://aisystem.fritz.box:8446/api/gmail/callback`.

Cookies ignore the port, so both instances would share one login on `aisystem.fritz.box` and sign each other
out. Elsa therefore uses its own cookie names (`JN_COOKIE_SUFFIX`).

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
`--build` does not build their images. After a change to `Dockerfile.runner` (a newer Codex or Claude Code), build
them, then remove the old runner containers (`docker rm -f jobnavigator-alish-codex-runner-1`); the manager creates
new ones from the new image and the logins stay:

```powershell
docker compose -p jobnavigator-alish -f docker-compose.yml -f docker-compose.alish.yml build codex-runner claude-runner
```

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
