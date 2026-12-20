#!/usr/bin/env python3
"""Read-only Steam storefront candidate audit. No game downloads or purchases."""
import hashlib, html, json, os, re, sys, time, unicodedata, urllib.parse, urllib.request, urllib.error
from pathlib import Path
from datetime import datetime, timezone
ROOT=Path(os.environ.get("WISE2_CATALOG_AUDIT_DIR",Path(__file__).resolve().parent)).resolve()
def read(name): return json.loads((ROOT/name).read_text(encoding="utf-8"))
def atomic(name, obj):
    dest=ROOT/name; tmp=dest.with_suffix(dest.suffix+".tmp")
    tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8"); os.replace(tmp,dest)
def norm(s):
    s=unicodedata.normalize("NFKD",s.replace("™","").replace("®",""))
    return "".join(c for c in s.casefold() if c.isascii() and c.isalnum())
def text(s): return html.unescape(re.sub(r"<[^>]*>"," ",s or ""))
def unit_gb(s):
    a=re.findall(r"(\d+(?:[.,]\d+)?)\s*(TB|GB|MB|GiB|MiB)(?![a-z])",s,re.I)
    return [float(n.replace(",","") if re.fullmatch(r"\d{1,3},\d{3}",n) else n.replace(",","."))*{"tb":1000,"gb":1,"mb":.001,"gib":1.073741824,"mib":.001048576}[u.lower()] for n,u in a]
def field(req,name):
    rows=re.split(r"</li>|<br\s*/?>",req or "",flags=re.I)
    for row in rows:
        t=text(row)
        m=re.search(r"\b"+name+r"\s*\*?\s*:\s*(.*)",t,re.I)
        if m:return m.group(1).strip()
    return ""
last=0.0
def get(path,query):
    global last
    url="https://store.steampowered.com/api/"+path+"?"+urllib.parse.urlencode(query)
    for attempt in range(5):
        wait=max(0,2.0-(time.monotonic()-last))
        if wait:time.sleep(wait)
        last=time.monotonic()
        try:
            request=urllib.request.Request(url,headers={"User-Agent":"WISE2-Catalog-Audit/1.0 (read-only metadata)","Accept":"application/json"})
            with urllib.request.urlopen(request,timeout=25) as res:
                return json.load(res)
        except urllib.error.HTTPError as e:
            if e.code not in (429,500,502,503,504):raise
            raw=e.headers.get("Retry-After","")
            delay=max(60 if e.code==429 else 4, int(raw) if raw.isdigit() else 0, 2**attempt*4)
            print("HTTP",e.code,"backoff",delay,flush=True); time.sleep(delay)
        except (TimeoutError,OSError,ValueError) as e:
            print("Transient",type(e).__name__,"backoff",flush=True);time.sleep(2**attempt*5)
    raise RuntimeError("Storefront request retry budget exhausted")
def evaluate(row, seeds):
    title=row["title"]; key=norm(title)
    if key in seeds:return {"status":"verified_seed","game":seeds[key]}
    if not key:return {"status":"manual_review","reason":"empty normalized title"}
    data=get("storesearch/",{"term":title,"l":"english","cc":"US"})
    found=[a for a in data.get("items",[]) if norm(a.get("name",""))==key and isinstance(a.get("id"),int)]
    ids=sorted(set(x["id"] for x in found))
    if len(ids)!=1:return {"status":"manual_review","reason":"no exact Steam result" if not ids else "ambiguous exact match","exact_matches":ids}
    app=ids[0]
    wrapper=get("appdetails",{"appids":app,"cc":"US","l":"english"})
    record=wrapper.get(str(app),{})
    if not record.get("success"):return {"status":"manual_review","reason":"Steam details unavailable","app":app}
    d=record.get("data",{})
    if d.get("type")!="game" or norm(d.get("name",""))!=key:return {"status":"manual_review","reason":"not exact standalone game","app":app}
    if d.get("release_date",{}).get("coming_soon") is not False:return {"status":"manual_review","reason":"release not confirmed","app":app}
    if d.get("platforms",{}).get("windows") is not True:return {"status":"no_windows_release","reason":"Steam listing lacks Windows support","app":app}
    pc=d.get("pc_requirements",{}); pc=pc if isinstance(pc,dict) else {}
    minimum=pc.get("minimum","");recommended=pc.get("recommended","")
    storage=field(minimum,"storage");rec_storage=field(recommended,"storage")
    sizes=unit_gb(storage)+unit_gb(rec_storage)
    if not sizes or not unit_gb(storage):return {"status":"manual_review","reason":"minimum storage not parseable","app":app}
    ram=unit_gb(field(minimum,"memory")); ram=max(ram) if ram else None
    genre=" / ".join(x.get("description","") for x in d.get("genres",[])[:2]) or "Other"
    game={"id":app,"title":d["name"],"gb":round(max(sizes),3),"ram":ram,"genre":genre,"tier":"unrated","compat":"Windows release confirmed; Ally hardware/controller/anti-cheat not validated.","profile":"Untested on Ally. Start with conservative graphics and verify controller, frame pacing and launcher before changing power settings.","benchmark":None,"source":"https://store.steampowered.com/app/"+str(app)+"/","storageMinimum":storage,"storageRecommended":rec_storage,"controllerSupport":d.get("controller_support"),"minimumGpu":field(minimum,"graphics"),"minimumCpu":field(minimum,"processor"),"minimumOs":field(minimum,"os"),"checkedAt":datetime.now(timezone.utc).isoformat()}
    return {"status":"verified_storefront","game":game}
