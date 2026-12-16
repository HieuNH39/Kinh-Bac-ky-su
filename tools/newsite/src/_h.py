"""Hàm gọn để viết dữ liệu di tích bổ sung (song ngữ Việt – Anh)."""
def T(vi, en): return {"vi": vi, "en": en}
def F(kvi, ken, vvi, ven): return {"k": T(kvi, ken), "v": T(vvi, ven)}
def S(id, kind, title, publisher, url): return {"id": id, "kind": kind, "title": title, "publisher": publisher, "url": url}
def Q(stop, qvi, qen, avi, aen, why_vi, why_en, correct=0): return {"q": T(qvi, qen), "a": {"vi": avi, "en": aen}, "correct": correct, "why": T(why_vi, why_en), "stop": stop}
def TODO(vi, en): return {"todo": True, "caption": T(vi, en)}
