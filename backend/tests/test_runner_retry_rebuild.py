"""Retry container setup rebuilds a stopped runner that cannot start any more (fork)."""
import httpx
import pytest

from backend.runner_manager.docker import DockerError
from backend.tests.test_runner_management import control, settled  # noqa: F401  (fixture)

CODEX = "isolated-codex-runner-1"


def deletes(c):
    return [x for x in c.docker.calls if x[0] == "DELETE"]


async def lose_the_network(c):
    """Docker after `compose down`: the stopped container can be inspected, but never started."""
    c.desired(["codex_cli"])
    await settled(c)
    request, old = c.docker.request, c.docker.containers[CODEX]
    old["State"]["Status"] = "exited"

    async def broken(method, path, **kw):
        if path.endswith("/start") and c.docker.containers.get(CODEX) is old:
            raise DockerError("Docker operation failed (HTTP 404)")
        return await request(method, path, **kw)

    c.docker.request = broken
    c.schedule()
    await settled(c)
    assert c.states["codex_cli"].phase == "error" and "404" in c.states["codex_cli"].message


@pytest.mark.asyncio
async def test_retry_rebuilds_a_container_on_a_deleted_network(control):  # noqa: F811
    c = control
    await lose_the_network(c)
    c.retry(["codex_cli"])
    await settled(c)
    state = c.states["codex_cli"]
    assert state.phase == "ready" and state.failures == 0 and not state.rebuild
    assert [x[2]["params"] for x in deletes(c)] == [{"v": "false"}]      # volumes kept, no force
    assert c.docker.images == {"local-codex-runner:test"}
    await c.close()


@pytest.mark.asyncio
async def test_the_automatic_retry_never_removes_a_container(control):  # noqa: F811
    c = control
    await lose_the_network(c)
    c.states["codex_cli"].retry_after = 0      # the backoff is over
    c.schedule()
    await settled(c)
    assert c.states["codex_cli"].phase == "error" and not deletes(c)
    await c.close()


@pytest.mark.asyncio
@pytest.mark.parametrize("status", ["running", "restarting", "paused"])
async def test_retry_leaves_a_live_container_alone(control, status):  # noqa: F811
    c = control
    c.desired(["codex_cli"])
    await settled(c)
    c.states["codex_cli"].failures = 1
    c.docker.containers[CODEX]["State"]["Status"] = status
    c.retry(["codex_cli"])
    await settled(c)
    assert not deletes(c)
    await c.close()


@pytest.mark.asyncio
async def test_retry_leaves_healthy_sleeping_and_foreign_containers_alone(control):  # noqa: F811
    c = control
    c.desired(["codex_cli"])
    await settled(c)
    c.docker.containers[CODEX]["State"]["Status"] = "exited"
    c.states["codex_cli"].sleeping = True
    c.retry(["codex_cli"])
    await settled(c)
    assert c.states["codex_cli"].phase == "sleeping" and not deletes(c)

    c.states["codex_cli"].failures = 1
    c.docker.containers[CODEX]["Config"] = {"Labels": {}}
    c.retry(["codex_cli"])
    await settled(c)
    assert "foreign" in c.states["codex_cli"].message and not deletes(c)
    await c.close()


@pytest.mark.asyncio
async def test_a_retry_during_an_attempt_runs_right_after_it_and_only_once(control):  # noqa: F811
    c = control
    await lose_the_network(c)
    state = c.states["codex_cli"]
    state.rebuild = True                       # set while the failing attempt was still running
    assert state.retry_after > 0               # the attempt then started its backoff
    c.schedule()
    await settled(c)
    assert state.phase == "ready" and not state.rebuild and len(deletes(c)) == 1
    await c.close()


@pytest.mark.asyncio
async def test_a_silent_docker_is_named_and_not_retried_in_a_loop(control):  # noqa: F811
    c = control
    asked = []

    async def silent(name):
        asked.append(name)
        raise httpx.ReadTimeout("/secret/path")

    c.docker.container = silent
    c.desired(["codex_cli"])
    await settled(c)
    c.retry(["codex_cli"])
    await settled(c)
    state = c.states["codex_cli"]
    assert state.message == "Docker does not answer; restart Docker on the host, then try again"
    before = len(asked)
    c.schedule()
    await settled(c)
    assert len(asked) == before                # the backoff holds
    await c.close()
