"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";

type Item = {id:string;title:string;subject_name:string;class_name:string;file_url?:string;due_date?:string;submitted_count?:number;total_students?:number};

type Options = {classes:{id:string;name:string}[];subjects:{id:string;name:string}[]};

export function GuruResources({kind}:{kind:"materials"|"assignments"}) {

 const [items,setItems]=useState<Item[]>([]); const [options,setOptions]=useState<Options>({classes:[],subjects:[]}); const [error,setError]=useState(""); const [loading,setLoading]=useState(true); const [busy,setBusy]=useState(false);

 async function load(){try {const [data,opts]=await Promise.all([api<{items:Item[]}>(`/guru/${kind}?limit=100`),api<Options>("/guru/options")]);setItems(data.items);setOptions(opts);}catch(e){setError(e instanceof Error?e.message:"Gagal memuat data");}finally{setLoading(false);}}

 useEffect(()=>{let active=true; Promise.all([api<{items:Item[]}>(`/guru/${kind}?limit=100`),api<Options>("/guru/options")]).then(([data,opts])=>{if(active){setItems(data.items);setOptions(opts);}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[kind]);

 return <section className="space-y-6"><h1 className="text-2xl font-semibold">{kind==="materials"?"Materi Saya":"Tugas"}</h1>{error&&<p role="alert" className="text-red-700">{error}</p>}

 <form className="grid gap-3 rounded-xl bg-white p-5 md:grid-cols-2" onSubmit={async e=>{e.preventDefault();setError("");setBusy(true);const form=e.currentTarget;const fields=new FormData(form);const body=Object.fromEntries(fields);if(body.due_date) body.due_date=new Date(String(body.due_date)).toISOString();try{await api(`/guru/${kind}`,{method:"POST",body:JSON.stringify(body)});form.reset();await load();}catch(err){setError(err instanceof Error?err.message:"Gagal menyimpan");}finally{setBusy(false);}}}>

 <label>Judul<input name="title" required className="block w-full rounded border p-2"/></label>

 <label>Kelas<select name="class_id" required className="block w-full rounded border p-2"><option value="">Pilih kelas</option>{options.classes.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>

 <label>Mata pelajaran<select name="subject_id" required className="block w-full rounded border p-2"><option value="">Pilih mata pelajaran</option>{options.subjects.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>

 {kind==="materials"?<label>Tautan berkas<input name="file_url" type="url" className="block w-full rounded border p-2"/></label>:<label>Tenggat<input required type="datetime-local" name="due_date" className="block w-full rounded border p-2"/></label>}

 <label className="md:col-span-2">Keterangan<textarea name={kind==="materials"?"description":"instructions"} className="block w-full rounded border p-2"/></label>

 <button disabled={busy} className="rounded bg-ink p-3 text-white">{busy?"Menyimpan…":"Simpan"}</button></form>

 {loading?<p>Memuat…</p>:<div className="overflow-auto rounded-xl bg-white"><table className="w-full text-left"><thead><tr>{["Judul","Kelas","Mata pelajaran","Status","Aksi"].map(h=><th className="p-3" key={h}>{h}</th>)}</tr></thead><tbody>{items.map(item=><tr key={item.id} className="border-t"><td className="p-3">{item.title}</td><td className="p-3">{item.class_name}</td><td className="p-3">{item.subject_name}</td><td className="p-3">{kind==="assignments"?`${item.submitted_count}/${item.total_students} terkumpul`:item.file_url?<a href={item.file_url} target="_blank" rel="noreferrer">Buka materi</a>:"Tanpa berkas"}</td><td className="p-3"><button disabled={busy} onClick={async()=>{if(!confirm("Hapus data ini?"))return;setBusy(true);try{await api(`/guru/${kind}/${item.id}`,{method:"DELETE"});await load();}catch(e){setError(e instanceof Error?e.message:"Gagal menghapus");}finally{setBusy(false);}}}>Hapus</button></td></tr>)}</tbody></table>{!items.length&&<p className="p-4">Belum ada data.</p>}</div>}</section>;

}

