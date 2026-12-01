"""Generator simulasi hidup untuk runtime React.

Alur:
    rekonstruksi approved -> definisi data (bukan TSX) -> apps/<slug>/

Yang ditulis generator HANYA data:
    - definition.ts  : menu, halaman, kolom tabel, field form, relasi dropdown
    - seed.ts        : data fiktif deterministik
    - ASSUMPTIONS.md : asumsi + layar yang dilewati
    - runtime.json   : metadata untuk dibaca ulang builder
    - index.tsx      : template tipis yang memakai renderer generik @sim/core

Generator TIDAK menyalin teks rekonstruksi ke dalam TSX. Semua teks tetap
berupa string data di definition.ts.
"""

from __future__ import annotations

import hashlib
import json
import os
import random
import re
import shutil
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.config import settings
from app.core.errors import ConflictError, NotFoundError
from app.models.capture import Screen
from app.models.reconstruction import Reconstruction
from app.models.registry import Application, Project

SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")

FIELD_TYPES = {"input", "field", "select", "dropdown", "textarea"}
ACTION_TYPES = {"button", "link"}
NAV_TYPES = {"nav-item"}

PREFIXES = (
    "field ",
    "tombol ",
    "pilihan ",
    "dropdown ",
    "menu ",
    "link ",
    "tab ",
    "checkbox ",
    "item endpoint ",
    "ikon ",
    "kartu ",
    "area ",
    "judul halaman ",
    "judul utama ",
    "judul ",
    "logo ",
    "navigasi ",
    "tabel ",
    "status ",
)

GENERIC_LABELS = {
    "container",
    "bagian",
    "card",
    "div",
    "span",
    "body",
    "main",
    "content",
}

STATUS_CODE_OPTIONS = ["200", "201", "400", "401", "403", "404", "409", "422", "500"]
METHOD_OPTIONS = ["GET", "POST", "PUT", "PATCH", "DELETE"]
ENVIRONMENT_OPTIONS = ["Production", "Staging", "Development"]
PROJECT_OPTIONS = ["SIMRS", "PIMS", "Mobile"]


# --------------------------------------------------------------------------- util


def _now_iso() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _normalize(text: str) -> str:
    value = unicodedata.normalize("NFKD", text or "")
    value = value.encode("ascii", "ignore").decode("ascii")
    return re.sub(r"\s+", " ", value).strip().lower()


def slugify(text: str) -> str:
    value = unicodedata.normalize("NFKD", text or "")
    value = value.encode("ascii", "ignore").decode("ascii")
    value = re.sub(r"[^a-zA-Z0-9]+", "-", value).strip("-").lower()
    return value


def _clean_label(label: str | None) -> str:
    value = re.sub(r"\s+", " ", (label or "").strip())
    changed = True
    while changed:
        changed = False
        lowered = value.lower()
        for prefix in PREFIXES:
            if lowered.startswith(prefix):
                value = value[len(prefix) :].strip()
                changed = True
                break
    return value.strip(" -:•")


def _key_from_label(label: str, fallback: str = "field") -> str:
    key = slugify(label).replace("-", "_")
    return key or fallback


def _short_title(title: str, limit: int = 42) -> str:
    first = (title or "").split(" - ")[0].strip()
    if len(first) > limit:
        return first[: limit - 1].rstrip() + "…"
    return first


def resolve_runtime_root() -> Path:
    """Lokasi folder simulation-runtime, tahan dijalankan dari backend/ atau root."""
    configured = Path(settings.simulation_runtime_root)
    candidates = [
        configured,
        Path.cwd() / configured,
        Path(__file__).resolve().parents[3] / "simulation-runtime",
    ]
    for candidate in candidates:
        try:
            resolved = candidate.resolve()
        except OSError:
            continue
        if (resolved / "registry.json").is_file():
            return resolved
    return candidates[-1].resolve()


def _safe_app_dir(runtime_root: Path, slug: str) -> Path:
    if not SLUG_RE.match(slug):
        raise ConflictError(
            "Slug simulasi tidak valid. Hanya huruf kecil, angka, dan tanda hubung.",
            details={"slug": slug},
        )
    apps_root = (runtime_root / "apps").resolve()
    target = (apps_root / slug).resolve()
    if target.parent != apps_root:
        raise ConflictError("Path simulasi harus berada langsung di bawah apps/.")
    return target


def _write_text(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(content, encoding="utf-8", newline="\n")
    os.replace(tmp, path)


def _write_json_atomic(path: Path, payload: Any) -> None:
    _write_text(path, json.dumps(payload, indent=2, ensure_ascii=False) + "\n")


def _read_registry(path: Path) -> dict[str, Any]:
    if not path.is_file():
        return {"apps": []}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise ConflictError(f"registry.json tidak bisa dibaca: {exc}") from exc
    if not isinstance(data, dict) or not isinstance(data.get("apps"), list):
        raise ConflictError("registry.json tidak memiliki struktur { apps: [...] }.")
    return data


# ------------------------------------------------------------------ ekstraksi UI


def _component_tombstoned(component_id: int, tombstones: set[str]) -> bool:
    raw = str(component_id)
    return raw in tombstones or f"auto_{raw}" in tombstones or f"manual_{raw}" in tombstones


def _override_for(component_id: int, overrides: dict[str, Any]) -> dict[str, Any] | None:
    raw = str(component_id)
    for key in (raw, f"auto_{raw}", f"manual_{raw}"):
        value = overrides.get(key)
        if isinstance(value, dict):
            return value
    return None


def _group_for(element_type: str) -> str:
    lowered = (element_type or "").lower()
    if lowered in FIELD_TYPES:
        return "field"
    if lowered in ACTION_TYPES:
        return "action"
    if lowered in NAV_TYPES:
        return "nav"
    if lowered in {"heading", "logo", "card", "table", "text"}:
        return lowered
    return "other"


STATIC_TEXT_TERMS = (
    "hak cipta",
    "copyright",
    "footer",
    "badge",
    "gateway v",
    "v2.",
    "teks ",
    "kredensial",
    "catatan",
    "versi",
    "version",
)


def _is_input_element(element: dict[str, Any]) -> bool:
    """Periksa apakah elemen benar-benar komponen input nyata, bukan teks statis/footer/badge."""
    el_type = (element.get("type") or "").lower()
    label = _normalize(element.get("label") or "")

    # Tipe komponen yang pasti bukan input form
    if el_type in ("text", "heading", "logo", "card", "table", "action", "nav", "button", "link", "container"):
        return False

    # Jika ada metadata DOM, periksa tag aslinya
    dom = (element.get("props") or {}).get("dom") or {}
    dom_tag = (dom.get("tag") or "").lower().strip()
    if dom_tag and dom_tag not in ("input", "select", "textarea"):
        return False

    # Filter istilah teks statis/footer/copyright/badge
    if any(term in label for term in STATIC_TEXT_TERMS):
        return False

    # Label diawali "label " tanpa indikasi nama field input
    if label.startswith("label ") and not any(
        w in label for w in ("email", "user", "password", "sandi", "input", "nama", "telepon", "cari", "search")
    ):
        return False

    if el_type in ("input", "select", "dropdown", "textarea", "checkbox", "email", "password"):
        return True

    if el_type == "field":
        return True

    return False


def _collect_elements(draft: Reconstruction) -> tuple[list[dict[str, Any]], set[str]]:
    """Gabungkan komponen yang direview dengan section layout yang disetujui.

    Komponen yang di-tombstone tidak pernah dihidupkan lagi. Item layout yang
    labelnya sama dengan komponen yang di-tombstone juga dibuang.
    """
    layout = draft.layout if isinstance(draft.layout, dict) else {}
    tombstones = {str(item) for item in (layout.get("tombstones") or [])}
    overrides = layout.get("overrides") or {}
    if not isinstance(overrides, dict):
        overrides = {}

    tombstoned_labels: set[str] = set()
    elements: list[dict[str, Any]] = []
    seen: set[tuple[str, str]] = set()

    def add(element: dict[str, Any]) -> None:
        label = _clean_label(element.get("label"))
        if not label:
            return
        if _normalize(label) in GENERIC_LABELS:
            return
        if re.fullmatch(r"bagian \d+", _normalize(label)):
            return
        group = _group_for(element.get("type", ""))
        if group == "other":
            return
        marker = (group, _normalize(label))
        if marker in seen:
            return
        seen.add(marker)
        element["label"] = label
        elements.append(element)

    for component in draft.components or []:
        if (component.source or "").lower() == "detected":
            # Sumber DOM lama tidak dipakai; hanya hasil review AI/manual.
            continue
        if _component_tombstoned(component.id, tombstones):
            if component.label:
                tombstoned_labels.add(_normalize(component.label))
            continue
        override = _override_for(component.id, overrides)
        label = component.label or ""
        if override and isinstance(override.get("label"), str) and override["label"].strip():
            label = override["label"]
        props = dict(component.props or {})
        add(
            {
                "type": component.component_type,
                "label": label,
                "raw_label": component.label or "",
                "region": component.region or "main",
                "props": props,
                "source": component.source or "ai-vision",
                "component_id": component.id,
            }
        )

    # Section layout adalah hasil analisis yang ikut disetujui. Dipakai untuk
    # melengkapi label form/nav yang tidak muncul sebagai komponen terpisah.
    for section in layout.get("sections") or []:
        if not isinstance(section, dict):
            continue
        for item in section.get("items") or []:
            if not isinstance(item, dict):
                continue
            label = item.get("label") or ""
            if not label:
                continue
            if _normalize(label) in tombstoned_labels:
                continue
            add(
                {
                    "type": item.get("type") or "text",
                    "label": label,
                    "raw_label": label,
                    "region": "main",
                    "props": {},
                    "source": "layout",
                    "component_id": None,
                }
            )

    return elements, tombstoned_labels


USABILITY_WARNING = (
    "Draf ini belum bisa dipakai Simulation Builder: belum ada "
    "komponen hasil AI Vision atau koreksi manual. Jalankan AI Vision."
)


def _usable_generator_elements(draft: Reconstruction) -> list[dict[str, Any]]:
    """Elemen yang benar-benar diterima generator dan berasal dari AI Vision/manual/DOM.

    Memakai _collect_elements() supaya filter label, tombstone, deduplikasi, dan
    aturan grup komponen selalu sama dengan yang dipakai saat generate simulasi.
    Item section layout tidak dihitung karena bukan komponen hasil review.
    """
    elements, _ = _collect_elements(draft)
    return [
        element
        for element in elements
        if (element.get("source") or "").lower() in ("ai-vision", "manual", "dom")
    ]


def check_reconstruction_usability(draft: Reconstruction) -> dict[str, Any]:
    """Publik: cek apakah rekonstruksi bisa dipakai generator simulasi.

    Mengembalikan:
    - usable_count: jumlah elemen ai-vision/manual yang lolos aturan _collect_elements()
    - valid_components: alias untuk usable_count (kompatibilitas)
    - section_items: jumlah item section di layout (info saja)
    - sections_count: jumlah section (info saja)
    - warning: pesan peringatan bila usable_count == 0
    """
    layout = draft.layout if isinstance(draft.layout, dict) else {}
    sections = layout.get("sections") or []
    section_items = sum(len(s.get("items") or []) for s in sections if isinstance(s, dict))

    usable_count = len(_usable_generator_elements(draft))

    warning = None
    if usable_count == 0:
        warning = USABILITY_WARNING

    return {
        "usable_count": usable_count,
        "valid_components": usable_count,
        "section_items": section_items,
        "sections_count": len(sections),
        "warning": warning,
    }


def _find_heading(elements: list[dict[str, Any]]) -> str | None:
    for element in elements:
        if _group_for(element["type"]) == "heading":
            return element["label"]
    return None


def _find_table(elements: list[dict[str, Any]]) -> dict[str, Any] | None:
    for element in elements:
        if _group_for(element["type"]) == "table":
            headers = (element.get("props") or {}).get("headers") or []
            if isinstance(headers, list) and headers:
                return element
    return None


def _to_percent_box(box: Any, viewport: dict[str, Any] | None = None) -> dict[str, float] | None:
    """Normalisasi box menjadi persen (0-100)."""
    if not isinstance(box, dict):
        return None
    try:
        values = {key: float(box.get(key, 0)) for key in ("x", "y", "w", "h")}
    except (TypeError, ValueError):
        return None
    if values["w"] <= 0 or values["h"] <= 0:
        return None
    if viewport and max(values.values()) > 100:
        width = float(viewport.get("w") or viewport.get("width") or 0)
        height = float(viewport.get("h") or viewport.get("height") or 0)
        if width > 0 and height > 0:
            values = {
                "x": values["x"] / width * 100,
                "y": values["y"] / height * 100,
                "w": values["w"] / width * 100,
                "h": values["h"] / height * 100,
            }
    return values


def _element_box(element: dict[str, Any], screen: Screen | None = None) -> dict[str, float] | None:
    props = element.get("props") or {}
    viewport = None
    if screen and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict):
            viewport = visual.get("viewport")
    box = props.get("box")
    if not isinstance(box, dict):
        dom = props.get("dom") if isinstance(props.get("dom"), dict) else {}
        box = dom.get("box")
    return _to_percent_box(box, viewport)


