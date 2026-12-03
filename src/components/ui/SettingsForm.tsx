"use client";
import {useEffect,useState} from "react";
import {api} from "@/lib/api";
export function SettingsForm({roleLabel}:{roleLabel:string}) {
 const [profile,setProfile]=useState<{full_name:string;email:string;phone?:string}|null>(null);const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 useEffect(()=>{api<typeof profile>("/auth/me").then(setProfile).catch(e=>setMessage(e.message));},[]);
 return <section className="max-w-2xl rounded-xl bg-white p-6"><h1 className="text-xl font-semibold">Pengaturan {roleLabel}</h1>{message&&<p role="status">{message}</p>}{profile&&<form className="mt-4 grid gap-4" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const body=Object.fromEntries(new FormData(e.currentTarget));await api("/auth/profile",{method:"PUT",body:JSON.stringify(body)});setMessage("Perubahan tersimpan.");}catch(err){setMessage(err instanceof Error?err.message:"Gagal menyimpan");}finally{setBusy(false);}}}>{[["full_name","Nama lengkap","text"],["email","Email","email"],["phone","Nomor telepon","tel"],["new_password","Kata sandi baru","password"]].map(([name,label,type])=><label key={name}>{label}<input name={name} type={type} required={name==="email"||name==="full_name"} autoComplete={type==="password"?"new-password":undefined} defaultValue={name in profile?String(profile[name as keyof typeof profile]||""):""} className="mt-1 block w-full rounded border p-3"/></label>)}<button disabled={busy} className="rounded bg-ink p-3 text-white">{busy?"Menyimpan…":"Simpan perubahan"}</button></form>}</section>;
}
