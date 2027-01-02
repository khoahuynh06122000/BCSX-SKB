/** Thử /api/pin/ma với Firestore và Google giả: không gọi mạng, không gửi thư. */
import { createHash, createHmac } from "node:crypto";
import handler from "../../../api/pin/ma";
import { DUNG_VAN_HANH } from "../khoaApp";
Object.assign(process.env,{VITE_FIREBASE_API_KEY:"k",VITE_FIREBASE_PROJECT_ID:"p",VITE_FIREBASE_DATABASE_ID:"d",CLOUDINARY_API_SECRET:"bi-mat-gia"});
const token="x."+Buffer.from(JSON.stringify({auth_time:1700})).toString("base64")+".y";
const DUOC_VAO=DUNG_VAN_HANH?"OWNER":"SAN_XUAT"; // app dừng vận hành thì chỉ admin còn xin được mã
let email="a@t.vn", hsEmail="a@t.vn", role=DUOC_VAO, ma:any=null, st=200, thu:any=null, thuOk=true, ghi:any=null; const LUC="2026-12-24T01:02:03.456Z";
globalThis.fetch=(async(u:string,o:any)=>{const J=(b:any,s=200)=>new Response(JSON.stringify(b),{status:s});
 if(u.includes("accounts:lookup"))return J({users:[{localId:"U1",email,emailVerified:true}]});
 if(u.includes("sendOobCode")){thu={...JSON.parse(o.body),loc:o.headers["X-Firebase-Locale"]};return thuOk?J({email}):J({error:{message:"TOO_MANY"}},400);}
 if(u.endsWith(":commit")){ghi=JSON.parse(o.body).writes[0];return st===200?J({writeResults:[{transformResults:[{timestampValue:LUC},{timestampValue:LUC}]}]}):J({},st);}
 if(u.includes("/users/"))return J({fields:{email:{stringValue:hsEmail},role:{stringValue:role}}});
 if(u.includes("/pin_ma/"))return ma?J(ma):J({},404); throw new Error(u);}) as any;
const goi=async(body:any={})=>{thu=ghi=null;let r:any={};const res:any={status(s:number){r.s=s;return res;},json(b:any){r.b=b;return res;}};await handler({method:"POST",headers:{authorization:"Bearer "+token},body},res);return r;};
let hong=0;
const la=(t:string,ok:boolean,x?:any)=>{if(!ok)hong++;console.log(ok?"OK ":"HONG ",t,ok?"":JSON.stringify(x));};
const khoa=createHmac("sha256","bi-mat-gia").update("ma-dat-lai-pin").digest("hex");
const dung=createHash("sha256").update(`${khoa}|U1|${Date.parse(LUC)}`).digest("hex").replace(/[a-f]/g,"").slice(0,6);
let r=await goi(); la("gui lan dau",r.s===200&&thu.continueUrl==="https://bcsx-skb.vercel.app/?ma-pin="+dung&&thu.idToken===token&&thu.loc==="vi",[r,thu]);
la("khong tra ma ve trinh duyet",!JSON.stringify(r.b).includes(dung)); la("ghi dung phien",ghi.update.fields.phien.stringValue==="1700"&&ghi.currentDocument.exists===false&&ghi.updateTransforms.length===2,ghi);
const lan=(phut:number,so:number)=>({updateTime:"t",fields:{luc:{timestampValue:new Date(Date.now()-phut*6e4).toISOString()},dau:{timestampValue:new Date(Date.now()-phut*6e4).toISOString()},so:{integerValue:String(so)}}});
ma=lan(0.3,1); r=await goi(); la("xin don bi chan, khong gui thu",r.s===429&&!thu&&!ghi,r);
ma=lan(5,5); r=await goi(); la("du 5 ma",r.s===429&&!thu,r);
ma=lan(5,2); r=await goi(); la("xin lai",r.s===200&&ghi.update.fields.so.integerValue==="3"&&ghi.update.fields.dau.timestampValue===ma.fields.dau.timestampValue&&ghi.updateTransforms.length===1,ghi);
st=403; r=await goi(); la("luat tu choi: khong gui thu",r.s===409&&!thu,r); st=200;
hsEmail="khac@t.vn"; r=await goi(); la("email khac ho so",r.s===403&&!thu,r); hsEmail="a@t.vn";
role="PENDING"; r=await goi(); la("cho duyet",r.s===403&&!thu,r);
role="SAN_XUAT"; r=await goi(); la("app dung thi nguoi thuong khong xin duoc ma",DUNG_VAN_HANH?r.s===403&&!thu&&!ghi:r.s!==403,r); role=DUOC_VAO;
thuOk=false; r=await goi(); la("Google khong gui duoc",r.s===502,r); thuOk=true;
r=await goi({cai:true}); la("nguoi thuong khong cai duoc",r.s===403&&!ghi,r);
email="khoa.huynh.06.12.2000@gmail.com"; r=await goi({cai:true}); la("chu so huu cai",r.s===200&&ghi.update.fields.khoa.stringValue===khoa&&!JSON.stringify(r.b).includes(khoa),r);
if(hong)process.exit(1);