def _visual_text_nodes(screen: Screen | None) -> list[dict[str, Any]]:
    if not screen or not isinstance(screen.structure, dict):
        return []
    visual = screen.structure.get("visual")
    if not isinstance(visual, dict):
        return []
    viewport = visual.get("viewport") if isinstance(visual.get("viewport"), dict) else None
    result: list[dict[str, Any]] = []
    for node in visual.get("nodes") or []:
        if not isinstance(node, dict):
            continue
        text = (node.get("text") or "").strip()
        if not text:
            continue
        box = _to_percent_box(node.get("box"), viewport)
        if not box:
            continue
        result.append(
            {
                "text": text,
                "tag": (node.get("tag") or "").lower(),
                "style": node.get("style") if isinstance(node.get("style"), dict) else {},
                "box": box,
                "id": node.get("id"),
            }
        )
    return result


def _detect_tab_labels(elements: list[dict[str, Any]], screen: Screen | None = None) -> list[str]:
    """Deteksi label tab dari komponen AI atau teks DOM yang diawali 'Tab'."""
    labels: list[str] = []
    seen: set[str] = set()

    def add(raw: str | None) -> None:
        if not raw:
            return
        lowered = _normalize(raw)
        if not lowered.startswith("tab "):
            return
        label = _clean_label(raw)
        marker = _normalize(label)
        if not label or marker in seen:
            return
        seen.add(marker)
        labels.append(label)

    for element in elements:
        add(str(element.get("raw_label") or ""))
        add(str(element.get("label") or ""))

    for node in _visual_text_nodes(screen):
        add(node["text"])

    return labels if len(labels) >= 2 else []


def _detect_section_anchors(
    elements: list[dict[str, Any]],
    screen: Screen | None,
    page_title: str,
) -> list[dict[str, Any]]:
    """Temukan judul kartu/section dari heading, form, dan teks DOM.

    Anchor dipakai untuk mengelompokkan field/aksi ke kartu yang sama, sehingga
    form multi-kartu tidak lagi diratakan menjadi satu daftar field.
    """
    title_norm = _normalize(page_title)
    excluded = {
        "container",
        "meeting notes",
        "acoustic studio",
        "navigasi utama",
        "executive overview",
        "repository",
        "sesi baru",
        "system preferences & users",
        "hardware console",
        "file importer",
    }
    anchors: list[dict[str, Any]] = []
    seen: set[str] = set()

    def add(raw: str | None, box: dict[str, float] | None, source: str) -> None:
        if not raw or not box:
            return
        label = _clean_label(raw)
        marker = _normalize(label)
        if not label or len(label) < 3 or len(label) > 90:
            return
        if marker in excluded or marker in seen or marker == title_norm:
            return
        if any(marker.startswith(prefix) for prefix in ("menu ", "tab ", "tombol ", "field ", "pilih ", "dropdown ")):
            return
        if marker.endswith(":") or marker.endswith("*"):
            return
        if box["y"] < 5:
            return
        seen.add(marker)
        anchors.append({"title": label, "y": box["y"], "source": source})

    for element in elements:
        if _group_for(element.get("type", "")) != "heading":
            continue
        raw = str(element.get("raw_label") or element.get("label") or "")
        if not _normalize(raw).startswith("judul "):
            continue
        add(raw, _element_box(element, screen), "ai-heading")

    if screen and isinstance(screen.structure, dict):
        for form in screen.structure.get("forms") or []:
            if isinstance(form, dict):
                add(form.get("label"), _to_percent_box(form.get("box"), (screen.structure.get("visual") or {}).get("viewport")), "form")
        for heading in screen.structure.get("headings") or []:
            if isinstance(heading, dict) and int(heading.get("level") or 0) >= 2:
                add(heading.get("label"), _to_percent_box(heading.get("box"), (screen.structure.get("visual") or {}).get("viewport")), "dom-heading")

    for node in _visual_text_nodes(screen):
        style = node["style"]
        font_size = _parse_px(style.get("fontSize"))
        weight = _parse_weight(style.get("fontWeight"))
        if font_size >= 13 and weight >= 700:
            add(node["text"], node["box"], "visual")

    anchors.sort(key=lambda item: (item["y"], item["title"]))
    return anchors[:14]


def _build_form_groups(
    field_elements: list[dict[str, Any]],
    action_elements: list[dict[str, Any]],
    anchors: list[dict[str, Any]],
    screen: Screen | None,
    used_keys: set[str],
) -> list[dict[str, Any]]:
    """Kelompokkan field + aksi berdasarkan anchor kartu terdekat di atasnya."""
    if len(anchors) < 2:
        return []

    grouped: dict[int, dict[str, Any]] = {}

    def bucket(index: int) -> dict[str, Any]:
        if index not in grouped:
            anchor = anchors[index]
            grouped[index] = {
                "key": _key_from_label(anchor["title"], f"grup_{index + 1}"),
                "title": anchor["title"],
                "fields": [],
                "actions": [],
            }
        return grouped[index]

    for element in field_elements:
        box = _element_box(element, screen)
        y = box["y"] if box else anchors[0]["y"]
        index = 0
        for candidate, anchor in enumerate(anchors):
            if anchor["y"] <= y + 1.5:
                index = candidate
        field = _build_field(element, used_keys, screen=screen)
        if field:
            if field.get("type") == "password" and _detect_password_toggle(element, screen, field_elements):
                field["toggleVisibility"] = True
            bucket(index)["fields"].append(field)

    for element in action_elements:
        box = _element_box(element, screen)
        if not box or box["y"] < anchors[0]["y"] - 2:
            continue
        index = 0
        for candidate, anchor in enumerate(anchors):
            if anchor["y"] <= box["y"] + 1.5:
                index = candidate
        action = _action_from_element(element)
        label = _normalize(action["label"])
        if any(word in label for word in ("hapus", "reset", "batal")):
            action["variant"] = "danger"
        elif any(word in label for word in ("tambah", "simpan", "baru")):
            action["variant"] = "primary"
        bucket(index)["actions"].append(action)

    groups = [group for _, group in sorted(grouped.items()) if group["fields"] or group["actions"]]
    return groups if len(groups) >= 2 else []


def _is_transcript_element(element: dict[str, Any]) -> bool:
    props = element.get("props") or {}
    dom = props.get("dom") if isinstance(props.get("dom"), dict) else {}
    placeholder = _normalize(str(dom.get("placeholder") or props.get("placeholder") or ""))
    return (element.get("type") or "").lower() == "textarea" and "percakapan" in placeholder


def _build_transcript_section(field_elements: list[dict[str, Any]]) -> dict[str, Any] | None:
    lines = [
        {"text": str(element.get("label") or "").strip()}
        for element in field_elements
        if str(element.get("label") or "").strip()
    ]
    if len(lines) < 2:
        return None
    return {
        "type": "transcript",
        "title": "Transkripsi Berurutan",
        "description": "Segmen transkrip dari rekonstruksi. Klik teks untuk menguji interaksi.",
        "items": lines,
    }


def _find_submit(elements: list[dict[str, Any]], words: tuple[str, ...]) -> dict[str, Any] | None:
    for element in elements:
        if _group_for(element["type"]) != "action":
            continue
        lowered = _normalize(element["label"])
        if any(word in lowered for word in words):
            return element
    return None


