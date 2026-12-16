import io
import sys
from pathlib import Path
import time
import ezdxf
import pytest

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "public"))
from preflight import inspect_document, cluster_entries
from engine import process_document, Conversion, nearest_aci
from ezdxf.math import Vec3

GRID = str(ROOT / "public/grids/BETA2007.gsb")
X, Y = 4468000, 5335000

def drawing():
    doc = ezdxf.new("R2018")
    doc.units = 6
    return doc, doc.modelspace()

def test_far_origin_objects_and_point_inventory():
    doc, m = drawing()
    for i in range(20): m.add_point((X+i,Y+i,500))
    m.add_polyline3d([(-.5,-.5,0),(.5,.5,0)])
    r = inspect_document(doc)
    assert r["total"] == 21 and r["pointCount"] == 20
    assert r["dominant"] and len(r["clusters"]) == 2
    assert r["clusters"][1]["suggestedOmit"]
    assert r["clusters"][1]["distance"] > 6e6
    assert r["inflation"] > 10000
    assert not r["entries"][-1]["plausible"]

def test_equal_clusters_do_not_recommend_removal():
    doc, m = drawing()
    for x in [X,X+5000]:
        for i in range(5): m.add_point((x+i,Y+i))
    r=inspect_document(doc)
    assert not r["dominant"]
    assert all(not c["suggestedOmit"] for c in r["clusters"])
    assert r["zeroZCount"] == 0

def test_transitive_connectivity_not_distance_to_first_point():
    doc,m=drawing()
    for i in range(10): m.add_point((X+900*i,Y))
    assert len(inspect_document(doc)["clusters"]) == 1

def test_dense_20000_points_not_quadratic():
    entries=[{"bounds":[X+i*.0001,Y,X+i*.0001,Y],"vertices":1,"type":"POINT","plausible":True} for i in range(20000)]
    start=time.monotonic()
    clusters,conservative=cluster_entries(entries,1000)
    assert time.monotonic()-start < 5
    assert len(clusters)==1 and not conservative

def test_filters_keep_line_vertices_and_source_unchanged():
    doc,m=drawing()
    m.add_point((X,Y,10))
    m.add_lwpolyline([(X,Y),(X+10,Y+20)])
    block=doc.blocks.new("MIXED")
    block.add_point((0,0))
    block.add_line((0,0),(5,10))
    m.add_blockref("MIXED",(X,Y))
    r,out=process_document(doc,GRID,options={"selectedIds":["e1","e2"],"excludePoints":True})
    result=ezdxf.read(io.StringIO(out))
    assert not result.modelspace().query("POINT")
    assert len(result.modelspace()) == 2
    assert r["selectedOmissions"] == 1
    assert r["warnings"]["nestedPoints"]==1
    assert r["requiresConfirmation"]
    assert len(m)==3 and len(block)==2
    all_r,all_out=process_document(doc,GRID)
    assert not all_r["requiresConfirmation"]
    assert len(ezdxf.read(io.StringIO(all_out)).modelspace())==4

def test_failed_block_is_atomic():
    doc,m=drawing()
    m.add_point((X,Y))
    block=doc.blocks.new("PARTIAL")
    block.add_line((0,0),(50,10))
    block.add_ray((0,0),(1,0))
    ref=m.add_blockref("PARTIAL",(X+100,Y+100))
    r,out=process_document(doc,GRID)
    assert len(ezdxf.read(io.StringIO(out)).modelspace())==1
    assert r["failedSources"]==1 and r["omitted"][0]["handle"]==ref.dxf.handle
    assert len(r["preview"])==1 and len(r["previewMeta"])==1
    assert r["sourceBounds"] == [X,Y,X,Y]

def test_move_failure_rolls_back_appended_entities(monkeypatch):
    from ezdxf.layouts import VirtualLayout
    doc,m=drawing()
    m.add_point((X,Y))
    m.add_line((X+100,Y),(X+200,Y))
    original=VirtualLayout.move_all_to_layout
    calls=0
    def fail_second(stage,target):
        nonlocal calls
        calls+=1
        original(stage,target)
        if calls==2: raise ValueError("Injected bind error")
    monkeypatch.setattr(VirtualLayout,"move_all_to_layout",fail_second)
    r,out=process_document(doc,GRID)
    assert len(ezdxf.read(io.StringIO(out)).modelspace())==1
    assert r["failedSources"]==1

def test_more_than_100_failures_do_not_hide_valid_tail():
    doc,m=drawing()
    for i in range(120): m.add_point((0,0))
    m.add_point((X,Y))
    r,out=process_document(doc,GRID)
    assert len(r["omitted"])==120 and r["successfulSources"]==1
    assert out and not r["blockers"]

