import math

import pytest

from mesh_to_micron import (
    SIEVES, hole_grid, micron_to_sieve, perforated_dxf, perforated_sheet, sieve_to_micron, solid_weight,
    wedge_wire_panel, woven_mesh,
)
from mesh_to_micron.cli import main


def test_standard_sieves():
    assert [sieve_to_micron(n) for n in (100, 200, 325, 101)] == [150, 75, 45, None]
    assert all(micron_to_sieve(sieve_to_micron(n)).number == n for n in SIEVES)
    assert micron_to_sieve(149) == (100, 150)
    assert micron_to_sieve(5) is None


@pytest.mark.parametrize("wire,opening,area,weight", [
    (0.08, 174, 46.9, 0.33), (0.1, 154, 36.8, 0.53), (0.11, 144, 32.1, 0.65), (0.125, 129, 25.8, 0.85)])
def test_same_mesh_different_wire(wire, opening, area, weight):
    r = woven_mesh(100, wire)
    assert r.opening == pytest.approx(opening, abs=0.5)
    assert r.open_area == pytest.approx(area, abs=0.05)
    assert r.weight == pytest.approx(weight, abs=0.005)


@pytest.mark.parametrize("shape,size,kg", [
    ("plate", dict(width=1000, thickness=2), 15.7), ("pipe", dict(outside=114.3, wall=3), math.pi * 3 * 111.3 * 7.85e-3),
    ("tube", dict(a=50, b=50, wall=2), 384 * 7.85e-3), ("bar", dict(diameter=20), 2.466), ("square", dict(side=20), 3.14),
    ("hex", dict(flats=20), 2.719), ("angle", dict(a=50, b=50, thickness=5), 475 * 7.85e-3)])
def test_solid_shapes(shape, size, kg):
    assert solid_weight(shape, length=1000, **size) == pytest.approx(kg, abs=0.001)


@pytest.mark.parametrize("call", [
    lambda: woven_mesh(100, 0.3), lambda: woven_mesh(0, 0.1), lambda: solid_weight("star", length=1),
    lambda: solid_weight("bar", length=1), lambda: solid_weight("pipe", outside=10, wall=6, length=1),
    lambda: hole_grid(100, 100, 5, 5), lambda: hole_grid(100, 100, 5, 8, margin=-1), lambda: hole_grid(100, 100, 5, 8, pattern="x")])
def test_sizes_that_cannot_work(call):
    with pytest.raises(ValueError):
        call()


@pytest.mark.parametrize("pattern", ["triangle", "straight", "square"])
@pytest.mark.parametrize("w,l,hole,pitch,margin", [(200, 300, 5, 8, 10), (101, 97, 3, 5, 0), (50, 50, 10, 15, 7)])
def test_holes_stay_inside_and_apart(pattern, w, l, hole, pitch, margin):
    g = hole_grid(w, l, hole, pitch, margin, pattern)
    at = [(g.x0 + i * pitch + (g.shift if j % 2 else 0), g.y0 + j * g.row_pitch)
          for j in range(g.rows) for i in range(g.per_odd_row if j % 2 else g.per_row)]
    edge = margin + hole / 2 - 1e-6
    assert len(at) == g.count
    assert all(edge <= x <= w - edge and edge <= y <= l - edge for x, y in at)
    assert all(math.dist(p, q) >= pitch - 1e-6 for n, p in enumerate(at) for q in at[n + 1:])


def test_perforated_sheet_and_wedge_wire():
    r = perforated_sheet(1000, 2000, 2, 5, 8, 10)
    assert (r.holes, round(r.weight, 2), round(r.solid, 2), round(r.open_area, 2)) == (34892, 20.85, 31.72, 35.43)
    p = wedge_wire_panel(1000, 1000, 0.5, 1.8, 2.9, 3, 22, 50)
    assert p.open_area == pytest.approx(21.74, abs=0.01)


def test_dxf_has_one_shape_per_hole():
    a = (200, 300, 5, 8, 10)
    assert perforated_dxf(*a).count("\r\nCIRCLE\r\n") == hole_grid(*a).count
    assert perforated_dxf(*a, pattern="square").count("\r\nPOLYLINE\r\n") == hole_grid(*a, pattern="square").count


def test_command_line(capsys):
    assert main(["100", "--wire", "0.1"]) == 0
    assert "154 microns" in capsys.readouterr().out
    assert main(["149", "--reverse"]) == 0
    assert "No. 100" in capsys.readouterr().out
    with pytest.raises(SystemExit):
        main(["101"])
