# Ca nang nhat (chu ky + bien ban, du truong) va so_phieu, voi cong PIN tat va bat.
from pin import *
cs.clear(); tc="2026-12-23 15:00"
def sig(u): return {"name":"Nguyen Van A","email":u.lower()+"@t.vn","uid":u,"signedAt":tc,"token":"abc","note":"ghi chu","chuKyId":u+"_20261223080000","bamNoiDung":"c"*64,"xacThuc":"PIN","maNv":"00012345","emailCty":"a@s.vn"}
def P(st,**k): return {"id":"PN-261223-01","code":"PN-261223-01","date":tc,"dateKey":"2026-12-23","seq":1,"status":st,"note":"n","createdAt":tc,"createdBy":"A","updatedAt":tc,"updatedBy":"A",**k}
R=lambda r:{"A":hs("A",r,pinCo=True,pinSalt="s",pinFailCount=0,pinLocked=False,pinMustChange=False,pinUpdatedAt="x",pinPhien={K:cu(hours=1),"5":t,"6":t})}
S0="slips/PN-261223-01"
for r in ("OWNER","KE_TOAN","QUAN_LY_XUONG","SAN_XUAT"):
    them(r+" tao phieu trinh",A,"A",S0,"create",P("cho_ql_xuong",creatorSig=sig("A")),users=R(r))
for r in ("OWNER","KE_TOAN","QUAN_LY_XUONG"):
    them(r+" rao 1",A,"A",S0,"update",P("cho_kho_tong",creatorSig=sig("C"),managerSig=sig("A")),P("cho_ql_xuong",creatorSig=sig("C")),users=R(r))
them("SAN_XUAT rao 1",D,"A",S0,"update",P("cho_kho_tong",creatorSig=sig("C"),managerSig=sig("A")),P("cho_ql_xuong",creatorSig=sig("C")),users=R("SAN_XUAT"))
them("SAN_XUAT rao 2",A,"A",S0,"update",P("signed",creatorSig=sig("C"),managerSig=sig("B"),warehouseSig=sig("A"),signedAt=tc,signedBy="a@t.vn"),P("cho_kho_tong",creatorSig=sig("C"),managerSig=sig("B")),users=R("SAN_XUAT"))
them("SAN_XUAT trinh lai phieu bi tra",A,"A",S0,"update",P("cho_ql_xuong",creatorSig=sig("A"),managerSig=None,warehouseSig=None,nhaySig=None,rejectedBy=None,rejectedReason=None,rejectedAt=None),P("tra_lai",creatorSig=sig("C"),managerSig=sig("B"),warehouseSig=sig("D"),nhaySig=sig("O"),rejectedBy="B",rejectedReason="sai so",rejectedAt=tc),users=R("SAN_XUAT"))
bon=dict(id="b1",month="2026-12",tankId="FST1",tankGroup="FST",productId="p1",batchNumber="L1",liters=100,statusLabel="x",createdBy="A",createdAt=tc,updatedAt=tc,updatedBy="A",uid="A",note="n",productName="Bia",tankName="FST 1")
keg=dict(id="k1",date="2026-12-23",shiftOrPeriod="CHOT",location="KHO_TONG",items=[{"productId":"p1"}],totalKegs=1,totalLiters=20,note="n",createdBy="A",createdAt=tc,updatedAt=tc,updatedBy="A",uid="A")
dg=dict(id="d1",date="2026-12-23",shift="1",productId="p1",plannedQty=1,actualBrewedQty=1,actualHandoverQty=1,lossQty=0,rating="tot",note="n",createdBy="A",createdAt=tc,updatedAt=tc,updatedBy="A",uid="A",productName="B",unit="L")
ch=dict(approvalStatus="pending",approvedBy=None,approvedAt=None,rejectedReason=None); du=dict(approvalStatus="approved",approvedBy="A",approvedAt=tc,rejectedReason=None)
for ten,b,d in (("bon","kiem_ke_bon/b1",bon),("keg","kiem_ke_keg/k1",keg)):
    for r in ("KE_TOAN","QUAN_LY_XUONG","SAN_XUAT"):
        them(r+" lap bien ban "+ten,A,"A",b,"create",{**d,**ch,"nguoiLapSig":sig("A")},users=R(r))
    r2="QUAN_LY_XUONG" if ten=="bon" else "KE_TOAN"
    them(r2+" ky duyet "+ten,A,"A",b,"update",{**d,**du,"nguoiLapSig":sig("C"),"duyetSig":sig("A")},{**d,**ch,"nguoiLapSig":sig("C")},users=R(r2))
    them("OWNER ky duyet "+ten,A,"A",b,"update",{**d,**du,"nguoiLapSig":sig("C"),"duyetSig":sig("A")},{**d,**ch,"nguoiLapSig":sig("C")},users=R("OWNER"))
