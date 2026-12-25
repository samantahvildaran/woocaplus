#!/usr/bin/env python3
"""Professional desktop control center for local WoocaPlus services.

Requirements:
    pip install customtkinter

Useful commands:
    python dev-services-pro.py
    python dev-services-pro.py --check
    python dev-services-pro.py --autostart
"""

from __future__ import annotations

import argparse
import json
import os
import queue
import re
import shlex
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
import tkinter as tk
import webbrowser
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path
from tkinter import filedialog, messagebox
from typing import Callable, Literal, TypeAlias
from urllib.parse import urlparse

try:
    import customtkinter as ctk
except ModuleNotFoundError as error:
    raise SystemExit(
        "Missing dependency: customtkinter\n"
        "Install it with:  python -m pip install customtkinter"
    ) from error


# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------

APP_NAME = "WoocaPlus Dev Control"
APP_VERSION = "2.1.0"
SCRIPT_DIR = Path(__file__).resolve().parent
APP_DIR = (
    Path(sys.executable).resolve().parent
    if getattr(sys, "frozen", False)
    else SCRIPT_DIR
)
SERVICE_FOLDER_NAMES = (
    "woocaplus-user-backend",
    "admin-backend",
    "admin-crm-woocaplus",
    "user-crm-woocaplus",
)


def detect_workspace_root() -> Path:
    """Locate the workspace in source and frozen/PyInstaller layouts."""
    override = os.environ.get("WOOCA_ROOT")
    if override:
        return Path(override).expanduser().resolve()

    candidates: list[Path] = []
    for starting_point in (APP_DIR, Path.cwd().resolve()):
        for candidate in (starting_point, *list(starting_point.parents)[:5]):
            if candidate not in candidates:
                candidates.append(candidate)

    return max(
        candidates,
        key=lambda candidate: sum((candidate / name).is_dir() for name in SERVICE_FOLDER_NAMES),
    )


ROOT = detect_workspace_root()
STATE_FILE = ROOT / ".dev-services-ui.json"
LOG_DIR = ROOT / "logs"
MAX_LOG_LINES = 6_000
LOG_TRIM_SIZE = 800
HEALTH_INTERVAL_SECONDS = 1.5
STARTUP_GRACE_SECONDS = 12.0
CREATE_NEW_PROCESS_GROUP = getattr(subprocess, "CREATE_NEW_PROCESS_GROUP", 0)
CREATE_NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)

ANSI_ESCAPE = re.compile(r"\x1b(?:\[[0-?]*[ -/]*[@-~]|\][^\x07]*(?:\x07|\x1b\\))")
ERROR_LINE = re.compile(r"\b(error|fatal|exception|failed|failure|err!|traceback)\b", re.I)
WARNING_LINE = re.compile(r"\b(warn|warning|deprecated|deprecation)\b", re.I)
SUCCESS_LINE = re.compile(
    r"\b(ready|started|compiled|success|listening|running|local:|server started)\b",
    re.I,
)

ServiceEvent: TypeAlias = (
    tuple[Literal["log"], int, str]
    | tuple[Literal["health"], int, bool]
    | tuple[Literal["exit"], int, int]
)

# Dark UI palette
BG = "#071113"
SIDEBAR = "#0A171A"
SURFACE = "#0D1D20"
SURFACE_2 = "#11272B"
SURFACE_3 = "#153137"
PANEL = "#081416"
BORDER = "#1C373C"
BORDER_ACTIVE = "#24555A"
TEXT = "#ECF5F3"
TEXT_SOFT = "#CAD8D5"
MUTED = "#819995"
ACCENT = "#1BB7A9"
ACCENT_HOVER = "#16988E"
GREEN = "#59D9A5"
YELLOW = "#F3C86D"
RED = "#F0747F"
BLUE = "#67C7D2"
PURPLE = "#B7A0F7"

MONO_FONT = "Cascadia Mono" if os.name == "nt" else "DejaVu Sans Mono"


def platform_command(name: str) -> str:
    """Return the executable name used by package-manager shims on this OS."""
    if os.name == "nt" and name.lower() in {"npm", "npx", "yarn", "pnpm"}:
        return f"{name}.cmd"
    return name


@dataclass(frozen=True, slots=True)
class Service:
    key: str
    name: str
    description: str
    directory: Path
    command: tuple[str, ...]
    url: str
    color: str

    @property
    def host(self) -> str | None:
        return urlparse(self.url).hostname

    @property
    def port(self) -> int | None:
        parsed = urlparse(self.url)
        try:
            explicit_port = parsed.port
        except ValueError:
            return None
        if explicit_port:
            return explicit_port
        if parsed.scheme == "https":
            return 443
        if parsed.scheme == "http":
            return 80
        return None

    @property
    def command_text(self) -> str:
        if os.name == "nt":
            return subprocess.list2cmdline(self.command)
        return shlex.join(self.command)


SERVICES = (
    Service(
        "user-backend",
        "User Backend",
        "NestJS API for customer-facing features",
        ROOT / "woocaplus-user-backend",
        (platform_command("yarn"), "start:dev"),
        "http://localhost:3000",
        BLUE,
    ),
    Service(
        "admin-backend",
        "Admin Backend",
        "PHP administration API",
        ROOT / "admin-backend",
        ("php", "-S", "0.0.0.0:8000", "-t", "public"),
        "http://localhost:8000",
        PURPLE,
    ),
    Service(
        "admin-frontend",
        "Admin Frontend",
        "Administration dashboard development server",
        ROOT / "admin-crm-woocaplus",
        (platform_command("npm"), "run", "dev", "--", "-p", "3001"),
        "http://localhost:3001",
        YELLOW,
    ),
    Service(
        "user-frontend",
        "User Frontend",
        "Customer application development server",
        ROOT / "user-crm-woocaplus",
        (platform_command("npm"), "run", "dev", "--", "-p", "3002"),
        "http://localhost:3002",
        GREEN,
    ),
)


# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------


def format_duration(seconds: float) -> str:
    seconds = max(0, int(seconds))
    hours, remainder = divmod(seconds, 3600)
    minutes, secs = divmod(remainder, 60)
    if hours:
        return f"{hours:02d}:{minutes:02d}:{secs:02d}"
    return f"{minutes:02d}:{secs:02d}"


def executable_exists(command: str, cwd: Path) -> bool:
    candidate = Path(command)
    if candidate.is_absolute():
        return candidate.is_file()
    if any(separator in command for separator in ("/", "\\")):
        return (cwd / candidate).is_file()
    return shutil.which(command) is not None


def validate_service(service: Service) -> list[str]:
    issues: list[str] = []
    if not service.directory.is_dir():
        issues.append(f"Directory not found: {service.directory}")
    if not executable_exists(service.command[0], service.directory):
        issues.append(f"Executable not found in PATH: {service.command[0]}")
    if not service.host or not service.port:
        issues.append(f"Invalid health-check URL: {service.url}")
    return issues


