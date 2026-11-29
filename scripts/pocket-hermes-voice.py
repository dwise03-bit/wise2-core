#!/usr/bin/env python3
import argparse, getpass, json, os, shutil, subprocess, urllib.request, urllib.parse
def main():
    p=argparse.ArgumentParser()
    p.add_argument("--endpoint",default=os.getenv("HERMES_API_URL",""))
    p.add_argument("--rehearsal",action="store_true")
    a=p.parse_args()
    if not a.rehearsal:
        u=urllib.parse.urlsplit(a.endpoint)
        if u.scheme!="https" and not (u.scheme=="http" and u.hostname in ("localhost","127.0.0.1")):
            p.error("Use an authenticated HTTPS endpoint or localhost SSH tunnel")
        if u.username or u.password or u.query or u.fragment:
            p.error("Endpoint must not contain credentials or query parameters")
        token=getpass.getpass("Hermes access token: ")
        if not token: p.error("Token required")
    def speak(text):
        print(text,flush=True)
        if shutil.which("espeak-ng"):
            subprocess.run(["espeak-ng","--stdin"],input=text,text=True,check=False)
        else: print("Audio unavailable: install espeak-ng")
    speak("WISE squared Pocket Node. "+("Rehearsal mode." if a.rehearsal else "Hermes connection configured; not yet verified."))
    while True:
        try: message=input("Hermes > ").strip()
        except (EOFError,KeyboardInterrupt): break
        if message.lower() in ("quit","exit"): break
        if not message or len(message)>2000: continue
        if a.rehearsal:
            speak("Scripted rehearsal. WISE squared combines engineering, creative production and business workflows. Live AI is not connected in this mode.")
            continue
        try:
            class NoRedirect(urllib.request.HTTPRedirectHandler):
                def redirect_request(self,*args,**kwargs): return None
            req=urllib.request.Request(a.endpoint.rstrip("/")+"/api/v1/hermes/chat",data=json.dumps({"message":message,"mode":"executive","profile":"fast"}).encode(),headers={"Authorization":"Bearer "+token,"Content-Type":"application/json"})
            with urllib.request.build_opener(NoRedirect()).open(req,timeout=95) as response:
                data=json.loads(response.read(1048576))
            answer=data.get("response")
            if not isinstance(answer,str) or not answer.strip(): raise ValueError("Empty response")
            speak(answer[:12000])
        except Exception as exc:
            print("Hermes request failed:",type(exc).__name__,". No simulated response substituted.")
if __name__=="__main__": main()