def _field_type(label: str, element_type: str) -> str:
    lowered = _normalize(label)
    if "password" in lowered or "kata sandi" in lowered:
        return "password"
    if "email" in lowered or "surel" in lowered:
        return "email"
    if any(word in lowered for word in ("telepon", "phone", "whatsapp", "hp")):
        return "tel"
    if any(word in lowered for word in ("tanggal", "date", "waktu")):
        return "date"
    if any(word in lowered for word in ("deskripsi", "description", "catatan", "body", "json", "pesan")):
        return "textarea"
    if any(word in lowered for word in ("checkbox", "ingat saya", "remember")):
        return "checkbox"
    if (element_type or "").lower() in {"select", "dropdown"}:
        return "select"
    if any(word in lowered for word in ("jumlah", "nilai", "harga", "total", "angka", "number", "biaya")):
        return "number"
    return "text"


def _field_options(label: str, element_type: str) -> list[str] | None:
    lowered = _normalize(label)
    if "method" in lowered or "metode" in lowered:
        return METHOD_OPTIONS
    if "environment" in lowered or "lingkungan" in lowered:
        return ENVIRONMENT_OPTIONS
    if "project" in lowered or "proyek" in lowered:
        return PROJECT_OPTIONS
    if "status code" in lowered or "kode status" in lowered:
        return STATUS_CODE_OPTIONS
    if "status" in lowered:
        return ["Aktif", "Nonaktif"]
    if (element_type or "").lower() in {"select", "dropdown"}:
        return ["Pilihan 1", "Pilihan 2"]
    return None


SAFE_CSS_PROPERTIES = {
    "backgroundColor",
    "color",
    "borderColor",
    "borderWidth",
    "borderRadius",
    "boxShadow",
    "padding",
    "fontSize",
    "fontWeight",
    "fontFamily",
    "textAlign",
    "lineHeight",
    "letterSpacing",
}


def _extract_safe_style(style_dict: Any) -> dict[str, Any] | None:
    if not isinstance(style_dict, dict):
        return None
    safe: dict[str, Any] = {}
    for key, val in style_dict.items():
        if key in SAFE_CSS_PROPERTIES and isinstance(val, (str, int, float)):
            val_str = str(val).strip()
            if any(forbidden in val_str.lower() for forbidden in ("javascript:", "expression(", "url(")):
                continue
            safe[key] = val
    return safe or None


def _extract_safe_icon_svg(icon_val: Any) -> str | None:
    if not icon_val:
        return None
    svg_str = None
    if isinstance(icon_val, dict):
        svg_candidate = icon_val.get("svg")
        if isinstance(svg_candidate, str):
            svg_str = svg_candidate.strip()
    elif isinstance(icon_val, str) and "<svg" in icon_val:
        svg_str = icon_val.strip()

    if not svg_str or len(svg_str) > 8192:
        return None
    if not (svg_str.startswith("<svg") and svg_str.endswith("</svg>")):
        return None
    lower_svg = svg_str.lower()
    if any(tag in lower_svg for tag in ("<script", "javascript:", "onload=", "onerror=", "onclick=")):
        return None
    return svg_str


def _parse_px(val: Any) -> float:
    if not val:
        return 0.0
    m = re.search(r"([\d.]+)", str(val))
    return float(m.group(1)) if m else 0.0


def _parse_weight(val: Any) -> int:
    if not val or str(val).lower() in ("none", "normal"):
        return 400
    if str(val).lower() == "bold":
        return 700
    try:
        return int(val)
    except (ValueError, TypeError):
        return 400


def _detect_password_toggle(
    field_element: dict[str, Any],
    screen: Screen | None,
    elements: list[dict[str, Any]],
) -> bool:
    props = field_element.get("props") or {}
    if props.get("toggleVisibility") is not None:
        return bool(props["toggleVisibility"])

    for el in elements:
        label = (el.get("label") or "").lower()
        if any(word in label for word in ("toggle visibility", "lihat password", "show password", "mata", "eye", "lihat")):
            return True

    if screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
            nodes = visual["nodes"]
            pwd_box = None
            for n in nodes:
                if not isinstance(n, dict):
                    continue
                if (n.get("tag") == "input" and n.get("inputType") == "password") or "password" in (n.get("text") or "").lower():
                    if n.get("inputType") == "password":
                        pwd_box = n.get("box")
                        break

            for n in nodes:
                if not isinstance(n, dict):
                    continue
                icon = n.get("icon") or {}
                svg_str = icon.get("svg", "") if isinstance(icon, dict) else (icon if isinstance(icon, str) else "")
                if any(k in svg_str.lower() for k in ("showpassword", "eye", "m15 12a3 3 0", "m2.458 12")):
                    return True

                if pwd_box and n.get("tag") in ("button", "svg", "span"):
                    box = n.get("box") or {}
                    if box and pwd_box:
                        bx, by, bw, bh = box.get("x", 0), box.get("y", 0), box.get("w", 0), box.get("h", 0)
                        px, py, pw, ph = pwd_box.get("x", 0), pwd_box.get("y", 0), pwd_box.get("w", 0), pwd_box.get("h", 0)
                        if abs(by - py) < 25 and (px + pw - 60) <= bx <= (px + pw + 15) and bw < 60:
                            return True
    return False


