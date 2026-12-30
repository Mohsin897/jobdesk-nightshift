#!/usr/bin/env python3
"""Send only reviewed, employer-authorized email applications from a private queue.
Default: dry run. No credentials or private data are committed. Python standard library only.
"""
import argparse, email.message, getpass, hashlib, json, os, re, smtplib, ssl, sys
from pathlib import Path

def load_entries(path):
    data=json.loads(Path(path).read_text(encoding="utf-8"))
    if data.get("version")!=1 or not isinstance(data.get("entries"),list):
        raise ValueError("Invalid JobDesk queue format")
    seen=set(); entries=[]
    for entry in data["entries"]:
        if entry.get("approved") is not True: continue
        to=entry.get("to","")
        if not re.fullmatch(r"[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+",to):
            raise ValueError("Invalid recipient")
        if any(c in str(entry.get("subject","")) for c in "\r\n") or not entry.get("body","").strip() or not entry.get("resume","").strip():
            raise ValueError("Missing or invalid subject, body or resume")
        if "[Your name]" in entry["body"] or "[Your name]" in entry["resume"]:
            raise ValueError("Replace placeholder candidate name before sending")
        ident=entry.get("id","")
        if not ident.startswith("Imported:"): raise ValueError("Only verified imported email applications are allowed")
        if ident not in seen: entries.append(entry); seen.add(ident)
    return entries
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("queue")
    parser.add_argument("--send",action="store_true",help="Enable real sending after per-application confirmation")
    parser.add_argument("--host",default="smtp.gmail.com")
    parser.add_argument("--port",type=int,default=465)
    parser.add_argument("--starttls",action="store_true",help="Use STARTTLS, usually port 587")
    parser.add_argument("--limit",type=int,default=5,choices=range(1,21))
    parser.add_argument("--log",default="jobdesk-private-sent.jsonl")
    args=parser.parse_args()
    entries=load_entries(args.queue)
    log=Path(args.log); sent=set()
    if log.exists():
        for line in log.read_text(encoding="utf-8").splitlines():
            try: sent.add(json.loads(line)["id"])
            except (ValueError,KeyError): pass
    entries=[x for x in entries if x["id"] not in sent][:args.limit]
    print(f"{len(entries)} approved unsent application(s).")
    if not args.send:
        for e in entries: print(f"TO: {e['to']} | {e['subject']}\n{e['body']}\nResume attachment: {len(e['resume'])} characters\n")
        print("Dry run only. To send, add --send. Verify recipient and job eligibility first.")
        return
    if not entries:return
    username=input("SMTP mailbox (your own email address): ").strip()
    password=getpass.getpass("SMTP password or app password (not saved): ")
    context=ssl.create_default_context()
    client=smtplib.SMTP(args.host,args.port,timeout=30) if args.starttls else smtplib.SMTP_SSL(args.host,args.port,context=context,timeout=30)
    try:
        if args.starttls:client.ehlo();client.starttls(context=context);client.ehlo()
        client.login(username,password)
        for item in entries:
            print(f"\nTO: {item['to']}\nSUBJECT: {item['subject']}\n{item['body']}\n\nRESUME:\n{item['resume']}\n")
            if input("Type SEND to confirm this exact application, or press Enter to skip: ")!="SEND":continue
            msg=email.message.EmailMessage();msg["From"]=username;msg["To"]=item["to"];msg["Subject"]=item["subject"];msg.set_content(item["body"])
            msg.add_attachment(item["resume"],subtype="plain",filename="resume.txt")
            client.send_message(msg)
            with log.open("a",encoding="utf-8") as f:f.write(json.dumps({"id":item["id"]})+"\n")
            print("Accepted by SMTP server. Mark Applied in JobDesk manually; delivery is not guaranteed.")
    finally: client.quit()
if __name__=="__main__":
    try:main()
    except (OSError,ValueError,smtplib.SMTPException) as exc:sys.exit("Error: "+str(exc))
