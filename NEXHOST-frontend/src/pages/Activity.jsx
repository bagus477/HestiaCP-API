import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  ArrowLeft,
  Clock,
  Search,
  ChevronRight,
  Users,
  Globe,
  Database,
  ShieldCheck,
  Server,
} from 'lucide-react'

import { getActivities } from '../services/api'

// class Tailwind ditulis utuh supaya terbaca compiler
const typeStyle = {
  user: { icon: Users, color: 'text-orange-500', bg: 'bg-orange-100' },
  website: { icon: Globe, color: 'text-blue-500', bg: 'bg-blue-100' },
  database: { icon: Database, color: 'text-gray-700', bg: 'bg-gray-200' },
  ssl: { icon: ShieldCheck, color: 'text-green-500', bg: '' },
  server: { icon: Server, color: 'text-orange-400', bg: '' },
}

export default function Activity() {
  const [items, setItems] = useState(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let cancelled = false
    getActivities()
      .then((data) => !cancelled && setItems(data))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [])

  const keyword = query.trim().toLowerCase()
  const shown = (items ?? []).filter(
    (a) =>
      a.title.toLowerCase().includes(keyword) ||
      a.description.toLowerCase().includes(keyword),
  )

  return (
    <div>
      {/* Breadcrumb */}
      <h1 className="flex items-center gap-3 text-gray-900">
        <LayoutDashboard size={22} />
        <Link to="/" className="text-2xl font-semibold hover:text-orange-600">
          Dashboard
        </Link>
        <span aria-hidden="true" className="text-xs">▶</span>
        <span className="text-lg font-semibold">Riwayat Aktivitas</span>
      </h1>

      <Link
        to="/"
        className="inline-flex items-center gap-2 mt-3 ml-9 text-gray-500 hover:text-gray-800 text-sm"
      >
        <ArrowLeft size={16} />
        kembali ke menu Dashboard
      </Link>

      {/* Kartu utama */}
      <section className="mt-4 bg-white border border-gray-300 rounded-2xl shadow-md px-6 py-5 min-h-[560px] flex flex-col">
        <div className="flex items-center gap-3">
          <Clock size={25} className="text-orange-400" />
          <h2 className="font-bold text-lg text-gray-900">Riwayat Aktivitas</h2>
          <span className="ml-auto bg-green-300 text-gray-900 text-xs rounded-lg px-4 py-1">
            Semua Aktivitas
          </span>
        </div>

        {/* Pencarian */}
        <label className="mt-5 ml-3 w-[210px] flex items-center gap-2 border-b-[3px] border-gray-300 pb-1 focus-within:border-orange-400">
          <Search size={14} className="text-gray-800 shrink-0" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Mencari Aktivitas?..."
            aria-label="Cari aktivitas"
            className="w-full outline-none text-sm text-gray-700 placeholder:text-gray-500 bg-transparent"
          />
        </label>

        <h3 className="mt-6 ml-3 flex items-center gap-2 font-bold text-[17px] text-gray-900">
          Aktivitas Terbaru <ChevronRight size={16} />
        </h3>

        {/* Daftar */}
        <div className="mt-5 flex-1">
          {failed && (
            <p className="text-sm text-red-600" role="status">
              Riwayat aktivitas tidak bisa dimuat. Coba lagi nanti.
            </p>
          )}
          {!failed && !items && (
            <p className="text-sm text-gray-500" role="status">Memuat data...</p>
          )}
          {items && shown.length === 0 && (
            <p className="text-sm text-gray-500" role="status">
              Tidak ada aktivitas yang cocok dengan pencarian.
            </p>
          )}

          <ul className="space-y-6">
            {shown.map((a) => {
              const { icon: Icon, color, bg } = typeStyle[a.type] ?? typeStyle.server
              return (
                <li
                  key={a.id}
                  className="flex items-center gap-4 border border-gray-900 rounded-lg px-5 py-3"
                >
                  <span className={`${bg} ${color} p-1.5 rounded-lg shrink-0`}>
                    <Icon size={22} />
                  </span>

                  <div className="min-w-0">
                    <p className="font-bold text-[15px] text-gray-900">{a.title}</p>
                    <p className="text-[13px] text-gray-800">{a.description}</p>
                  </div>

                  <span className="ml-auto text-sm text-gray-900 whitespace-nowrap">
                    {a.time}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>

        {items && (
          <p className="mt-6 ml-3 text-sm text-gray-900 list-item list-disc list-inside">
            Menampilkan {shown.length} aktivitas terbaru
          </p>
        )}
      </section>
    </div>
  )
}