them("SAN_XUAT lap danh gia",A,"A","danh_gia_sx/d1","create",{**dg,**ch},users=R("SAN_XUAT"))
them("QLX duyet danh gia",A,"A","danh_gia_sx/d1","update",{**dg,**du},{**dg,**ch},users=R("QUAN_LY_XUONG"))
them("anh chung tu",A,"A","anh_chung_tu/x","create",{"uid":"A","url":"https://res.cloudinary.com/zjtjeyqd/image/upload/v1/a.jpg","chungTu":["x"],"loai":"XUAT"},users=R("XUAT_KHO"))
them("DNC doc giao dich xuat",A,"A","transactions/t","list",None,{"type":"OUT"},users=R("DNC"))
them("DNC doc giao dich nhap",D,"A","transactions/t","get",None,{"type":"IN"},users=R("DNC"))
them("chu ky mau",A,"A","chu_ky_mau/A_20261223080000","create",{"uid":"A","email":"a@t.vn","ten":"A","net":"M0 0 L1 1 2","rong":300,"cao":100,"bam":"d"*64,"taoLuc":tc},users=R("SAN_XUAT"))
g=lambda u,**k:{"soPhieu":"PX-261223-01","loai":"XUAT","trangThai":"hieu_luc","nguon":"m1","createdBy":"C","createdByUid":u,"donVi":"BNC",**k}
hu=lambda **k:{"soPhieu":"PX-261223-01-HUY","loai":"HUY_XUAT","trangThai":"hieu_luc","huyCho":"PX-261223-01","createdBy":"A","createdByUid":"A",**k}
G=lambda u:{"so_phieu/PX-261223-01":g(u)}
for r,u,kq in (("XUAT_KHO","A",A),("XUAT_KHO","C",D),("KE_TOAN","C",A),("OWNER","C",A)):
    them(f"{r} lap phieu huy cho so cua {u}",kq,"A","so_phieu/PX-261223-01-HUY","create",hu(),users=R(r),them=G(u))
    them(f"{r} huy so cua {u}",kq,"A","so_phieu/PX-261223-01","update",g(u,trangThai="da_huy",huyBoi="PX-261223-01-HUY"),g(u),users=R(r))
them("huy kem doi don vi",D,"A","so_phieu/PX-261223-01","update",g("A",trangThai="da_huy",huyBoi="x",donVi="SPA"),g("A"),users=R("XUAT_KHO"))
them("huy kem doi nguoi tao",D,"A","so_phieu/PX-261223-01","update",g("A",trangThai="da_huy",huyBoi="x",createdBy="Z"),g("A"),users=R("XUAT_KHO"))
them("cap so xuat moi",A,"A","so_phieu/PX-261223-02","create",g("A"),users=R("XUAT_KHO"))
Hx=lambda u:{**G("C"),"so_phieu/PX-261223-09":g(u)}
them("chiem so -HUY cua nguoi khac bang loai XUAT",D,"A","so_phieu/PX-261223-01-HUY","create",g("A",soPhieu="PX-261223-01-HUY"),users=R("XUAT_KHO"),them=G("C"))
them("chiem so -HUY, huyCho tro vao phieu cua minh",D,"A","so_phieu/PX-261223-01-HUY","create",hu(huyCho="PX-261223-09"),users=R("XUAT_KHO"),them=Hx("A"))
them("cap so nhap moi",A,"A","so_phieu/PN-261223-02","create",g("A",loai="NHAP"),users=R("SAN_XUAT"))
them("loai HUY ma khong co huyCho",D,"A","so_phieu/Z","create",{k:v for k,v in hu().items() if k!="huyCho"},users=R("XUAT_KHO"))
if __name__=="__main__":
    hong=0
    for ten,src,m in (("cong TAT",nguon(False),len(cs)),("cong BAT",nguon(True),len(cs))):
        kq=goi(src,[c for _,c in cs[:m]]); d=0
        for (n,c),r in zip(cs[:m],kq.get("testResults",[])):
            if r["state"]=="SUCCESS": d+=1
            else: hong+=1; print("SAI |",ten,"|",n,"| mong",c["expectation"],"|",(r.get("debugMessages") or [""])[0][:170].replace("\n"," "))
        print(ten,f"{d}/{m}",[i["description"][:100] for i in kq.get("issues",[]) if i["severity"]=="ERROR"])
    sys.exit(hong > 0)