def probe_port(host: str | None, port: int | None, timeout: float = 0.45) -> bool:
    if not host or not port:
        return False
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def open_path(path: Path) -> None:
    try:
        if os.name == "nt":
            os.startfile(path)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", str(path)])
        else:
            subprocess.Popen(["xdg-open", str(path)])
    except OSError as error:
        messagebox.showerror("Could not open path", str(error))


def open_terminal(path: Path) -> None:
    try:
        if os.name == "nt":
            subprocess.Popen(["cmd.exe", "/K", f'cd /d "{path}"'])
            return
        if sys.platform == "darwin":
            subprocess.Popen(["open", "-a", "Terminal", str(path)])
            return

        candidates = (
            ("x-terminal-emulator", ["x-terminal-emulator"], None),
            ("gnome-terminal", ["gnome-terminal", "--working-directory", str(path)], None),
            ("konsole", ["konsole", "--workdir", str(path)], None),
            ("xfce4-terminal", ["xfce4-terminal", "--working-directory", str(path)], None),
        )
        for executable, command, cwd in candidates:
            if shutil.which(executable):
                subprocess.Popen(command, cwd=cwd or path)
                return
        raise OSError("No supported terminal application was found.")
    except OSError as error:
        messagebox.showerror("Could not open terminal", str(error))


def load_ui_state() -> dict[str, object]:
    try:
        return json.loads(STATE_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError, TypeError):
        return {}


def save_ui_state(data: dict[str, object]) -> None:
    try:
        STATE_FILE.write_text(json.dumps(data, indent=2), encoding="utf-8")
    except OSError:
        pass


# -----------------------------------------------------------------------------
# Reusable UI widgets
# -----------------------------------------------------------------------------


class MetricCard(ctk.CTkFrame):
    def __init__(
        self,
        master: tk.Misc,
        title: str,
        value: str = "—",
        detail: str = "",
        accent: str = ACCENT,
    ) -> None:
        super().__init__(
            master,
            fg_color=SURFACE,
            corner_radius=14,
            border_width=1,
            border_color=BORDER,
        )
        self.grid_columnconfigure(1, weight=1)

        ctk.CTkFrame(self, width=4, height=46, fg_color=accent, corner_radius=3).grid(
            row=0, column=0, rowspan=2, sticky="ns", padx=(13, 10), pady=13
        )
        self.title_label = ctk.CTkLabel(
            self,
            text=title.upper(),
            text_color=MUTED,
            font=ctk.CTkFont(size=10, weight="bold"),
        )
        self.title_label.grid(row=0, column=1, sticky="sw", padx=(0, 12), pady=(11, 0))
        self.value_label = ctk.CTkLabel(
            self,
            text=value,
            text_color=TEXT,
            anchor="w",
            font=ctk.CTkFont(size=17, weight="bold"),
        )
        self.value_label.grid(row=1, column=1, sticky="nw", padx=(0, 12), pady=(0, 2))
        self.detail_label = ctk.CTkLabel(
            self,
            text=detail,
            text_color=MUTED,
            anchor="w",
            font=ctk.CTkFont(size=10),
        )
        self.detail_label.grid(row=2, column=0, columnspan=2, sticky="w", padx=13, pady=(0, 10))

    def set(self, value: str, detail: str | None = None, value_color: str | None = None) -> None:
        self.value_label.configure(text=value, text_color=value_color or TEXT)
        if detail is not None:
            self.detail_label.configure(text=detail)


class ServiceNavItem(ctk.CTkFrame):
    def __init__(self, master: tk.Misc, service: Service, command: Callable[[], object]) -> None:
        super().__init__(master, fg_color="transparent", corner_radius=12)
        self.service = service
        self.grid_columnconfigure(1, weight=1)

        self.indicator = ctk.CTkLabel(
            self,
            text="●",
            width=18,
            text_color=MUTED,
            font=ctk.CTkFont(size=13),
        )
        self.indicator.grid(row=0, column=0, padx=(11, 0), pady=8)
        self.button = ctk.CTkButton(
            self,
            text=service.name,
            command=command,
            anchor="w",
            height=42,
            fg_color="transparent",
            hover_color=SURFACE_2,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=12, weight="bold"),
        )
        self.button.grid(row=0, column=1, sticky="ew", padx=(2, 7), pady=3)

    def set_selected(self, selected: bool) -> None:
        self.configure(
            fg_color=SURFACE_2 if selected else "transparent",
            border_width=1 if selected else 0,
            border_color=BORDER_ACTIVE,
        )
        self.button.configure(text_color=TEXT if selected else TEXT_SOFT)

    def set_state(self, state: str) -> None:
        color = {
            "healthy": GREEN,
            "starting": YELLOW,
            "degraded": YELLOW,
            "stopping": YELLOW,
            "failed": RED,
            "config_error": RED,
            "stopped": MUTED,
        }.get(state, MUTED)
        self.indicator.configure(text_color=color)


# -----------------------------------------------------------------------------
# Service page
# -----------------------------------------------------------------------------


