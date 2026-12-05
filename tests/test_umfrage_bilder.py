"""Screenshots in Umfragen. Ausführen: python3 -m pytest tests/test_umfrage_bilder.py"""
import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("sl", pathlib.Path(__file__).resolve().parents[1] / "custom_components" / "fenster_heizung" / "surveys_logic.py")
L = importlib.util.module_from_spec(spec)
spec.loader.exec_module(L)


def test_images_are_checked():
    q = L._question({"id": "q1", "type": "stars", "text": "x", "img": [{"id": "0123456789ab", "cap": "A\nB"}, {"id": "../x"}, 5]})
    assert q["img"] == [{"id": "0123456789ab", "cap": "A B"}]
    assert "img" not in L._question({"id": "q1", "type": "stars", "text": "x"})
    assert L.image_url({"ok": True, "mime": "image/jpeg", "data": "AAAA"}) == "data:image/jpeg;base64,AAAA"
    for bad in ({"ok": True, "mime": "image/svg+xml", "data": "AAAA"}, {"ok": True, "mime": "image/png", "data": 'A"><x'}, None):
        assert L.image_url(bad) == ""