@pytest.mark.parametrize("options",[{}, {"selectedIds":[]}])
def test_no_valid_geometry_still_blocks(options):
    doc,m=drawing()
    m.add_point((0,0))
    r,out=process_document(doc,GRID,options=options)
    assert out is None and r["blockers"]
    assert r["targetBounds"] is None

def test_audit_loss_requires_consent():
    doc,m=drawing()
    m.add_point((X,Y))
    r,out=process_document(doc,GRID,audit={"errors":0,"repairs":1,"recovered":False,"findings":[]})
    assert out and r["requiresConfirmation"]

def test_geographic_geometry_covers_preview_and_has_handles():
    doc,m=drawing()
    m.add_line((X,Y),(X+10,Y+20))
    r,_=process_document(doc,GRID)
    assert len(r["geographicPreview"])==len(r["preview"])
    assert r["previewMeta"][0]["handle"]
    for line in r["geographicPreview"]:
        for lon,lat in line:
            assert 10 < lon < 13 and 47 < lat < 50

@pytest.mark.parametrize("distance",[0,float("nan"),100001])
def test_bad_cluster_distance_rejected(distance):
    doc,_=drawing()
    with pytest.raises(ValueError): inspect_document(doc,distance=distance)

def test_qgis_symbol_blocks_are_flagged():
    doc,m=drawing()
    block=doc.blocks.new("symbolLayer0")
    block.add_circle((0,0),1000)
    m.add_blockref("symbolLayer0",(X,Y))
    m.add_blockref("symbolLayer0",(X+5,Y))
    m.add_point((X,Y))
    r=inspect_document(doc)
    assert r["qgisSymbols"]==[{"block":"symbolLayer0","count":2,"size":2000.0}]
    assert [e.get("qgisSymbol",False) for e in r["entries"]]==[True,True,False]
    assert "QGIS symbol block" in r["entries"][0]["reason"]

def test_qgis_symbols_convert_to_points():
    doc,m=drawing()
    block=doc.blocks.new("symbolLayer0")
    block.add_circle((0,0),1000)
    m.add_blockref("symbolLayer0",(X,Y,519.5),dxfattribs={"layer":"survey"})
    m.add_blockref("OTHER",(X,Y)); doc.blocks.new("OTHER").add_line((0,0),(1,1))
    r,out=process_document(doc,GRID,options={"symbolsAsPoints":True})
    points=ezdxf.read(io.StringIO(out)).modelspace().query("POINT")
    assert len(points)==1 and points[0].dxf.layer=="survey"
    assert abs(points[0].dxf.location.z-519.5)<1e-9
    assert abs(points[0].dxf.location.x-X) > 1000
    assert r["warnings"]["qgisSymbols"]==1 and not r["requiresConfirmation"]
    assert r["targetBounds"][2]-r["targetBounds"][0] < 10
    r,_=process_document(doc,GRID,options={"symbolsAsPoints":True,"excludePoints":True})
    assert r["warnings"]["nestedPoints"]==1

def test_exact_duplicates_follow_geodata_inspector_policy():
    doc,m=drawing()
    m.add_line((X,Y,1),(X+1,Y,1))                          # A
    m.add_line((X,Y,1),(X+1,Y,1))                          # B same layer
    m.add_line((X,Y,1),(X+1,Y,1),dxfattribs={"layer":"L2"}) # B cross-layer
    m.add_line((X,Y,1.001),(X+1,Y,1))                      # Z differs: no duplicate
    m.add_polyline3d([(X,Y,0),(X+1,Y+1,0)])
    m.add_polyline3d([(X,Y,0),(X+1,Y+1,0)])                # vertices compared, handles ignored
    m.add_polyline3d([(X+1,Y+1,0),(X,Y,0)])                # reversed order: no duplicate
    r=inspect_document(doc)
    e=r["entries"]
    assert r["duplicates"]=={"sameLayer":2,"crossLayer":1}
    assert [x.get("duplicateKind") for x in e]==[None,"same-layer","cross-layer",None,None,"same-layer",None]
    assert e[1]["duplicateOf"]=="e0" and e[2]["duplicateOf"]=="e0" and e[5]["duplicateOf"]=="e4"
    assert "Exact duplicate" in e[1]["reason"]

