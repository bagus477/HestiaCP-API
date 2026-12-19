import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Globe, ArrowLeft } from 'lucide-react'

import { SITE_TYPES, PHP_VERSIONS, createWebsite } from '../services/websites'
import { getUsers } from '../services/users'

const box =
  'w-full h-[54px] border border-gray-900 rounded-xl px-6 text-[15px] text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

function validate(f) {
  if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(f.domain.trim())) return 'Domain tidak valid, contoh: contoh.com'
  if (!f.owner) return 'Pilih pengguna pemilik website.'
  if (!f.type) return 'Pilih jenis website.'
  return ''
}

export default function WebDomainForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ domain: '', owner: '', type: '', php: '8.2' })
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

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const problem = validate(form)
    if (problem) return setError(problem)

    setError('')
    setSaving(true)
    const domain = form.domain.trim().toLowerCase()
    try {
      await createWebsite({ domain, owner: form.owner, type: form.type, php: form.php })
      navigate('/website', { state: { notice: `Website "${domain}" berhasil ditambahkan.` } })
    } catch (err) {
      setError(err.message || 'Gagal menambahkan website.')
      setSaving(false)
    }
  }

  const label = 'block text-sm font-bold text-gray-950 mb-1.5'

  return (
    <div>
      {/* Breadcrumb */}
      <h1 className="flex items-center gap-3 text-gray-900">
        <Globe size={22} />
        <Link to="/website" className="text-2xl font-semibold hover:text-orange-600">Websites</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan Websites</span>
      </h1>

      <Link to="/website" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Websites
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <Globe size={26} className="text-orange-400" />
        <h2 className="text-lg font-bold text-gray-950">Tambah Websites</h2>
      </div>

      <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
        <div className="space-y-4">
          <label className="block">
            <span className={label}>Domain</span>
            <input value={form.domain} onChange={set('domain')} placeholder="contoh.com" autoComplete="off" className={box} />
          </label>

          <label className="block">
            <span className={label}>Pengguna</span>
            <select value={form.owner} onChange={set('owner')} disabled={!users} className={`${box} ${form.owner ? '' : 'text-gray-500'}`}>
              <option value="" disabled>{users ? 'Pilih pengguna' : 'Memuat pengguna...'}</option>
              {(users ?? []).map((u) => (
                <option key={u.id} value={u.username}>{u.username}</option>
              ))}
            </select>
            {users && users.length === 0 && (
              <span className="block mt-1 text-sm text-gray-600">
                Belum ada pengguna. <Link to="/users/new" className="text-orange-600 underline">Tambahkan pengguna</Link> terlebih dahulu.
              </span>
            )}
          </label>

          <label className="block">
            <span className={label}>Jenis Website</span>
            <select value={form.type} onChange={set('type')} className={`${box} ${form.type ? '' : 'text-gray-500'}`}>
              <option value="" disabled>WordPress / Laravel / Joomla</option>
              {SITE_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </label>

          <label className="block">
            <span className={label}>Versi PHP</span>
            <select value={form.php} onChange={set('php')} className={box}>
              {PHP_VERSIONS.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>
        </div>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 mt-5">
          <button type="button" onClick={() => navigate('/website')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
            Batal
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Tambah Website'}
          </button>
        </div>
      </form>
    </div>
  )
}