def export(rows, results, seed):
    merged={g["id"]:g for g in seed}
    for r in results.values():
        g=r.get("game")
        if g and g["id"] not in merged:merged[g["id"]]=g
    counts={}
    for r in results.values():counts[r["status"]]=counts.get(r["status"],0)+1
    meta={"total":len(rows),"processed":len(results),"pending":len(rows)-len(results),"request_errors":counts.get("request_error",0),"verified_unique":len(merged),"counts":counts,"updated":datetime.now(timezone.utc).isoformat()}
    atomic("verified-games.json",sorted(merged.values(),key=lambda x:x["title"].casefold()));atomic("summary.json",meta)
    print(json.dumps(meta),flush=True)
def main():
    rows=read("candidates.json"); seed=read("seed.json")
    assert len(rows)==1559 and len({r["number"] for r in rows})==1559
    seeds={norm(x["title"]):x for x in seed}
    results=read("results.json") if (ROOT/"results.json").exists() else {}
    cache={}
    for r in results.values():
        if r["status"]!="request_error":cache[norm(r["title"])]=r
    # Priority first: likely relevant PC titles, then every other candidate from every section.
    priority={"grandtheftautovienhanced","grandtheftautov","grandtheftautofive","grandtheftautovi","forzahorizon5","reddeadredemption2","hogwartslegacy","helldivers2","spidermanremastered","marvelsspidermanremastered","eldenring","hades","hadesii","balatro","cuphead","deadcells","dredge","dave the diver","doom eternal","doom","fif a23","nba2k26","counterstrike2","forzahorizon4","gears5","gearstactics","ea sports fc 26","fallout4","stardewvalley","terraria","portal2","left4dead2","cyberpunk2077","blackmythwukong","starfield","hollowknight","hollowknightsilksong"}
    priority={norm(x) for x in priority}
    rows_order=sorted(rows,key=lambda r:(norm(r["title"]) not in seeds and norm(r["title"]) not in priority,r["section"]!="pc-claimed",r["number"]))
    for row in rows_order:
        key=str(row["number"])
        if key in results and results[key]["status"]!="request_error":continue
        normalized=norm(row["title"])
        try:
            cached=cache.get(normalized)
            outcome={k:v for k,v in cached.items() if k not in ("title","number","section")} if cached else evaluate(row,seeds)
        except Exception as e:
            outcome={"status":"request_error","reason":type(e).__name__}
        results[key]={**row,**outcome}
        if outcome["status"]!="request_error": cache[normalized]=results[key]
        atomic("results.json",results)
        if len(results)%10==0:export(rows,results,seed)
    export(rows,results,seed)
if __name__=="__main__":
    if "--self-test" in sys.argv:
        assert norm("Tom Clancy’s™ Game!")=="tomclancysgame"
        assert unit_gb("150 MB available space")==[.15]
        assert field("<li><strong>Storage:</strong> 150 MB available space</li>","storage")=="150 MB available space"
        assert unit_gb("1 TB SSD") == [1000.0]
        assert not unit_gb("Unknown")
        print("PASS parser, units and normalization")
    else: main()
