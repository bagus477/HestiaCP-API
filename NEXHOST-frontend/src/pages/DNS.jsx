import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Share2,
  GitBranch,
  Globe,
  Server,
  ShieldCheck,
  Shield,
  Search,
  Plus,
  ArrowRight,
} from 'lucide-react'

import { NAMESERVERS, getZones } from '../services/dns'

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)

function StatCard({ title, value, icon: Icon, tone }) {
  return (
    <div className="bg-white border border-gray-400 rounded-2xl shadow-md px-5 py-3 min-w-[170px]">
      <p className="text-gray-600 font-semibold text-[16px]">{title}</p>
      <div className="flex items-center gap-4 mt-3">
        <span className={`${tone} w-10 h-10 rounded-lg grid place-items-center`}><Icon size={22} /></span>
        <span className="text-2xl font-bold text-gray-900">{value}</span>
      </div>
    </div>
  )
}

export default function DNS() {
  const navigate = useNavigate()
  const location = useLocation()

  const [zones, setZones] = useState(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [notice] = useState(location.state?.notice ?? '')

  useEffect(() => {
    let cancelled = false
    getZones()
      .then((d) => !cancelled && setZones(d))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  // hapus state di history supaya pesan tidak muncul lagi setelah refresh
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null })
  }, [location, navigate])

  const all = zones ?? []
  const keyword = query.trim().toLowerCase()
  const shown = all.filter((z) => z.domain.includes(keyword))
  const totalRecords = all.reduce((sum, z) => sum + z.records.length, 0)

  return (
    <div>
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(300px,400px)] gap-6 items-stretch">
        {/* Judul + ringkasan */}
        <div>
          <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
            <Share2 size={22} />
            DNS Management
          </h1>
          <p className="text-gray-500 mt-2 text-sm">Kelola DNS zone dan records domain.</p>

          <div className="flex flex-wrap gap-4 mt-5">
            <StatCard title="Total Zone" value={all.length} icon={Globe} tone="bg-blue-100 text-blue-600" />
            <StatCard title="Total Records" value={totalRecords} icon={Server} tone="bg-purple-100 text-purple-600" />
          </div>
        </div>

        {/* Status server DNS */}
        <aside className="bg-white border border-gray-300 rounded-lg shadow-md p-5 flex items-center gap-4 self-start lg:self-stretch" aria-label="DNS Server Status">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3">
              <span className="bg-green-400 text-gray-900 text-xs font-bold rounded-md px-8 py-1">Aktif</span>
              <ShieldCheck size={22} className="text-green-500" />
            </div>
            <h2 className="font-bold text-gray-950 mt-3">DNS Server Status</h2>
            <p className="text-xs text-gray-600 mt-1">Layanan DNS berjalan normal dan siap digunakan.</p>

            <dl className="mt-3 space-y-2 text-xs">
              {[['Primary Nameserver', NAMESERVERS.primary], ['Secondary Nameserver', NAMESERVERS.secondary]].map(([k, v]) => (
                <div key={k} className="flex items-center gap-3">
                  <Server size={22} className="text-gray-700 shrink-0" />
                  <div>
                    <dt className="text-gray-600">{k}</dt>
                    <dd className="font-bold text-gray-950">{v}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </div>

          {/* ilustrasi sederhana pengganti gambar di Figma */}
          <div className="hidden xl:grid w-24 h-24 rounded-full bg-gradient-to-br from-orange-200 to-orange-500 place-items-center text-white shrink-0" aria-hidden="true">
            <Globe size={46} />
          </div>
        </aside>
      </div>

      {/* Daftar zone */}
      <section className="mt-6 bg-white border border-gray-400 rounded-2xl p-5">
        <div className="flex items-center gap-3 flex-wrap">
          <GitBranch size={28} className="text-orange-400" />
          <h2 className="font-bold text-lg text-gray-950">Daftar DNS Zone</h2>

          <label className="ml-auto w-[220px] flex items-center gap-2 border-b-[3px] border-gray-300 pb-1 focus-within:border-orange-400">
            <Search size={14} className="text-gray-800 shrink-0" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama domain..."
              aria-label="Cari nama domain"
              className="w-full outline-none text-sm text-gray-700 placeholder:text-gray-500 bg-transparent"
            />
          </label>
        </div>

        <Link
          to="/dns/new"
          className="mt-4 flex items-center justify-center gap-2 h-[44px] rounded-lg bg-[#FFA033] hover:bg-[#F59E0B] text-white font-semibold shadow-md"
        >
          <Plus size={16} strokeWidth={3} /> Tambah DNS Zone
        </Link>

        {notice && <p role="status" className="mt-4 text-sm font-medium text-green-700">{notice}</p>}

        {failed && <p role="alert" className="mt-4 text-sm text-red-600">Data DNS zone tidak bisa dimuat. Coba lagi nanti.</p>}
        {!failed && !zones && <p role="status" className="mt-4 text-sm text-gray-500">Memuat data...</p>}
        {zones && shown.length === 0 && (
          <p role="status" className="mt-4 text-sm text-gray-500">
            {all.length === 0 ? 'Belum ada DNS zone.' : 'Tidak ada DNS zone yang cocok dengan pencarian.'}
          </p>
        )}

        <ul className="mt-5 space-y-6">
          {shown.map((z) => (
            <li key={z.domain} className="relative grid grid-cols-[1fr_auto] gap-4 border border-gray-900 rounded-lg px-5 py-4 shadow-sm">
              <div className="flex flex-col justify-between min-h-[96px]">
                <div className="flex items-start gap-4">
                  <span className="w-10 h-10 rounded-lg bg-blue-100 text-blue-600 grid place-items-center shrink-0"><Globe size={22} /></span>
                  <div>
                    <p className="text-lg font-bold text-gray-950 leading-tight">{z.domain}</p>
                    <p className="text-[15px] text-gray-800 mt-1">{cap(z.owner)}</p>
                  </div>
                </div>
                <p className="text-[13px] text-gray-900">{z.records.length} Records</p>
              </div>

              {/* hiasan perisai di tengah kartu */}
              <div className="hidden md:grid absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 place-items-center text-orange-300 pointer-events-none" aria-hidden="true">
                <Shield size={84} strokeWidth={1.5} />
                <Server size={34} strokeWidth={1.8} className="absolute" />
              </div>

              <div className="flex flex-col items-end justify-between">
                <span className="bg-green-400 text-gray-900 text-xs font-bold rounded-md px-8 py-1">Aktif</span>
                <Link
                  to={`/dns/${z.domain}`}
                  aria-label={`Kelola ${z.domain}`}
                  className="inline-flex items-center gap-2 border border-gray-600 rounded-md px-6 py-1 text-sm font-bold text-orange-500 hover:bg-orange-50"
                >
                  Kelola <ArrowRight size={14} />
                </Link>
              </div>
            </li>
          ))}
        </ul>

        <p className="mt-6 ml-3 list-item list-disc list-inside text-[15px] text-gray-800">
          {shown.length === 0 ? 'Menampilkan 0' : `Menampilkan 1-${shown.length}`} dari {all.length} DNS Zone
        </p>
      </section>
    </div>
  )
}