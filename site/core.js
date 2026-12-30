(function(root){
"use strict";
const SKILLS=[
[".NET / C#","(?:\\.net\\b|\\bdotnet\\b|\\bc#(?!\\w)|\\bcsharp\\b)"],
["ASP.NET Core","\\basp\\.?net(?:\\s+core)?\\b|\\bdotnet core\\b|\\.net core\\b"],
["MVC","\\bmvc\\b"],["React","\\breact(?:\\.js|js)?\\b"],["Angular","\\bangular(?:js)?\\b"],
["SQL Server / SSMS","\\bsql server\\b|\\bmssql\\b|\\bssms\\b"],["MongoDB","\\bmongo(?:db)?\\b"],["REST APIs","\\brest(?:ful)?\\b|\\bweb api\\b|\\bapi development\\b"],
["Azure","\\bazure\\b"],["TypeScript","\\btypescript\\b"]];
const defaults={name:"",email:"",phone:"",location:"India",years:11,headline:".NET Full Stack Developer",skills:".NET, C#, ASP.NET Core, ASP.NET MVC, React, Angular, SQL Server, SSMS, MongoDB",summary:"",experience:"",education:""};
const findSkills=s=>SKILLS.filter(([_,p])=>new RegExp(p,"i").test(s||"")).map(([name])=>name);
const string=v=>Array.isArray(v)?v.join(", "):String(v??"");
function plain(s){return string(s).replace(/<\/?(?:p|div|li|ul|ol|br|h[1-6])[^>]*>/gi,"\n").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/[ \t]+/g," ").replace(/\n\s*\n\s*\n/g,"\n\n").trim()}
function safeUrl(s){try{const u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}}
function date(s){if(!s)return "";const d=new Date(typeof s==="number"?s*1000:s);return isNaN(+d)?"":d.toISOString()}
function normalize(source,j){
 let o={source};
 if(source==="Remotive")Object.assign(o,{id:j.id,title:j.title,company:j.company_name,type:j.job_type,location:j.candidate_required_location,description:j.description,url:j.url,date:j.publication_date,salary:j.salary,tags:j.tags});
 if(source==="Jobicy")Object.assign(o,{id:j.id,title:j.jobTitle,company:j.companyName,type:j.jobType,location:j.jobGeo,description:j.jobDescription||j.jobExcerpt,url:j.url,date:j.pubDate,expiry:j.expiryDate,salary:salary(j.salaryMin,j.salaryMax,j.salaryCurrency,j.salaryPeriod),tags:j.jobIndustry});
 if(source==="Himalayas")Object.assign(o,{id:j.guid||j.applicationLink,title:j.title,company:j.companyName,type:j.employmentType,location:j.locationRestrictions?.length?j.locationRestrictions:"Worldwide",description:j.description||j.excerpt,url:j.applicationLink,date:j.pubDate,expiry:j.expiryDate,salary:salary(j.minSalary,j.maxSalary,j.currency),tags:j.categories,timezone:j.timezoneRestrictions});
 o={...o,id:source+":"+o.id,title:plain(o.title),company:plain(o.company),type:string(o.type).replace(/_/g," ")||"Unknown",location:string(o.location)||"Not specified",description:plain(o.description).slice(0,30000),url:safeUrl(o.url),date:date(o.date),expiry:date(o.expiry),salary:plain(o.salary),tags:string(o.tags),timezone:Array.isArray(o.timezone)?o.timezone:[]};
 return o.title&&o.url?o:null
}
function salary(min,max,currency,period){return min||max?[currency,[min,max].filter(Boolean).map(x=>Number(x).toLocaleString("en-US")).join("–"),period].filter(Boolean).join(" "):""}
function isRelevant(j){
 const title=j.title||"",body=(j.description||"")+" "+(j.tags||""),titleSkills=findSkills(title),bodySkills=findSkills(body);
 if(/AI trainer|LLM evaluation|repository validation|coding specialist.*AI training/i.test(title))return false;
 if(titleSkills.includes(".NET / C#")||titleSkills.includes("ASP.NET Core"))return true;
 if(/\b(?:python|ruby|rails|golang|rust|java|php|salesforce|wordpress|node\.js)\b|c\+\+/i.test(title))return false;
 const role=/developer|engineer|architect|tech lead|technical lead|programmer|consultant|contractor/i.test(title);
 const dotnet=bodySkills.includes(".NET / C#")||bodySkills.includes("ASP.NET Core");
 return role&&dotnet&&!/devops|infrastructure security|site reliability|machine learning|data engineer|data scientist/i.test(title)
}
function roleRank(j,profile){let m=match(j,profile),titles=findSkills(j.title);return (titles.includes(".NET / C#")||titles.includes("ASP.NET Core")?40:0)+m.hits.length*10+m.score/10+Number(shift(j))*4}
function expired(j){return j.expiry&&+new Date(j.expiry)<Date.now()}
function contract(j){return /contract|freelanc|consultant|temporary|project.based/i.test(j.type+" "+j.title)}
function geo(j){
 const s=j.location||"",d=j.description||"";
 const worldwide=/worldwide|anywhere|global|all countries|work from anywhere/i.test(s);
 const india=/\bindia\b|\bAPAC\b|\basia\b/i.test(s);
 const usRestricted=/\b(US|USA|United States|North America|Canada|Americas)\b/i.test(s)&&!india&&!worldwide;
 const otherRestricted=!worldwide&&!india&&!/not specified|unknown|remote\s*$/i.test(s)&&s.trim()!=="";
 if(worldwide||india)return {key:"eligible",label:worldwide?"Worldwide":"India / regional — verify",warn:false};
 if(usRestricted)return {key:"restricted",label:"US / Americas location — verify eligibility",warn:true};
 if(otherRestricted)return {key:"restricted",label:"Location restriction — verify",warn:true};
 return {key:"unknown",label:"Eligibility unconfirmed",warn:true}
}
function shift(j){let d=(j.title+" "+j.description+" "+j.location);return /night shift|overnight|US hours|U\.S\. hours|US time ?zone|US business hours|EST hours|PST hours|CST hours|Eastern Time|Pacific Time|America\/(New_York|Los_Angeles)|\bEST\b|\bEDT\b|\bPST\b|\bPDT\b|\bET\b.{0,8}\bhours\b/i.test(d)||((j.timezone||[]).length>0&&(j.timezone||[]).length<20&&(j.timezone||[]).some(n=>Number(n)>=-8&&Number(n)<=-4))}
function match(j,profile){let req=findSkills(j.title+" "+j.description+" "+j.tags),have=findSkills(profile.skills+" "+profile.experience);let hits=req.filter(s=>have.includes(s));return {req,hits,gaps:req.filter(s=>!have.includes(s)),score:req.length?Math.round(hits.length/req.length*100):0}}
function dedupe(jobs){const map=new Map;for(const j of jobs){if(!j||expired(j))continue;const key=j.source+"|"+j.id;if(!map.has(key))map.set(key,j)}return [...map.values()]}
function filterJobs(jobs,opts,profile){let q=(opts.query||"").toLowerCase().trim();let items=jobs.filter(j=>!expired(j)&&(j.source==="Imported"||isRelevant(j))).filter(j=>{
 if(q&&!q.split(/\s+/).every(t=>(j.title+" "+j.company+" "+j.description+" "+j.tags+" "+j.location).toLowerCase().includes(t)))return false;
 if(opts.type==="contract"&&!contract(j))return false;
 if(opts.type==="full"&&!/full.time/i.test(j.type))return false;
 if(opts.type==="part"&&!/part.time/i.test(j.type))return false;
 if(opts.geo==="eligible"&&geo(j).key==="restricted")return false;
 if(opts.geo==="india"&&geo(j).key!=="eligible")return false;
 if(opts.geo==="us"&&!shift(j)&&!(/\bUS\b|USA|United States|Americas/i.test(j.location)))return false;
 if(opts.source!=="all"&&j.source!==opts.source)return false;
 if(opts.skills?.length&&!opts.skills.every(s=>findSkills(j.title+" "+j.description+" "+j.tags).includes(s)))return false;
 return true});
 return items.sort((a,b)=>opts.sort==="recent"?(+new Date(b.date||0)-+new Date(a.date||0)):opts.sort==="shift"?(Number(shift(b))-Number(shift(a))||match(b,profile).score-match(a,profile).score):(roleRank(b,profile)-roleRank(a,profile)||+new Date(b.date||0)-+new Date(a.date||0)))
}
function tailored(profile,jd,title){const req=findSkills(jd),have=findSkills(profile.skills+" "+profile.experience),hits=req.filter(x=>have.includes(x)),gaps=req.filter(x=>!have.includes(x));let skills=profile.skills.split(",").map(s=>s.trim()).filter(Boolean);skills.sort((a,b)=>Number(findSkills(b).some(s=>hits.includes(s)))-Number(findSkills(a).some(s=>hits.includes(s))));let experience=profile.experience.split("\n").map(s=>s.trim()).filter(Boolean);const score=line=>findSkills(line).filter(s=>hits.includes(s)).length; // Preserve chronology: sort bullets only within user's own provided section by leaving them unchanged.
 const contact=[profile.email,profile.phone,profile.location].filter(Boolean).join(" | ");
 const summary=profile.summary||[profile.headline,profile.years?profile.years+" years of experience":"",skills.length?"Skills: "+skills.slice(0,8).join(", "):""].filter(Boolean).join(". ")+".";
 const sections=[profile.name||"[Your name]",contact,profile.headline||title||"Software Developer","PROFESSIONAL SUMMARY\n"+summary,"TECHNICAL SKILLS\n"+skills.join(", "),experience.length?"PROFESSIONAL EXPERIENCE\n"+experience.join("\n"):"",profile.education?"EDUCATION & CERTIFICATIONS\n"+profile.education:""].filter(Boolean);
 return {text:sections.join("\n\n"),hits,gaps,score:req.length?Math.round(hits.length/req.length*100):0}
}
function draft(profile,job){return "Hello "+(job.company||"Hiring Team")+",\n\nI am interested in the "+job.title+" opportunity. "+(profile.years?"I have "+profile.years+" years of experience as a ":"I work as a ")+(profile.headline||"software developer")+". My relevant skills include "+(match(job,profile).hits.join(", ")||profile.skills)+". I am interested in remote work and can discuss US-hours overlap, contract terms and location eligibility.\n\nPlease find my resume attached. I would welcome the opportunity to discuss the role.\n\nRegards,\n"+(profile.name||"[Your name]")}
const api={SKILLS,defaults,findSkills,plain,safeUrl,normalize,isRelevant,expired,contract,geo,shift,match,dedupe,filterJobs,tailored,draft};
if(typeof module!=="undefined")module.exports=api;else root.JobCore=api
})(typeof window==="undefined"?globalThis:window);
