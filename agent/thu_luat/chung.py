"""
Thu firestore.rules bang Rules test API cua Firebase — KHONG day luat len, khong
dung vao du lieu that. Chay truoc MOI lan doi luat:

    python agent/thu_luat/pin.py        ma PIN: do, khoa, dat, cap, cong du lieu
    python agent/thu_luat/nghiep_vu.py  phieu, bien ban, huy so phieu (ca nang nhat)
    python agent/thu_luat/doc_bang.py   vai tro nao nghe bang nao thi luat phai cho doc

Dung phien Firebase CLI cua may (nhu agent/canh_bao.py). Luu y: API nay tu doi
chuoi ngay gio ISO thanh kieu timestamp, nen truong CHUOI phai dung dang khac.
"""
import os, sys, json, urllib.request
GOC=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(GOC, "agent"))
import canh_bao as cb
sys.stdout.reconfigure(encoding="utf-8")
T=cb.lay_token(); P="gen-lang-client-0780471401"; DB="ai-studio-af5bc7f8-4722-4e10-9425-1bdf47646982"
SRC=open(os.path.join(GOC, "firestore.rules"),encoding="utf-8").read()
def nguon(bat):
    a="function congPinBat() {"; i=SRC.index(a); j=SRC.index("}",i)
    return SRC[:i]+a+" return "+("true" if bat else "false")+"; "+SRC[j:]
def goi(src,cs):
    r=urllib.request.Request(f"https://firebaserules.googleapis.com/v1/projects/{P}:test",data=json.dumps({"source":{"files":[{"name":"firestore.rules","content":src}]},"testSuite":{"testCases":cs}}).encode(),headers={"Authorization":"Bearer "+T,"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r))
