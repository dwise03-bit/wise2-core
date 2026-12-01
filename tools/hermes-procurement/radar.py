"""Read-only Hermes procurement sidecar. No purchasing endpoints."""
import os, sqlite3, json, urllib.request, urllib.parse, base64, html, re
from decimal import Decimal
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

LIMITS={'i5-6500':12,'i5-6600':12,'i5-7400':12,'i5-7500':12,'i5-7600':15,'i7-6700':25,'i7-7700':35,'i7-7700K':45,'i3-12100':50,'i3-12100F':50,'i5-12400':80,'i5-12400F':80,'i5-12500':90,'i5-12600K':110}
def db():
    path=Path(os.environ.get('HERMES_DB','/mnt/wise2-ai/hermes/procurement.sqlite3'))
    if str(path).startswith('/mnt/wise2-ai/') and not os.path.ismount('/mnt/wise2-ai'):
        raise RuntimeError('Data volume not mounted')
    path.parent.mkdir(parents=True,exist_ok=True)
    c=sqlite3.connect(path)
    c.execute('CREATE TABLE IF NOT EXISTS observations (item TEXT, observed TEXT, model TEXT, cents INTEGER, payload TEXT, PRIMARY KEY(item,observed))')
    c.execute('CREATE TABLE IF NOT EXISTS offers (message_id TEXT PRIMARY KEY, item TEXT, observed TEXT, payload TEXT)')
    c.execute('CREATE TABLE IF NOT EXISTS runs (observed TEXT PRIMARY KEY, status TEXT, detail TEXT)')
    return c
def now(): return datetime.now(timezone.utc).isoformat()
def request(url,headers=None,data=None):
    with urllib.request.urlopen(urllib.request.Request(url,headers=headers or {},data=data),timeout=25) as r: return json.load(r)
def token():
    key=base64.b64encode((os.environ['EBAY_CLIENT_ID']+':'+os.environ['EBAY_CLIENT_SECRET']).encode()).decode()
    return request('https://api.ebay.com/identity/v1/oauth2/token',{'Authorization':'Basic '+key,'Content-Type':'application/x-www-form-urlencoded'},urllib.parse.urlencode({'grant_type':'client_credentials','scope':'https://api.ebay.com/oauth/api_scope'}).encode())['access_token']
def candidate(x,model):
    title=x.get('title','')
    if not re.search(r'(?<![\w-])'+re.escape(model)+r'(?![\w-])',title,re.I): return None
    if re.search(r'\b(ES|QS|broken|untested|parts|engineering sample|lot|bundle|bulk)\b',title,re.I): return None
    if x.get('conditionId')!='3000' or 'FIXED_PRICE' not in x.get('buyingOptions',[]): return None
    shipping=x.get('shippingOptions',[])
    if not shipping or 'shippingCost' not in shipping[0]: return None
    p=x.get('price',{}); s=shipping[0]['shippingCost']
    if p.get('currency')!='USD' or s.get('currency')!='USD': return None
    cents=int((Decimal(p['value'])+Decimal(s['value']))*100)
    return cents
def scan():
    with db() as c:
        stamp=now()
        try:
            t=token(); count=0
            for model in LIMITS:
                q=urllib.parse.urlencode({'q':'Intel Core '+model+' CPU','filter':'buyingOptions:{FIXED_PRICE},deliveryCountry:US','limit':50})
                result=request('https://api.ebay.com/buy/browse/v1/item_summary/search?'+q,{'Authorization':'Bearer '+t,'X-EBAY-C-MARKETPLACE-ID':'EBAY_US','X-EBAY-C-ENDUSERCTX':'contextualLocation=country%3DUS%2Czip%3D11720'})
                for x in result.get('itemSummaries',[]):
                    cents=candidate(x,model)
                    if cents is None: continue
                    c.execute('INSERT OR IGNORE INTO observations VALUES (?,?,?,?,?)',(x['itemId'],stamp,model,cents,json.dumps(x))); count+=1
            c.execute('INSERT INTO runs VALUES (?,?,?)',(stamp,'retrieved',str(count)+' preliminary candidates; exact stock and tested condition require verification'))
        except Exception as e:
            c.execute('INSERT INTO runs VALUES (?,?,?)',(stamp,'degraded',type(e).__name__))
            c.commit()
            raise
def import_offers(path):
    with db() as c:
        for x in json.loads(Path(path).read_text()):
            c.execute('INSERT OR IGNORE INTO offers VALUES (?,?,?,?)',(x['message_id'],x['item'],x['observed'],json.dumps(x)))
class UI(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path not in ('/','/health'): self.send_error(404); return
        with db() as c:
            runs=c.execute('SELECT * FROM runs ORDER BY observed DESC LIMIT 10').fetchall()
            rows=c.execute('SELECT model,cents,item,observed FROM observations ORDER BY observed DESC LIMIT 100').fetchall()
            offers=c.execute('SELECT item,observed,payload FROM offers ORDER BY observed DESC LIMIT 100').fetchall()
        if self.path=='/health':
            body=json.dumps({'database':'reachable','latest_scan':runs[0] if runs else None}).encode(); mime='application/json'
        else:
            def table(data): return '<table>'+''.join('<tr>'+''.join('<td>'+html.escape(str(v))+'</td>' for v in row)+'</tr>' for row in data)+'</table>'
            body=('<!doctype html><meta charset=utf-8><title>WISE² Hermes</title><style>body{background:#101114;color:#eee;font:16px system-ui;padding:2rem}h1,h2{color:#e8bd65}td{padding:.6rem;border-bottom:1px solid #444}table{width:100%;overflow-wrap:anywhere}</style><h1>WISE² HERMES | Procurement</h1><p>Read only. Candidates are not verified deals. Prices in cents.</p><h2>Scan health</h2>'+table(runs)+'<h2>Price observations</h2>'+table(rows)+'<h2>Imported offer events</h2>'+table(offers)).encode(); mime='text/html; charset=utf-8'
        self.send_response(200); self.send_header('Content-Type',mime); self.send_header('Cache-Control','no-store'); self.end_headers(); self.wfile.write(body)
if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser(); p.add_argument('command',choices=['scan','serve','import-offers']); p.add_argument('file',nargs='?'); a=p.parse_args()
    if a.command=='scan': scan()
    elif a.command=='import-offers': import_offers(a.file)
    else: HTTPServer(('127.0.0.1',8765),UI).serve_forever()
