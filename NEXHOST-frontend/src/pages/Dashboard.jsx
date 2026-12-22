import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Globe,
  Monitor,
  Database,
  Server,
  Cpu,
  ShieldCheck,
  Clock,
  Mail,
  SquareTerminal,
  RefreshCw,
  CircleCheck,
  CircleX,
  ArrowRight,
} from 'lucide-react'

import StatCard from '../components/StatCard'
import { getDashboard } from '../services/api'

const REFRESH_MS = 30000

// Ikon & warna per item (class Tailwind ditulis utuh supaya terbaca compiler)
const statStyle = {
  users: { icon: Users, color: 'text-orange-500', bg: 'bg-orange-100' },
  domains: { icon: Globe, color: 'text-blue-500', bg: 'bg-blue-100' },
  websites: { icon: Monitor, color: 'text-purple-500', bg: 'bg-purple-100' },
  databases: { icon: Database, color: 'text-gray-700', bg: 'bg-gray-200' },
}

const serviceStyle = {
  web: { icon: Globe, color: 'text-blue-500' },
  database: { icon: Database, color: 'text-green-400' },
  dns: { icon: Server, color: 'text-purple-500' },
  mail: { icon: Mail, color: 'text-pink-600' },
  ssh: { icon: SquareTerminal, color: 'text-slate-600' },
}

const pad = (n) => String(n).padStart(2, '0')
const formatTime = (d, sep) =>
  [d.getHours(), d.getMinutes(), d.getSeconds()].map(pad).join(sep)

const usageColor = (v) =>
  v >= 85 ? 'text-red-600' : v >= 60 ? 'text-[#ABAB1C]' : 'text-[#11DE69]'