class ServicePage(ctk.CTkFrame):
    def __init__(self, app: "ServiceManager", service: Service) -> None:
        super().__init__(app.page_host, fg_color="transparent")
        self.app = app
        self.service = service
        self.process: subprocess.Popen[str] | None = None
        self.run_id = 0
        self.started_at: float | None = None
        self.last_exit_code: int | None = None
        self.state = "stopped"
        self.manual_stop = False
        self.restart_requested = False
        self.restart_quiet = False
        self.health_probe_pending = False
        self.last_health_probe = 0.0
        self.port_healthy = False
        self.config_issues = validate_service(service)
        self.events: queue.Queue[ServiceEvent] = queue.Queue()
        self.records: list[tuple[str, str, str]] = []
        self.error_count = 0
        self.warning_count = 0
        self.search_after_id: str | None = None

        self.grid_columnconfigure(0, weight=1)
        self.grid_rowconfigure(4, weight=1)

        self._build_header()
        self._build_metrics()
        self._build_actions()
        self._build_console_toolbar()
        self._build_log()
        self._build_command_bar()

        if self.config_issues:
            self.set_state("config_error")
            self.append_system("Configuration check failed")
            for issue in self.config_issues:
                self.append_system(issue, tag="error")
        else:
            self.set_state("stopped")
            self.append_system(f"Ready to manage {service.name}")

    # ----- UI construction -------------------------------------------------

    def _build_header(self) -> None:
        header = ctk.CTkFrame(self, fg_color="transparent")
        header.grid(row=0, column=0, sticky="ew", pady=(0, 14))
        header.grid_columnconfigure(0, weight=1)

        title_box = ctk.CTkFrame(header, fg_color="transparent")
        title_box.grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_box,
            text=self.service.name,
            text_color=TEXT,
            font=ctk.CTkFont(size=27, weight="bold"),
        ).grid(row=0, column=0, sticky="w")
        ctk.CTkLabel(
            title_box,
            text=self.service.description,
            text_color=MUTED,
            font=ctk.CTkFont(size=12),
        ).grid(row=1, column=0, sticky="w", pady=(2, 0))

        self.status_pill = ctk.CTkFrame(
            header,
            fg_color=SURFACE_2,
            corner_radius=14,
            border_width=1,
            border_color=BORDER,
        )
        self.status_pill.grid(row=0, column=1, sticky="e")
        self.status_dot = ctk.CTkLabel(
            self.status_pill,
            text="●",
            text_color=MUTED,
            width=18,
            font=ctk.CTkFont(size=13),
        )
        self.status_dot.grid(row=0, column=0, padx=(12, 1), pady=8)
        self.status_label = ctk.CTkLabel(
            self.status_pill,
            text="STOPPED",
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=11, weight="bold"),
        )
        self.status_label.grid(row=0, column=1, padx=(3, 12), pady=8)

    def _build_metrics(self) -> None:
        metrics = ctk.CTkFrame(self, fg_color="transparent")
        metrics.grid(row=1, column=0, sticky="ew", pady=(0, 12))
        for column in range(4):
            metrics.grid_columnconfigure(column, weight=1, uniform="metric")

        self.process_card = MetricCard(metrics, "Process", "Not running", "PID —", self.service.color)
        self.process_card.grid(row=0, column=0, sticky="ew", padx=(0, 5))
        self.endpoint_card = MetricCard(
            metrics,
            "Endpoint",
            f":{self.service.port or '—'}",
            self.service.host or "Invalid URL",
            BLUE,
        )
        self.endpoint_card.grid(row=0, column=1, sticky="ew", padx=5)
        self.uptime_card = MetricCard(metrics, "Uptime", "00:00", "Current session", GREEN)
        self.uptime_card.grid(row=0, column=2, sticky="ew", padx=5)
        self.diagnostic_card = MetricCard(metrics, "Diagnostics", "0 issues", "0 errors · 0 warnings", YELLOW)
        self.diagnostic_card.grid(row=0, column=3, sticky="ew", padx=(5, 0))

    def _build_actions(self) -> None:
        bar = ctk.CTkFrame(
            self,
            fg_color=SURFACE,
            corner_radius=14,
            border_width=1,
            border_color=BORDER,
        )
        bar.grid(row=2, column=0, sticky="ew", pady=(0, 12))
        bar.grid_columnconfigure(8, weight=1)

        self.start_button = self._action_button(bar, 0, "▶  Start", self.start, ACCENT, ACCENT_HOVER, 104)
        self.stop_button = self._action_button(bar, 1, "■  Stop", self.stop, SURFACE_2, SURFACE_3, 96)
        self.restart_button = self._action_button(bar, 2, "↻  Restart", self.restart, SURFACE_2, SURFACE_3, 104)
        self._action_button(bar, 3, "↗  Browser", self.open_browser, SURFACE_2, SURFACE_3, 108)
        self._action_button(bar, 4, "Folder", lambda: open_path(self.service.directory), SURFACE_2, SURFACE_3, 86)
        self._action_button(bar, 5, "Terminal", lambda: open_terminal(self.service.directory), SURFACE_2, SURFACE_3, 90)
        self._action_button(bar, 6, "Check", self.show_preflight, SURFACE_2, SURFACE_3, 82)

        self.auto_scroll = tk.BooleanVar(master=self, value=True)
        ctk.CTkSwitch(
            bar,
            text="Follow output",
            variable=self.auto_scroll,
            width=128,
            progress_color=ACCENT,
            button_color=TEXT,
            button_hover_color="#FFFFFF",
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=11),
        ).grid(row=0, column=9, sticky="e", padx=14, pady=11)

    def _action_button(
        self,
        master: tk.Misc,
        column: int,
        text: str,
        command: Callable[[], object],
        color: str,
        hover: str,
        width: int,
    ) -> ctk.CTkButton:
        button = ctk.CTkButton(
            master,
            text=text,
            command=command,
            width=width,
            height=36,
            corner_radius=9,
            fg_color=color,
            hover_color=hover,
            border_width=0,
            font=ctk.CTkFont(size=11, weight="bold"),
        )
        button.grid(row=0, column=column, padx=(10 if column == 0 else 3, 3), pady=10)
        return button

    def _build_console_toolbar(self) -> None:
        toolbar = ctk.CTkFrame(self, fg_color="transparent")
        toolbar.grid(row=3, column=0, sticky="ew", pady=(0, 7))
        toolbar.grid_columnconfigure(1, weight=1)

        ctk.CTkLabel(
            toolbar,
            text="Live console",
            text_color=TEXT,
            font=ctk.CTkFont(size=14, weight="bold"),
        ).grid(row=0, column=0, sticky="w")

        controls = ctk.CTkFrame(toolbar, fg_color="transparent")
        controls.grid(row=0, column=1, sticky="e")

        self.search_var = tk.StringVar(master=self)
        self.search_var.trace_add("write", self._schedule_log_rebuild)
        self.search_entry = ctk.CTkEntry(
            controls,
            textvariable=self.search_var,
            width=220,
            height=32,
            placeholder_text="Filter console…  Ctrl+F",
            fg_color=SURFACE,
            border_color=BORDER,
            text_color=TEXT,
            placeholder_text_color=MUTED,
            font=ctk.CTkFont(size=11),
        )
        self.search_entry.grid(row=0, column=0, padx=(0, 7))

        self.level_var = tk.StringVar(master=self, value="All levels")
        self.level_menu = ctk.CTkOptionMenu(
            controls,
            variable=self.level_var,
            values=["All levels", "Errors", "Warnings", "Success", "System"],
            command=lambda _value: self.rebuild_log(),
            width=118,
            height=32,
            fg_color=SURFACE,
            button_color=SURFACE_2,
            button_hover_color=SURFACE_3,
            dropdown_fg_color=SURFACE_2,
            dropdown_hover_color=SURFACE_3,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=11),
        )
        self.level_menu.grid(row=0, column=1, padx=(0, 7))

        self.paused = False
        self.pause_button = ctk.CTkButton(
            controls,
            text="Pause",
            command=self.toggle_pause,
            width=72,
            height=32,
            corner_radius=8,
            fg_color=SURFACE_2,
            hover_color=SURFACE_3,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=11, weight="bold"),
        )
        self.pause_button.grid(row=0, column=2, padx=(0, 5))

        ctk.CTkButton(
            controls,
            text="Clear",
            command=self.clear_log,
            width=66,
            height=32,
            corner_radius=8,
            fg_color="transparent",
            hover_color=SURFACE_2,
            border_width=1,
            border_color=BORDER,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=11, weight="bold"),
        ).grid(row=0, column=3)

    def _build_log(self) -> None:
        card = ctk.CTkFrame(
            self,
            fg_color=PANEL,
            corner_radius=15,
            border_width=1,
            border_color=BORDER,
        )
        card.grid(row=4, column=0, sticky="nsew")
        card.grid_columnconfigure(0, weight=1)
        card.grid_rowconfigure(0, weight=1)

        self.log = ctk.CTkTextbox(
            card,
            wrap=tk.NONE,
            fg_color=PANEL,
            text_color=TEXT_SOFT,
            corner_radius=13,
            border_width=0,
            activate_scrollbars=True,
            font=ctk.CTkFont(family=MONO_FONT, size=12),
            scrollbar_button_color=SURFACE_3,
            scrollbar_button_hover_color=ACCENT,
        )
        self.log.grid(row=0, column=0, sticky="nsew", padx=7, pady=7)
        self.log.configure(state=tk.DISABLED)

        raw = self.log._textbox
        raw.tag_configure("error", foreground="#FF858F")
        raw.tag_configure("warning", foreground="#F4CA73")
        raw.tag_configure("success", foreground="#67DCAE")
        raw.tag_configure("system", foreground="#70CCD5")
        raw.tag_configure("normal", foreground="#CAD8D5")
        raw.tag_configure("timestamp", foreground="#627B78")
        raw.bind("<Control-a>", self.select_all)
        raw.bind("<Control-A>", self.select_all)

        self.menu = tk.Menu(
            raw,
            tearoff=False,
            bg=SURFACE_2,
            fg=TEXT,
            activebackground=ACCENT_HOVER,
            activeforeground="#FFFFFF",
            relief=tk.FLAT,
            borderwidth=0,
        )
        self.menu.add_command(label="Copy selection", command=self.copy_selection)
        self.menu.add_command(label="Copy visible", command=self.copy_visible)
        self.menu.add_command(label="Copy complete log", command=self.copy_all)
        self.menu.add_separator()
        self.menu.add_command(label="Save complete log", command=self.save_log)
        self.menu.add_command(label="Clear log", command=self.clear_log)
        raw.bind("<Button-3>", self.show_menu)

    def _build_command_bar(self) -> None:
        command_bar = ctk.CTkFrame(self, fg_color="transparent")
        command_bar.grid(row=5, column=0, sticky="ew", pady=(8, 0))
        command_bar.grid_columnconfigure(0, weight=1)

        self.path_label = ctk.CTkLabel(
            command_bar,
            text=str(self.service.directory),
            text_color=MUTED,
            anchor="w",
            font=ctk.CTkFont(size=10),
        )
        self.path_label.grid(row=0, column=0, sticky="w")
        self.command_label = ctk.CTkLabel(
            command_bar,
            text=f"$ {self.service.command_text}",
            text_color=MUTED,
            anchor="e",
            font=ctk.CTkFont(family=MONO_FONT, size=10),
        )
        self.command_label.grid(row=0, column=1, sticky="e", padx=(14, 0))

    # ----- State and process lifecycle -------------------------------------

    def running(self) -> bool:
        return self.process is not None and self.process.poll() is None

    def healthy(self) -> bool:
        return self.running() and self.port_healthy

    def set_state(self, state: str, detail: str | None = None) -> None:
        self.state = state
        labels = {
            "stopped": ("STOPPED", MUTED),
            "starting": ("STARTING", YELLOW),
            "healthy": ("HEALTHY", GREEN),
            "degraded": ("PORT NOT READY", YELLOW),
            "stopping": ("STOPPING", YELLOW),
            "failed": ("FAILED", RED),
            "config_error": ("CONFIG ERROR", RED),
        }
        label, color = labels.get(state, (state.upper(), MUTED))
        self.status_label.configure(text=label, text_color=color)
        self.status_dot.configure(text_color=color)
        self.status_pill.configure(border_color=color if state != "stopped" else BORDER)
        self.app.on_service_state_changed(self)

        is_active = state in {"starting", "healthy", "degraded", "stopping"}
        can_start = state in {"stopped", "failed"} and not self.config_issues
        self.start_button.configure(state=tk.NORMAL if can_start else tk.DISABLED)
        self.stop_button.configure(state=tk.NORMAL if is_active and state != "stopping" else tk.DISABLED)
        self.restart_button.configure(
            state=tk.NORMAL if not self.config_issues and state != "stopping" else tk.DISABLED
        )

        if detail:
            self.process_card.set(label.title(), detail, color)

    def start(self, quiet: bool = False) -> bool:
        if self.running() or self.state == "stopping":
            return False

        self.config_issues = validate_service(self.service)
        if self.config_issues:
            self.set_state("config_error")
            self.append_system("Cannot start because setup validation failed", tag="error")
            for issue in self.config_issues:
                self.append_system(issue, tag="error")
            if not quiet:
                messagebox.showerror("Setup problem", "\n".join(self.config_issues))
            return False

        if probe_port(self.service.host, self.service.port, timeout=0.25):
            warning = f"Port {self.service.port} is already accepting connections."
            if quiet:
                self.append_system(f"Skipped start: {warning}", tag="warning")
                return False
            if not messagebox.askyesno(
                "Port already in use",
                f"{warning}\n\nAnother process may already own this service. Start anyway?",
            ):
                return False

        self.run_id += 1
        current_run = self.run_id
        popen_options: dict[str, object] = {
            "cwd": self.service.directory,
            "stdin": subprocess.DEVNULL,
            "stdout": subprocess.PIPE,
            "stderr": subprocess.STDOUT,
            "text": True,
            "encoding": "utf-8",
            "errors": "replace",
            "bufsize": 1,
        }
        if os.name == "nt":
            popen_options["creationflags"] = CREATE_NEW_PROCESS_GROUP | CREATE_NO_WINDOW
        else:
            popen_options["start_new_session"] = True

        try:
            self.process = subprocess.Popen(self.service.command, **popen_options)  # type: ignore[arg-type]
        except (FileNotFoundError, OSError) as error:
            self.process = None
            self.last_exit_code = None
            self.set_state("failed", "Launch failed")
            self.append_system(f"Launch failed: {error}", tag="error")
            if not quiet:
                messagebox.showerror("Could not start service", str(error))
            return False

        self.manual_stop = False
        self.restart_requested = False
        self.port_healthy = False
        self.started_at = time.monotonic()
        self.last_exit_code = None
        self.set_state("starting", f"PID {self.process.pid}")
        self.append_system(
            f"Started {self.service.name} · PID {self.process.pid} · run #{current_run}",
            tag="success",
        )
        threading.Thread(
            target=self._read_output,
            args=(self.process, current_run),
            daemon=True,
            name=f"{self.service.key}-output-{current_run}",
        ).start()
        return True

    def _read_output(self, process: subprocess.Popen[str], run_id: int) -> None:
        if process.stdout is not None:
            try:
                for line in iter(process.stdout.readline, ""):
                    if not line:
                        break
                    self.events.put(("log", run_id, line))
            except (OSError, ValueError) as error:
                self.events.put(("log", run_id, f"Output reader stopped: {error}\n"))
            finally:
                try:
                    process.stdout.close()
                except OSError:
                    pass
        return_code = process.wait()
        self.events.put(("exit", run_id, return_code))

    def stop(self, restart: bool = False, restart_quiet: bool = False) -> None:
        process = self.process
        if process is None or process.poll() is not None:
            if restart:
                self.start(quiet=restart_quiet)
            return
        if self.state == "stopping":
            self.restart_requested = self.restart_requested or restart
            self.restart_quiet = self.restart_quiet or restart_quiet
            return

        self.manual_stop = True
        self.restart_requested = restart
        self.restart_quiet = restart_quiet
        self.set_state("stopping", f"PID {process.pid}")
        self.append_system("Stopping process tree…")
        threading.Thread(
            target=self._terminate_process_tree,
            args=(process, self.run_id),
            daemon=True,
            name=f"{self.service.key}-stop-{self.run_id}",
        ).start()

    def _terminate_process_tree(self, process: subprocess.Popen[str], run_id: int) -> None:
        if process.poll() is not None:
            return
        try:
            if os.name == "nt":
                try:
                    process.send_signal(signal.CTRL_BREAK_EVENT)  # type: ignore[attr-defined]
                    process.wait(timeout=2.0)
                    return
                except (AttributeError, OSError, subprocess.TimeoutExpired):
                    subprocess.run(
                        ["taskkill", "/PID", str(process.pid), "/T", "/F"],
                        check=False,
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        creationflags=CREATE_NO_WINDOW,
                    )
            else:
                try:
                    os.killpg(os.getpgid(process.pid), signal.SIGTERM)
                except (ProcessLookupError, PermissionError, OSError):
                    process.terminate()

            try:
                process.wait(timeout=4.0)
            except subprocess.TimeoutExpired:
                if os.name == "nt":
                    process.kill()
                else:
                    try:
                        os.killpg(os.getpgid(process.pid), signal.SIGKILL)
                    except (ProcessLookupError, PermissionError, OSError):
                        process.kill()
        except OSError as error:
            self.events.put(("log", run_id, f"Stop error: {error}\n"))

    def force_stop_sync(self) -> None:
        process = self.process
        if process is None or process.poll() is not None:
            return
        try:
            if os.name == "nt":
                subprocess.run(
                    ["taskkill", "/PID", str(process.pid), "/T", "/F"],
                    check=False,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                    timeout=2,
                    creationflags=CREATE_NO_WINDOW,
                )
            else:
                try:
                    os.killpg(os.getpgid(process.pid), signal.SIGKILL)
                except (ProcessLookupError, PermissionError, OSError):
                    process.kill()
        except (OSError, subprocess.TimeoutExpired):
            pass

    def restart(self, quiet: bool = False) -> None:
        if self.config_issues:
            if quiet:
                self.append_system("Skipped restart: setup validation failed", tag="warning")
            else:
                self.show_preflight()
            return
        if self.running():
            self.stop(restart=True, restart_quiet=quiet)
        else:
            self.start(quiet=quiet)

    def open_browser(self) -> None:
        webbrowser.open(self.service.url)

    # ----- Health checks and event polling ---------------------------------

    def maybe_probe_health(self, now: float) -> None:
        if not self.running() or self.health_probe_pending:
            return
        if now - self.last_health_probe < HEALTH_INTERVAL_SECONDS:
            return
        self.last_health_probe = now
        self.health_probe_pending = True
        current_run = self.run_id

        def worker() -> None:
            healthy = probe_port(self.service.host, self.service.port)
            self.events.put(("health", current_run, healthy))

        threading.Thread(
            target=worker,
            daemon=True,
            name=f"{self.service.key}-health-{current_run}",
        ).start()

    def poll_events(self) -> None:
        while True:
            try:
                event = self.events.get_nowait()
            except queue.Empty:
                break

            if event[1] != self.run_id:
                continue

            # Checking the tuple discriminator before unpacking lets Pyright/Pylance
            # narrow the payload to str, bool, or int without unsafe conversions.
            if event[0] == "log":
                _, _, line = event
                self.append(line)
            elif event[0] == "health":
                _, _, healthy = event
                self.health_probe_pending = False
                if not self.running():
                    self.port_healthy = False
                    continue
                self.port_healthy = healthy
                if self.running():
                    age = time.monotonic() - (self.started_at or time.monotonic())
                    if self.port_healthy:
                        if self.state != "healthy":
                            self.append_system(f"Health check passed on port {self.service.port}", tag="success")
                        self.set_state("healthy", f"PID {self.process.pid if self.process else '—'}")
                    elif age >= STARTUP_GRACE_SECONDS:
                        self.set_state("degraded", f"PID {self.process.pid if self.process else '—'}")
                    elif self.state != "stopping":
                        self.set_state("starting", f"PID {self.process.pid if self.process else '—'}")
            elif event[0] == "exit":
                _, _, return_code = event
                self._handle_exit(return_code)

    def _handle_exit(self, return_code: int) -> None:
        was_manual = self.manual_stop
        should_restart = self.restart_requested and not self.app.closing
        restart_quiet = self.restart_quiet
        self.last_exit_code = return_code
        self.process = None
        self.started_at = None
        self.port_healthy = False
        self.health_probe_pending = False
        self.restart_requested = False
        self.restart_quiet = False
        self.manual_stop = False

        if was_manual:
            self.set_state("stopped", f"Exit {return_code}")
            self.append_system(f"Process stopped · exit code {return_code}")
        elif return_code == 0:
            self.set_state("stopped", "Exited normally")
            self.append_system("Process exited normally")
        else:
            self.set_state("failed", f"Exit {return_code}")
            self.append_system(f"Process exited unexpectedly · code {return_code}", tag="error")

        if should_restart:
            self.append_system("Restarting…")
            self.after(180, lambda: self.start(quiet=restart_quiet))

    # ----- Logs -------------------------------------------------------------

    def classify(self, text: str) -> str:
        if ERROR_LINE.search(text):
            return "error"
        if WARNING_LINE.search(text):
            return "warning"
        if SUCCESS_LINE.search(text):
            return "success"
        return "normal"

    def append(self, text: str, tag: str | None = None) -> None:
        clean = ANSI_ESCAPE.sub("", text).replace("\r\n", "\n").replace("\r", "\n")
        if not clean:
            return
        lines = clean.splitlines(keepends=True)
        for line in lines:
            if not line.endswith("\n"):
                line += "\n"
            line_tag = tag or self.classify(line)
            timestamp = datetime.now().strftime("%H:%M:%S")
            self.records.append((line_tag, timestamp, line))
            if line_tag == "error":
                self.error_count += 1
            elif line_tag == "warning":
                self.warning_count += 1

        if len(self.records) > MAX_LOG_LINES:
            removed = self.records[:LOG_TRIM_SIZE]
            self.records = self.records[LOG_TRIM_SIZE:]
            self.error_count -= sum(1 for level, _, _ in removed if level == "error")
            self.warning_count -= sum(1 for level, _, _ in removed if level == "warning")
            self.rebuild_log()
        elif not self.paused:
            for record in self.records[-len(lines):]:
                if self._record_visible(record):
                    self._insert_record(record)

        self._update_diagnostics()

    def append_system(self, text: str, tag: str = "system") -> None:
        self.append(f"{text}\n", tag=tag)

    def _record_visible(self, record: tuple[str, str, str]) -> bool:
        level, _timestamp, text = record
        selected = self.level_var.get() if hasattr(self, "level_var") else "All levels"
        level_map = {
            "Errors": "error",
            "Warnings": "warning",
            "Success": "success",
            "System": "system",
        }
        if selected in level_map and level != level_map[selected]:
            return False
        query = self.search_var.get().strip().casefold() if hasattr(self, "search_var") else ""
        return not query or query in text.casefold()

    def _insert_record(self, record: tuple[str, str, str]) -> None:
        level, timestamp, text = record
        self.log.configure(state=tk.NORMAL)
        self.log._textbox.insert(tk.END, f"[{timestamp}] ", "timestamp")
        self.log._textbox.insert(tk.END, text, level)
        if self.auto_scroll.get():
            self.log.see(tk.END)
        self.log.configure(state=tk.DISABLED)

    def _schedule_log_rebuild(self, *_args: object) -> None:
        if self.search_after_id is not None:
            self.after_cancel(self.search_after_id)
        self.search_after_id = self.after(160, self.rebuild_log)

    def rebuild_log(self) -> None:
        self.search_after_id = None
        self.log.configure(state=tk.NORMAL)
        self.log.delete("1.0", tk.END)
        for record in self.records:
            if self._record_visible(record):
                level, timestamp, text = record
                self.log._textbox.insert(tk.END, f"[{timestamp}] ", "timestamp")
                self.log._textbox.insert(tk.END, text, level)
        if self.auto_scroll.get():
            self.log.see(tk.END)
        self.log.configure(state=tk.DISABLED)

    def toggle_pause(self) -> None:
        self.paused = not self.paused
        self.pause_button.configure(
            text="Resume" if self.paused else "Pause",
            fg_color=YELLOW if self.paused else SURFACE_2,
            hover_color="#D4A94F" if self.paused else SURFACE_3,
            text_color=BG if self.paused else TEXT_SOFT,
        )
        if not self.paused:
            self.rebuild_log()

    def clear_log(self) -> None:
        self.records.clear()
        self.error_count = 0
        self.warning_count = 0
        self.log.configure(state=tk.NORMAL)
        self.log.delete("1.0", tk.END)
        self.log.configure(state=tk.DISABLED)
        self._update_diagnostics()

    def _update_diagnostics(self) -> None:
        total = self.error_count + self.warning_count
        value_color = RED if self.error_count else YELLOW if self.warning_count else GREEN
        self.diagnostic_card.set(
            f"{total} issue{'s' if total != 1 else ''}",
            f"{self.error_count} errors · {self.warning_count} warnings",
            value_color,
        )

    def copy_selection(self) -> None:
        try:
            text = self.log._textbox.get(tk.SEL_FIRST, tk.SEL_LAST)
        except tk.TclError:
            return
        self._copy(text)

    def copy_visible(self) -> None:
        self._copy(self.log.get("1.0", tk.END).rstrip())

    def copy_all(self) -> None:
        self._copy("".join(f"[{stamp}] {text}" for _, stamp, text in self.records).rstrip())

    def _copy(self, text: str) -> None:
        self.app.clipboard_clear()
        self.app.clipboard_append(text)
        self.app.update_idletasks()

    def select_all(self, _event: tk.Event) -> str:
        self.log._textbox.tag_add(tk.SEL, "1.0", tk.END)
        return "break"

    def show_menu(self, event: tk.Event) -> None:
        try:
            self.menu.tk_popup(event.x_root, event.y_root)
        finally:
            self.menu.grab_release()

    def save_log(self) -> None:
        LOG_DIR.mkdir(exist_ok=True)
        default_name = f"{self.service.key}-{datetime.now():%Y%m%d-%H%M%S}.log"
        path_value = filedialog.asksaveasfilename(
            parent=self,
            initialdir=LOG_DIR,
            initialfile=default_name,
            defaultextension=".log",
            filetypes=[("Log files", "*.log"), ("Text files", "*.txt"), ("All files", "*.*")],
        )
        if not path_value:
            return
        path = Path(path_value)
        try:
            path.write_text(
                "".join(f"[{stamp}] {text}" for _, stamp, text in self.records),
                encoding="utf-8",
            )
        except OSError as error:
            messagebox.showerror("Could not save log", str(error))
            return
        self.append_system(f"Log saved to {path}", tag="success")

    # ----- Misc -------------------------------------------------------------

    def show_preflight(self) -> None:
        self.config_issues = validate_service(self.service)
        if self.config_issues:
            self.set_state("config_error")
            messagebox.showerror(
                f"{self.service.name} setup",
                "The following problems must be fixed:\n\n• " + "\n• ".join(self.config_issues),
            )
        else:
            if not self.running():
                self.set_state("stopped")
            messagebox.showinfo(
                f"{self.service.name} setup",
                "Configuration looks valid.\n\n"
                f"Directory: {self.service.directory}\n"
                f"Command: {self.service.command_text}\n"
                f"Endpoint: {self.service.url}",
            )

    def refresh_metrics(self, now: float) -> None:
        if self.running() and self.process:
            self.process_card.set(
                "Running" if self.state == "healthy" else self.state.replace("_", " ").title(),
                f"PID {self.process.pid}",
                GREEN if self.state == "healthy" else YELLOW,
            )
            elapsed = now - (self.started_at or now)
            self.uptime_card.set(format_duration(elapsed), "Current session", GREEN)
        else:
            exit_detail = "PID —" if self.last_exit_code is None else f"Last exit {self.last_exit_code}"
            color = RED if self.state in {"failed", "config_error"} else TEXT
            self.process_card.set("Not running", exit_detail, color)
            self.uptime_card.set("00:00", "Current session", MUTED)

        endpoint_color = GREEN if self.port_healthy else YELLOW if self.running() else TEXT
        endpoint_value = "Online" if self.port_healthy else f":{self.service.port or '—'}"
        self.endpoint_card.set(endpoint_value, self.service.url, endpoint_color)