def test_direction_is_detected_and_utm_roundtrip_is_exact():
    doc,m=drawing()
    m.add_line((X,Y,7),(X+30,Y+40,7))
    r=inspect_document(doc)
    assert r["crs"]["source"]=="gk4" and r["crs"]["direction"]=="gk4-utm" and r["entries"][0]["plausible"]
    rep,out=process_document(doc,GRID)
    utm=ezdxf.read(io.StringIO(out))
    u=inspect_document(utm)
    assert u["crs"]=={"source":"utm","direction":"utm-gk4","mode":"detected","counts":{"gk4":0,"utm":1,"other":0},"mixed":False}
    back,out2=process_document(utm,GRID,options={"direction":"utm-gk4"})
    assert back["sourceCRS"]=="EPSG:25832" and back["targetCRS"]=="EPSG:31468" and not back["omitted"]
    start=ezdxf.read(io.StringIO(out2)).modelspace()[0]
    assert (Vec3(next(iter(start.points())))-Vec3(X,Y,7)).magnitude < 1e-6
    assert 10 < back["geographicBounds"][0][0] < 13 and 47 < back["geographicBounds"][0][1] < 50

def test_forced_direction_marks_other_system_implausible():
    doc,m=drawing()
    m.add_point((X,Y)); m.add_point((691000,5336000))
    r=inspect_document(doc,direction="utm-gk4")
    assert r["crs"]["mode"]=="manual" and r["crs"]["mixed"]
    assert [e["plausible"] for e in r["entries"]]==[False,True]
    assert "UTM32" in r["entries"][0]["reason"]

def test_r2000_output_reports_losses_instead_of_dropping_silently():
    doc,m=drawing()
    m.add_line((X,Y),(X+1,Y),dxfattribs={"true_color":0x123456})
    mesh=m.add_mesh()
    with mesh.edit_data() as data:
        data.vertices=[(X,Y,0),(X+1,Y,0),(X,Y+1,0)]; data.faces=[(0,1,2)]
    r,out=process_document(doc,GRID,options={"dxfVersion":"R2000"})
    result=ezdxf.read(io.StringIO(out))
    assert result.dxfversion=="AC1015" and r["outputVersion"]=="R2000"
    assert [e.dxftype() for e in result.modelspace()]==["LINE"]
    assert result.modelspace()[0].dxf.color==nearest_aci(0x123456)!=256
    assert r["omitted"][0]["type"]=="MESH" and "R2007" in r["omitted"][0]["message"]
    assert r["warnings"]["r2000Colors"]==1 and r["requiresConfirmation"]
    r18,out18=process_document(doc,GRID)
    assert ezdxf.read(io.StringIO(out18)).dxfversion=="AC1032" and not r18["omitted"]

def test_preview_carries_effective_dxf_colours():
    doc,m=drawing()
    doc.layers.add("green", color=3)
    doc.layers.add("rgb", true_color=0x3366cc)
    m.add_line((X,Y),(X+1,Y),dxfattribs={"layer":"green"})
    m.add_line((X,Y),(X+1,Y),dxfattribs={"layer":"rgb"})
    m.add_line((X,Y),(X+1,Y),dxfattribs={"color":1})
    m.add_line((X,Y),(X+1,Y),dxfattribs={"true_color":0xff8800})
    m.add_line((X,Y),(X+1,Y),dxfattribs={"color":7})
    r,_=process_document(doc,GRID)
    assert [x["color"] for x in r["previewMeta"]]==["#00ff00","#3366cc","#ff0000","#ff8800",None]


def test_viewer_source_coordinates_labels_and_selection_ids():
    from engine import source_preview
    doc,m = drawing()
    m.add_text("A01", dxfattribs={"insert": (X,Y), "true_color": 0x112233})
    m.add_point((10,20))
    m.add_circle((X,Y),5)
    inv = inspect_document(doc)
    viewer = source_preview(doc,inv,GRID)
    assert viewer["preview"][0] == [[X,Y]]
    assert viewer["previewMeta"][0]["color"] == "#112233"
    assert viewer["previewMeta"][0]["text"] == "A01"
    assert viewer["geographicPreview"][1] == []
    assert viewer["geographicPreview"][0] and len(viewer["preview"][2]) > 10
    assert [m["id"] for m in viewer["previewMeta"]] == [e["id"] for e in inv["entries"]]
    result,_ = process_document(doc,GRID)
    assert result["previewMeta"][0]["text"] == "A01"


def test_viewer_extends_past_old_limit_and_preserves_local_plan():
    from engine import source_preview
    doc,m = drawing()
    for i in range(1501):
        m.add_point((i,10))
    local = source_preview(doc,inspect_document(doc),GRID)
    assert len(local["preview"]) == 1501 and not local["previewLimited"]
    assert not any(local["geographicPreview"])
