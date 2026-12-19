import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { User } from 'lucide-react'

import { getProfile, updateProfile } from '../services/profile'
import { changePassword, logout } from '../services/auth'

const FIELDS = [
  { key: 'name', label: 'Nama Lengkap', type: 'text' },
  { key: 'username', label: 'Username', type: 'text' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Nomor Telepon', type: 'tel' },
]

const pill =
  'bg-[#F59E0B] hover:bg-[#de8500] text-white font-bold rounded-full transition-colors disabled:opacity-60 disabled:cursor-not-allowed'

function validate(p) {
  if (!p.name.trim()) return 'Nama lengkap wajib diisi.'
  if (!p.username.trim()) return 'Username wajib diisi.'
  if (!/^\S+@\S+\.\S+$/.test(p.email)) return 'Format email tidak valid.'
  if (!/^[0-9+\-\s]{8,16}$/.test(p.phone)) return 'Nomor telepon tidak valid.'
  return ''
}

function PasswordDialog({ onClose, onDone }) {
  const [form, setForm] = useState({ old: '', next: '', confirm: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    if (!form.old || !form.next) return setError('Semua kolom wajib diisi.')
    if (form.next.length < 6) return setError('Password baru minimal 6 karakter.')
    if (form.next !== form.confirm) return setError('Konfirmasi password tidak sama.')
    setError('')
    setSaving(true)
    try {
      await changePassword(form.old, form.next)
      onDone()
    } catch (err) {
      setError(err.message || 'Gagal mengubah password.')
      setSaving(false)
    }
  }

  const input =
    'w-full h-11 border border-gray-900 rounded-lg px-3 outline-none focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

  return (
    <div
      className="fixed inset-0 z-[60] bg-black/40 grid place-items-center p-4"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <form
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pw-title"
        className="bg-white rounded-2xl shadow-xl w-full max-w-[420px] p-6 space-y-4"
      >
        <h2 id="pw-title" className="text-xl font-bold">Ubah Password</h2>

        {[
          ['old', 'Password Lama', 'current-password'],
          ['next', 'Password Baru', 'new-password'],
          ['confirm', 'Konfirmasi Password Baru', 'new-password'],
        ].map(([k, label, ac], i) => (
          <label key={k} className="block text-sm font-semibold text-gray-600">
            {label}
            <input
              type="password"
              autoComplete={ac}
              autoFocus={i === 0}
              value={form[k]}
              onChange={set(k)}
              className={`${input} mt-1 text-gray-900`}
            />
          </label>
        ))}

        {error && <p role="alert" className="text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="px-5 py-2 rounded-full border border-gray-400 font-semibold hover:bg-gray-100">
            Batal
          </button>
          <button type="submit" disabled={saving} className={`${pill} px-5 py-2`}>
            {saving ? 'Menyimpan...' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default function Profile() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState(null)
  const [draft, setDraft] = useState(null)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showPw, setShowPw] = useState(false)

  useEffect(() => {
    let cancelled = false
    getProfile()
      .then((p) => !cancelled && (setProfile(p), setDraft(p)))
      .catch(() => !cancelled && setError('Profil tidak bisa dimuat.'))
    return () => {
      cancelled = true
    }
  }, [])

  const startEdit = () => {
    setNotice('')
    setError('')
    setEditing(true)
  }

  const cancelEdit = () => {
    setDraft(profile)
    setError('')
    setEditing(false)
  }

  const save = async () => {
    const problem = validate(draft)
    if (problem) return setError(problem)
    setSaving(true)
    setError('')
    try {
      const saved = await updateProfile({
        name: draft.name.trim(),
        username: draft.username.trim(),
        email: draft.email.trim(),
        phone: draft.phone.trim(),
      })
      setProfile(saved)
      setDraft(saved)
      setEditing(false)
      setNotice('Profil berhasil diperbarui.')
    } catch {
      setError('Gagal menyimpan profil. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (!profile) {
    return (
      <p className="text-sm text-gray-500" role="status">
        {error || 'Memuat profil...'}
      </p>
    )
  }

  return (
    <div className="-mx-1">

      {/* Judul */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-400">
        <h1 className="text-2xl font-semibold text-gray-900">Profil Pengguna</h1>
        <span className="bg-green-400 text-gray-900 text-xs font-bold rounded-full px-4 py-1 shadow-md">
          Aktif
        </span>
      </div>

      {/* Identitas */}
      <div className="flex items-center gap-4 py-4 border-b border-gray-400">
        <div className="w-[60px] h-[60px] rounded-full bg-[#F59E0B] grid place-items-center shrink-0">
          <User size={34} className="text-white" />
        </div>
        <div>
          <p className="text-2xl font-bold text-gray-900 leading-tight">{profile.name}</p>
          <p className="text-sm text-gray-500">{profile.email}</p>
        </div>
        <span className="ml-auto self-end bg-green-400 text-gray-900 text-xs font-bold rounded-full px-3 py-0.5">
          Online
        </span>
      </div>

      {/* Informasi profil */}
      <section className="py-5 border-b border-gray-400" aria-labelledby="info-title">
        <h2 id="info-title" className="text-xl font-semibold text-gray-900 mb-4">Informasi Profil</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          {FIELDS.map(({ key, label, type }) => (
            <label key={key} className="block text-[15px] font-semibold text-gray-500">
              {label}
              <input
                type={type}
                value={draft[key]}
                readOnly={!editing}
                onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
                className={`mt-1 w-full h-[52px] border border-gray-900 rounded-lg px-3 text-[17px] font-semibold text-gray-950 outline-none ${
                  editing
                    ? 'bg-white focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'
                    : 'bg-white cursor-default'
                }`}
              />
            </label>
          ))}
        </div>

        <div className="flex items-center justify-end gap-3 mt-5">
          {error && <p role="alert" className="mr-auto text-sm font-medium text-red-600">{error}</p>}
          {notice && !editing && <p role="status" className="mr-auto text-sm font-medium text-green-700">{notice}</p>}

          {editing ? (
            <>
              <button onClick={cancelEdit} className="px-4 py-1.5 text-xs font-bold rounded-full border border-gray-400 hover:bg-gray-100">
                Batal
              </button>
              <button onClick={save} disabled={saving} className={`${pill} px-4 py-1.5 text-xs`}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </>
          ) : (
            <button onClick={startEdit} className={`${pill} px-4 py-1.5 text-xs`}>
              Edit Profile
            </button>
          )}
        </div>
      </section>

      {/* Keamanan */}
      <section className="py-5 border-b border-gray-400" aria-labelledby="sec-title">
        <h2 id="sec-title" className="text-xl font-semibold text-gray-900 mb-4">Keamanan Akun</h2>
        <h3 className="text-xl font-semibold text-gray-950">Password</h3>
        <div className="flex items-center justify-between mt-3">
          <p className="text-[17px] font-semibold text-gray-500">Ubah password akun</p>
          <button onClick={() => { setNotice(''); setShowPw(true) }} className={`${pill} px-5 py-1.5`}>
            Ubah
          </button>
        </div>
      </section>

      {/* Logout */}
      <div className="py-5 border-b border-gray-400">
        <button
          onClick={handleLogout}
          className="w-full h-[48px] rounded-lg border border-red-500 text-red-500 text-xl font-bold hover:bg-red-50 transition-colors"
        >
          LogOut
        </button>
      </div>

      {showPw && (
        <PasswordDialog
          onClose={() => setShowPw(false)}
          onDone={() => {
            setShowPw(false)
            setNotice('Password berhasil diubah.')
          }}
        />
      )}
    </div>
  )
}