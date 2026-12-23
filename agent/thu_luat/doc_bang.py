# Moi vai tro mo app: bang nao app NGHE thi luat phai cho DOC (bai hoc 663cde9: DNC nghe so_phieu, bi tu choi 23 lan).
# Danh sach lay thang tu src/lib/bangNghe.ts; App.tsx nghe bang la, hoac nghe ma khong hoi nghe(...), la bao hong.
import re
from nghiep_vu import *
cs.clear()
import subprocess
# Danh sach that: bangNghe() cua app, chay bang tsx.
ma='import {bangNghe,VAI_TRO_NGHE} from "./src/lib/bangNghe"; console.log(JSON.stringify(Object.fromEntries(VAI_TRO_NGHE.map(r=>[r,[...bangNghe(r)]]))))'
NGHE=json.loads(subprocess.run(["node",os.path.join(GOC,"node_modules","tsx","dist","cli.mjs"),"-e",ma],cwd=GOC,capture_output=True,text=True,check=True).stdout)
MAU={"transactions":{"type":"OUT"},"anh_chung_tu":{"loai":"XUAT"},"users":{"role":"DNC"},"chu_ky_mau":{"uid":"B"}}  # DNC chi hoi chieu xuat
app=open(os.path.join(GOC,"src","App.tsx"),encoding="utf-8").read()
doan=app[app.index("const chiXemChieuXuat = quyenCua(userRole)"):app.index("THÔI NGHE `sap_jobs`")]
hang={"KHO_SO_PHIEU":"so_phieu","KHO_ANH_CHUNG_TU":"anh_chung_tu"}
mo={hang.get(x.strip('"'),x.strip('"')) for x in re.findall(r'collection\(db,\s*("?\w+"?)',doan)}
hoi={b for g in re.findall(r'nghe\(("[^)]*)\)',doan) for b in re.findall(r'"(\w+)"',g)}
tat_ca=set.union(*map(set,NGHE.values())); chung=set.intersection(*map(set,NGHE.values()))
hong=0
if mo!=tat_ca: hong+=1; print("SAI | App.tsx nghe khac bangNghe.ts:",sorted(mo^tat_ca))
if tat_ca-chung-hoi: hong+=1; print("SAI | App.tsx nghe ma khong hoi nghe(...) truoc:",sorted(tat_ca-chung-hoi))
for r,ds in NGHE.items():
    for b in ds: them(f"{r} nghe {b}",A,"A",b+"/x","list",None,MAU.get(b,{}),users=R(r))
for b in ("so_phieu","slips","so_keg","kiem_ke_keg"): them(f"DNC khong doc {b}",D,"A",b+"/x","list",None,{},users=R("DNC"))
for ten,bat in (("cong TAT",False),("cong BAT",True)):
    kq=goi(nguon(bat),[c for _,c in cs]).get("testResults",[]); d=0
    for (n,c),r in zip(cs,kq):
        if r["state"]=="SUCCESS": d+=1
        else: hong+=1; print("SAI |",ten,"|",n,"| mong",c["expectation"])
    hong+=len(cs)-len(kq); print("doc bang",ten,f"{d}/{len(cs)}")
sys.exit(hong>0)
