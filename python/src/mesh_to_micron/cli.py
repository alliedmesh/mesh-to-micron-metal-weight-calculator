"""Command line: mesh-to-micron 100 --wire 0.10"""
from __future__ import annotations

import argparse
from typing import List, Optional

from . import __version__, micron_to_sieve, sieve_to_micron, woven_mesh


def main(argv: Optional[List[str]] = None) -> int:
    p = argparse.ArgumentParser(prog="mesh-to-micron", description="Convert mesh to micron.")
    p.add_argument("value", type=float, help="mesh number, or microns with --reverse")
    p.add_argument("--wire", type=float, metavar="MM", help="wire diameter in mm, for woven wire cloth")
    p.add_argument("--reverse", action="store_true", help="find the standard sieve nearest to a size in microns")
    p.add_argument("--version", action="version", version=__version__)
    a = p.parse_args(argv)
    if a.reverse and a.wire is not None:
        p.error("--wire cannot be used with --reverse")
    try:
        if a.reverse:
            sieve = micron_to_sieve(a.value)
            if sieve is None:
                p.error("outside the range of the sieve table, 18 to 5600 microns")
            print(f"No. {sieve.number} ({sieve.micron:g} microns)")
        elif a.wire is not None:
            m = woven_mesh(a.value, a.wire)
            print(f"opening {m.opening:.0f} microns, open area {m.open_area:.1f} %, {m.weight:.2f} kg/m2 in stainless 304")
        else:
            micron = sieve_to_micron(int(a.value)) if a.value.is_integer() else None
            if micron is None:
                p.error("not a standard sieve number; give the wire diameter with --wire")
            print(f"{micron:g} microns (ASTM E11 sieve No. {a.value:g})")
            print("Woven wire cloth can differ. Add --wire to work out its real opening.")
    except ValueError as e:
        p.error(str(e))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
