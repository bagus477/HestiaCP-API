import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Share2, GitBranch, ArrowLeft, ChevronRight, CircleCheck, Search, Plus, Trash2 } from 'lucide-react'

import { getZone, deleteRecord } from '../services/dns'

function InfoCard({ title, children }) {
  return (
    <div className="border border-gray-900 rounded-lg px-5 py-4">
      <p className="font-bold text-gray-950">{title}</p>
      <p className="mt-3 text-sm text-gray-900 break-all">{children}</p>
    </div>
  )
}

export default function DNSZone() {
  const { domain } = useParams()
  const navigate = useNavigate()
  const location = useLocation()

  const [zone, setZone] = useState(null)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getZone(domain)
      .then((z) => !cancelled && setZone(z))
      .catch((e) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [domain, reloadKey])

  // hapus state di history supaya pesan tidak muncul lagi setelah refresh
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const records = zone?.records ?? []
  const keyword = query.trim().toLowerCase()
  const shown = records.filter(
    (r) =>
      r.type.toLowerCase().includes(keyword) ||
      r.name.toLowerCase().includes(keyword) ||
      r.value.toLowerCase().includes(keyword),
  )

  const remove = async (r) => {
    if (!window.confirm(`Hapus record ${r.type} "${r.name}" → ${r.value}?`)) return
    await deleteRecord(domain, r.id)
    setNotice(`Record ${r.type} "${r.name}" dihapus.`)
    setReloadKey((k) => k + 1)
  }

  const cell = 'px-5 py-4 border-r border-gray-900 last:border-r-0'

  return (
    <div>
      <h1 className="flex items-center gap-3 text-gray-900">
        <Share2 size={22} />
        <Link to="/dns" className="text-2xl font-semibold hover:text-orange-600">DNS Management</Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Menu kelola DNS</span>
      </h1>

      <Link to="/dns" className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm">
        <ArrowLeft size={16} />
        kembali ke menu DNS Management
      </Link>

      <div className="flex items-center gap-3 mt-4 mb-3 ml-2">
        <GitBranch size={26} className="text-orange-400" />
        <h2 className="text-lg font-bold text-gray-950">Kelola DNS Zone</h2>
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {!zone && !error && <p role="status" className="text-sm text-gray-500">Memuat data...</p>}

      {zone && (
        <section className="bg-white border border-gray-400 rounded-2xl shadow-md p-5">
          <h3 className="flex items-center gap-2 font-bold text-sm text-gray-950">
            Informasi Domain <ChevronRight size={14} />
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-14 gap-y-6 mt-4">
            <InfoCard title="Nama Domain">{zone.domain}</InfoCard>
            <InfoCard title="Status DNS">
              <span className="inline-flex items-center gap-2"><CircleCheck size={18} className="text-orange-500" /> Aktif</span>
            </InfoCard>
            <InfoCard title="Nameserver 1">{zone.ns1}</InfoCard>
            <InfoCard title="Nameserver 2">{zone.ns2}</InfoCard>
          </div>

          <h3 className="flex items-center gap-2 font-bold text-sm text-gray-950 mt-7">
            DNS Records <ChevronRight size={14} />
          </h3>

          <div className="flex items-center gap-4 mt-4 flex-wrap">
            <label className="flex-1 min-w-[220px] h-[40px] bg-gray-100 border border-gray-500 rounded-xl flex items-center gap-3 px-4 focus-within:ring-2 focus-within:ring-[#F59E0B]">
              <Search size={16} className="text-gray-700 shrink-0" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari record..."
                aria-label="Cari record"
                className="w-full bg-transparent outline-none text-sm text-gray-800 placeholder:text-gray-500"
              />
            </label>
            <Link
              to={`/dns/${zone.domain}/records/new`}
              className="inline-flex items-center justify-center gap-3 h-[40px] min-w-[190px] rounded-xl border border-gray-900 bg-[#FF8C00] hover:bg-[#e67e00] text-white text-sm font-semibold px-6"
            >
              <Plus size={16} strokeWidth={3} /> Tambah Record
            </Link>
          </div>

          {notice && <p role="status" className="mt-4 text-sm font-medium text-green-700">{notice}</p>}

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[620px] border border-gray-900 text-left text-sm">
              <thead>
                <tr className="border-b border-gray-900">
                  <th className={`${cell} font-bold`}>Type</th>
                  <th className={`${cell} font-bold`}>Name</th>
                  <th className={`${cell} font-bold`}>Value</th>
                  <th className={`${cell} font-bold`}>TTL</th>
                  <th className="px-3 py-4 font-bold"><span className="sr-only">Aksi</span></th>
                </tr>
              </thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id} className="border-b border-gray-900 last:border-b-0 text-gray-950">
                    <td className={cell}>{r.type}</td>
                    <td className={cell}>{r.name}</td>
                    <td className={`${cell} break-all`}>
                      {r.value}
                      {r.priority != null && <span className="ml-2 text-xs text-gray-500">prioritas {r.priority}</span>}
                    </td>
                    <td className={cell}>{r.ttl}</td>
                    <td className="px-3 py-4 text-right">
                      <button onClick={() => remove(r)} aria-label={`Hapus record ${r.type} ${r.name}`} className="p-1 rounded text-gray-500 hover:text-red-600 hover:bg-red-50">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {shown.length === 0 && (
            <p role="status" className="mt-3 text-sm text-gray-500">
              {records.length === 0 ? 'Belum ada record.' : 'Tidak ada record yang cocok dengan pencarian.'}
            </p>
          )}

          <p className="mt-6 ml-3 list-item list-disc list-inside text-[15px] text-gray-800">
            {shown.length === 0 ? 'Menampilkan 0' : `Menampilkan 1-${shown.length}`} dari {records.length} record
          </p>
        </section>
      )}
    </div>
  )
}