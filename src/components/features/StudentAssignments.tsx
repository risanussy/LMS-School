"use client";

import {useEffect,useState} from "react";

import {api} from "@/lib/api";

type Task={id:string;title:string;subject_name:string;due_date:string;status:string};

export function StudentAssignments(){const [tasks,setTasks]=useState<Task[]>([]);const [error,setError]=useState("");const [busy,setBusy]=useState(false);async function load(){try{setTasks(await api<Task[]>("/assignments"));}catch(e){setError(e instanceof Error?e.message:"Gagal memuat tugas");}}useEffect(()=>{let active=true;api<Task[]>("/assignments").then(v=>{if(active)setTasks(v);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[]);return <section className="space-y-5"><h1 className="text-2xl font-semibold">Tugas Saya</h1>{error&&<p role="alert">{error}</p>}{tasks.map(task=><article key={task.id} className="rounded-xl bg-white p-5"><h2 className="font-semibold">{task.title}</h2><p>{task.subject_name} · {new Date(task.due_date).toLocaleString("id-ID")} · {task.status}</p><form className="mt-4 grid gap-3" onSubmit={async e=>{e.preventDefault();setBusy(true);setError("");try{await api(`/assignments/${task.id}/submit`,{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)))});await load();}catch(err){setError(err instanceof Error?err.message:"Gagal mengumpulkan tugas");}finally{setBusy(false);}}}><label>Tautan jawaban<input required name="file_url" type="url" className="block w-full rounded border p-3"/></label><label>Catatan<textarea name="notes" className="block w-full rounded border p-3"/></label><button disabled={busy} className="rounded bg-ink p-3 text-white">Kumpulkan tugas</button></form></article>)}{!tasks.length&&!error&&<p>Belum ada tugas.</p>}</section>;}

