#!/usr/bin/env python3
"""
Convert a cBioPortal-style TSV (headers like `AGE(number)`) to JSON.

Header annotations drive typing:
  NAME(number) / NAME(lognumber)  -> numeric value
  NAME(A/B/C...)                  -> slash-delimited values split into an object keyed A, B, C...
  NAME                            -> string
"N/A" and empty cells become null.

Usage:
  python tsv_to_json.py input.tsv output.json            # array of records
  python tsv_to_json.py input.tsv output.json --keyed    # {"results": {sample_id: {...}}}
"""
import csv
import json
import re
import sys

NULLS = {"", "N/A", "NA", "null"}
HEADER_RE = re.compile(r"^(?P<name>[^(]+)(?:\((?P<hint>.*)\))?$")


def parse_header(h):
    m = HEADER_RE.match(h.strip())
    name, hint = m.group("name").strip(), m.group("hint")
    if hint in ("number", "lognumber"):
        return name, "number", None
    if hint and "/" in hint:
        return name, "split", hint.split("/")
    return name, "string", None


def to_number(v):
    n = float(v)
    return int(n) if n.is_integer() else n


def convert(value, kind, parts):
    if value.strip() in NULLS:
        return None
    if kind == "number":
        return to_number(value)
    if kind == "split":
        vals = value.split("/")
        return {k: (None if x in NULLS else to_number(x)) for k, x in zip(parts, vals)}
    return value


def main():
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    src, dst, keyed = sys.argv[1], sys.argv[2], "--keyed" in sys.argv

    with open(src, newline="") as f:
        reader = csv.reader(f, delimiter="\t")
        headers = [parse_header(h) for h in next(reader)]
        records = [
            {name: convert(cell, kind, parts) for (name, kind, parts), cell in zip(headers, row)}
            for row in reader if row
        ]

    if keyed:
        id_col = headers[0][0]
        out = {"results": {r.pop(id_col): r for r in records}}
    else:
        out = records

    with open(dst, "w") as f:
        json.dump(out, f, indent=2)
    print(f"Wrote {len(records)} records to {dst}")


if __name__ == "__main__":
    main()
