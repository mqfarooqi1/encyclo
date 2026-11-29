from __future__ import annotations

import errno
from types import SimpleNamespace
from unittest.mock import Mock

import pytest

from encarta import app
from encarta.config import Config


def test_desktop_listener_uses_an_ephemeral_port_and_refuses_overlap(tmp_path):
    config = Config(tmp_path, tmp_path, port=0)
    with app._serve(config, config.host, config.port) as server:
        assert server.server_port > 0
        with (
            pytest.raises(OSError) as exc,
            app._serve(config, config.host, server.server_port),
        ):
            pytest.fail("The second listener claimed an occupied port")
        assert exc.value.errno == errno.EADDRINUSE


def test_desktop_retries_occupied_port_and_reports_bound_port(monkeypatch, tmp_path, capsys):
    config = Config(tmp_path, tmp_path, port=8000)
    server = Mock(server_port=49152)
    serve = Mock(side_effect=[OSError(errno.EADDRINUSE, "address in use"), server])
    monkeypatch.setattr(app.Config, "load", lambda: config)
    monkeypatch.setattr(app, "_needs_build", lambda _config: False)
    monkeypatch.setattr(app, "setup_logging", Mock())
    monkeypatch.setattr(app, "Database", lambda *_args: SimpleNamespace(scalar=lambda _sql: 57))
    monkeypatch.setattr(app, "_serve", serve)
    monkeypatch.setattr(app, "_wait_for_exit", Mock())

    assert app.main(["--no-browser"]) == 0
    assert [call.args[-1] for call in serve.call_args_list] == [8000, 0]
    assert "57 articles ready at  http://127.0.0.1:49152" in capsys.readouterr().out
    server.server_close.assert_called_once_with()


@pytest.mark.parametrize("error_code", [errno.EACCES, errno.EINVAL])
def test_desktop_does_not_retry_unrelated_bind_errors(monkeypatch, tmp_path, error_code):
    config = Config(tmp_path, tmp_path)
    serve = Mock(side_effect=OSError(error_code, "cannot start"))
    monkeypatch.setattr(app.Config, "load", lambda: config)
    monkeypatch.setattr(app, "_needs_build", lambda _config: False)
    monkeypatch.setattr(app, "setup_logging", Mock())
    monkeypatch.setattr(app, "_serve", serve)
    monkeypatch.setattr(app, "_wait_for_exit", Mock())

    assert app.main(["--no-browser"]) == 1
    serve.assert_called_once_with(config, config.host, config.port)
