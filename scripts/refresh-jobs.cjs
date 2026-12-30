"use strict";
const fs=require("node:fs"),path=require("node:path");
const C=require("../site/core.js");
const output=path.resolve(__dirname,"../site/data/jobs.json");
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function get(url,headers={}){
  const res=await fetch(url,{headers:{"User-Agent":"JobDeskPersonal/1.0 (Remote job search)",Accept:"application/json",...headers},signal:AbortSignal.timeout(25000)});
  if(!res.ok)throw Error("HTTP "+res.status);
  const data=await res.json();
  if(!Array.isArray(data.jobs))throw Error("Unexpected API response");return data;
}
async function remotive(){const data=await get("https://remotive.com/api/remote-jobs?category=software-dev");return {raw:data.jobs,complete:true}}
async function jobicy(){let raw=[],cursor,complete=false;for(let i=0;i<5;i++){
 const url=new URL("https://jobicy.com/api/jobs");url.searchParams.set("count","100");url.searchParams.set("industry","engineering");if(cursor)url.searchParams.set("cursor",cursor);
 try{let d=await get(url);raw.push(...d.jobs);cursor=d.nextCursor;if(!cursor){complete=true;break}await sleep(1000)}catch(e){if(!raw.length)throw e;break}
 }return {raw,complete}}
async function himalayas(){let raw=[],complete=true;const headers=process.env.HIMALAYAS_API_KEY?{Authorization:"Bearer "+process.env.HIMALAYAS_API_KEY}:{};
 for(const [q,country,employment] of [[".NET","IN","Contractor"],["C#","IN",null],[".NET",null,null],["C#",null,null],["ASP.NET",null,null],["full stack react",null,null],["full stack angular",null,null]]){
  for(let page=1;page<=4;page++){
   const url=new URL("https://himalayas.app/jobs/api/search");url.searchParams.set("q",q);url.searchParams.set("sort","recent");url.searchParams.set("page",String(page));if(country)url.searchParams.set("country",country);if(employment)url.searchParams.set("employment_type",employment);
   try{let d=await get(url,headers);raw.push(...d.jobs);if(d.jobs.length<20||d.totalCount&&page*20>=d.totalCount)break;if(page===4)complete=false;await sleep(1000)}catch(e){if(!raw.length)throw e;complete=false;break}
  }await sleep(1000)
 }return {raw,complete}}
async function main(){const prev=JSON.parse(fs.readFileSync(output,"utf8"));const timestamp=new Date().toISOString();const adapters=[["Remotive",remotive],["Jobicy",jobicy],["Himalayas",himalayas]];
 const results=await Promise.all(adapters.map(async ([name,fetcher])=>{try{
  const {raw,complete}=await fetcher();let jobs=C.dedupe(raw.map(j=>C.normalize(name,j)).filter(j=>j&&C.isRelevant(j)));return {name,ok:true,count:jobs.length,checkedAt:timestamp,complete,jobs};
 }catch(e){return {name,ok:false,count:0,checkedAt:timestamp,error:String(e.message).slice(0,200),jobs:[]}}}));
 const jobs=[];for(const r of results){
  // Failed/incomplete feeds never imply closure. Retain only non-expired previous results as "recheck".
  if(!r.ok||!r.complete||r.name==="Jobicy"){let prevJobs=prev.jobs.filter(j=>j.source===r.name&&!C.expired(j)&&!r.jobs.some(n=>n.id===j.id));jobs.push(...prevJobs.filter(j=>!j.date||Date.now()-new Date(j.date)<45*86400000).map(j=>({...j,stale:true})))}
  jobs.push(...r.jobs);
 }
 const sources=results.map(({jobs,...r})=>r);const snapshot={updatedAt:results.some(r=>r.ok)?timestamp:prev.updatedAt,jobs:C.dedupe(jobs),sources};
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,JSON.stringify(snapshot,null,2));
 console.log(JSON.stringify({updatedAt:snapshot.updatedAt,total:snapshot.jobs.length,sources},null,2));
 if(!results.some(r=>r.ok)){console.error("All feeds unavailable; previous non-expired listings retained with warning.");process.exitCode=2}
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1});