function Card({ title, icon: Icon, action, children }) {
  return (
    <section className="bg-white border border-gray-300 rounded-2xl p-5 shadow-md">
      <div className="flex items-center gap-3 mb-4">
        <Icon size={25} className="text-orange-400 shrink-0" />
        <h2 className="font-bold text-lg text-gray-900">{title}</h2>
        {action && <div className="ml-auto">{action}</div>}
      </div>
      {children}
    </section>
  )
}

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [failed, setFailed] = useState(false)
  const [refreshing, setRefreshing] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const result = await getDashboard()
        if (cancelled) return
        setData(result)
        setUpdatedAt(new Date())
        setFailed(false)
      } catch {
        if (!cancelled) setFailed(true)
      } finally {
        if (!cancelled) setRefreshing(false)
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [reloadKey])

  const handleRefresh = () => {
    setRefreshing(true)
    setReloadKey((k) => k + 1)
  }

  const server = data && [
    ['Hostname', data.server.hostname],
    ['Sistem Operasi', data.server.os],
    ['Alamat IP', data.server.ip],
    ['Virtualisasi', data.server.virtualization],
    ['Waktu Pembaruan', updatedAt ? `${formatTime(updatedAt, '.')} WIB` : '-'],
  ]

  return (
    <div className="space-y-6">

      {/* Status data */}
      <div className="flex justify-end items-center gap-3 text-xs flex-wrap">
        <span className="inline-flex items-center gap-2 border border-gray-800 rounded-full px-3 py-1">
          <span className={`w-2.5 h-2.5 rounded-full ${failed ? 'bg-red-500' : 'bg-green-500'}`} />
          Data terakhir diperbarui: {updatedAt ? formatTime(updatedAt, ':') : '--:--:--'} WIB
        </span>

        <button
          onClick={handleRefresh}
          aria-label="Muat ulang data"
          className="w-[30px] h-[30px] grid place-items-center border-[1.5px] border-gray-800 rounded-lg hover:bg-gray-100"
        >
          <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
        </button>

        {failed ? (
          <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-700 rounded-lg px-3 py-1 font-semibold text-[13px]">
            <CircleX size={15} /> Gagal
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 bg-green-300 text-gray-900 rounded-lg px-3 py-1 font-semibold text-[13px]">
            <CircleCheck size={15} className="text-green-700" /> Berhasil
          </span>
        )}
      </div>

      {/* Heading */}
      <div>
        <h1 className="flex items-center gap-3 text-2xl font-semibold text-gray-900">
          <LayoutDashboard size={22} />
          Dashboard
        </h1>
        <p className="text-gray-500 mt-2 text-sm">
          Pantau kondisi server dan layanan anda secara real-time.
        </p>
      </div>

      {!data ? (
        <p className="text-gray-500 text-sm" role="status">
          {failed ? 'Data tidak bisa dimuat. Periksa koneksi ke server lalu coba lagi.' : 'Memuat data...'}
        </p>
      ) : (
        <>
          {/* Statistik */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                       {data.stats.map(({ key, title, value, growth }) => (
              <StatCard
                key={key}
                title={title}
                value={value}
                growth={growth}
                {...statStyle[key]}
              />
            ))}
          </div>

          {/* Informasi server & sumber daya */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <Card
              title="Informasi Server"
              icon={Server}
              action={
                <span className="bg-orange-200 text-gray-800 px-5 py-1.5 rounded-lg text-sm">
                  {data.server.os}
                </span>
              }
            >
              <dl>
                {server.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-[1fr_1.4fr] py-3.5 border-t-[3px] border-gray-300 text-sm"
                  >
                    <dt>{label}</dt>
                    <dd>: {value}</dd>
                  </div>
                ))}
              </dl>
            </Card>

            <Card title="Penggunaan Sumber Daya" icon={Cpu}>
              <div className="space-y-9 pt-4">
                {data.resources.map((r) => (
                  <div key={r.name} className="grid grid-cols-[75px_1fr_45px] gap-3 items-center">
                    <span className="text-sm">{r.name}</span>

                    <div
                      role="progressbar"
                      aria-label={r.name}
                      aria-valuenow={r.value}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="h-[18px] bg-[#FFE7CC] rounded-full overflow-hidden"
                    >
                      <div
                        className="h-full bg-[#FFAF51] border border-gray-900 rounded-full transition-[width] duration-700"
                        style={{ width: `${r.value}%` }}
                      />
                    </div>

                    <span className={`text-sm font-medium text-right ${usageColor(r.value)}`}>
                      {r.value}%
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Status layanan & aktivitas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <Card title="Status Layanan Server" icon={ShieldCheck}>
              <ul>
                {data.services.map((s) => {
                  const { icon: Icon, color } = serviceStyle[s.key] ?? serviceStyle.ssh
                  return (
                    <li
                      key={s.key}
                      className="flex items-center justify-between py-2.5 border-t-[3px] border-gray-300"
                    >
                      <div className="flex items-center gap-3">
                        <Icon size={25} className={color} />
                        <span className="text-sm">{s.name}</span>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] italic font-bold rounded-full px-3 py-1 ${
                          s.active ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {s.active ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-green-800" />
                        ) : (
                          <CircleX size={12} />
                        )}
                        {s.active ? 'Aktif' : 'Tidak Aktif'}
                      </span>
                    </li>
                  )
                })}
              </ul>
            </Card>

            <Card
              title="Aktivitas Terbaru"
              icon={Clock}
              action={
                <Link
                  to="/activity"
                  className="inline-flex items-center gap-1 text-orange-400 hover:text-orange-600 text-[13px] font-bold"
                >
                  Lihat Semua <ArrowRight size={14} />
                </Link>
              }
            >
              <div className="border border-gray-500 text-sm">
                <div className="grid grid-cols-[110px_1fr] border-b border-gray-500">
                  <div className="bg-gray-100 p-4 border-r border-gray-500 text-center">Waktu</div>
                  <div className="p-4 text-center">{data.activity.time}</div>
                </div>

                <div className="grid grid-cols-[110px_1fr] border-b border-gray-500">
                  <div className="bg-gray-100 p-4 border-r border-gray-500 text-center">Aktivitas</div>
                  <div className="p-4 flex items-center gap-3">
                    <span className="bg-orange-100 text-orange-500 p-1.5 rounded-lg shrink-0">
                      <Users size={18} />
                    </span>
                    {data.activity.text}
                  </div>
                </div>

                <div className="grid grid-cols-[110px_1fr]">
                  <div className="bg-gray-100 p-4 border-r border-gray-500 text-center">Pengguna</div>
                  <div className="p-4 text-center">{data.activity.user}</div>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}