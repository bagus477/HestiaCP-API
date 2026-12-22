import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Database, ArrowLeft } from 'lucide-react'

import { DB_TYPES, createDatabase } from '../services/databases'

const box =
  'w-full h-[54px] border border-gray-900 rounded-xl px-6 text-[15px] text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

const IDENT = /^[a-z][a-z0-9_]{2,31}$/
const HOST = /^(localhost|%|(\d{1,3}\.){3}\d{1,3}|([a-z0-9-]+\.)+[a-z]{2,})$/i

function validate(f) {
  if (!IDENT.test(f.name)) return 'Nama database 3-32 karakter: huruf kecil, angka, atau underscore, diawali huruf.'
  if (!IDENT.test(f.user)) return 'Database user 3-32 karakter: huruf kecil, angka, atau underscore, diawali huruf.'
  if (f.password.length < 8) return 'Password minimal 8 karakter.'
  if (f.password !== f.confirm) return 'Konfirmasi password tidak sama.'
  if (!HOST.test(f.host.trim())) return 'Host tidak valid. Gunakan localhost, %, alamat IP, atau nama domain.'
  return ''
}

export default function DatabaseForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', user: '', password: '', confirm: '', type: 'MariaDB', host: 'localhost' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const problem = validate(form)
    if (problem) return setError(problem)

    setError('')
    setSaving(true)
    try {
      await createDatabase({
        name: form.name,
        user: form.user,
        password: form.password,
        type: form.type,
        host: form.host.trim().toLowerCase(),
      })
      navigate('/database', { state: { notice: `Database "${form.name}" berhasil dibuat.` } })
    } catch (err) {
      setError(err.message || 'Gagal menyimpan database.')
      setSaving(false)
    }
  }

  const label = 'block text-sm font-bold text-gray-950 mb-1.5'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Database size={24} />
        <Link to="/database" className="text-2xl font-semibold hover:text-orange-600">Database Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan Database</span>
      </h1>

      <Link to="/database" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Database Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <Database size={28} className="text-[#F59E0B]" />
        <h2 className="text-lg font-bold text-gray-950">Tambah Database</h2>
      </div>

      <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
        <div className="space-y-4">
          <label className="block">
            <span className={label}>Nama Database</span>
            <input value={form.name} onChange={set('name')} placeholder="contoh: alvin_db" autoComplete="off" className={box} />
          </label>
          <label className="block">
            <span className={label}>Database User</span>
            <input value={form.user} onChange={set('user')} placeholder="contoh: alvin_user" autoComplete="off" className={box} />
          </label>
          <label className="block">
            <span className={label}>Password</span>
            <input type="password" value={form.password} onChange={set('password')} placeholder="Masukkan password" autoComplete="new-password" className={box} />
          </label>
          <label className="block">
            <span className={label}>Konfirmasi Password</span>
            <input type="password" value={form.confirm} onChange={set('confirm')} placeholder="Ulangi Password" autoComplete="new-password" className={box} />
          </label>
          <label className="block">
            <span className={label}>Tipe Database</span>
            <select value={form.type} onChange={set('type')} className={box}>
              {DB_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={label}>Host</span>
            <input value={form.host} onChange={set('host')} placeholder="Localhost" autoComplete="off" className={box} />
          </label>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 mt-5">
          <button type="button" onClick={() => navigate('/database')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
            Batal
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Simpan Database'}
          </button>
        </div>
      </form>
    </div>
  )
}