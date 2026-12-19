import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Share2, GitBranch, ArrowLeft } from 'lucide-react'

import RecordFields from '../components/RecordFields'
import { addRecord, getZone, normalizeRecord, sameRecord, validateRecord } from '../services/dns'

const emptyRecord = { type: 'A', name: '', value: '', ttl: '3600', priority: '' }

export default function DNSRecordForm() {
  const { domain } = useParams()
  const navigate = useNavigate()

  const [zone, setZone] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [rec, setRec] = useState(emptyRecord)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getZone(domain)
      .then((z) => !cancelled && setZone(z))
      .catch((e) => !cancelled && setLoadError(e.message))
    return () => {
      cancelled = true
    }
  }, [domain])

  const patch = (p) => setRec((r) => ({ ...r, ...p }))
  const back = `/dns/${domain}`

  const submit = async (e) => {
    e.preventDefault()
    const problem = validateRecord(rec)
    if (problem) return setError(problem)

    const record = normalizeRecord(rec)
    if (zone.records.some((r) => sameRecord(r, record))) return setError('Record yang sama sudah ada di zone ini.')

    setError('')
    setSaving(true)
    try {
      await addRecord(domain, record)
      navigate(back, { state: { notice: `Record ${record.type} "${record.name}" berhasil ditambahkan.` } })
    } catch (err) {
      setError(err.message || 'Gagal menyimpan record.')
      setSaving(false)
    }
  }

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Share2 size={22} />
        <Link to="/dns" className="text-2xl font-semibold hover:text-orange-600">DNS Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menambahkan Record</span>
      </h1>

      <Link to={back} className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu menambahkan DNS
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <GitBranch size={26} className="text-orange-400" />
        <h2 className="text-lg font-bold text-gray-950">Tambah Record</h2>
        <span className="text-sm text-gray-500">untuk {domain}</span>
      </div>

      {loadError && <p role="alert" className="text-sm text-red-600">{loadError}</p>}
      {!zone && !loadError && <p role="status" className="text-sm text-gray-500">Memuat data...</p>}

      {zone && (
        <form onSubmit={submit} noValidate className="bg-white border border-gray-400 rounded-2xl shadow-md p-4 sm:p-5">
          <RecordFields idPrefix="record" form={rec} onChange={patch} variant="record" />

          {error && <p role="alert" className="mt-4 text-sm font-medium text-red-600">{error}</p>}

          <div className="flex justify-end gap-3 mt-5">
            <button type="button" onClick={() => navigate(back)} className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-sm font-bold text-gray-950">
              Batal
            </button>
            <button type="submit" disabled={saving} className="px-5 py-2 rounded-lg bg-[#FFA94D] hover:bg-[#F59E0B] text-sm font-bold text-white disabled:opacity-60">
              {saving ? 'Menyimpan...' : 'Simpan Record'}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}