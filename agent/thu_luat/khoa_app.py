# App DUNG VAN HANH (dungVanHanh() = true): moi vai tro tru admin khong doc, ghi duoc bang nghiep vu nao.
import re
from concurrent.futures import ThreadPoolExecutor
from nghiep_vu import *
cu_the=[(n,c) for n,c in cs if c["expectation"]==A]  # moi viec binh thuong DUOC lam, kem du lieu dung
cs.clear()
BANG=sorted({b for b in re.findall(r"^    match /(\w+)/\{",SRC,re.M) if b not in ("users","pin_bi_mat","pin_thu","pin_ma")})
MAU={"transactions":{"type":"OUT","status":"in_transit"},"anh_chung_tu":{"loai":"XUAT"},"nhan_su":{"coTaiKhoan":True},"chu_ky_mau":{"uid":"B"}}
for r in ("KE_TOAN","QUAN_LY_XUONG","SAN_XUAT","NHAP_KHO","XUAT_KHO","DNC","PENDING"):
    for b in BANG:
        for v in ("list","delete"): them(f"{r} {v} {b}",D,"A",b+"/x",v,None,MAU.get(b,{}),users=R(r))
    them(f"{r} xem ho so nguoi khac",D,"A","users/B","get",None,hs("B"),users=R(r))
    them(f"{r} xem ho so minh (de app biet ma chan)",A,"A","users/A","get",None,hs("A",r),users=R(r))
# Viec ghi that (phieu, bien ban, so phieu, anh, chu ky...) cua dung bo thu nghiep_vu: nguoi thuong bi chan, OWNER van lam duoc.
for n,c in cu_the:
    ten=json.dumps(c["functionMocks"])
    cs.append(("ghi: "+n,{**c,"expectation":A if '"role": "OWNER"' in ten else D}))
them("tai khoan la lap ho so",D,"Z","users/Z","create",{"uid":"Z","email":"z@t.vn","role":"PENDING","createdAt":"2027-01-02 08:00"})
def goc(*a,**k):
    n,c=ca(*a,**k); c["request"]["auth"]["token"]["email"]=EMAIL_GOC; cs.append((n,c))
for b in BANG:
    if b!="revenue": goc("admin doc "+b,A,"A",b+"/x","list",None,MAU.get(b,{}),users=R("PENDING"))
goc("admin xem tai khoan",A,"A","users/B","list",None,hs("B"),users=R("PENDING"))
goc("admin sua giao dich",A,"A","transactions/t","delete",None,MAU["transactions"],users=R("PENDING"))
if __name__=="__main__":
    hong=0
    print("firestore.rules dang", "KHOA" if re.search(r"function dungVanHanh\(\) \{\s*return true;",SRC) else "MO")
    for ten,bat in (("cong TAT",False),("cong BAT",True)):
        # API nhan co han so ca moi luot: chia lo 80 ca, chay 4 lo mot luc.
        lo=[[c for _,c in cs[i:i+80]] for i in range(0,len(cs),80)]; src=nguon(bat,True)
        with ThreadPoolExecutor(4) as ex: kq=[r for k in ex.map(lambda l: goi(src,l).get("testResults",[]),lo) for r in k]
        d=0
        for (n,c),r in zip(cs,kq):
            if r["state"]=="SUCCESS": d+=1
            else: hong+=1; print("SAI |",ten,"|",n,"| mong",c["expectation"],"|",(r.get("debugMessages") or [""])[0][:150].replace("\n"," "))
        hong+=len(cs)-len(kq); print("khoa app",ten,f"{d}/{len(cs)}")
    sys.exit(hong>0)