# -----------------------------------------------------------------------------
# Main application
# -----------------------------------------------------------------------------


class ServiceManager(ctk.CTk):
    def __init__(self, autostart: bool = False) -> None:
        super().__init__()
        ctk.set_appearance_mode("dark")
        ctk.set_default_color_theme("blue")

        self.ui_state = load_ui_state()
        self.closing = False
        self.shutdown_started_at: float | None = None
        self.title(f"{APP_NAME} · v{APP_VERSION}")
        self.geometry(str(self.ui_state.get("geometry", "1320x820")))
        self.minsize(1180, 700)
        self.configure(fg_color=BG)
        self.grid_columnconfigure(1, weight=1)
        self.grid_rowconfigure(0, weight=1)

        self._build_sidebar()
        self._build_main_area()

        self.pages = {service.key: ServicePage(self, service) for service in SERVICES}
        for page in self.pages.values():
            page.grid(row=0, column=0, sticky="nsew")
            page.grid_remove()

        requested_key = str(self.ui_state.get("selected_service", SERVICES[0].key))
        if requested_key not in self.pages:
            requested_key = SERVICES[0].key
        self.current_key = requested_key
        self.show_service(requested_key)

        self.protocol("WM_DELETE_WINDOW", self.close)
        self.bind_all("<Control-f>", self.focus_search)
        self.bind_all("<Control-F>", self.focus_search)
        self.bind_all("<Control-l>", self.clear_current_log)
        self.bind_all("<Control-L>", self.clear_current_log)
        self.bind_all("<F5>", self.restart_current)
        self.bind_all("<Control-Shift-s>", lambda _event: self.start_all())
        self.bind_all("<Control-Shift-S>", lambda _event: self.start_all())

        self.after(100, self.poll)
        if autostart:
            self.after(400, self.start_all)

    def _build_sidebar(self) -> None:
        sidebar = ctk.CTkFrame(self, width=258, fg_color=SIDEBAR, corner_radius=0)
        sidebar.grid(row=0, column=0, sticky="nsew")
        sidebar.grid_propagate(False)
        sidebar.grid_columnconfigure(0, weight=1)
        sidebar.grid_rowconfigure(5, weight=1)

        brand = ctk.CTkFrame(sidebar, fg_color="transparent")
        brand.grid(row=0, column=0, sticky="ew", padx=18, pady=(20, 12))
        brand.grid_columnconfigure(1, weight=1)
        logo = ctk.CTkFrame(brand, width=38, height=38, fg_color=ACCENT, corner_radius=11)
        logo.grid(row=0, column=0, rowspan=2, padx=(0, 10))
        logo.grid_propagate(False)
        ctk.CTkLabel(
            logo,
            text="W",
            text_color=BG,
            font=ctk.CTkFont(size=18, weight="bold"),
        ).place(relx=0.5, rely=0.5, anchor="center")
        ctk.CTkLabel(
            brand,
            text="WoocaPlus",
            text_color=TEXT,
            font=ctk.CTkFont(size=18, weight="bold"),
        ).grid(row=0, column=1, sticky="sw")
        ctk.CTkLabel(
            brand,
            text="DEV CONTROL CENTER",
            text_color=MUTED,
            font=ctk.CTkFont(size=9, weight="bold"),
        ).grid(row=1, column=1, sticky="nw")

        summary_card = ctk.CTkFrame(
            sidebar,
            fg_color=SURFACE,
            corner_radius=14,
            border_width=1,
            border_color=BORDER,
        )
        summary_card.grid(row=1, column=0, sticky="ew", padx=14, pady=(2, 12))
        summary_card.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(
            summary_card,
            text="WORKSPACE STATUS",
            text_color=MUTED,
            font=ctk.CTkFont(size=9, weight="bold"),
        ).grid(row=0, column=0, sticky="w", padx=13, pady=(11, 1))
        self.sidebar_summary = ctk.CTkLabel(
            summary_card,
            text=f"0 of {len(SERVICES)} running",
            text_color=TEXT,
            font=ctk.CTkFont(size=15, weight="bold"),
        )
        self.sidebar_summary.grid(row=1, column=0, sticky="w", padx=13)
        self.sidebar_health = ctk.CTkLabel(
            summary_card,
            text="All services stopped",
            text_color=MUTED,
            font=ctk.CTkFont(size=10),
        )
        self.sidebar_health.grid(row=2, column=0, sticky="w", padx=13, pady=(1, 11))

        global_actions = ctk.CTkFrame(sidebar, fg_color="transparent")
        global_actions.grid(row=2, column=0, sticky="ew", padx=14, pady=(0, 14))
        for column in range(3):
            global_actions.grid_columnconfigure(column, weight=1, uniform="global")
        ctk.CTkButton(
            global_actions,
            text="Start all",
            command=self.start_all,
            height=34,
            corner_radius=9,
            fg_color=ACCENT,
            hover_color=ACCENT_HOVER,
            font=ctk.CTkFont(size=10, weight="bold"),
        ).grid(row=0, column=0, sticky="ew", padx=(0, 3))
        ctk.CTkButton(
            global_actions,
            text="Restart",
            command=self.restart_all,
            height=34,
            corner_radius=9,
            fg_color=SURFACE_2,
            hover_color=SURFACE_3,
            font=ctk.CTkFont(size=10, weight="bold"),
        ).grid(row=0, column=1, sticky="ew", padx=3)
        ctk.CTkButton(
            global_actions,
            text="Stop all",
            command=self.stop_all,
            height=34,
            corner_radius=9,
            fg_color=SURFACE_2,
            hover_color=SURFACE_3,
            font=ctk.CTkFont(size=10, weight="bold"),
        ).grid(row=0, column=2, sticky="ew", padx=(3, 0))

        ctk.CTkLabel(
            sidebar,
            text="SERVICES",
            text_color=MUTED,
            font=ctk.CTkFont(size=9, weight="bold"),
        ).grid(row=3, column=0, sticky="w", padx=22, pady=(1, 5))

        nav = ctk.CTkFrame(sidebar, fg_color="transparent")
        nav.grid(row=4, column=0, sticky="new", padx=10)
        nav.grid_columnconfigure(0, weight=1)
        self.nav_items: dict[str, ServiceNavItem] = {}
        for row, service in enumerate(SERVICES):
            item = ServiceNavItem(nav, service, lambda key=service.key: self.show_service(key))
            item.grid(row=row, column=0, sticky="ew", pady=2)
            self.nav_items[service.key] = item

        sidebar_footer = ctk.CTkFrame(sidebar, fg_color="transparent")
        sidebar_footer.grid(row=6, column=0, sticky="sew", padx=14, pady=14)
        sidebar_footer.grid_columnconfigure(0, weight=1)
        ctk.CTkButton(
            sidebar_footer,
            text="Open workspace",
            command=lambda: open_path(ROOT),
            height=34,
            corner_radius=9,
            fg_color="transparent",
            hover_color=SURFACE_2,
            border_width=1,
            border_color=BORDER,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=10, weight="bold"),
        ).grid(row=0, column=0, sticky="ew", pady=(0, 6))
        ctk.CTkButton(
            sidebar_footer,
            text="Validate setup",
            command=self.validate_all,
            height=34,
            corner_radius=9,
            fg_color="transparent",
            hover_color=SURFACE_2,
            border_width=1,
            border_color=BORDER,
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=10, weight="bold"),
        ).grid(row=1, column=0, sticky="ew")
        ctk.CTkLabel(
            sidebar_footer,
            text=f"v{APP_VERSION}  ·  Local only",
            text_color=MUTED,
            font=ctk.CTkFont(size=9),
        ).grid(row=2, column=0, pady=(10, 0))

    def _build_main_area(self) -> None:
        main = ctk.CTkFrame(self, fg_color=BG, corner_radius=0)
        main.grid(row=0, column=1, sticky="nsew")
        main.grid_columnconfigure(0, weight=1)
        main.grid_rowconfigure(1, weight=1)

        topbar = ctk.CTkFrame(main, fg_color=BG, corner_radius=0)
        topbar.grid(row=0, column=0, sticky="ew", padx=24, pady=(17, 6))
        topbar.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(
            topbar,
            text="Development services",
            text_color=TEXT,
            font=ctk.CTkFont(size=14, weight="bold"),
        ).grid(row=0, column=0, sticky="w")
        self.clock_label = ctk.CTkLabel(
            topbar,
            text="",
            text_color=MUTED,
            font=ctk.CTkFont(size=10),
        )
        self.clock_label.grid(row=0, column=1, sticky="e")

        self.page_host = ctk.CTkFrame(main, fg_color="transparent")
        self.page_host.grid(row=1, column=0, sticky="nsew", padx=24, pady=(5, 12))
        self.page_host.grid_columnconfigure(0, weight=1)
        self.page_host.grid_rowconfigure(0, weight=1)

        footer = ctk.CTkFrame(main, fg_color=SURFACE, corner_radius=0, height=34)
        footer.grid(row=2, column=0, sticky="ew")
        footer.grid_columnconfigure(0, weight=1)
        ctk.CTkLabel(
            footer,
            text="Ctrl+F filter · Ctrl+L clear · F5 restart current · Ctrl+Shift+S start all",
            text_color=MUTED,
            font=ctk.CTkFont(size=9),
        ).grid(row=0, column=0, sticky="w", padx=18, pady=8)
        self.footer_status = ctk.CTkLabel(
            footer,
            text="Ready",
            text_color=TEXT_SOFT,
            font=ctk.CTkFont(size=9, weight="bold"),
        )
        self.footer_status.grid(row=0, column=1, sticky="e", padx=18)

    # ----- Navigation and global actions -----------------------------------

    def show_service(self, key: str) -> None:
        if hasattr(self, "current_key") and self.current_key in self.pages:
            self.pages[self.current_key].grid_remove()
        self.current_key = key
        self.pages[key].grid()
        self.pages[key].tkraise()
        for item_key, item in self.nav_items.items():
            item.set_selected(item_key == key)

    @property
    def current_page(self) -> ServicePage:
        return self.pages[self.current_key]

    def start_all(self) -> None:
        started = 0
        for page in self.pages.values():
            if page.start(quiet=True):
                started += 1
        self.footer_status.configure(text=f"Start requested for {started} service(s)")

    def stop_all(self) -> None:
        count = sum(page.running() for page in self.pages.values())
        for page in reversed(tuple(self.pages.values())):
            page.stop()
        self.footer_status.configure(text=f"Stopping {count} service(s)")

    def restart_all(self) -> None:
        for page in self.pages.values():
            page.restart(quiet=True)
        self.footer_status.configure(text="Restart requested for all services")

    def validate_all(self) -> None:
        problem_lines: list[str] = []
        for page in self.pages.values():
            page.config_issues = validate_service(page.service)
            if page.config_issues:
                if not page.running():
                    page.set_state("config_error")
                problem_lines.append(f"{page.service.name}:")
                problem_lines.extend(f"  • {issue}" for issue in page.config_issues)
            elif not page.running() and page.state == "config_error":
                page.set_state("stopped")

        if problem_lines:
            messagebox.showerror(
                "Workspace validation",
                "Some services are not ready:\n\n" + "\n".join(problem_lines),
            )
        else:
            messagebox.showinfo(
                "Workspace validation",
                "All service directories, executables, and endpoint definitions look valid.",
            )

    # ----- App loop ---------------------------------------------------------

    def on_service_state_changed(self, page: ServicePage) -> None:
        item = self.nav_items.get(page.service.key)
        if item:
            item.set_state(page.state)

    def poll(self) -> None:
        if self.closing:
            return

        now = time.monotonic()
        for page in self.pages.values():
            page.poll_events()
            page.maybe_probe_health(now)
            page.refresh_metrics(now)

        running = sum(page.running() for page in self.pages.values())
        healthy = sum(page.healthy() for page in self.pages.values())
        failed = sum(page.state in {"failed", "config_error"} for page in self.pages.values())
        self.sidebar_summary.configure(text=f"{running} of {len(self.pages)} running")

        if failed:
            self.sidebar_health.configure(text=f"{failed} service(s) need attention", text_color=RED)
        elif running and healthy == running:
            self.sidebar_health.configure(text="All running services are healthy", text_color=GREEN)
        elif running:
            self.sidebar_health.configure(text=f"{healthy} healthy · {running - healthy} starting", text_color=YELLOW)
        else:
            self.sidebar_health.configure(text="All services stopped", text_color=MUTED)

        self.footer_status.configure(
            text=f"{healthy} healthy  ·  {running} running  ·  {failed} attention"
        )
        self.clock_label.configure(text=datetime.now().strftime("%A · %H:%M:%S"))
        self.after(120, self.poll)

    # ----- Shortcuts and shutdown ------------------------------------------

    def focus_search(self, _event: tk.Event | None = None) -> str:
        self.current_page.search_entry.focus_set()
        self.current_page.search_entry._entry.selection_range(0, tk.END)
        return "break"

    def clear_current_log(self, _event: tk.Event | None = None) -> str:
        self.current_page.clear_log()
        return "break"

    def restart_current(self, _event: tk.Event | None = None) -> str:
        self.current_page.restart()
        return "break"

    def close(self) -> None:
        if self.closing:
            return
        running = [page for page in self.pages.values() if page.running()]
        if running and not messagebox.askyesno(
            "Exit control center",
            f"Stop {len(running)} running service(s) and close the application?",
        ):
            return

        save_ui_state({"geometry": self.geometry(), "selected_service": self.current_key})
        if not running:
            self.destroy()
            return

        self.closing = True
        self.shutdown_started_at = time.monotonic()
        self.footer_status.configure(text="Stopping services before exit…")
        for page in reversed(running):
            page.stop()
        self.after(100, self._poll_shutdown)

    def _poll_shutdown(self) -> None:
        for page in self.pages.values():
            page.poll_events()
        if not any(page.running() for page in self.pages.values()):
            self.destroy()
            return
        if self.shutdown_started_at and time.monotonic() - self.shutdown_started_at > 5.5:
            for page in self.pages.values():
                page.force_stop_sync()
            self.destroy()
            return
        self.after(100, self._poll_shutdown)


# -----------------------------------------------------------------------------
# CLI
# -----------------------------------------------------------------------------


def check_configuration() -> int:
    print(f"{APP_NAME} v{APP_VERSION}\n")
    failed = False
    for service in SERVICES:
        issues = validate_service(service)
        status = "OK" if not issues else "FAILED"
        print(f"[{status}] {service.name}")
        print(f"  directory: {service.directory}")
        print(f"  command:   {service.command_text}")
        print(f"  endpoint:  {service.url}")
        for issue in issues:
            print(f"  - {issue}")
        failed = failed or bool(issues)
        print()
    return 1 if failed else 0


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="validate service configuration and exit")
    parser.add_argument("--autostart", action="store_true", help="start every valid service after launch")
    parser.add_argument("--version", action="version", version=f"%(prog)s {APP_VERSION}")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.check:
        return check_configuration()
    ServiceManager(autostart=args.autostart).mainloop()
    return 0


if __name__ == "__main__":
    raise SystemExit(main()) 