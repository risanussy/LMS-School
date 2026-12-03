"use client";

import { useEffect, useState } from "react";

import { api } from "@/lib/api";

type Value = string | number | boolean | null | Value[] | {[key:string]:Value};

const labels:Record<string,string>={new_students_this_month:"Siswa baru bulan ini",active_subjects:"Mata pelajaran aktif",attendance_summary:"Ringkasan kehadiran",total_records:"Jumlah catatan",hadir_count:"Jumlah hadir",hadir_percent:"Hadir (%)",izin_count:"Jumlah izin",izin_percent:"Izin (%)",sakit_count:"Jumlah sakit",sakit_percent:"Sakit (%)",alpa_count:"Jumlah alpa",alpa_percent:"Alpa (%)",agendas:"Agenda",recent_activities:"Aktivitas terbaru",income:"Pemasukan",period_label:"Periode",current_month_total:"Pemasukan bulan ini",paid_invoices_count:"Tagihan lunas",total_invoices_count:"Jumlah tagihan",monthly_trend:"Tren bulanan",month_label:"Bulan",month_num:"Nomor bulan",year:"Tahun",total:"Total",type:"Jenis",full_name:"Nama lengkap",student_name:"Nama siswa",teacher_name:"Nama guru",class_name:"Kelas",subject_name:"Mata pelajaran",title:"Judul",status:"Status",phone:"Telepon",email:"Email",nis:"NIS",nip:"NIP",amount:"Jumlah",due_date:"Jatuh tempo",created_at:"Dibuat",updated_at:"Diperbarui",stats:"Ringkasan",kpis:"Ringkasan",items:"Daftar",summary:"Ringkasan",records:"Riwayat",today_schedules:"Jadwal hari ini",upcoming_assignments:"Tugas mendatang",recent_materials:"Materi terbaru",semester:"Semester",subjects:"Mata pelajaran",final_score:"Nilai akhir",semester_average:"Rata-rata semester",total_students:"Jumlah siswa",total_teachers:"Jumlah guru",total_parents:"Jumlah orang tua",total_classes:"Jumlah kelas",attendance_percent:"Kehadiran (%)",average_grade:"Rata-rata nilai",completed_tasks:"Tugas selesai",total_tasks:"Jumlah tugas",file_url:"Berkas",invoices:"Tagihan",schools:"Sekolah",integrations:"Integrasi",description:"Keterangan",is_connected:"Terhubung",name:"Nama",room:"Ruangan",start_time:"Mulai",end_time:"Selesai",date:"Tanggal",target_role:"Penerima",content:"Isi",employee_name:"Nama pegawai",leave_type:"Jenis cuti",start_date:"Tanggal mulai",end_date:"Tanggal selesai"};

function label(key:string){return labels[key] || key.replaceAll("_"," ").replace(/^./,s=>s.toUpperCase());}

function hidden(key:string){return key==="id" || key.endsWith("_id") || key==="config" || key==="qr_token";}

function Render({value}:{value:Value}) {

 if(value===null || value===undefined)return <span>—</span>;

 if(Array.isArray(value)){

 if(!value.length)return <p className="p-4 text-muted">Belum ada data.</p>;

 if(value.every(v=>v&&typeof v==="object"&&!Array.isArray(v))){const rows=value as Record<string,Value>[];const keys=Array.from(new Set(rows.flatMap(r=>Object.keys(r)))).filter(k=>!hidden(k)&&rows.some(r=>typeof r[k]!=="object"));return <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{keys.map(k=><th className="whitespace-nowrap border-b p-3" key={k}>{label(k)}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={String(r.id||i)}>{keys.map(k=><td className="border-b p-3" key={k}><Render value={r[k]}/></td>)}</tr>)}</tbody></table></div>;}

 return <div className="space-y-3">{value.map((v,i)=><Render value={v} key={i}/>)}</div>;

 }

 if(typeof value==="object")return <div className="grid gap-4 md:grid-cols-2">{Object.entries(value).filter(([k])=>!hidden(k)).map(([k,v])=><section key={k} className={(typeof v==="object"?"md:col-span-2 ":"")+"rounded-xl border border-line bg-white p-4"}><h2 className="mb-2 font-semibold">{label(k)}</h2><Render value={v}/></section>)}</div>;

 if(typeof value==="boolean")return <span>{value?"Ya":"Tidak"}</span>;

 if(typeof value==="string" && /^https?:\/\//.test(value))return <a className="text-sea underline" href={value} target="_blank" rel="noreferrer">Buka berkas</a>;

 return <span>{String(value)}</span>;

}

export function LiveModule({title,endpoint}:{title:string;endpoint:string}) {

 const [data,setData]=useState<Value>(null);const [error,setError]=useState("");const [loading,setLoading]=useState(true);const [version,setVersion]=useState(0);

 useEffect(()=>{let active=true;api<Value>(endpoint).then(v=>{if(active){setData(v);setError("");}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[endpoint,version]);

 return <div className="space-y-5"><div className="flex items-center justify-between"><h1 className="font-display text-2xl font-semibold">{title}</h1><button className="rounded-xl border border-line bg-white px-4 py-2" onClick={()=>{setLoading(true);setVersion(v=>v+1);}}>Muat ulang</button></div>{error?<p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>:loading?<p>Memuat data…</p>:<Render value={data}/>}</div>;

}

