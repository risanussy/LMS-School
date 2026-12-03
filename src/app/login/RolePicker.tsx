"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
export function RolePicker() {
 const router = useRouter();
 const [error, setError] = useState("");
 const [busy, setBusy] = useState(false);
 return <form className="mt-8 grid gap-4" onSubmit={async e => {
 e.preventDefault(); setBusy(true); setError("");
 const form = new FormData(e.currentTarget);
 try {
 const result = await api<{token:string;user:{role:string}}>("/auth/login", {method:"POST",body:JSON.stringify({email:form.get("email"),password:form.get("password")})});
 const role = result.user.role.replace("_", "-");
 if (!["admin","guru","siswa","orang-tua"].includes(role)) throw new Error("Peran akun belum didukung");
 localStorage.setItem("aksara_token",result.token); localStorage.setItem("aksara_role",role);
 router.replace("/"+role);
 } catch(err) {setError(err instanceof Error ? err.message : "Gagal masuk");} finally {setBusy(false);}
 }}>
 <label>Email<input required name="email" type="email" autoComplete="username" className="mt-1 w-full rounded-xl border p-3" /></label>
 <label>Kata sandi<input required name="password" type="password" autoComplete="current-password" className="mt-1 w-full rounded-xl border p-3" /></label>
 {error && <p role="alert" className="text-red-700">{error}</p>}
 <button disabled={busy} className="rounded-xl bg-ink p-3 text-white">{busy ? "Memproses…" : "Masuk"}</button>
 </form>;
}
