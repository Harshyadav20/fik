/**
 * Integration coverage for NGO tenant access, programme publishing, live photos,
 * and approved certificates. Run only against a throwaway PostgreSQL database
 * and matching local server (see docs/NGO.md).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../src/db/schema";
import { hashPassword } from "../src/lib/password";
import { toInputValue } from "../src/lib/time";

const BASE = process.env.TEST_BASE_URL ?? "http://127.0.0.1:3000";
const pool = new Pool({connectionString:process.env.DATABASE_URL});
const db = drizzle(pool,{schema});
const run=Date.now().toString(36);
const PASSWORD="test-ngopass-4200";
let ip=20;
class Client {
  cookie="";
  uniqueIp=`10.9.4.${ip++}`;
  async call(method:string,path:string,body?:unknown) {
    const form=body instanceof FormData;
    const res=await fetch(new URL(path,BASE),{
      method,redirect:"manual",headers:{
        cookie:this.cookie,"x-forwarded-for":this.uniqueIp,
        ...(body && !form ? {"Content-Type":"application/json"}:{})
      },body:body ? form?body:JSON.stringify(body):undefined
    });
    const cookie=res.headers.getSetCookie().find(c=>c.startsWith("ecocare_session="));
    if(cookie)this.cookie=cookie.split(";")[0];
    const raw=Buffer.from(await res.arrayBuffer());
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data:any=null;
    try{data=JSON.parse(raw.toString());}catch{}
    return {status:res.status,data,raw,headers:res.headers};
  }
}
const admin=new Client(), manager=new Client(), other=new Client(), outsider=new Client(), publicClient=new Client();
let managerEmail="",otherEmail="",outsiderEmail="";
let ngoA="",ngoB="",programmeA="",programmeB="",certificateId="",updateId="";
const from = toInputValue(new Date(Date.now()-7200000)), until=toInputValue(new Date(Date.now()-3600000));
const activity=(ngoId:string,kind:"competition"|"donation_drive"="competition",status:"draft"|"published"="draft")=>({
  ngoId,kind,status,title:`Test programme ${run}`,description:"Fictional activity for integration checks only.",venue:"Example venue",address:"Demo street, 123",city:"Mumbai",mapUrl:"https://maps.google.com/",accepts:"Clean clothes",startsAt:from,endsAt:until,
});
before(async()=>{
  const hash=await hashPassword(PASSWORD);
  for(const [c,name,role] of [[admin,"Admin","super_admin"],[manager,"Manager","volunteer"],[other,"Other","volunteer"],[outsider,"Recipient","volunteer"]] as const) {
    const email=`ngo-${name.toLowerCase()}-${run}@example.com`;
    await db.insert(schema.users).values({name,email,passwordHash:hash,role});
    const login=await c.call("POST","/api/auth/login",{email,password:PASSWORD,portal:role === "super_admin" ? "admin" : "standard"});
    assert.equal(login.status,200,login.raw.toString());
    if(c===manager)managerEmail=email;
    if(c===other)otherEmail=email;
    if(c===outsider)outsiderEmail=email;
  }
});
after(()=>pool.end());

test("only admins create NGOs and grant manager membership, without changing base roles",async()=>{
  const body={name:`Demo NGO ${run}`,summary:"Fictional NGO integration record.",city:"Mumbai",website:"https://example.com"};
  assert.equal((await outsider.call("POST","/api/ngos",body)).status,403);
  const a=await admin.call("POST","/api/ngos",body); assert.equal(a.status,201,a.raw.toString());ngoA=a.data.ngo.id;
  const b=await admin.call("POST","/api/ngos",{...body,name:body.name+" second"});assert.equal(b.status,201);ngoB=b.data.ngo.id;
  assert.equal((await manager.call("POST",`/api/ngos/${ngoA}/members`,{email:managerEmail,isActive:true})).status,403);
  assert.equal((await admin.call("POST",`/api/ngos/${ngoA}/members`,{email:managerEmail,isActive:true})).status,200);
  assert.equal((await admin.call("POST",`/api/ngos/${ngoB}/members`,{email:otherEmail,isActive:true})).status,200);
  assert.equal((await manager.call("GET","/ngo")).status,200);
  const portal = new Client();
  const signIn = await portal.call("POST","/api/auth/login",{email:managerEmail,password:PASSWORD,portal:"organisation"});
  assert.equal(signIn.status,200,signIn.raw.toString());
  assert.equal(signIn.data.redirectTo,"/ngo");
  assert.equal((await portal.call("GET","/ngo")).status,200);
  assert.equal((await manager.call("GET","/admin/ngos")).status,307);
});
test("members cannot create or manage programmes in another NGO; drafts don't appear publicly",async()=>{
  assert.equal((await outsider.call("POST","/api/ngo-programmes",activity(ngoA))).status,403);
  assert.equal((await manager.call("POST","/api/ngo-programmes",activity(ngoB))).status,403);
  const a=await manager.call("POST","/api/ngo-programmes",activity(ngoA));
  assert.equal(a.status,201,a.raw.toString());programmeA=a.data.programme.id;
  assert.equal((await publicClient.call("GET",`/competitions/${programmeA}`)).status,404);
  const b=await other.call("POST","/api/ngo-programmes",activity(ngoB,"donation_drive","published"));
  assert.equal(b.status,201,b.raw.toString());programmeB=b.data.programme.id;
  assert.equal((await manager.call("PATCH",`/api/ngo-programmes/${programmeB}`,{title:"Malicious change"})).status,403);
  assert.equal((await outsider.call("GET",`/ngo/programme/${programmeA}`)).status,404);
  assert.equal((await manager.call("GET",`/ngo/programme/${programmeA}`)).status,200);
});
test("publish, live text/photo updates and public locations",async()=>{
  assert.equal((await manager.call("POST",`/api/ngo-programmes/${programmeA}/updates`,{text:"Draft update"})).status,409);
  assert.equal((await manager.call("PATCH",`/api/ngo-programmes/${programmeA}`,{status:"published"})).status,200);
  assert.equal((await publicClient.call("GET",`/competitions/${programmeA}`)).status,200);
  const publicList=await publicClient.call("GET","/api/ngo-programmes?kind=competition");
  assert.equal(publicList.status,200);
  assert.ok(publicList.data.programmes.some((p:{id:string,address:string})=>p.id===programmeA&&p.address==="Demo street, 123"));
  assert.equal((await other.call("POST",`/api/ngo-programmes/${programmeA}/updates`,{text:"Cross tenant update"})).status,403);
  const post=await manager.call("POST",`/api/ngo-programmes/${programmeA}/updates`,{text:"Volunteers reached the fictional venue."});assert.equal(post.status,201,post.raw.toString());updateId=post.data.update.id;
  const photo=new FormData();
  photo.set("text","Fictional photo update");
  const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j4RQAAAAASUVORK5CYII=","base64");
  photo.set("file",new Blob([png],{type:"image/png"}),"photo.png");
  assert.equal((await manager.call("POST",`/api/ngo-programmes/${programmeA}/updates`,photo)).status,422);
  photo.set("consent","on");
  const uploaded=await manager.call("POST",`/api/ngo-programmes/${programmeA}/updates`,photo);
  assert.equal(uploaded.status,201,uploaded.raw.toString());
  const detail=await publicClient.call("GET",`/competitions/${programmeA}`);
  assert.match(detail.raw.toString(),/Volunteers reached the fictional venue/);
  assert.match(detail.raw.toString(),/Fictional photo update/);
  assert.equal((await publicClient.call("GET",uploaded.data.update.photoUrl)).status,200);
  assert.equal((await other.call("DELETE",`/api/ngo-programmes/${programmeA}/updates/${updateId}`)).status,403);
  assert.equal((await manager.call("DELETE",`/api/ngo-programmes/${programmeA}/updates/${updateId}`)).status,200);
});
test("certificate workflow: participant attestation, admin approval, recipient-only PDF, revoke",async()=>{
  const body={email:outsiderEmail,participated:true};
  assert.equal((await manager.call("POST",`/api/ngo-programmes/${programmeA}/certificates`,body)).status,409);
  assert.equal((await manager.call("PATCH",`/api/ngo-programmes/${programmeA}`,{status:"completed"})).status,200);
  assert.equal((await manager.call("POST",`/api/ngo-programmes/${programmeA}/certificates`,{email:outsiderEmail,participated:false})).status,422);
  const request=await manager.call("POST",`/api/ngo-programmes/${programmeA}/certificates`,body);
  assert.equal(request.status,201,request.raw.toString());certificateId=request.data.certificate.id;
  assert.equal((await manager.call("PATCH",`/api/ngo-certificates/${certificateId}`,{status:"approved"})).status,403);
  assert.equal((await outsider.call("GET",`/api/ngo-certificates/${certificateId}/download`)).status,404);
  assert.equal((await admin.call("PATCH",`/api/ngo-certificates/${certificateId}`,{status:"approved"})).status,200);
  const pdf=await outsider.call("GET",`/api/ngo-certificates/${certificateId}/download`);
  assert.equal(pdf.status,200);assert.match(pdf.headers.get("content-type")??"",/application\/pdf/);
  assert.equal((await other.call("GET",`/api/ngo-certificates/${certificateId}/download`)).status,404);
  assert.equal((await admin.call("GET","/admin/ngo-certificates")).status,200);
  assert.equal((await outsider.call("GET","/dashboard/ngo-certificates")).status,200);
  assert.equal((await admin.call("PATCH",`/api/ngo-certificates/${certificateId}`,{status:"revoked"})).status,200);
  assert.equal((await outsider.call("GET",`/api/ngo-certificates/${certificateId}/download`)).status,404);
});
test("revoking manager access and deactivating NGO block writes and hide public programmes",async()=>{
  assert.equal((await admin.call("POST",`/api/ngos/${ngoA}/members`,{email:managerEmail,isActive:false})).status,200);
  assert.equal((await manager.call("PATCH",`/api/ngo-programmes/${programmeA}`,{title:"Should not update"})).status,403);
  assert.equal((await admin.call("PATCH",`/api/ngos/${ngoB}`,{status:"inactive"})).status,200);
  assert.equal((await other.call("POST","/api/ngo-programmes",activity(ngoB))).status,403);
  assert.equal((await publicClient.call("GET",`/donation-drives/${programmeB}`)).status,404);
});
