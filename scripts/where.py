"""Positions of every place, read from src/where.js so there is only one list."""
import re
from pathlib import Path

WHERE = {k: (float(a), float(b)) for k, a, b in re.findall(r"(\w+): \[(-?[\d.]+), (-?[\d.]+)", Path(__file__).resolve().parent.parent.joinpath("src/where.js").read_text("utf8"))}
