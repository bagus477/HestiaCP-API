import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Share2, GitBranch, ArrowLeft, Plus, X } from 'lucide-react'

import RecordFields from '../components/RecordFields'
import { createZone, isDomain, isIPv4, normalizeRecord, sameRecord, validateRecord } from '../services/dns'

const emptyRecord = { type: 'A', name: '@', value: '', ttl: '3600', priority: '' }

const input =
  'w-full border border-gray-900 rounded-xl px-6 text-sm text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20'

export default function DNSZoneForm() {
  const navigate = useNavigate()

  const [domain, setDomain] = useState('')
  const [ip, setIp] = useState('')
  const [rec, setRec] = useState(emptyRecord)
  const [pending, setPending] = useState([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const patch = (p) => setRec((r) => ({ ...r, ...p }))

  const addPending = () => {
    const problem = validateRecord(rec)
    if (problem) return setError(problem)

    const record = normalizeRecord(rec)
    if (pending.some((r) => sameRecord(r, record))) return setError('Record yang sama sudah ada di daftar.')

    setPending([...pending, { ...record, key: `${Date.now()}-${pending.length}` }])
    setRec({ ...emptyRecord, type: rec.type, ttl: rec.ttl })
    setError('')
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!isDomain(domain)) return setError('Nama domain tidak valid, contoh: ready.com')
    if (!isIPv4(ip)) return setError('IP Address harus berupa IPv4, contoh: 192.168.1.10')
    if (rec.value.trim()) {
      return setError('Ada record yang belum ditambahkan. Klik "+ Tambah Record" atau kosongkan kolom nilainya.')
    }

    setError('')
    setSaving(true)
    const name = domain.trim().toLowerCase()
    try {
      // eslint-disable-next-line no-unused-vars
      await createZone({ domain: name, ip, records: pending.map(({ key, ...r }) => r) })
      navigate('/dns', { state: { notice: `DNS zone "${name}" berhasil dibuat.` } })
    } catch (err) {
      setError(err.message || 'Gagal menyimpan DNS zone.')
      setSaving(false)
    }
  }

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Share2 size={22} />
        <Link to="/dns" className="text-2xl font-semibold hover:text-orange-600">DNS Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan DNS</span>
      </h1>

      <Link to="/dns" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu DNS Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <GitBranch size={26} className="text-orange-400" />
        <h2 className="text-lg font-bold text-gray-950">Tambah DNS Zone</h2>
      </div>

      <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
        <div className="space-y-4">
          <label className="block">
            <span className="block text-sm font-bold text-gray-950 mb-1.5">Nama Domain</span>
            <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="(contoh) Ready.com" autoComplete="off" className={`${input} h-[54px]`} />
          </label>

          <label className="block">
            <span className="block text-sm font-bold text-gray-950 mb-1.5">IP Address</span>
            <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="(contoh) 192.168.1.10" autoComplete="off" className={`${input} h-[48px]`} />
            <span className="block mt-1 text-xs text-gray-500">Record A untuk @ dibuat otomatis dari IP ini.</span>
          </label>
        </div>

        <fieldset className="mt-5 border border-gray-900 rounded-lg p-4 sm:p-5">
          <legend className="sr-only">DNS Records</legend>
          <h3 className="font-bold text-gray-950" aria-hidden="true">DNS Records</h3>
          <p className="text-xs text-gray-500 mb-4">Tambahkan tipe, nama, nilai, TTL, dan prioritas jika diperlukan.</p>

          <RecordFields idPrefix="zone" form={rec} onChange={patch} variant="zone" />

          {pending.length > 0 && (
            <ul className="mt-4 divide-y divide-gray-200 border border-gray-300 rounded-lg text-sm" aria-label="Record yang akan dibuat">
              {pending.map((r) => (
                <li key={r.key} className="flex items-center gap-3 px-4 py-2">
                  <span className="w-14 font-bold">{r.type}</span>
                  <span className="w-20 truncate">{r.name}</span>
                  <span className="flex-1 truncate">
                    {r.value}
                    {r.priority != null && <span className="ml-2 text-xs text-gray-500">prioritas {r.priority}</span>}
                  </span>
                  <span className="text-gray-500">{r.ttl}</span>
                  <button type="button" onClick={() => setPending(pending.filter((p) => p.key !== r.key))} aria-label={`Hapus record ${r.type} ${r.name}`} className="text-gray-500 hover:text-red-600">
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button type="button" onClick={addPending} className="mt-4 w-full h-[40px] flex items-center justify-center gap-2 rounded-lg bg-[#FFA033] hover:bg-[#F59E0B] text-white font-semibold shadow-md">
            <Plus size={16} strokeWidth={3} /> Tambah Record
          </button>
        </fieldset>

        {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

        <div className="flex justify-end gap-3 mt-5">
          <button type="button" onClick={() => navigate('/dns')} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
            Batal
          </button>
          <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Menyimpan...' : 'Simpan DNS Zone'}
          </button>
        </div>
      </form>
    </div>
  )
}