def _find_link_right(
    elements: list[dict[str, Any]],
    screen: Screen | None,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
    for el in elements:
        label = el.get("label") or ""
        lowered = _normalize(label)
        if any(term in lowered for term in ("lupa password", "lupa kata sandi", "lupa sandi", "forgot password", "reset password")):
            return {"label": label, "action": f"Aksi simulasi: {label}."}, el

    if screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
            for n in visual["nodes"]:
                if not isinstance(n, dict):
                    continue
                text = (n.get("text") or "").strip()
                lowered = _normalize(text)
                if any(term in lowered for term in ("lupa password", "lupa kata sandi", "lupa sandi", "forgot password", "reset password")):
                    return {"label": text, "action": f"Aksi simulasi: {text}."}, None
    return None, None


def _extract_dom_headings(screen: Screen | None, elements: list[dict[str, Any]]) -> tuple[str | None, str | None]:
    if not screen or not screen.structure or not isinstance(screen.structure, dict):
        return None, None
    visual = screen.structure.get("visual")
    if not isinstance(visual, dict) or not isinstance(visual.get("nodes"), list):
        return None, None

    nodes = visual["nodes"]
    heading_text: str | None = None
    subtitle_text: str | None = None

    best_h_score = -1.0
    best_h_node = None
    for n in nodes:
        if not isinstance(n, dict):
            continue
        text = (n.get("text") or "").strip()
        if not text or len(text) > 80:
            continue
        tag = (n.get("tag") or "").lower().strip()
        style = n.get("style") or {}
        font_size = _parse_px(style.get("fontSize"))
        font_weight = _parse_weight(style.get("fontWeight"))

        score = 0.0
        if tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            score += 50
        if font_size >= 20:
            score += 40
        elif font_size >= 16:
            score += 20
        if font_weight >= 700:
            score += 30
        elif font_weight >= 600:
            score += 15

        if score > best_h_score and score >= 35:
            best_h_score = score
            best_h_node = n

    if best_h_node:
        heading_text = (best_h_node.get("text") or "").strip()
        h_box = best_h_node.get("box") or {}
        h_y = float(h_box.get("y", 0))
        best_p_node = None
        min_y_dist = float("inf")

        for n in nodes:
            if not isinstance(n, dict) or n is best_h_node:
                continue
            text = (n.get("text") or "").strip()
            if not text or len(text) > 150:
                continue
            tag = (n.get("tag") or "").lower().strip()
            if tag not in ("p", "div", "span"):
                continue
            n_box = n.get("box") or {}
            n_y = float(n_box.get("y", 0))
            if n_y > h_y and (n_y - h_y) < 120:
                dist = n_y - h_y
                if dist < min_y_dist:
                    min_y_dist = dist
                    best_p_node = n

        if best_p_node:
            subtitle_text = (best_p_node.get("text") or "").strip()

    return heading_text, subtitle_text


def _extract_auth_fields_from_dom(screen: Screen | None) -> list[dict[str, Any]]:
    if not screen or not screen.structure or not isinstance(screen.structure, dict):
        return []
    visual = screen.structure.get("visual")
    if not isinstance(visual, dict) or not isinstance(visual.get("nodes"), list):
        return []

    nodes = visual["nodes"]
    inputs = [n for n in nodes if isinstance(n, dict) and n.get("tag") in ("input", "textarea", "select")]
    if not inputs:
        return []

    elements: list[dict[str, Any]] = []
    for inp in inputs:
        inp_type = (inp.get("inputType") or "text").lower()
        inp_y = float(inp.get("box", {}).get("y", 0))
        inp_x = float(inp.get("box", {}).get("x", 0))
        lbl = None

        if inp_type == "checkbox":
            for n in nodes:
                if not isinstance(n, dict) or not n.get("text"):
                    continue
                ny = float(n.get("box", {}).get("y", 0))
                nx = float(n.get("box", {}).get("x", 0))
                if abs(ny - inp_y) < 15 and 0 < (nx - inp_x) < 90:
                    lbl = n.get("text")
                    break
            if not lbl:
                lbl = "Ingat Saya"
        else:
            min_dist = float("inf")
            for n in nodes:
                if not isinstance(n, dict) or not n.get("text"):
                    continue
                tag = (n.get("tag") or "").lower()
                if tag in ("label", "span", "div", "p"):
                    ny = float(n.get("box", {}).get("y", 0))
                    if 0 < (inp_y - ny) < 50:
                        dist = inp_y - ny
                        if dist < min_dist:
                            min_dist = dist
                            lbl = n.get("text")
            if not lbl:
                lbl = "Password" if inp_type == "password" else "Email / Username"

        el_type = "checkbox" if inp_type == "checkbox" else ("input" if inp_type in ("text", "email", "password") else inp_type)
        elements.append({
            "type": el_type,
            "label": str(lbl).strip(),
            "region": "main",
            "props": {
                "dom": inp,
            },
            "source": "dom",
            "component_id": None,
        })

    return elements


def _build_field(
    element: dict[str, Any],
    used_keys: set[str],
    screen: Screen | None = None,
) -> dict[str, Any] | None:
    if not _is_input_element(element):
        return None

    label = element["label"]
    base_key = _key_from_label(label)
    key = base_key
    counter = 2
    while key in used_keys:
        key = f"{base_key}_{counter}"
        counter += 1
    used_keys.add(key)

    field_type = _field_type(label, element["type"])
    options = _field_options(label, element["type"])
    if field_type == "select" and not options:
        options = ["Pilihan 1", "Pilihan 2"]

    field: dict[str, Any] = {
        "key": key,
        "label": label,
        "type": field_type,
        "required": field_type not in {"checkbox"},
    }
    if options:
        field["options"] = [{"value": option, "label": option} for option in options]

    props = element.get("props") or {}
    dom_props = props.get("dom") or {}

    # Placeholder: prioritaskan DOM placeholder asli jika ada
    dom_placeholder = dom_props.get("placeholder") or props.get("placeholder")
    if not dom_placeholder and screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
            for n in visual["nodes"]:
                if not isinstance(n, dict):
                    continue
                tag = (n.get("tag") or "").lower()
                n_type = (n.get("inputType") or "").lower()
                if tag in ("input", "textarea") and n.get("placeholder"):
                    if (field_type == "password" and n_type == "password") or (
                        field_type in ("email", "text") and n_type in ("email", "text")
                    ):
                        dom_placeholder = n.get("placeholder")
                        break

    if dom_placeholder and isinstance(dom_placeholder, str) and dom_placeholder.strip():
        clean_ph = dom_placeholder.strip()
        if "[email disemaskan]" in clean_ph.lower():
            clean_ph = "nama@contoh.com"
        field["placeholder"] = clean_ph

    # Style: ambil CSS aman yang didukung renderer
    safe_style = _extract_safe_style(dom_props.get("style") or props.get("style"))
    if not safe_style and screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
            for n in visual["nodes"]:
                if not isinstance(n, dict):
                    continue
                tag = (n.get("tag") or "").lower()
                n_type = (n.get("inputType") or "").lower()
                if tag in ("input", "textarea") and n.get("style"):
                    if (field_type == "password" and n_type == "password") or (
                        field_type in ("email", "text") and n_type in ("email", "text")
                    ):
                        safe_style = _extract_safe_style(n.get("style"))
                        break

    if safe_style:
        field["style"] = safe_style

    # IconSvg: ekstrak SVG aman
    safe_icon = _extract_safe_icon_svg(dom_props.get("icon") or props.get("icon") or props.get("iconSvg"))
    if not safe_icon and screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
            for n in visual["nodes"]:
                if not isinstance(n, dict):
                    continue
                icon = n.get("icon")
                if icon:
                    candidate = _extract_safe_icon_svg(icon)
                    if candidate:
                        if field_type == "email" and any(k in candidate.lower() for k in ("m16 12a4", "email", "envelope")):
                            safe_icon = candidate
                            break
                        elif field_type == "password" and any(k in candidate.lower() for k in ("m12 15v2", "lock", "kunci")):
                            safe_icon = candidate
                            break

    if safe_icon:
        field["iconSvg"] = safe_icon

    if props.get("toggleVisibility") is not None:
        field["toggleVisibility"] = bool(props["toggleVisibility"])

    return field


def _prefill_from_assumptions(
    assumptions: list[Any], fields: list[dict[str, Any]]
) -> dict[str, str] | None:
    email: str | None = None
    password: str | None = None
    for assumption in assumptions:
        text = assumption.description or ""
        found = EMAIL_RE.search(text)
        if found:
            email = found.group(0)
            tail = text[found.end() :]
            match = re.search(r"/\s*([A-Za-z0-9!@#$%^&*._-]{3,})", tail)
            if match:
                password = match.group(1).rstrip(".,;")
            break
    if not email:
        return None
    values: dict[str, str] = {}
    for field in fields:
        lowered = _normalize(field["label"])
        if "email" in lowered or "username" in lowered or "pengguna" in lowered:
            values[field["key"]] = email
        elif "password" in lowered or "sandi" in lowered:
            values[field["key"]] = password or "password"
    return values or None


def _action_from_element(
    element: dict[str, Any],
    table_dataset: str | None = None,
) -> dict[str, Any]:
    label = element["label"]
    lowered = _normalize(label)

    intent_data = element.get("intent") if isinstance(element.get("intent"), dict) else {}
    action_type = intent_data.get("action_type")

    # Inferensi intent otomatis bila belum diberikan AI Vision
    if not action_type or action_type == "action":
        if any(w in lowered for w in ("tambah", "buat", "inisialisasi", "new", "add", "create", "baru")):
            action_type = "create"
        elif any(w in lowered for w in ("buka", "studio", "detail", "lihat", "inspect", "view", "preview", "kelola")):
            action_type = "detail"
        elif any(w in lowered for w in ("unduh", "export", "download", "cetak", "print", "csv", "pdf", "excel")):
            action_type = "export"
        elif any(w in lowered for w in ("arsip", "riwayat", "kembali", "back", "menu", "dashboard", "settings", "pengaturan", "daftar", "seluruh")):
            action_type = "navigate"
        else:
            action_type = "toast"

    action: dict[str, Any] = {
        "label": label,
        "variant": "secondary",
        "intent": action_type,
    }

    if action_type == "create":
        action["variant"] = "primary"
        if table_dataset:
            action["targetDataset"] = table_dataset
    elif any(word in lowered for word in ("hapus", "delete", "reset", "bersihkan")):
        action["variant"] = "danger"
    elif any(word in lowered for word in ("simpan", "kirim", "send", "masuk", "login")):
        action["variant"] = "primary"

    if action_type == "toast" or not action.get("navigateTo"):
        action["toast"] = f"Aksi simulasi: {label}."

    return action


def _dedupe_actions(actions: list[dict[str, Any]]) -> list[dict[str, Any]]:
    seen: set[str] = set()
    result: list[dict[str, Any]] = []
    for action in actions:
        marker = _normalize(action["label"])
        if marker in seen:
            continue
        seen.add(marker)
        result.append(action)
    return result


def _build_table(
    table_element: dict[str, Any],
    elements: list[dict[str, Any]],
    page_key: str,
) -> tuple[dict[str, Any] | None, dict[str, Any] | None, str | None]:
    props = table_element.get("props") or {}
    headers = props.get("headers") or []
    if not isinstance(headers, list) or not headers:
        return None, None, "Tabel tidak punya header kolom yang bisa dipakai."

    fields: list[dict[str, Any]] = []
    columns: list[dict[str, Any]] = []
    used_keys: set[str] = set()
    field_keys: dict[str, str] = {}

    def add_field(key: str, label: str, field_type: str, options: list[str] | None = None) -> None:
        if key in used_keys:
            return
        used_keys.add(key)
        field: dict[str, Any] = {"key": key, "label": label, "type": field_type, "required": field_type != "checkbox"}
        if options:
            field["options"] = [{"value": option, "label": option} for option in options]
        fields.append(field)
        field_keys[label.lower()] = key

    for raw_header in headers:
        header = _clean_label(str(raw_header))
        if not header:
            continue
        lowered = _normalize(header)
        if lowered in {"aksi", "action", "actions", "opsi"}:
            columns.append({"key": "action", "label": header.upper(), "type": "action"})
            continue
        if "&" in header and "project" in lowered:
            # Contoh: "KODE & PROJECT" -> kolom gabungan, field terpisah.
            add_field("code", "Kode", "text")
            add_field("project", "Project", "select", PROJECT_OPTIONS)
            columns.append(
                {
                    "key": "kode_project",
                    "label": header.upper(),
                    "type": "text",
                    "template": "{code} / {project}",
                }
            )
            continue
        key = _key_from_label(header)
        field_type = _field_type(header, "input")
        if "status code" in lowered or "kode status" in lowered:
            field_type = "select"
        options = _field_options(header, "input") if field_type == "select" else None
        add_field(key, header, field_type, options)
        column_type = "text"
        if field_type == "select":
            column_type = "status"
        elif field_type == "number":
            column_type = "number"
        elif field_type == "date":
            column_type = "date"
        columns.append({"key": key, "label": header.upper(), "type": column_type})

    if not fields:
        return None, None, "Tabel tidak punya kolom data (hanya kolom aksi)."

    # Dropdown filter di sekitar tabel (mis. "Filter Project").
    filters: list[dict[str, Any]] = []
    for element in elements:
        if not _is_input_element(element):
            continue
        lowered = _normalize(element["label"])
        if "filter" not in lowered:
            continue
        options = _field_options(element["label"], element["type"])
        if not options:
            continue
        field_key = field_keys.get("project") if "project" in lowered else None
        if not field_key:
            continue
        filters.append(
            {
                "key": field_key,
                "label": element["label"],
                "options": [{"value": option, "label": option} for option in options],
            }
        )

    create_element = _find_submit(elements, ("tambah", "baru", "add", "create"))
    create_label = create_element["label"] if create_element else "Tambah data"

    dataset_key = _key_from_label(table_element["label"] or page_key)
    dataset = {
        "key": dataset_key,
        "label": table_element["label"],
        "fields": fields,
        "columns": columns,
        "searchKeys": [field["key"] for field in fields if field["type"] != "checkbox"],
    }
    section = {
        "type": "table",
        "title": table_element["label"],
        "dataset": dataset_key,
        "createLabel": create_label,
        "filters": filters,
    }
    return dataset, section, None


def _build_page(
    draft: Reconstruction,
    screen: Screen,
    page_key: str,
    route: str,
) -> tuple[dict[str, Any] | None, list[dict[str, Any]], str | None]:
    elements, _ = _collect_elements(draft)
    if not elements:
        return None, [], "Rekonstruksi tidak punya komponen atau section yang bisa dipakai."

    layout = draft.layout if isinstance(draft.layout, dict) else {}
    theme = layout.get("theme")
    if not theme and screen and screen.structure and isinstance(screen.structure, dict):
        visual = screen.structure.get("visual")
        if isinstance(visual, dict):
            from app.services.reconstructor import _extract_visual_theme
            theme = _extract_visual_theme(visual)

    title = _find_heading(elements) or screen.title or page_key
    lowered_title = _normalize(f"{title} {route} {screen.title}")
    is_auth = any(word in lowered_title for word in ("login", "masuk", "sign in", "signin"))

    dom_title, dom_subtitle = _extract_dom_headings(screen, elements)
    if is_auth and dom_title:
        title = dom_title
    else:
        title = _find_heading(elements) or dom_title or screen.title or page_key

    if is_auth and dom_subtitle:
        subtitle = dom_subtitle
    else:
        subtitle = screen.route_label or screen.source_url or ""

    table_element = _find_table(elements)
    field_elements = [element for element in elements if _is_input_element(element)]
    # Dropdown environment/profil di header bukan field form halaman.
    main_field_elements = [
        element
        for element in field_elements
        if (element.get("region") or "main") not in {"header", "sidebar"}
    ]
    action_elements = [
        element
        for element in elements
        if _group_for(element["type"]) == "action"
        and not any(word in _normalize(element["label"]) for word in ("collapse", "toggle sidebar"))
    ]

    sections: list[dict[str, Any]] = []
    datasets: list[dict[str, Any]] = []

    if is_auth:
        used_keys: set[str] = set()
        fields: list[dict[str, Any]] = []
        if not field_elements:
            field_elements = _extract_auth_fields_from_dom(screen)

        for element in field_elements:
            field = _build_field(element, used_keys, screen=screen)
            if field:
                if field.get("type") == "password":
                    if _detect_password_toggle(element, screen, elements):
                        field["toggleVisibility"] = True
                fields.append(field)
        if not fields:
            return None, [], "Layar login tidak punya field yang bisa dibaca dari rekonstruksi."

        submit = _find_submit(elements, ("masuk", "login", "sign in", "signin", "submit"))
        if not submit and screen and screen.structure and isinstance(screen.structure, dict):
            visual = screen.structure.get("visual")
            if isinstance(visual, dict) and isinstance(visual.get("nodes"), list):
                for n in visual["nodes"]:
                    if not isinstance(n, dict):
                        continue
                    tag = (n.get("tag") or "").lower()
                    t = (n.get("text") or "").strip()
                    if (tag in ("button", "span", "a") or n.get("inputType") == "submit") and any(
                        w in t.lower() for w in ("masuk ke portal", "masuk", "login", "sign in", "signin")
                    ):
                        if tag not in ("h1", "h2") and len(t) < 30:
                            submit = {"label": t}
                            break
        submit_label = submit["label"] if submit else "Masuk"
        form: dict[str, Any] = {
            "type": "form",
            "title": title,
            "description": "Form ini hanya simulasi. Tidak ada autentikasi nyata.",
            "fields": fields,
            "submitLabel": submit_label,
            "successToast": "Login disimulasikan. Mengarahkan ke halaman aplikasi.",
        }

        link_right, link_el = _find_link_right(elements, screen)
        if link_right:
            form["linkRight"] = link_right

        prefill = _prefill_from_assumptions(list(draft.assumptions or []), fields)
        if not prefill and any(f.get("type") == "email" for f in fields) and any(f.get("type") == "password" for f in fields):
            prefill = {"email_username": "admin@nigma.id", "password": "password"}
        if prefill:
            form["prefill"] = {"label": "Isi Otomatis (Demo)", "values": prefill}
        sections.append(form)

        # Khusus halaman login/auth: hindari menambahkan section generik "Aksi lain" yang tidak ada di layar asli.
        page_dict: dict[str, Any] = {
            "key": page_key,
            "title": title,
            "route": route,
            "subtitle": subtitle,
            "kind": "auth",
            "sections": sections,
        }
        if theme:
            page_dict["theme"] = theme

        return (
            page_dict,
            datasets,
            None,
        )

    if table_element:
        dataset, table_section, error = _build_table(table_element, elements, page_key)
        if error:
            return None, [], error
        if dataset and table_section:
            datasets.append(dataset)
            sections.append(table_section)

        # 1. Ekstrak kartu metrik/statistik bila ada di layar yang sama
        card_elements = [el for el in elements if _group_for(el["type"]) == "card"]
        if card_elements:
            stat_items = []
            for card in card_elements:
                c_label = _clean_label(card.get("label") or "Metrik")
                stat_items.append({
                    "label": c_label.upper(),
                    "value": str((card.get("props") or {}).get("value") or "0"),
                    "hint": str((card.get("props") or {}).get("hint") or "")
                })
            if stat_items:
                sections.insert(0, {"type": "stats", "items": stat_items})

        create_element = _find_submit(elements, ("tambah", "baru", "add", "create", "inisialisasi", "new"))
        actions = []
        for element in action_elements:
            if create_element and element["label"] == create_element["label"]:
                continue
            actions.append(_action_from_element(element, table_dataset=dataset["key"] if dataset else None))
        actions = _dedupe_actions(actions)

        # 2. Hubungkan headerAction dan rowAction pada tabel
        if table_section:
            header_act = next(
                (a for a in actions if any(w in _normalize(a["label"]) for w in ("arsip", "lihat", "semua", "view", "all"))),
                None
            )
            if header_act:
                table_section["headerAction"] = header_act

            row_act = next(
                (a for a in actions if a.get("intent") == "detail" or any(w in _normalize(a["label"]) for w in ("buka", "studio", "detail", "inspect", "view"))),
                None
            )
            if row_act:
                table_section["rowActionLabel"] = row_act["label"]
                table_section["rowActionIntent"] = "detail"

        # Sisakan aksi lain yang bukan header/row action ke section actions
        remaining_actions = [
            a for a in actions
            if (not table_section or (a != table_section.get("headerAction") and a.get("label") != table_section.get("rowActionLabel")))
        ]
        if remaining_actions:
            sections.append({"type": "actions", "title": "Aksi halaman", "items": remaining_actions})

        hero_action = None
        if create_element:
            hero_action = _action_from_element(create_element, table_dataset=dataset["key"] if dataset else None)
            hero_action["intent"] = "create"
            hero_action["variant"] = "primary"

        page_dict = {
            "key": page_key,
            "title": title,
            "route": route,
            "subtitle": subtitle,
            "kind": "table",
            "sections": sections,
        }
        if hero_action or route == "/":
            page_dict["hero"] = {
                "badge": "EXECUTIVE OVERVIEW" if route == "/" else "OVERVIEW",
                "title": title,
                "subtitle": subtitle,
                "action": hero_action,
            }
        if theme:
            page_dict["theme"] = theme

        return (
            page_dict,
            datasets,
            None,
        )

    # Transkrip rekaman sering terekstrak sebagai banyak textarea berulang.
    # Keluarkan dari form agar tidak menjadi field yang tidak masuk akal.
    transcript_elements = [element for element in main_field_elements if _is_transcript_element(element)]
    if len(transcript_elements) >= 2:
        main_field_elements = [element for element in main_field_elements if not _is_transcript_element(element)]

    submit = _find_submit(elements, ("send", "kirim", "simpan", "submit", "jalankan", "cari"))
    if main_field_elements:
        used_keys = set()
        anchors = _detect_section_anchors(elements, screen, title)
        group_actions = [
            element
            for element in action_elements
            if not (submit and element["label"] == submit["label"])
        ]
        groups = _build_form_groups(main_field_elements, group_actions, anchors, screen, used_keys)

        submit_label = submit["label"] if submit else "Simpan"
        form: dict[str, Any] = {
            "type": "form",
            "title": "Form simulasi",
            "submitLabel": submit_label,
            "successToast": f"{submit_label} disimulasikan. Tidak ada API asli yang dipanggil.",
        }
        if groups:
            form["groups"] = groups
        else:
            fields = []
            for element in main_field_elements:
                field = _build_field(element, used_keys, screen=screen)
                if field:
                    fields.append(field)
            form["fields"] = fields
        sections.append(form)

    transcript_section = _build_transcript_section(transcript_elements)
    if transcript_section:
        sections.append(transcript_section)

    actions = []
    for element in action_elements:
        if submit and element["label"] == submit["label"]:
            continue
        actions.append(_action_from_element(element))
    actions = _dedupe_actions(actions)
    if actions:
        sections.append({"type": "actions", "title": "Aksi halaman", "items": actions})

    # Kartu yang berulang dirender sebagai grid kartu, bukan daftar tautan.
    action_labels = {_normalize(action["label"]) for action in actions}
    card_items: list[dict[str, Any]] = []
    seen_cards: set[str] = set()
    for element in elements:
        if _group_for(element["type"]) != "card":
            continue
        marker = _normalize(element["label"])
        if not marker or marker in seen_cards:
            continue
        seen_cards.add(marker)
        card_items.append(
            {
                "title": element["label"],
                "subtitle": "Kartu dari rekonstruksi",
                "actions": [],
            }
        )
    cards_added = False
    if len(card_items) >= 2 and not main_field_elements and not transcript_section:
        sections.append(
            {
                "type": "cards",
                "title": "Daftar Kartu",
                "items": card_items,
                "columns": 3 if len(card_items) >= 3 else 2,
            }
        )
        cards_added = True

    # Link non-aksi tetap dirender sebagai daftar, tanpa data karangan.
    list_items: list[dict[str, Any]] = []
    seen_items: set[str] = set()
    for element in elements:
        group = _group_for(element["type"])
        marker = _normalize(element["label"])
        if group == "card" and not cards_added:
            if marker in seen_items:
                continue
            seen_items.add(marker)
            list_items.append({"label": element["label"], "meta": "Kartu dari rekonstruksi"})
        elif group == "action":
            if marker in action_labels or marker in seen_items:
                continue
            lowered = marker
            if any(word in lowered for word in ("link", "playground", "buka", "inspect", "lupa")):
                seen_items.add(marker)
                list_items.append({"label": element["label"], "meta": "Tautan dari rekonstruksi"})
    if list_items:
        sections.append({"type": "list", "title": "Tautan & kartu", "items": list_items})

    # Area response viewer: tampilkan keterangan, bukan respons palsu.
    for element in elements:
        if _group_for(element["type"]) == "card" and "response" in _normalize(element["label"]):
            sections.append(
                {
                    "type": "code",
                    "title": element["label"],
                    "body": "// Area response dari rekonstruksi.\n// Simulasi tidak memanggil API asli.",
                }
            )
            break

    if not sections:
        return None, [], "Tidak ada komponen/section yang bisa dipakai."

    page_dict = {
        "key": page_key,
        "title": title,
        "route": route,
        "subtitle": subtitle,
        "kind": "dashboard" if not main_field_elements else "custom",
        "sections": sections,
    }
    if theme:
        page_dict["theme"] = theme

    return (
        page_dict,
        datasets,
        None,
    )


# -------------------------------------------------------------------- seed data


def _seed_rng(slug: str, dataset_key: str, index: int) -> random.Random:
    digest = hashlib.sha256(f"{slug}:{dataset_key}:{index}".encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def _seed_value(field: dict[str, Any], index: int, rng: random.Random) -> Any:
    label = _normalize(field["label"])
    key = field["key"]
    field_type = field.get("type", "text")

    if field_type == "checkbox":
        return rng.choice([True, False])
    if field_type == "select":
        options = [option["value"] for option in field.get("options") or []]
        if options:
            return rng.choice(options)
    if "email" in label or "surel" in label:
        return f"user{index}@contoh.local"
    if "password" in label or "sandi" in label:
        return "password"
    if "status code" in label or "kode status" in label:
        return rng.choice(STATUS_CODE_OPTIONS)
    if "kode" in label or "code" in label:
        return f"ERR-{rng.choice(STATUS_CODE_OPTIONS)}"
    if "project" in label or "proyek" in label:
        return rng.choice(PROJECT_OPTIONS)
    if "tanggal" in label or "date" in label:
        return f"2026-{rng.randint(1, 12):02d}-{rng.randint(1, 28):02d}"
    if any(word in label for word in ("harga", "biaya", "total", "nilai")):
        return rng.randint(25, 900) * 1_000
    if any(word in label for word in ("jumlah", "angka", "number")):
        return rng.randint(1, 99)
    if "deskripsi" in label or "description" in label:
        return f"Deskripsi fiktif untuk data simulasi nomor {index}."
    if "title" in label or "nama" in label:
        return f"Contoh {field['label']} {index}"
    if "url" in label or "endpoint" in label:
        return f"https://api.contoh.local/v1/contoh/{index}"
    return f"{field['label']} contoh {index}"


def _build_seed(slug: str, datasets: list[dict[str, Any]], row_count: int = 8) -> dict[str, Any]:
    seed: dict[str, Any] = {}
    for dataset in datasets:
        rows: list[dict[str, Any]] = []
        for index in range(1, row_count + 1):
            rng = _seed_rng(slug, dataset["key"], index)
            row: dict[str, Any] = {"id": f"{dataset['key']}-{index:03d}"}
            for field in dataset["fields"]:
                row[field["key"]] = _seed_value(field, index, rng)
            rows.append(row)
        seed[dataset["key"]] = rows
    return seed


# ------------------------------------------------------------------ perakitan app


def _route_group_key(screen: Screen) -> str:
    route = (screen.route_label or "").strip()
    if route.startswith("/"):
        return route.rstrip("/") or "/"
    return slugify(route or screen.screen_key) or "halaman"


def _screen_page_title(screen: Screen) -> str | None:
    if not screen or not isinstance(screen.structure, dict):
        return None
    for heading in screen.structure.get("headings") or []:
        if isinstance(heading, dict) and int(heading.get("level") or 0) == 1:
            label = str(heading.get("label") or "").strip()
            if label:
                return label
    return None


def _page_tokens(page: dict[str, Any]) -> set[str]:
    tokens: set[str] = set()

    def add(value: Any) -> None:
        if isinstance(value, str):
            marker = _normalize(value)
            if marker:
                tokens.add(marker)

    add(page.get("title"))
    add(page.get("subtitle"))
    for section in page.get("sections") or []:
        if not isinstance(section, dict):
            continue
        add(section.get("title"))
        add(section.get("description"))
        add(section.get("submitLabel"))
        for field in section.get("fields") or []:
            if isinstance(field, dict):
                add(field.get("key"))
                add(field.get("label"))
        for group in section.get("groups") or []:
            if isinstance(group, dict):
                add(group.get("title"))
                for field in group.get("fields") or []:
                    if isinstance(field, dict):
                        add(field.get("key"))
                        add(field.get("label"))
                for action in group.get("actions") or []:
                    if isinstance(action, dict):
                        add(action.get("label"))
        for action in section.get("items") or []:
            if isinstance(action, dict):
                add(action.get("label"))
                add(action.get("title"))
                add(action.get("text"))
        columns = section.get("columns")
        if isinstance(columns, list):
            for column in columns:
                if isinstance(column, dict):
                    add(column.get("key"))
                    add(column.get("label"))
        for tab in section.get("tabs") or []:
            if isinstance(tab, dict):
                add(tab.get("label"))
    return tokens


def _page_score(page: dict[str, Any]) -> int:
    score = 0
    for section in page.get("sections") or []:
        if not isinstance(section, dict):
            continue
        kind = section.get("type")
        if kind == "table":
            score += 5 + len(section.get("columns") or [])
        elif kind == "form":
            score += 4 + len(section.get("fields") or [])
            for group in section.get("groups") or []:
                score += 3 + len(group.get("fields") or [])
        elif kind in {"cards", "transcript"}:
            score += 3 + len(section.get("items") or [])
        elif kind == "actions":
            score += 1 + len(section.get("items") or [])
        elif kind == "tabs":
            score += 2
        else:
            score += 1
    return score


def _build_page_group(
    items: list[dict[str, Any]],
    page_key: str,
    route: str,
) -> tuple[dict[str, Any] | None, list[dict[str, Any]], str | None]:
    """Bangun satu halaman dari beberapa screen yang berbagi route.

    Screen dengan route sama bisa berupa state tab (Settings) atau capture
    duplikat dari halaman yang sama. Halaman subset dibuang, lalu state tab
    digabung menjadi section `tabs`.
    """
    built: list[tuple[dict[str, Any], dict[str, Any], list[dict[str, Any]]]] = []
    errors: list[str] = []
    for item in items:
        screen: Screen = item["screen"]
        draft: Reconstruction = item["draft"]
        page, page_datasets, error = _build_page(draft, screen, page_key, route)
        if page is None:
            errors.append(error or f"Layar {screen.id} tidak bisa digenerate.")
            continue
        built.append((item, page, page_datasets))

    if not built:
        return None, [], errors[0] if errors else "Tidak ada layar yang bisa digenerate."

    kept: list[tuple[dict[str, Any], dict[str, Any], list[dict[str, Any]]]] = []
    for entry in sorted(built, key=lambda pair: _page_score(pair[1]), reverse=True):
        tokens = _page_tokens(entry[1])
        if tokens and any(tokens <= _page_tokens(other[1]) for other in kept):
            continue
        kept.append(entry)
    kept.sort(key=lambda pair: pair[0]["screen"].id)

    tab_labels: list[str] = []
    seen_labels: set[str] = set()
    for item, _, _ in built:
        elements, _ = _collect_elements(item["draft"])
        for label in _detect_tab_labels(elements, item["screen"]):
            marker = _normalize(label)
            if marker and marker not in seen_labels:
                seen_labels.add(marker)
                tab_labels.append(label)

    primary = max(kept, key=lambda pair: _page_score(pair[1]))
    page = dict(primary[1])
    page["key"] = page_key
    page["route"] = route
    page["title"] = _screen_page_title(primary[0]["screen"]) or page.get("title") or page_key

    if tab_labels and len(kept) >= 2:
        tabs = []
        for index, (_, candidate, _) in enumerate(kept):
            label = tab_labels[index] if index < len(tab_labels) else str(candidate.get("title") or f"Tab {index + 1}")
            tabs.append(
                {
                    "key": _key_from_label(label, f"tab_{index + 1}"),
                    "label": label,
                    "sections": candidate.get("sections") or [],
                }
            )
        for label in tab_labels[len(kept) :]:
            tabs.append(
                {
                    "key": _key_from_label(label, "tab"),
                    "label": label,
                    "sections": [
                        {
                            "type": "text",
                            "title": label,
                            "body": "Konten tab ini belum terekstrak lengkap dari rekonstruksi.",
                        }
                    ],
                }
            )
        page["sections"] = [{"type": "tabs", "title": page["title"], "tabs": tabs}]
        page["kind"] = "custom"
    elif tab_labels:
        tabs = [
            {
                "key": _key_from_label(tab_labels[0], "tab_1"),
                "label": tab_labels[0],
                "sections": page.get("sections") or [],
            }
        ]
        for index, label in enumerate(tab_labels[1:], start=2):
            tabs.append(
                {
                    "key": _key_from_label(label, f"tab_{index}"),
                    "label": label,
                    "sections": [
                        {
                            "type": "text",
                            "title": label,
                            "body": "Konten tab ini belum terekstrak lengkap dari rekonstruksi.",
                        }
                    ],
                }
            )
        page["sections"] = [{"type": "tabs", "title": page["title"], "tabs": tabs}]
        page["kind"] = "custom"

    nav_labels: list[str] = []
    seen_nav: set[str] = set()
    for item, _, _ in built:
        elements, _ = _collect_elements(item["draft"])
        for element in elements:
            if _group_for(element["type"]) != "nav":
                continue
            label = element["label"]
            marker = _normalize(label)
            if marker and marker not in seen_nav:
                seen_nav.add(marker)
                nav_labels.append(label)
    page["navLabels"] = nav_labels

    datasets: list[dict[str, Any]] = []
    seen_datasets: set[str] = set()
    for _, _, page_datasets in kept:
        for dataset in page_datasets:
            key = dataset.get("key")
            if key and key not in seen_datasets:
                seen_datasets.add(key)
                datasets.append(dataset)
    return page, datasets, None


def _collect_screen_groups(
    db: Session, project_id: int
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Kelompokkan layar per screen_key; pilih versi capture yang disetujui."""
    screens = list(
        db.scalars(select(Screen).where(Screen.project_id == project_id).order_by(Screen.id))
    )
    if not screens:
        return [], [{"screen_key": None, "screen_title": None, "reason": "Project belum punya layar."}]

    drafts = list(
        db.scalars(
            select(Reconstruction)
            .where(Reconstruction.project_id == project_id)
            .options(
                selectinload(Reconstruction.components),
                selectinload(Reconstruction.assumptions),
            )
        )
    )
    by_screen: dict[int, list[Reconstruction]] = {}
    for draft in drafts:
        by_screen.setdefault(draft.screen_id, []).append(draft)

    groups: dict[str, list[Screen]] = {}
    for screen in screens:
        groups.setdefault(screen.screen_key, []).append(screen)

    selected: list[dict[str, Any]] = []
    errors: list[dict[str, Any]] = []
    for screen_key, versions in groups.items():
        versions.sort(key=lambda item: (item.capture_version, item.id), reverse=True)
        approved: list[tuple[Screen, Reconstruction]] = []
        for screen in versions:
            for draft in by_screen.get(screen.id, []):
                if draft.status == "approved":
                    approved.append((screen, draft))
        if approved:
            approved.sort(key=lambda pair: (pair[0].capture_version, pair[1].updated_at), reverse=True)
            screen, draft = approved[0]
            selected.append(
                {
                    "screen": screen,
                    "draft": draft,
                    "versions": versions,
                    "route_group": _route_group_key(screen),
                }
            )
            continue

        latest = versions[0]
        draft_status = None
        for screen in versions:
            for draft in by_screen.get(screen.id, []):
                draft_status = draft.status
                break
            if draft_status:
                break
        if draft_status:
            reason = f"Rekonstruksi belum disetujui (status {draft_status})."
        else:
            reason = "Belum ada rekonstruksi untuk layar ini."
        errors.append(
            {
                "screen_key": screen_key,
                "screen_title": latest.title,
                "reason": reason,
            }
        )
    return selected, errors


def _skipped_versions(
    selected: list[dict[str, Any]], db: Session
) -> list[dict[str, Any]]:
    skipped: list[dict[str, Any]] = []
    for item in selected:
        chosen_screen: Screen = item["screen"]
        chosen_draft: Reconstruction = item["draft"]
        for screen in item["versions"]:
            if screen.id == chosen_screen.id:
                continue
            drafts = list(
                db.scalars(
                    select(Reconstruction)
                    .where(Reconstruction.screen_id == screen.id)
                    .options(selectinload(Reconstruction.components))
                )
            )
            status = drafts[0].status if drafts else "belum ada rekonstruksi"
            skipped.append(
                {
                    "screen_key": screen.screen_key,
                    "screen_title": screen.title,
                    "screen_id": screen.id,
                    "capture_version": screen.capture_version,
                    "reason": (
                        f"Versi capture v{screen.capture_version} dilewati (status {status}); "
                        f"memakai v{chosen_screen.capture_version} yang sudah disetujui."
                    ),
                }
            )
    return skipped


def _clean_nav_label(label: str) -> str:
    cleaned = (label or "").strip()
    # Hapus suffix status aktif mis. " Active", " (Active)", " Aktif"
    cleaned = re.sub(r"\s+(?:Active|Aktif|\(Active\)|\(Aktif\))$", "", cleaned, flags=re.IGNORECASE).strip()
    # Hapus prefix umum seperti "Menu ", "Navigasi ", "Link ", "Tombol "
    cleaned = re.sub(r"^(?:menu|navigasi|link|tombol)\s+", "", cleaned, flags=re.IGNORECASE).strip()
    return cleaned


def _build_nav(pages: list[dict[str, Any]]) -> list[dict[str, Any]]:
    app_pages = [page for page in pages if page.get("kind") != "auth"]
    if not app_pages:
        return []

    # Kumpulkan seluruh label navigasi / sidebar dari semua halaman sebagai referensi
    all_nav_labels: list[str] = []
    for page in pages:
        for raw in (page.get("navLabels") or []):
            cleaned = _clean_nav_label(raw)
            if cleaned and cleaned not in all_nav_labels:
                all_nav_labels.append(cleaned)

    nav: list[dict[str, Any]] = []
    used: set[str] = set()

    for page in app_pages:
        page_key = page.get("key", "")
        if page_key in used:
            continue

        raw_title = page.get("title", "")
        route = page.get("route", "")
        norm_title = _normalize(raw_title)
        norm_route = _normalize(route)
        norm_key = _normalize(page_key)
        keywords = {norm_title, norm_route, norm_key}

        # 1. Cari kandidat dari navLabels halaman ini sendiri
        candidate_label: str | None = None
        for raw in (page.get("navLabels") or []):
            cleaned = _clean_nav_label(raw)
            norm_raw = _normalize(cleaned)
            if any(k and (k in norm_raw or norm_raw in k) for k in keywords):
                candidate_label = cleaned
                break
            if "dashboard" in norm_raw and "dashboard" in norm_title:
                candidate_label = cleaned
                break
            if "playground" in norm_raw and "playground" in norm_title:
                candidate_label = cleaned
                break
            if "error" in norm_raw and "error" in norm_title:
                candidate_label = cleaned
                break

        # 2. Jika tidak ditemukan di halaman ini, cari dari kumpulan all_nav_labels (sidebar dari halaman lain)
        if not candidate_label:
            for raw in all_nav_labels:
                norm_raw = _normalize(raw)
                if any(k and (k in norm_raw or norm_raw in k) for k in keywords):
                    candidate_label = raw
                    break
                if "dashboard" in norm_raw and ("dashboard" in norm_title or norm_key == "dashboard"):
                    candidate_label = raw
                    break
                if "playground" in norm_raw and ("playground" in norm_title or norm_key == "playground"):
                    candidate_label = raw
                    break
                if "error" in norm_raw and ("error" in norm_title or "error" in norm_key):
                    candidate_label = raw
                    break

        # 3. Fallback rapi jika belum ada kandidat
        if not candidate_label:
            if "playground" in norm_key or "playground" in norm_route or "playground" in norm_title:
                candidate_label = "API Playground" if ("api" in norm_title or "api" in norm_key) else "Playground"
            elif "dashboard" in norm_key or "dashboard" in norm_route or "dashboard" in norm_title:
                candidate_label = "Dashboard"
            elif "error" in norm_key or "error" in norm_route or "error" in norm_title:
                candidate_label = "Error Codes"
            else:
                candidate_label = _short_title(raw_title)

        candidate_label = _clean_nav_label(candidate_label)
        used.add(page_key)
        nav.append({"page": page_key, "label": candidate_label})

    # Pastikan SEMUA halaman non-auth ada di nav (termasuk bertipe 'custom')
    nav_keys = {item["page"] for item in nav}
    for page in app_pages:
        pk = page.get("key", "")
        if pk and pk not in nav_keys:
            label = _short_title(page.get("title", pk))
            nav.append({"page": pk, "label": _clean_nav_label(label)})
            nav_keys.add(pk)

    return nav


def _apply_action_targets(pages: list[dict[str, Any]]) -> None:
    first_app_page = next((p for p in pages if p.get("kind") != "auth"), None)

    playground_page = next(
        (
            p
            for p in pages
            if p.get("key") == "playground"
            or p.get("route") == "/playground"
            or "playground" in _normalize(p.get("title", ""))
        ),
        None,
    )
    error_page = next(
        (
            p
            for p in pages
            if p.get("key") in ("error-codes", "error", "errors")
            or "error" in p.get("route", "")
            or "error" in _normalize(p.get("title", ""))
        ),
        None,
    )
    dashboard_page = next(
        (
            p
            for p in pages
            if p.get("key") == "dashboard"
            or p.get("route") == "/dashboard"
            or "dashboard" in _normalize(p.get("title", ""))
        ),
        None,
    )

    for page in pages:
        actions_to_resolve: list[dict[str, Any]] = []

        hero_act = page.get("hero", {}).get("action")
        if hero_act and isinstance(hero_act, dict):
            actions_to_resolve.append(hero_act)

        for section in page.get("sections") or []:
            if section.get("type") == "form" and page.get("kind") == "auth" and first_app_page:
                section["navigateTo"] = first_app_page["route"]
            elif section.get("type") == "table" and section.get("headerAction"):
                actions_to_resolve.append(section["headerAction"])
            elif section.get("type") == "actions":
                for action in section.get("items") or []:
                    actions_to_resolve.append(action)

        for action in actions_to_resolve:
            label = _normalize(action.get("label", ""))
            if action.get("navigateTo") or action.get("intent") == "create":
                continue

            if playground_page and page.get("key") != playground_page.get("key") and "playground" in label:
                action["navigateTo"] = playground_page["route"]
                action["intent"] = "navigate"
            elif error_page and page.get("key") != error_page.get("key") and "error" in label:
                action["navigateTo"] = error_page["route"]
                action["intent"] = "navigate"
            elif dashboard_page and page.get("key") != dashboard_page.get("key") and "dashboard" in label:
                action["navigateTo"] = dashboard_page["route"]
                action["intent"] = "navigate"
            else:
                for target in pages:
                    if target["key"] == page["key"]:
                        continue
                    target_title = _normalize(target.get("title", ""))
                    target_key = _normalize(target.get("key", ""))
                    if (target_key and target_key in label) or (target_title and target_title in label):
                        action["navigateTo"] = target["route"]
                        action["intent"] = "navigate"
                        break

                    # Cocokkan kata kunci domain (misal: "arsip seluruh rapat" -> target halaman rapat/meetings)
                    label_words = {w for w in label.split() if len(w) > 3}
                    target_words = {w for w in (target_title.replace("-", " ") + " " + target_key.replace("-", " ")).split() if len(w) > 3}
                    if label_words & target_words:
                        action["navigateTo"] = target["route"]
                        action["intent"] = "navigate"
                        break


def _render_assumptions_markdown(
    *,
    slug: str,
    name: str,
    generated_at: str,
    assumptions_by_page: list[tuple[str, str, list[Any]]],
    errors: list[dict[str, Any]],
    skipped: list[dict[str, Any]],
) -> str:
    lines = [
        f"# Asumsi Simulasi — {name}",
        "",
        "Dokumen ini dihasilkan otomatis oleh NigmaSim Simulation Generator.",
        "Simulasi dibangun HANYA dari rekonstruksi yang sudah disetujui manusia.",
        "",
        f"- Slug: `{slug}`",
        f"- Dibuat: {generated_at}",
        f"- Layar dibuat: {len(assumptions_by_page)}",
        f"- Layar gagal: {len(errors)}",
        f"- Versi layar dilewati: {len(skipped)}",
        "",
        "## Asumsi per layar",
        "",
    ]
    for page_title, route, assumptions in assumptions_by_page:
        lines.append(f"### {page_title} (`{route}`)")
        lines.append("")
        if not assumptions:
            lines.append("- Tidak ada asumsi khusus dari rekonstruksi.")
        else:
            for assumption in assumptions:
                confidence = getattr(assumption, "confidence", "medium")
                topic = getattr(assumption, "topic", "Umum")
                description = getattr(assumption, "description", "")
                resolved = "sudah ditinjau" if getattr(assumption, "resolved", False) else "belum ditinjau"
                lines.append(f"- **[{confidence}] {topic}** ({resolved}): {description}")
        lines.append("")

    lines.extend(
        [
            "## Asumsi umum",
            "",
            "- Seluruh data pada simulasi ini fiktif dan dihasilkan deterministik dari slug + nama dataset.",
            "- Simulasi tidak memanggil API asli dan tidak menyimpan kredensial aplikasi sumber.",
            "- Tombol yang tidak punya aturan bisnis eksplisit hanya menampilkan notifikasi simulasi.",
            "- Tabel, kolom, dan field diambil dari rekonstruksi yang disetujui; field yang tidak terlihat tidak ditambahkan.",
            "- Data tabel disimpan di IndexedDB browser dan bisa dikembalikan ke seed lewat tombol reset runtime.",
            "",
            "## Layar yang gagal dibuat",
            "",
        ]
    )
    if not errors:
        lines.append("- Tidak ada.")
    else:
        for error in errors:
            title = error.get("screen_title") or error.get("screen_key") or "(tanpa judul)"
            lines.append(f"- **{title}**: {error.get('reason')}")
    lines.append("")

    if skipped:
        lines.extend(["## Versi layar yang dilewati", ""])
        for item in skipped:
            lines.append(
                f"- **{item.get('screen_title')}** (screen id {item.get('screen_id')}, "
                f"capture v{item.get('capture_version')}): {item.get('reason')}"
            )
        lines.append("")

    return "\n".join(lines)


def _build_definition(
    *,
    slug: str,
    name: str,
    description: str,
    pages: list[dict[str, Any]],
    datasets: list[dict[str, Any]],
) -> dict[str, Any]:
    clean_pages: list[dict[str, Any]] = []
    for page in pages:
        clean = {key: value for key, value in page.items() if key != "navLabels"}
        clean_pages.append(clean)
    return {
        "name": name,
        "description": description,
        "brand": name,
        "nav": _build_nav(pages),
        "pages": clean_pages,
        "datasets": datasets,
    }


def _ts_data_file(header: str, type_name: str, export_name: str, payload: Any) -> str:
    return (
        f"/**\n * {header}\n * Dihasilkan otomatis. Jangan edit manual.\n */\n"
        f"import type {{ {type_name} }} from '@sim/core'\n\n"
        f"export const {export_name}: {type_name} = "
        f"{json.dumps(payload, indent=2, ensure_ascii=False)}\n"
    )


def _index_tsx(slug: str) -> str:
    return (
        "import { SimApp } from '@sim/core'\n"
        "import { definition } from './definition'\n"
        "import { seed } from './seed'\n\n"
        "export default function GeneratedSimulation() {\n"
        f"  return <SimApp definition={{definition}} seed={{seed}} slug=\"{slug}\" />\n"
        "}\n"
    )


def _registry_entry(slug: str, name: str, description: str) -> dict[str, Any]:
    return {
        "slug": slug,
        "name": name,
        "icon": "grid",
        "description": description,
        "path": f"/?app={slug}",
        "accent": "#4268ff",
    }


def _backup_existing(target: Path, runtime_root: Path, slug: str) -> Path:
    backups_root = runtime_root / ".backups"
    backups_root.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    backup = backups_root / f"{slug}-{stamp}"
    counter = 2
    while backup.exists():
        backup = backups_root / f"{slug}-{stamp}-{counter}"
        counter += 1
    shutil.copytree(target, backup)
    return backup


# ------------------------------------------------------------------------ publik


def generate_simulation(
    db: Session,
    project_id: int,
    *,
    overwrite: bool = False,
) -> dict[str, Any]:
    project = db.get(Project, project_id)
    if project is None:
        raise NotFoundError("Project tidak ditemukan")
    application = db.get(Application, project.application_id)
    if application is None:
        raise NotFoundError("Aplikasi untuk project ini tidak ditemukan")

    base_slug = slugify(f"{project.name} {application.name}") or f"sim-{project_id}"
    if not SLUG_RE.match(base_slug):
        raise ConflictError("Slug simulasi tidak valid.", details={"slug": base_slug})

    runtime_root = resolve_runtime_root()
    target = _safe_app_dir(runtime_root, base_slug)
    if target.exists() and not overwrite:
        raise ConflictError(
            f"Simulasi '{base_slug}' sudah ada. Pilih 'Timpa' untuk menggantinya "
            "(backup otomatis dibuat sebelum menimpa).",
            details={"slug": base_slug, "exists": True},
        )

    selected, errors = _collect_screen_groups(db, project_id)
    if not selected:
        raise ConflictError(
            "Tidak ada layar yang bisa digenerate. Semua layar gagal atau belum punya "
            "rekonstruksi yang disetujui.",
            details={"errors": errors},
        )

    pages: list[dict[str, Any]] = []
    datasets: list[dict[str, Any]] = []
    assumptions_by_page: list[tuple[str, str, list[Any]]] = []
    used_page_keys: set[str] = set()
    used_routes: set[str] = set()

    route_groups: dict[str, list[dict[str, Any]]] = {}
    route_order: list[str] = []
    for item in selected:
        screen: Screen = item["screen"]
        group_key = item.get("route_group") or _route_group_key(screen)
        if group_key not in route_groups:
            route_groups[group_key] = []
            route_order.append(group_key)
        route_groups[group_key].append(item)

    for group_key in route_order:
        items = route_groups[group_key]
        screen: Screen = items[0]["screen"]
        route = (screen.route_label or "").strip()
        if not route.startswith("/"):
            route = "/" + (slugify(route or screen.screen_key) or "halaman")
        page_key = slugify(route.strip("/")) or slugify(screen.screen_key) or "halaman"
        if page_key in used_page_keys:
            suffix = 2
            while f"{page_key}-{suffix}" in used_page_keys:
                suffix += 1
            page_key = f"{page_key}-{suffix}"
        if route in used_routes:
            route = f"{route.rstrip('/')}-{page_key}"
        used_page_keys.add(page_key)
        used_routes.add(route)

        page, page_datasets, error = _build_page_group(items, page_key, route)
        if error or page is None:
            for item in items:
                screen = item["screen"]
                errors.append(
                    {
                        "screen_key": screen.screen_key,
                        "screen_title": screen.title,
                        "reason": error or "Layar tidak bisa digenerate.",
                    }
                )
            continue

        pages.append(page)
        datasets.extend(page_datasets)
        assumptions: list[Any] = []
        seen_assumptions: set[str] = set()
        for item in items:
            for assumption in item["draft"].assumptions or []:
                marker = str(getattr(assumption, "text", assumption))
                if marker not in seen_assumptions:
                    seen_assumptions.add(marker)
                    assumptions.append(assumption)
        assumptions_by_page.append((page["title"], page["route"], assumptions))

    if not pages:
        raise ConflictError(
            "Tidak ada layar yang berhasil digenerate dari rekonstruksi yang disetujui.",
            details={"errors": errors},
        )

    _apply_action_targets(pages)
    skipped = _skipped_versions(selected, db)

    name = project.name
    description = (
        f"Simulasi hidup {application.name} — dibangun dari {len(pages)} layar "
        "rekonstruksi yang disetujui."
    )
    definition = _build_definition(
        slug=base_slug,
        name=name,
        description=description,
        pages=pages,
        datasets=datasets,
    )
    seed = _build_seed(base_slug, datasets)
    generated_at = _now_iso()
    assumptions_md = _render_assumptions_markdown(
        slug=base_slug,
        name=name,
        generated_at=generated_at,
        assumptions_by_page=assumptions_by_page,
        errors=errors,
        skipped=skipped,
    )

    runtime_meta = {
        "slug": base_slug,
        "name": name,
        "description": description,
        "project_id": project_id,
        "application_id": application.id,
        "application_name": application.name,
        "generated_at": generated_at,
        "runtime_path": f"/?app={base_slug}",
        "screens": [
            {"key": page["key"], "title": page["title"], "route": page["route"], "kind": page["kind"]}
            for page in pages
        ],
        "errors": errors,
        "skipped": skipped,
        "assumptions": [
            {
                "screen_title": page_title,
                "route": route,
                "items": [
                    {
                        "topic": getattr(item, "topic", "Umum"),
                        "description": getattr(item, "description", ""),
                        "confidence": getattr(item, "confidence", "medium"),
                        "resolved": bool(getattr(item, "resolved", False)),
                    }
                    for item in assumptions
                ],
            }
            for page_title, route, assumptions in assumptions_by_page
        ],
    }

    backup: Path | None = None
    if target.exists():
        backup = _backup_existing(target, runtime_root, base_slug)
        shutil.rmtree(target)
    target.mkdir(parents=True, exist_ok=True)

    _write_text(
        target / "definition.ts",
        _ts_data_file(
            "Definisi data simulasi (menu, halaman, tabel, form).",
            "SimAppDefinition",
            "definition",
            definition,
        ),
    )
    _write_text(
        target / "seed.ts",
        _ts_data_file(
            "Data seed fiktif dan deterministik.",
            "SimSeedData",
            "seed",
            seed,
        ),
    )
    _write_text(target / "index.tsx", _index_tsx(base_slug))
    _write_text(target / "ASSUMPTIONS.md", assumptions_md)
    _write_json_atomic(target / "runtime.json", runtime_meta)

    registry_path = runtime_root / "registry.json"
    registry = _read_registry(registry_path)
    entry = _registry_entry(base_slug, name, description)
    replaced = False
    for index, existing in enumerate(registry["apps"]):
        if isinstance(existing, dict) and existing.get("slug") == base_slug:
            registry["apps"][index] = entry
            replaced = True
            break
    if not replaced:
        registry["apps"].append(entry)
    _write_json_atomic(registry_path, registry)

    return {
        "slug": base_slug,
        "name": name,
        "assumptions": runtime_meta["assumptions"],
        "screens": runtime_meta["screens"],
        "errors": errors,
        "skipped": skipped,
        "runtime_path": runtime_meta["runtime_path"],
        "runtime_dir": str(target),
        "backup_dir": str(backup) if backup else None,
        "generated_at": generated_at,
    }


def read_runtime_meta(db: Session, project_id: int) -> dict[str, Any] | None:
    """Baca metadata build terakhir untuk project ini dari folder runtime."""
    project = db.get(Project, project_id)
    if project is None:
        raise NotFoundError("Project tidak ditemukan")
    application = db.get(Application, project.application_id)
    if application is None:
        return None

    runtime_root = resolve_runtime_root()
    apps_root = runtime_root / "apps"
    if not apps_root.is_dir():
        return None

    candidates: list[dict[str, Any]] = []
    for meta_path in apps_root.glob("*/runtime.json"):
        try:
            meta = json.loads(meta_path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if not isinstance(meta, dict):
            continue
        if meta.get("project_id") != project_id:
            continue
        candidates.append(meta)
    if not candidates:
        return None
    candidates.sort(key=lambda item: item.get("generated_at") or "", reverse=True)
    meta = candidates[0]
    meta["runtime_path"] = meta.get("runtime_path") or f"/?app={meta.get('slug')}"
    return meta
