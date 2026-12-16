import io
import sys
from pathlib import Path

import ezdxf
import pytest
from pyproj import Transformer

PUBLIC = Path(__file__).resolve().parents[1] / "public"
sys.path.insert(0, str(PUBLIC))
from merge import DrawingMerge

GRID = str(PUBLIC / "grids/BETA2007.gsb")


def drawing(path, point, color):
    doc = ezdxf.new("R2018")
    doc.units = 6
    doc.layers.add("Survey", color=color)
    doc.modelspace().add_point(point, dxfattribs={"layer": "Survey"})
    doc.modelspace().add_point(point)
    doc.saveas(path)
    return path


def test_mixed_zones_separate_layers_and_selection(tmp_path):
    job = DrawingMerge("utm")
    a = drawing(tmp_path/"a.dxf", (691000, 5350000, 420), 1)
    xy = Transformer.from_crs(25832, 25833, always_xy=True).transform(691010, 5350000)
    b = drawing(tmp_path/"b.dxf", (*xy, 421), 2)
    job.add(a, dict(name="same.dxf", source="utm", options={"selectedIds":["e0"]}), GRID)
    with pytest.raises(ValueError):
        job.finish()
    job.add(b, dict(name="same.dxf", source="25833"), GRID)
    text, report = job.finish()
    out = ezdxf.read(io.StringIO(text))
    assert not out.audit().errors
    points = list(out.modelspace())
    assert len(points) == report["count"] == 3
    assert points[1].dxf.location.isclose((691010, 5350000, 421), rel_tol=0, abs_tol=1e-6)
    assert len({p.dxf.layer for p in points}) == 3
    assert [out.layers.get(p.dxf.layer).color for p in points[:2]] == [1,2]
    assert report["files"][0]["stages"][0]["selectedOmissions"] == 1


def test_local_height_offset_then_reproject(tmp_path):
    job = DrawingMerge("25833")
    source = drawing(tmp_path/"local.dxf", (0, 0, 12), 3)
    pairs = [dict(source=[x,0],target=[691000+x,5350000],sourceZ=0,targetZ=400,check=False) for x in (-5,5)]
    fit = dict(mode="offset", pairs=pairs, a=1,b=0,sourceCenter=[0,0],targetCenter=[691000,5350000],
               sourceHeight=0,targetHeight=400,targetCRS="EPSG:25832")
    job.add(source, dict(name="local.dxf",source="local",registeredTarget="utm",options={"registration":fit}),GRID)
    expected = Transformer.from_crs(25832,25833,always_xy=True).transform(691000,5350000)
    assert job.doc.modelspace()[0].dxf.location.isclose((*expected,412), rel_tol=0, abs_tol=1e-6)
    with pytest.raises(ValueError,match="Missing control"):
        job.add(source, dict(name="unknown.dxf",source="local"),GRID)
