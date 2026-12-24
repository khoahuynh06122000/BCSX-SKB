from chung import *
from datetime import datetime, timedelta, timezone
NAY=datetime(2026,12,23,8,0,tzinfo=timezone.utc); iso=lambda d: d.strftime("%Y-%m-%dT%H:%M:%SZ")
t=iso(NAY); cu=lambda **k: iso(NAY-timedelta(**k))
B="a"*64; X="b"*64; AT_CU=int((NAY-timedelta(hours=30)).timestamp()); AT_MOI=int((NAY-timedelta(minutes=2)).timestamp()); K=str(AT_CU); KM=str(AT_MOI)
import re
EMAIL_GOC=re.search(r"function ownerEmail\(\)\s*\{\s*return\s*['\"]([^'\"]+)", nguon(True)).group(1)
def hs(uid="A",role="SAN_XUAT",**k): return {"uid":uid,"email":uid.lower()+"@t.vn","role":role,"name":"Nguyen Van A","photoURL":"https://lh3.googleusercontent.com/a/x","createdAt":"2026-10-01 07:00","updatedAt":"2026-10-01 07:00","approvedBy":"o@t.vn",**k}
def ca(ten,kq,uid,path,method,moi=None,truoc=None,users=None,bimat=None,thu=None,at=AT_CU,them=None):
    """users: {uid: ho so}, bimat {uid:bam}, thu {uid:(lan,doan,luc)}"""
    m=[]; D=f"/databases/{DB}/documents/"
    kho={}
    for u,h in (users or {}).items(): kho["users/"+u]=h
    for u,b in (bimat or {}).items(): kho["pin_bi_mat/"+u]={"bam":b,"luc":cu(days=1)}
    for u,(l,d,lc) in (thu or {}).items(): kho["pin_thu/"+u]={"lan":l,"doan":d,"luc":lc}
    kho.update(them or {})
    for p,d in kho.items():
        m+=[{"function":"exists","args":[{"exactValue":D+p}],"result":{"value":True}},{"function":"get","args":[{"exactValue":D+p}],"result":{"value":{"data":d}}}]
    m+=[{"function":"exists","args":[{"anyValue":{}}],"result":{"value":False}}]
    q={"auth":{"uid":uid,"token":{"email":uid.lower()+"@t.vn","email_verified":True,"auth_time":at}},"path":D+path,"method":method,"time":t}
    if moi is not None: q["resource"]={"data":moi}
    c={"expectation":kq,"request":q,"functionMocks":m}
    if truoc is not None: c["resource"]={"data":truoc}
    return ten,c
