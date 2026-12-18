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


def test_merge_custom_entity_without_layer(tmp_path):
    a = drawing(tmp_path/"special.dxf", (691000, 5350000, 420), 1)
    # A vendor entity is read as DXFTagStorage with no standard layer attribute.
    raw = a.read_bytes()
    assert b"\nPOINT\n" in raw
    a.write_bytes(raw.replace(b"\nPOINT\n", b"\nDFDTMVISPOINT\n", 1))
    b = drawing(tmp_path/"normal.dxf", (691010, 5350000, 425), 2)
    job = DrawingMerge("utm")
    for path in (a, b):
        job.add(path, dict(name=path.name, source="utm"), GRID)
    text, report = job.finish()
    stage = report["files"][0]["stages"][0]
    assert stage["failedSources"] == 1
    assert stage["omitted"][0]["type"] == "DFDTMVISPOINT"
    out = ezdxf.read(io.StringIO(text))
    assert sorted(e.dxf.location.z for e in out.modelspace()) == [420, 425, 425]
    assert not out.audit().errors


def test_merge_layer_material_handle_collides_with_output_point(tmp_path):
    doc = ezdxf.new("R2018")
    doc.units = 6
    material = doc.materials.new("Survey material")
    assert doc.entitydb.reset_handle(material, "46")
    layer = doc.layers.add("Survey", color=3)
    layer.dxf.material_handle = material.dxf.handle
    for i in range(50):
        doc.modelspace().add_point((691000+i, 5350000, 420), dxfattribs={"layer": "Survey"})
    a = tmp_path/"material.dxf"
    doc.saveas(a)
    b = drawing(tmp_path/"normal.dxf", (691010, 5350000, 425), 2)
    job = DrawingMerge("utm")
    for path in (a, b):
        job.add(path, dict(name=path.name, source="utm"), GRID)
    text, report = job.finish()
    out = ezdxf.read(io.StringIO(text))
    assert len(out.modelspace()) == report["count"] == 52
    assert not out.audit().errors
    for layer in out.layers:
        assert out.entitydb[layer.dxf.material_handle].dxftype() == "MATERIAL"


def test_dataflor_xyz_preserved_even_if_point_already_exists(tmp_path):
    xyz = (691000.123456, 5350000.789, 420.23456789)
    a = drawing(tmp_path/"dataflor.dxf", xyz, 3)
    raw = a.read_bytes().replace(b"\nPOINT\n", b"\nDFDTMVISPOINT\n", 1)
    raw = raw.replace(b"\nAcDbPoint\n", b"\nDFDtmVisPoint\n 70\n14\n", 1)
    a.write_bytes(raw)
    b = drawing(tmp_path/"normal.dxf", (691010, 5350000, 425), 2)
    job = DrawingMerge("utm")
    for path in (a, b):
        job.add(path, dict(name=path.name, source="utm"), GRID)
    text, report = job.finish()
    stage = report["files"][0]["stages"][0]
    assert not stage["omitted"]
    assert stage["warnings"]["dataflorPoints"] == 1
    out = ezdxf.read(io.StringIO(text))
    points = out.modelspace().query("POINT")
    assert len(points) == 4
    assert sum(tuple(e.dxf.location) == xyz for e in points) == 2
    assert any(e.dxf.layer.endswith("$Survey") and tuple(e.dxf.location) == xyz for e in points)
    assert not out.audit().errors
