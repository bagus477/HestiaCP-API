import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Users, ArrowLeft } from 'lucide-react'

import { PACKAGES, createUser, getUserById, updateUser } from '../services/users'

const emptyForm = {
  username: '',
  email: '',
  password: '',
  plan: 'Basic',
  domain: '',
  diskQuota: PACKAGES.Basic.disk,
  bandwidth: PACKAGES.Basic.bandwidth,
  status: 'active',
}

const box =
  'w-full border border-gray-900 rounded-lg px-4 text-sm text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20 read-only:bg-gray-100'

function validate(f, isEdit) {
  if (!/^[a-z0-9_]{3,20}$/.test(f.username)) return 'Username 3-20 karakter: huruf kecil, angka, atau underscore.'
  if (!/^\S+@\S+\.\S+$/.test(f.email)) return 'Format email tidak valid.'
  if (!isEdit && f.password.length < 6) return 'Password minimal 6 karakter.'
  if (isEdit && f.password && f.password.length < 6) return 'Password baru minimal 6 karakter.'
  if (!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(f.domain.trim())) return 'Domain utama tidak valid, contoh: contoh.com'
  if (!(Number(f.diskQuota) > 0)) return 'Disk space harus lebih dari 0 GB.'
  if (!(Number(f.bandwidth) > 0)) return 'Bandwidth harus lebih dari 0 GB.'
  return ''
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-bold text-gray-950 mb-1.5">{label}</span>
      {children}
    </label>
  )
}

export default function UserForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(isEdit ? null : emptyForm)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!isEdit) return
    let cancelled = false
    getUserById(id)
      .then((u) => !cancelled && setForm({ ...u, password: '' }))
      .catch((e) => !cancelled && setLoadError(e.message))
    return () => {
      cancelled = true
    }
  }, [id, isEdit])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const changePlan = (e) => {
    const plan = e.target.value
    setForm({ ...form, plan, diskQuota: PACKAGES[plan].disk, bandwidth: PACKAGES[plan].bandwidth })
  }

  const submit = async (e) => {
    e.preventDefault()
    const problem = validate(form, isEdit)
    if (problem) return setError(problem)

    setError('')
    setSaving(true)
    const payload = {
      username: form.username,
      email: form.email.trim(),
      password: form.password,
      plan: form.plan,
      domain: form.domain.trim().toLowerCase(),
      diskQuota: Number(form.diskQuota),
      bandwidth: Number(form.bandwidth),
      status: form.status,
    }
    try {
      if (isEdit) await updateUser(id, payload)
      else await createUser(payload)
      navigate('/users', {
        state: { notice: `Pengguna "${form.username}" berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}.` },
      })
    } catch (err) {
      setError(err.message || 'Gagal menyimpan pengguna.')
      setSaving(false)
    }
  }

  return (
    <div>
      {/* Breadcrumb */}
      <h1 className="flex items-center gap-3 text-gray-900">
        <Users size={22} />
        <Link to="/users" className="text-2xl font-semibold hover:text-orange-600">Users Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">{isEdit ? 'Mengedit Users' : 'Menambahkan Users'}</span>
      </h1>

      <Link to="/users" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu Users Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3">
        <Users size={30} className="text-[#F59E0B]" />
        <h2 className="text-lg font-bold text-gray-950">{isEdit ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}</h2>
      </div>

      {loadError && (
        <p role="alert" className="text-sm text-red-600">{loadError}</p>
      )}
      {isEdit && !form && !loadError && <p role="status" className="text-sm text-gray-500">Memuat data...</p>}

      {form && (
        <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
          <div className="space-y-4">
            <Field label="Username">
              <input
                value={form.username}
                onChange={set('username')}
                readOnly={isEdit}
                autoComplete="off"
                placeholder="Masukkan username"
                className={`${box} h-[54px] rounded-xl`}
              />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email} onChange={set('email')} placeholder="Masukkan email" className={`${box} h-[54px] rounded-xl`} />
            </Field>
            <Field label={isEdit ? 'Password (kosongkan jika tidak diubah)' : 'Password'}>
              <input
                type="password"
                value={form.password}
                onChange={set('password')}
                autoComplete="new-password"
                placeholder="Masukkan password"
                className={`${box} h-[54px] rounded-xl`}
              />
            </Field>
          </div>

          {/* Pengaturan hosting */}
          <fieldset className="mt-4 border border-gray-900 rounded-lg p-4 sm:p-5">
            <legend className="sr-only">Pengaturan Hosting</legend>
            <h3 className="text-base font-bold text-gray-950 mb-4" aria-hidden="true">Pengaturan Hosting</h3>

            <div className="space-y-4">
              <label className="block text-sm text-gray-950">
                Paket Hosting
                <select value={form.plan} onChange={changePlan} className={`${box} h-[34px] mt-2 text-[13px]`}>
                  {Object.keys(PACKAGES).map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>

              <label className="block text-sm text-gray-950">
                Domain Utama
                <input value={form.domain} onChange={set('domain')} placeholder="Contoh.com" className={`${box} h-[34px] mt-2 text-[13px]`} />
              </label>

              {[['diskQuota', 'Disc Space', '5'], ['bandwidth', 'Bandwidth', '50']].map(([k, label, ph]) => (
                <label key={k} className="block text-sm text-gray-950">
                  {label}
                  <div className="relative mt-2">
                    <input type="number" min="1" value={form[k]} onChange={set(k)} placeholder={ph} className={`${box} h-[34px] pr-12 text-[13px]`} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">GB</span>
                  </div>
                </label>
              ))}
            </div>

            <h3 className="text-base font-bold text-gray-950 mt-6 mb-2">Status Akun</h3>
            <label className="flex items-center justify-between border border-gray-900 rounded-lg px-4 h-[34px] text-[13px] text-gray-600">
              Status Pengguna
              <select
                value={form.status}
                onChange={set('status')}
                className={`text-xs italic font-bold rounded-full px-3 py-0.5 outline-none cursor-pointer ${
                  form.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                }`}
              >
                <option value="active">Aktif</option>
                <option value="suspended">Ditangguhkan</option>
              </select>
            </label>
          </fieldset>

          {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 mt-5">
            <button type="button" onClick={() => navigate('/users')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
              Batal
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan Pengguna'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}