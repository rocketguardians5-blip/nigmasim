"""Manajer lifecycle untuk Simulation Runtime (port 5180).

Menyalakan Vite dev server di latar belakang jika belum aktif,
sehingga user tidak mengalami 'connection refused' saat membuka simulasi.
"""

from __future__ import annotations

import logging
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

RUNTIME_PORT = 5180
RUNTIME_URL = f"http://127.0.0.1:{RUNTIME_PORT}"


def get_runtime_dir() -> Path:
    p = Path(settings.simulation_runtime_root).resolve()
    if not p.is_dir():
        # Fallback relatif terhadap backend
        p = (Path(__file__).resolve().parents[3] / "simulation-runtime").resolve()
    return p


def is_runtime_alive(timeout: float = 0.5) -> bool:
    """Cek apakah server port 5180 merespons HTTP."""
    try:
        res = httpx.get(f"{RUNTIME_URL}/", timeout=timeout)
        return res.status_code < 500
    except Exception:
        return False


def get_runtime_status() -> dict[str, Any]:
    alive = is_runtime_alive()
    return {
        "running": alive,
        "port": RUNTIME_PORT,
        "url": RUNTIME_URL,
    }


def ensure_runtime_running(timeout: float = 10.0) -> dict[str, Any]:
    """Pastikan runtime port 5180 aktif. Jika belum jalan, nyalakan di latar belakang."""
    if is_runtime_alive(timeout=0.8):
        return {
            "status": "already_running",
            "port": RUNTIME_PORT,
            "url": RUNTIME_URL,
        }

    runtime_dir = get_runtime_dir()
    if not runtime_dir.is_dir():
        raise RuntimeError(f"Direktori simulation-runtime tidak ditemukan: {runtime_dir}")

    # Siapkan folder log
    logs_dir = Path(settings.storage_root).resolve() / "logs"
    logs_dir.mkdir(parents=True, exist_ok=True)
    out_log = logs_dir / "runtime.out.log"
    err_log = logs_dir / "runtime.err.log"

    # Tentukan command yang dipakai
    node_bin = shutil.which("node")
    vite_bin = runtime_dir / "node_modules" / "vite" / "bin" / "vite.js"

    if node_bin and vite_bin.exists():
        cmd = [node_bin, str(vite_bin), "--host", "0.0.0.0", "--port", str(RUNTIME_PORT)]
    else:
        npm_bin = shutil.which("npm") or ("npm.cmd" if sys.platform == "win32" else "npm")
        cmd = [npm_bin, "run", "dev", "--", "--host", "0.0.0.0", "--port", str(RUNTIME_PORT)]

    logger.info("Menyalakan simulation-runtime: %s", " ".join(cmd))

    out_file = open(out_log, "a", encoding="utf-8")
    err_file = open(err_log, "a", encoding="utf-8")

    creationflags = 0
    if sys.platform == "win32":
        # DETACHED_PROCESS = 0x00000008, CREATE_NEW_PROCESS_GROUP = 0x00000200
        creationflags = subprocess.CREATE_NEW_PROCESS_GROUP | 0x00000008

    try:
        subprocess.Popen(
            cmd,
            cwd=str(runtime_dir),
            stdout=out_file,
            stderr=err_file,
            creationflags=creationflags,
            shell=False,
        )
    except Exception as exc:
        out_file.close()
        err_file.close()
        raise RuntimeError(f"Gagal mengeksekusi runtime dev server: {exc}") from exc

    # Tunggu sampai server merespons
    start_time = time.time()
    while time.time() - start_time < timeout:
        time.sleep(0.3)
        if is_runtime_alive(timeout=0.4):
            out_file.close()
            err_file.close()
            return {
                "status": "started",
                "port": RUNTIME_PORT,
                "url": RUNTIME_URL,
            }

    out_file.close()
    err_file.close()

    # Jika timeout, baca cuplikan error log terakhir
    err_snippet = ""
    if err_log.exists():
        try:
            lines = err_log.read_text(encoding="utf-8", errors="ignore").splitlines()
            err_snippet = "\n".join(lines[-10:])
        except Exception:
            pass

    raise RuntimeError(
        f"Simulation runtime gagal merespons di port {RUNTIME_PORT} dalam {timeout} detik. "
        f"{err_snippet}"
    )
