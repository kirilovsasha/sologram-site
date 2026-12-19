"""Render the site header from the same artwork as the avatar."""

from pathlib import Path
import re


SOURCE = Path(__file__).resolve().parents[1] / "img" / "logo.svg"


def header_logo(size: int) -> str:
    # Keep the gradients local to the mark and let CSS rotate only the plane.
    svg = SOURCE.read_text(encoding="utf-8")
    svg = svg.replace('width="1024" height="1024"', f'width="{size}" height="{size}"')
    svg = svg.replace("<title>SoloGram</title>", "")
    svg = svg.replace("<svg ", '<svg class="sg-mark" aria-hidden="true" focusable="false" ')
    return re.sub(r">\s+<", "><", svg.strip()) + "SoloGram"
