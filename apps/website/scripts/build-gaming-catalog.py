#!/usr/bin/env python3
"""Create an offline catalog HTML snapshot from a validated Node03 audit checkpoint."""
import json, re, sys, math, os
from pathlib import Path
def load(p):return json.loads(Path(p).read_text(encoding="utf-8"))
def encoded(x):return json.dumps(x,ensure_ascii=False,separators=(",",":")).replace("<","\\u003c").replace(">","\\u003e").replace("&","\\u0026")
def validate(games,meta):
    assert isinstance(games,list) and len(games)>=13
    assert meta["total"]==1559 and 0<=meta["processed"]<=1559
    assert meta["pending"]==1559-meta["processed"] and sum(meta["counts"].values())==meta["processed"]
    assert meta["verified_unique"]==len(games)
    ids=set()
    for g in games:
        i=g["id"]; assert isinstance(i,int) and i>0 and i not in ids;ids.add(i)
        assert g["source"]==f"https://store.steampowered.com/app/{i}/"
        assert isinstance(g["gb"],(int,float)) and math.isfinite(g["gb"]) and g["gb"]>0
        assert g["ram"] is None or (isinstance(g["ram"],(int,float)) and math.isfinite(g["ram"]) and g["ram"]>0)
        assert g["tier"] in {"light","balanced","demanding","unrated"}
        assert all(isinstance(g[k],str) and g[k].strip() for k in ("title","genre","compat","profile"))
        assert g["benchmark"] is None or g["benchmark"].startswith("https://rog.asus.com/")
        if g["tier"]=="unrated":assert not g["benchmark"] and g.get("checkedAt") and g.get("storageMinimum")
    assert len([g for g in games if g["benchmark"]])==3
def main():
    if len(sys.argv)!=5:raise SystemExit("usage: build_catalog.py TEMPLATE VERIFIED_GAMES SUMMARY OUTPUT")
    _,template,gfile,mfile,out=sys.argv
    games,meta=load(gfile),load(mfile);validate(games,meta)
    text=Path(template).read_text(encoding="utf-8")
    for name,obj in (("games",games),("audit-meta",meta)):
        pattern=r'(<script type="application/json" id="'+name+r'">)[\s\S]*?(</script>)'
        text,n=re.subn(pattern,lambda m:m[1]+encoded(obj)+m[2],text,count=1)
        assert n==1
    p=Path(out);new=p.with_suffix(".tmp");new.write_text(text,encoding="utf-8");os.replace(new,p)
    print(f"PASS snapshot: {len(games)} unique games, {meta['processed']}/{meta['total']} candidates processed")
if __name__=="__main__":main()