co=hs(pinCo=True,pinSalt="s",pinFailCount=0,pinLocked=False,pinMustChange=False,pinUpdatedAt="x")
def U(h): return {"A":h}
cs=[]
def them(*a,**k): cs.append(ca(*a,**k))
A,D="ALLOW","DENY"
# doc bi mat
them("doc pin_bi_mat",D,"A","pin_bi_mat/A","get",truoc={"bam":B},users=U(co))
them("doc pin_thu",D,"A","pin_thu/A","get",truoc={"doan":B},users=U(co))
# gianh luot
them("thu lan 1 (chua co tai lieu)",A,"A","pin_thu/A","create",{"lan":1,"doan":X,"luc":t},users=U(co),bimat={"A":B})
them("thu lan 3",A,"A","pin_thu/A","update",{"lan":3,"doan":X,"luc":t},{"lan":2,"doan":X,"luc":cu(minutes=1)},users=U(co),bimat={"A":B},thu={"A":(2,X,cu(minutes=1))})
them("thu lan 6 bi chan",D,"A","pin_thu/A","update",{"lan":6,"doan":X,"luc":t},{"lan":5,"doan":X,"luc":cu(minutes=1)},users=U(co),bimat={"A":B},thu={"A":(5,X,cu(minutes=1))})
them("thu ma khong tang luot",D,"A","pin_thu/A","update",{"lan":2,"doan":B,"luc":t},{"lan":2,"doan":X,"luc":cu(minutes=1)},users=U(co),bimat={"A":B},thu={"A":(2,X,cu(minutes=1))})
them("tu dua luot ve 0 khi doan sai",D,"A","pin_thu/A","update",{"lan":0,"doan":"","luc":t},{"lan":4,"doan":X,"luc":cu(seconds=9)},users=U(co),bimat={"A":B},thu={"A":(4,X,cu(seconds=9))})
them("ve 0 khi doan dung",A,"A","pin_thu/A","update",{"lan":0,"doan":"","luc":t},{"lan":1,"doan":B,"luc":cu(seconds=9)},users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=9))})
them("thu ho nguoi khac",D,"C","pin_thu/A","update",{"lan":3,"doan":X,"luc":t},{"lan":2,"doan":X,"luc":cu(minutes=1)},users={"A":co,"C":hs("C")},bimat={"A":B},thu={"A":(2,X,cu(minutes=1))})
them("users: +1 lan sai",A,"A","users/A","update",{**co,"pinFailCount":1},co,users=U(co),bimat={"A":B})
them("users: lan 5 phai khoa",D,"A","users/A","update",{**co,"pinFailCount":5},{**co,"pinFailCount":4},users=U(co),bimat={"A":B})
them("users: lan 5 kem khoa",A,"A","users/A","update",{**co,"pinFailCount":5,"pinLocked":True},{**co,"pinFailCount":4},users=U(co),bimat={"A":B})
them("users: tu dua dem ve 0",D,"A","users/A","update",{**co,"pinFailCount":0},{**co,"pinFailCount":4},users=U({**co,"pinFailCount":4}),bimat={"A":B})
# mo phien
mo={**co,"pinPhien":{K:t}}
them("mo phien khi doan dung",A,"A","users/A","update",mo,{**co,"pinFailCount":1},users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("mo phien o luot thu 5 (dang khoa tam)",A,"A","users/A","update",mo,{**co,"pinFailCount":5,"pinLocked":True},users=U({**co,"pinLocked":True}),bimat={"A":B},thu={"A":(5,B,cu(seconds=5))})
them("mo phien khi doan SAI",D,"A","users/A","update",mo,{**co,"pinFailCount":1},users=U(co),bimat={"A":B},thu={"A":(1,X,cu(seconds=5))})
them("mo phien khi chua thu",D,"A","users/A","update",mo,co,users=U(co),bimat={"A":B})
them("mo phien bang luot thu cu 3 phut",D,"A","users/A","update",mo,co,users=U(co),bimat={"A":B},thu={"A":(1,B,cu(minutes=3))})
them("mo phien voi gio tuong lai",D,"A","users/A","update",{**co,"pinPhien":{K:"2027-12-23T08:00:00Z"}},co,users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("mo phien cho phien khac",D,"A","users/A","update",{**co,"pinPhien":{"123":t}},co,users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("mo phien kem doi vai tro",D,"A","users/A","update",{**mo,"role":"OWNER"},co,users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("mo phien, giu phien dien thoai, bo phien cu",A,"A","users/A","update",{**co,"pinPhien":{K:t,"555":cu(hours=1)}},{**co,"pinPhien":{"555":cu(hours=1),"444":cu(days=2)}},users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
kieucu=hs(pinHash=B,pinUpdatedAt="x")
them("kieu cu: mo phien",A,"A","users/A","update",{**kieucu,"pinPhien":{K:t},"pinFailCount":0,"pinLocked":False},{**kieucu,"pinFailCount":1,"pinLocked":False},users=U(kieucu),thu={"A":(1,B,cu(seconds=5))})
moiK={**{k:v for k,v in kieucu.items() if k!="pinHash"},"pinSalt":"s","pinCo":True,"pinUpdatedAt":"y","pinFailCount":0,"pinLocked":False,"pinMustChange":False,"pinPhien":{K:t}}
for ten,g,kq in (("dung",B,A),("sai",X,D)):
    them("kieu cu, doan "+ten+": dat lai users",kq,"A","users/A","update",moiK,{**kieucu,"pinFailCount":1,"pinLocked":False},users=U(kieucu),thu={"A":(1,g,cu(seconds=5))})
    them("kieu cu, doan "+ten+": tao bi mat",kq,"A","pin_bi_mat/A","create",{"bam":X,"luc":t},users=U(kieucu),thu={"A":(1,g,cu(seconds=5))})
them("kieu cu: go ma bam khong PIN",D,"A","users/A","update",{k:v for k,v in kieucu.items() if k!="pinHash"},kieucu,users=U(kieucu))
them("dong phien",A,"A","users/A","update",{**co,"pinPhien":{}},{**co,"pinPhien":{K:cu(hours=1)}},users=U(co),bimat={"A":B})
them("dong phien nhung lam moi phien khac",D,"A","users/A","update",{**co,"pinPhien":{"555":t}},{**co,"pinPhien":{K:cu(hours=1),"555":cu(hours=11)}},users=U(co),bimat={"A":B})
# dat PIN
trong=hs(); dat={**trong,"pinSalt":"s2","pinCo":True,"pinUpdatedAt":"y","pinFailCount":0,"pinLocked":False,"pinMustChange":False,"pinPhien":{K:t}}
them("dat PIN lan dau: users",A,"A","users/A","update",dat,trong,users=U(trong))
them("dat PIN lan dau: bi mat",A,"A","pin_bi_mat/A","create",{"bam":B,"luc":t},users=U(trong))
them("dat PIN lan dau: pin_thu",A,"A","pin_thu/A","create",{"lan":0,"doan":"","luc":t},users=U(trong))
them("dat PIN de len PIN dang co",D,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U({**co,"pinPhien":{K:cu(hours=1)}}),bimat={"A":B})
them("dat PIN de len ma bam kieu cu",D,"A","users/A","update",dat,kieucu,users=U(kieucu))
them("dat PIN khi vua dang nhap Google",A,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U({**co,"pinLocked":True}),bimat={"A":B},at=AT_MOI)
them("... users",A,"A","users/A","update",{**dat,"pinPhien":{KM:t}},{**co,"pinFailCount":5,"pinLocked":True},users=U({**co,"pinLocked":True}),bimat={"A":B},at=AT_MOI)
them("doi PIN khi vua nhap dung PIN cu",A,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("doi PIN khi nhap sai PIN cu",D,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U(co),bimat={"A":B},thu={"A":(1,X,cu(seconds=5))})
them("PIN tam da mo phien: doi duoc",A,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U({**co,"pinMustChange":True,"pinPhien":{K:cu(minutes=1)}}),bimat={"A":B})
them("PIN tam chua mo phien: khong doi duoc",D,"A","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=U({**co,"pinMustChange":True}),bimat={"A":B})
them("bi mat khong dung dang",D,"A","pin_bi_mat/A","create",{"bam":"123456","luc":t},users=U(trong))
them("ghi lai ma bam vao users",D,"A","users/A","update",{**dat,"pinHash":B},trong,users=U(trong))
# admin
O=hs("O","OWNER",pinCo=True,pinPhien={K:cu(hours=1)}); O0=hs("O","OWNER",pinCo=True)
for ten,o,kq in (("admin da mo PIN",O,A),("admin CHUA mo PIN",O0,D)):
    us={"O":o,"A":co}
    them(ten+": cap PIN bi mat",kq,"O","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users=us,bimat={"A":B})
    them(ten+": cap PIN users",kq,"O","users/A","update",{**co,"pinMustChange":True,"pinPhien":{}},{**co,"pinPhien":{"5":t}},users=us,bimat={"A":B})
    them(ten+": xoa bi mat",kq,"O","pin_bi_mat/A","delete",None,{"bam":B},users=us,bimat={"A":B})
    them(ten+": duyet vai tro",kq,"O","users/A","update",{**co,"role":"KE_TOAN"},co,users=us)
    them(ten+": danh sach users",kq,"O","users/A","list",None,co,users=us)
    them(ten+": xoa giao dich",kq,"O","transactions/t","delete",None,{"type":"IN"},users=us)
them("admin tu mo phien cho minh khong PIN",D,"O","users/O","update",{**O0,"pinPhien":{K:t}},O0,users={"O":O0},bimat={"O":B})
them("admin da mo PIN doi bi mat cua minh khong PIN cu",D,"O","pin_bi_mat/O","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users={"O":O},bimat={"O":B})
O2=hs("P","OWNER",pinCo=True,pinPhien={K:cu(hours=1)}); goc={**co,"email":EMAIL_GOC,"role":"PENDING"}
them("admin thu hai cap PIN chu so huu goc",D,"P","pin_bi_mat/A","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users={"P":O2,"A":goc},bimat={"A":B})
them("admin thu hai cap PIN nguoi thuong",A,"P","pin_bi_mat/C","update",{"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)},users={"P":O2,"C":hs("C")},bimat={"C":B})
# tao ho so
them("tao ho so cho duyet",A,"N","users/N","create",{"uid":"N","email":"n@t.vn","role":"PENDING","name":"N","createdAt":"x"},users={})
them("tao ho so kem phien PIN",D,"N","users/N","create",{"uid":"N","email":"n@t.vn","role":"PENDING","name":"N","createdAt":"x","pinPhien":{K:t}},users={})
them("tu doc ho so khi chua mo PIN",A,"A","users/A","get",None,co,users=U(co))
# cong du lieu
for ten,h,kq in (("chua mo",co,D),("da mo",{**co,"pinPhien":{K:cu(hours=11)}},A),("qua 12 gio",{**co,"pinPhien":{K:cu(hours=13)}},D),("dang bi khoa",{**co,"pinLocked":True,"pinPhien":{K:t}},D),("phien may khac",{**co,"pinPhien":{"999":t}},D),("PIN tam chua doi",{**co,"pinMustChange":True,"pinPhien":{K:t}},D),("cho duyet da mo",{**co,"role":"PENDING","pinPhien":{K:t}},D)):
    them("doc giao dich - "+ten,kq,"A","transactions/t","get",None,{"type":"IN"},users=U(h))
    them("doc hoa don - "+ten,kq,"A","hoa_don/t","list",None,{"x":1},users=U(h))
    them("ghi nhap - "+ten,kq,"A","transactions/t","create",{"type":"IN"},None,users=U(h))
# QUEN PIN: ma 6 so gui ve email. Cong thuc phai khop src/lib/maPin.ts.
import hashlib
KHOA="c"*64; BM={"bi_mat_app/ma_mail":{"khoa":KHOA,"luc":cu(days=1)}}
def ma(uid,d): return re.sub("[a-f]","",hashlib.sha256(f"{KHOA}|{uid}|{int(d.timestamp()*1000)}".encode()).hexdigest())[:6]
def pm(phut=3,doan=None,**k):
    l=NAY-timedelta(minutes=phut); return {"luc":iso(l),"dau":iso(l),"so":1,"phien":K,"lan":1,"doan":ma("A",l) if doan is None else doan,**k}
SAI_MA=lambda: "000000" if ma("A",NAY-timedelta(minutes=3))!="000000" else "111111"
xin={"luc":t,"dau":t,"so":1,"phien":K,"lan":0,"doan":""}
bmMoi=({"bam":X,"luc":t},{"bam":B,"luc":cu(days=1)})
khoaMan=U({**co,"pinFailCount":5,"pinLocked":True})
def M(p): return {**BM,"pin_ma/A":p}
them("ma mail: xin ma lan dau",A,"A","pin_ma/A","create",xin,users=U(co),them=BM)
them("ma mail: chua cai bi mat thi khong xin duoc",D,"A","pin_ma/A","create",xin,users=U(co))
them("ma mail: xin ho nguoi khac",D,"C","pin_ma/A","create",xin,users={"A":co,"C":hs("C")},them=BM)
them("ma mail: email dang nhap khac ho so",D,"A","pin_ma/A","create",xin,users=U({**co,"email":"khac@t.vn"}),them=BM)
them("ma mail: xin kem luon ma doan",D,"A","pin_ma/A","create",{**xin,"doan":"123456"},users=U(co),them=BM)
cu2=pm(2); them("ma mail: xin lai sau 2 phut",A,"A","pin_ma/A","update",{**xin,"dau":cu2["dau"],"so":2},cu2,users=U(co),them=M(cu2))
cu0=pm(0.5); them("ma mail: xin lai sau 30 giay",D,"A","pin_ma/A","update",{**xin,"dau":cu0["dau"],"so":2},cu0,users=U(co),them=M(cu0))
cu5=pm(9,so=5); them("ma mail: ma thu 6 trong ngay",D,"A","pin_ma/A","update",{**xin,"dau":cu5["dau"],"so":6},cu5,users=U(co),them=M(cu5))
them("ma mail: tu dat lai so ma trong ngay",D,"A","pin_ma/A","update",xin,cu5,users=U(co),them=M(cu5))
cuN=pm(60*25,so=5); them("ma mail: hom sau dem lai",A,"A","pin_ma/A","update",xin,cuN,users=U(co),them=M(cuN))
g0=pm(3,"",lan=0); them("ma mail: go ma",A,"A","pin_ma/A","update",{**g0,"lan":1,"doan":"123456"},g0,users=U(co),them=M(g0))
g5=pm(3,"123456",lan=5); them("ma mail: go lan 6",D,"A","pin_ma/A","update",{**g5,"lan":6,"doan":"654321"},g5,users=U(co),them=M(g5))
them("ma mail: go ma khong ton luot",D,"A","pin_ma/A","update",{**g5,"doan":"654321"},g5,users=U(co),them=M(g5))
them("ma mail: xoa ma da go",A,"A","pin_ma/A","update",{**g5,"doan":""},g5,users=U(co),them=M(g5))
them("ma mail: keo dai gio song",D,"A","pin_ma/A","update",{**g5,"luc":t},g5,users=U(co),them=M(g5))
for ten,p,kq in (("dung",pm(3),A),("SAI",pm(3,SAI_MA()),D),("qua 16 phut",pm(16),D),("may khac xin",pm(3,phien="999"),D),("chua go",pm(3,""),D)):
    them(f"ma mail, {ten}: hoi ma",kq,"A","pin_ma/A/dung/x","get",users=khoaMan,bimat={"A":B},them=M(p))
    them(f"ma mail, {ten}: doi bi mat",kq,"A","pin_bi_mat/A","update",*bmMoi,users=khoaMan,bimat={"A":B},them=M(p))
    them(f"ma mail, {ten}: mo khoa users",kq,"A","users/A","update",dat,{**co,"pinFailCount":5,"pinLocked":True},users=khoaMan,bimat={"A":B},them=M(p))
    them(f"ma mail, {ten}: dua luot ve 0",kq,"A","pin_thu/A","update",{"lan":0,"doan":"","luc":t},{"lan":5,"doan":X,"luc":cu(minutes=1)},users=khoaMan,bimat={"A":B},them=M(p))
    them(f"ma mail, {ten}: tai khoan kieu cu",kq,"A","users/A","update",moiK,{**kieucu,"pinFailCount":5,"pinLocked":True},users=U({**kieucu,"pinLocked":True}),them=M(p))
gG={**co,"uid":"G","email":EMAIL_GOC,"role":"PENDING","pinFailCount":5,"pinLocked":True}; lG=NAY-timedelta(minutes=3)
them("ma mail: chu so huu goc bi khoa, go dung ma",A,"G","users/G","update",{**gG,**{k:v for k,v in dat.items() if k.startswith("pin")}},gG,users={"G":gG},bimat={"G":B},them={**BM,"pin_ma/G":pm(3,ma("G",lG))})
cs[-1][1]["request"]["auth"]["token"]["email"]=EMAIL_GOC
them("doi email kem mo phien",D,"A","users/A","update",{**mo,"email":"khac@t.vn"},co,users=U(co),bimat={"A":B},thu={"A":(1,B,cu(seconds=5))})
them("admin dat vai tro la",D,"O","users/A","update",{**co,"role":"VUA"},co,users={"O":O,"A":co})
them("da co ma mail: dang nhap lai Google KHONG dat lai duoc PIN",D,"A","pin_bi_mat/A","update",*bmMoi,users=khoaMan,bimat={"A":B},at=AT_MOI,them=BM)
them("doc bi mat chung",D,"A","bi_mat_app/ma_mail","get",truoc=BM["bi_mat_app/ma_mail"],users=U(co),them=BM)
bm1={"khoa":"d"*64,"luc":t}; moPh={"pinPhien":{K:cu(hours=1)}}
for ten,mail,them_,kq in (("chu so huu goc da nhap PIN",EMAIL_GOC,moPh,A),("chu so huu goc CHUA nhap PIN",EMAIL_GOC,{},D),("admin khac",None,{**moPh,"role":"OWNER"},D)):
    them("cat bi mat chung: "+ten,kq,"G","bi_mat_app/ma_mail","update",bm1,BM["bi_mat_app/ma_mail"],users={"G":hs("G","PENDING",pinCo=True,**them_)} if mail else {"G":{**hs("G",pinCo=True),**them_}},them=BM)
    if mail: cs[-1][1]["request"]["auth"]["token"]["email"]=mail
# Chuyen tiep: loi PIN cu chi nhan khi cong TAT va tai khoan chua chuyen
tat=[]; cs_bat,cs=cs,tat
cuMoi={**trong,"pinHash":B,"pinSalt":"s","pinUpdatedAt":"x","pinFailCount":0,"pinLocked":False,"pinMustChange":False}
CU=[("dat PIN lan dau",A,"A",cuMoi,trong,U(trong),{}),
    ("xoa so lan sai",A,"A",{**kieucu,"pinFailCount":0,"pinLocked":False},{**kieucu,"pinFailCount":2,"pinLocked":False},U(kieucu),{}),
    ("admin cap PIN tam",A,"O",{**kieucu,"pinHash":X,"pinSalt":"s","pinMustChange":True},kieucu,{"O":O0,"A":kieucu},{}),
    ("de len PIN dang co, khong dang nhap lai",D,"A",{**cuMoi,"pinHash":X},{**cuMoi},U(cuMoi),{}),
    ("tu mo khoa",D,"A",{**kieucu,"pinFailCount":0,"pinLocked":False},{**kieucu,"pinFailCount":5,"pinLocked":True},U({**kieucu,"pinLocked":True}),{}),
    ("tai khoan DA chuyen: xoa so lan sai",D,"A",co,{**co,"pinFailCount":2},U(co),{"A":B}),
    ("tai khoan DA chuyen: ghi lai ma bam",D,"O",{**co,"pinHash":X},co,{"O":O0,"A":co},{"A":B})]
for n,k,u,moi_,truoc_,us,bm in CU: them("kieu cu: "+n,k,u,"users/A","update",moi_,truoc_,users=us,bimat=bm)
them("kieu cu, da co ma mail: dang nhap lai Google KHONG dat lai duoc",D,"A","users/A","update",{**cuMoi,"pinHash":X},cuMoi,users=U(cuMoi),at=AT_MOI,them=BM)
them("kieu cu, chua co ma mail: van dat lai duoc",A,"A","users/A","update",{**cuMoi,"pinHash":X},cuMoi,users=U(cuMoi),at=AT_MOI)
cs=cs_bat
for n,k,u,moi_,truoc_,us,bm in CU: them("cong bat, kieu cu: "+n,D,u,"users/A","update",moi_,truoc_,users=us,bimat=bm)
if __name__=="__main__":
    hong=0
    for ten,bat,ds in (("BAT",True,cs),("TAT",False,tat)):
        kq=goi(nguon(bat),[c for _,c in ds]); d=0
        for i in kq.get("issues",[]):
            if i["severity"]=="ERROR": print("LOI LUAT", i["description"][:160], i.get("sourcePosition",{}).get("line"))
        for (n,c),r in zip(ds,kq.get("testResults",[])):
            if r["state"]=="SUCCESS": d+=1
            else: print("SAI |",n,"| mong",c["expectation"],"|",(r.get("debugMessages") or [""])[0][:200])
        hong+=d!=len(ds); print(f"cong {ten}: {d}/{len(ds)}")
    sys.exit(hong > 0)
