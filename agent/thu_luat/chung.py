"""
Thu firestore.rules bang Rules test API cua Firebase — KHONG day luat len, khong
dung vao du lieu that. Chay truoc MOI lan doi luat:

    python agent/thu_luat/pin.py        ma PIN: do, khoa, dat, cap, cong du lieu
    python agent/thu_luat/nghiep_vu.py  phieu, bien ban, huy so phieu (ca nang nhat)
    python agent/thu_luat/khoa_app.py   app dung van hanh: chi admin doc ghi duoc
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
def _dat(src,ham,bat):
    a="function "+ham+"() {"; i=src.index(a); j=src.index("}",i)
    return src[:i]+a+" return "+("true" if bat else "false")+"; "+src[j:]
# Cac bo thu quyen chay nhu luc app DANG VAN HANH; khoa_app.py thu rieng luc da dung.
def nguon(bat,dung=False):
    return _dat(_dat(SRC,"congPinBat",bat),"dungVanHanh",dung)
def goi(src,cs):
    r=urllib.request.Request(f"https://firebaserules.googleapis.com/v1/projects/{P}:test",data=json.dumps({"source":{"files":[{"name":"firestore.rules","content":src}]},"testSuite":{"testCases":cs}}).encode(),headers={"Authorization":"Bearer "+T,"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r))
