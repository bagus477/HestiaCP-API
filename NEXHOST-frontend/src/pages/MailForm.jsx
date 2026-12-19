import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Globe, ArrowLeft, Check } from 'lucide-react'

import { createMailDomain } from '../services/mail'
import { getUsers } from '../services/users'
import { isDomain } from '../services/dns'

const box =
  'w-full h-[54px] border border-gray-900 rounded-xl px-6 text-[15px] text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

function ServiceOption({ title, description, checked, onChange }) {
  return (
    <label className="flex items-start gap-3 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
      <span
        aria-hidden="true"
        className={`mt-0.5 w-[26px] h-[26px] rounded-full grid place-items-center shrink-0 border-2 border-[#FF8C00] text-white peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-[#FF8C00] ${
          checked ? 'bg-[#FF8C00]' : 'bg-white'
        }`}
      >
        {checked && <Check size={14} strokeWidth={3.5} />}
      </span>
      <span>
        <span className="block font-bold text-gray-950">{title}</span>
        <span className="block text-sm text-gray-600">{description}</span>
      </span>
    </label>
  )
}

export default function MailForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ domain: '', owner: '', ssl: true, dkim: true })
  const [users, setUsers] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getUsers()
      .then((list) => !cancelled && setUsers(list))
      .catch(() => !cancelled && setUsers([]))
    return () => {
      cancelled = true
    }
  }, [])

  const submit = async (e) => {
    e.preventDefault()
    if (!isDomain(form.domain)) return setError('Nama domain tidak valid, contoh: contoh.com')
    if (!form.owner) return setError('Pilih pengguna pemilik domain email.')

    setError('')
    setSaving(true)
    const domain = form.domain.trim().toLowerCase()
    try {
      await createMailDomain({ domain, owner: form.owner, ssl: form.ssl, dkim: form.dkim })
      navigate('/mail', { state: { notice: `Domain email "${domain}" berhasil ditambahkan.` } })
    } catch (err) {
      setError(err.message || 'Gagal menambahkan domain email.')
      setSaving(false)
    }
  }

  const label = 'block text-sm font-bold text-gray-950 mb-1.5'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Mail size={24} />
        <Link to="/mail" className="text-2xl font-semibold hover:text-orange-600">Mail Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan Mail</span>
      </h1>

      <Link to="/mail" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Mail Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <Globe size={26} className="text-orange-400" />
        <h2 className="text-lg font-bold text-gray-950">Tambah Domain Email</h2>
      </div>

      <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
        <div className="space-y-4">
          <label className="block">
            <span className={label}>Nama Domain</span>
            <input value={form.domain} onChange={(e) => setForm({ ...form, domain: e.target.value })} placeholder="contoh.com" autoComplete="off" className={box} />
          </label>

          <label className="block">
            <span className={label}>Pengguna</span>
            <select
              value={form.owner}
              onChange={(e) => setForm({ ...form, owner: e.target.value })}
              disabled={!users}
              className={`${box} ${form.owner ? '' : 'text-gray-500!'}`}
            >
              <option value="" disabled>{users ? 'Pilih pengguna' : 'Memuat pengguna...'}</option>
              {(users ?? []).map((u) => <option key={u.id} value={u.username}>{u.username}</option>)}
            </select>
            {users && users.length === 0 && (
              <span className="block mt-1 text-sm text-gray-600">
                Belum ada pengguna. <Link to="/users/new" className="text-orange-600 underline">Tambahkan pengguna</Link> terlebih dahulu.
              </span>
            )}
          </label>

          <fieldset>
            <legend className={label}>Pengaturan Layanan</legend>
            <div className="border border-gray-900 rounded-xl px-4 py-4 space-y-6">
              <ServiceOption
                title="Aktifkan SSL"
                description="Mengamankan koneksi layanan email."
                checked={form.ssl}
                onChange={(e) => setForm({ ...form, ssl: e.target.checked })}
              />
              <ServiceOption
                title="Aktifkan DKIM"
                description="Mengaktifkan autentikasi email."
                checked={form.dkim}
                onChange={(e) => setForm({ ...form, dkim: e.target.checked })}
              />
            </div>
          </fieldset>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 mt-5">
          <button type="button" onClick={() => navigate('/mail')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
            Batal
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Tambah Domain'}
          </button>
        </div>
      </form>
    </div>
  )
}