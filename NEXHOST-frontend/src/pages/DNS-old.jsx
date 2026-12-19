
import { useState } from 'react'

import {
  GitBranch,
  Globe,
  Server,
  ShieldCheck,
  Plus,
  Search,
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Trash2,
  Edit,
  X
} from 'lucide-react'

const initialZones = [
  {
    domain: 'birdsongcafe.com',
    owner: 'Bagus',
    records: 8,
    status: 'Aktif',
    ip: '192.168.1.10',
    ns1: 'ns1.birdsongcafe.com',
    ns2: 'ns2.birdsongcafe.com',
    entries: [
      { type: 'A', name: '@', value: '192.168.1.10', ttl: 3600 },
      { type: 'CNAME', name: 'www', value: 'birdsongcafe.com', ttl: 3600 },
      { type: 'MX', name: '@', value: 'mail.birdsongcafe.com', ttl: 3600 },
      { type: 'A', name: 'mail', value: '192.168.1.20', ttl: 3600 },
    ],
  },
  {
    domain: 'novaro.com',
    owner: 'Yanto',
    records: 12,
    status: 'Aktif',
    ip: '192.168.1.11',
    ns1: 'ns1.novaro.com',
    ns2: 'ns2.novaro.com',
    entries: [],
  },
  {
    domain: 'flowmint.com',
    owner: 'Dani',
    records: 5,
    status: 'Aktif',
    ip: '192.168.1.12',
    ns1: 'ns1.flowmint.com',
    ns2: 'ns2.flowmint.com',
    entries: [],
  },
  {
    domain: 'growlio.com',
    owner: 'Tommy',
    records: 7,
    status: 'Aktif',
    ip: '192.168.1.13',
    ns1: 'ns1.growlio.com',
    ns2: 'ns2.growlio.com',
    entries: [],
  },
]

const recordTypes = [
  { value: 'A', description: 'Menghubungkan domain ke IPv4.' },
  { value: 'AAAA', description: 'Menghubungkan domain ke IPv6.' },
  { value: 'CNAME', description: 'Mengarahkan domain ke domain lain.' },
  { value: 'MX', description: 'Menentukan server penerima email.' },
  { value: 'TXT', description: 'Menyimpan informasi teks DNS.' },
]

function Panel({ children, className = '' }) {
  return (
    <section className={`bg-white border border-gray-300 rounded-xl shadow-sm ${className}`}>
      {children}
    </section>
  )
}

function Heading({ title, subtitle, back }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        {back && (
          <button
            onClick={back}
            className="text-gray-500 hover:text-orange-500"
          >
            <ArrowLeft size={20} />
          </button>
        )}

        <GitBranch className="text-gray-700" size={23} />

        <h1 className="text-2xl font-bold text-gray-900">
          DNS Management
        </h1>

        {title && (
          <>
            <span className="text-gray-400">›</span>
            <span className="font-semibold">{title}</span>
          </>
        )}
      </div>

      <p className="text-gray-500 text-sm mt-2 ml-9">
        {subtitle}
      </p>
    </div>
  )
}

function Field({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="block text-sm font-semibold mb-2">
        {label}
      </label>

      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full h-11 border border-gray-400 rounded-lg px-4 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100"
      />
    </div>
  )
}

export default function DNS() {
  const [zones, setZones] = useState(initialZones)
  const [view, setView] = useState('list')
  const [selectedZone, setSelectedZone] = useState(null)
  const [search, setSearch] = useState('')
  const [recordSearch, setRecordSearch] = useState('')

  const [domain, setDomain] = useState('')
  const [ip, setIp] = useState('')

  const [type, setType] = useState('A')
  const [name, setName] = useState('@')
  const [value, setValue] = useState('')
  const [ttl, setTtl] = useState('3600')
  const [priority, setPriority] = useState('')
  const [newRecords, setNewRecords] = useState([])
  const [recordError, setRecordError] = useState('')

  const filteredZones = zones.filter((zone) =>
    zone.domain.toLowerCase().includes(search.toLowerCase())
  )

  const currentType = recordTypes.find((item) => item.value === type)

  function openZone(zone) {
    setSelectedZone(zone)
    setRecordSearch('')
    setView('detail')
  }

  function resetForm() {
    setDomain('')
    setIp('')
    setType('A')
    setName('@')
    setValue('')
    setTtl('3600')
    setPriority('')
    setNewRecords([])
    setRecordError('')
  }

  function addRecord() {
    if (!name.trim() || !value.trim() || Number(ttl) <= 0) {
      setRecordError('Lengkapi nama, nilai, dan TTL dengan benar.')
      return
    }

    if (type === 'MX' && priority !== '' && Number(priority) < 0) {
      setRecordError('Prioritas MX tidak boleh negatif.')
      return
    }

    setNewRecords([
      ...newRecords,
      {
        type,
        name,
        value,
        ttl: Number(ttl),
        priority: type === 'MX' ? priority : null,
      },
    ])

    setName('@')
    setValue('')
    setPriority('')
    setRecordError('')
  }

  function saveZone() {
    if (!domain.trim() || !ip.trim()) {
      setRecordError('Nama domain dan IP Address wajib diisi.')
      return
    }

    const exists = zones.some(
      (zone) => zone.domain.toLowerCase() === domain.toLowerCase()
    )

    if (exists) {
      setRecordError('Domain tersebut sudah terdaftar.')
      return
    }

    const zone = {
      domain,
      owner: 'Admin',
      records: newRecords.length,
      status: 'Aktif',
      ip,
      ns1: `ns1.${domain}`,
      ns2: `ns2.${domain}`,
      entries: newRecords,
    }

    setZones([...zones, zone])
    setSelectedZone(zone)
    resetForm()
    setView('list')
  }

  function saveRecord() {
    if (!selectedZone) return

    if (!name.trim() || !value.trim() || Number(ttl) <= 0) {
      setRecordError('Lengkapi nama, nilai, dan TTL dengan benar.')
      return
    }

    const updated = {
      ...selectedZone,
      entries: [
        ...selectedZone.entries,
        { type, name, value, ttl: Number(ttl), priority },
      ],
      records: selectedZone.records + 1,
    }

    setZones(zones.map((zone) =>
      zone.domain === updated.domain ? updated : zone
    ))

    setSelectedZone(updated)
    setRecordSearch('')
    resetForm()
    setView('detail')
  }

  function removeRecord(index) {
    const updated = {
      ...selectedZone,
      entries: selectedZone.entries.filter((_, i) => i !== index),
      records: Math.max(0, selectedZone.records - 1),
    }

    setZones(zones.map((zone) =>
      zone.domain === updated.domain ? updated : zone
    ))

    setSelectedZone(updated)
  }

  // FORM TAMBAH DNS ZONE
  if (view === 'addZone') {
    return (
      <div>
        <Heading
          title="Menambahkan DNS"
          subtitle="Kembali ke menu DNS Management"
          back={() => setView('list')}
        />

        <div className="flex items-center gap-3 mb-4">
          <GitBranch className="text-orange-400" size={23} />
          <h2 className="font-bold text-lg">Tambah DNS Zone</h2>
        </div>

        <Panel className="p-6 max-w-[850px]">
          <div className="space-y-5">
            <Field
              label="Nama Domain"
              placeholder="(contoh) Ready.com"
              value={domain}
              onChange={setDomain}
            />

            <Field
              label="IP Address"
              placeholder="(contoh) 192.168.1.10"
              value={ip}
              onChange={setIp}
            />

            <div className="border rounded-lg p-4 space-y-4">
              <div>
                <h3 className="font-bold">DNS Records</h3>
                <p className="text-xs text-gray-400">
                  Tambahkan tipe, nama, nilai, TTL, dan prioritas jika diperlukan.
                </p>
              </div>

              <RecordFields
                type={type}
                setType={setType}
                name={name}
                setName={setName}
                value={value}
                setValue={setValue}
                ttl={ttl}
                setTtl={setTtl}
                priority={priority}
                setPriority={setPriority}
              />

              <button
                onClick={addRecord}
                className="w-full bg-orange-400 hover:bg-orange-500 text-white rounded-lg h-10 flex items-center justify-center gap-2"
              >
                <Plus size={18} /> Tambah Record
              </button>

              {newRecords.length > 0 && (
                <div className="text-sm space-y-2">
                  <p className="font-semibold">Record yang ditambahkan:</p>
                  {newRecords.map((record, index) => (
                    <div key={index} className="flex justify-between border-b py-2">
                      <span>{record.type} · {record.name} · {record.value}</span>
                      <button
                        onClick={() => setNewRecords(newRecords.filter((_, i) => i !== index))}
                        className="text-red-500"
                        aria-label="Hapus record"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {recordError && (
              <p className="text-sm text-red-600">{recordError}</p>
            )}

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  resetForm()
                  setView('list')
                }}
                className="bg-gray-200 px-6 py-2 rounded-lg"
              >
                Batal
              </button>

              <button
                onClick={saveZone}
                className="bg-orange-400 hover:bg-orange-500 text-white px-6 py-2 rounded-lg"
              >
                Simpan DNS Zone
              </button>
            </div>
          </div>
        </Panel>
      </div>
    )
  }

  // FORM TAMBAH DNS RECORD
  if (view === 'addRecord') {
    return (
      <div>
        <Heading
          title="Menambahkan Record"
          subtitle="Kembali ke menu kelola DNS"
          back={() => setView('detail')}
        />

        <div className="flex items-center gap-3 mb-4">
          <GitBranch className="text-orange-400" size={23} />
          <h2 className="font-bold text-lg">Tambah Record</h2>
        </div>

        <Panel className="p-6 max-w-[850px] space-y-5">
          <RecordFields
            type={type}
            setType={setType}
            name={name}
            setName={setName}
            value={value}
            setValue={setValue}
            ttl={ttl}
            setTtl={setTtl}
            priority={priority}
            setPriority={setPriority}
          />

          {recordError && (
            <p className="text-sm text-red-600">{recordError}</p>
          )}

          <div className="flex justify-end gap-3">
            <button
              onClick={() => {
                resetForm()
                setView('detail')
              }}
              className="bg-gray-200 px-6 py-2 rounded-lg"
            >
              Batal
            </button>

            <button
              onClick={saveRecord}
              className="bg-orange-400 hover:bg-orange-500 text-white px-6 py-2 rounded-lg"
            >
              Simpan Record
            </button>
          </div>
        </Panel>
      </div>
    )
  }

  // DETAIL DNS ZONE
  if (view === 'detail' && selectedZone) {
    const visibleRecords = selectedZone.entries.filter((record) =>
      `${record.type} ${record.name} ${record.value}`
        .toLowerCase()
        .includes(recordSearch.toLowerCase())
    )

    return (
      <div>
        <Heading
          title="Menu kelola DNS"
          subtitle="Kembali ke menu DNS Management"
          back={() => setView('list')}
        />

        <div className="flex items-center gap-3 mb-4">
          <GitBranch className="text-orange-400" size={23} />
          <h2 className="font-bold text-lg">Kelola DNS Zone</h2>
        </div>

        <Panel className="p-6">
          <h3 className="font-bold mb-4">Informasi Domain</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              ['Nama Domain', selectedZone.domain],
              ['Status DNS', selectedZone.status],
              ['Nameserver 1', selectedZone.ns1],
              ['Nameserver 2', selectedZone.ns2],
            ].map(([label, val]) => (
              <div key={label} className="border rounded-lg p-4">
                <p className="font-semibold text-sm mb-3">{label}</p>
                <p className="text-sm text-gray-600 flex items-center gap-2">
                  {label === 'Status DNS' && (
                    <CheckCircle className="text-orange-500" size={17} />
                  )}
                  {val}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-between items-center gap-3 mt-7 mb-4">
            <h3 className="font-bold">DNS Records</h3>

            <div className="flex gap-3">
              <div className="border rounded-full flex items-center px-3">
                <Search size={16} className="text-gray-400" />
                <input
                  value={recordSearch}
                  onChange={(e) => setRecordSearch(e.target.value)}
                  placeholder="Cari record..."
                  className="px-2 py-2 text-sm outline-none w-40"
                />
              </div>

              <button
                onClick={() => {
                  resetForm()
                  setView('addRecord')
                }}
                className="bg-orange-400 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
              >
                <Plus size={17} /> Tambah Record
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-gray-50">
                  {['Type', 'Name', 'Value', 'TTL', 'Aksi'].map((heading) => (
                    <th key={heading} className="border border-gray-400 p-3 text-left">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleRecords.map((record, index) => (
                  <tr key={`${record.type}-${record.name}-${index}`}>
                    <td className="border border-gray-300 p-3">{record.type}</td>
                    <td className="border border-gray-300 p-3">{record.name}</td>
                    <td className="border border-gray-300 p-3">{record.value}</td>
                    <td className="border border-gray-300 p-3">{record.ttl}</td>
                    <td className="border border-gray-300 p-3">
                      <button
                        onClick={() => removeRecord(selectedZone.entries.indexOf(record))}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Hapus record"
                      >
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}

                {visibleRecords.length === 0 && (
                  <tr>
                    <td colSpan="5" className="text-center p-6 text-gray-400">
                      Tidak ada record yang cocok.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="text-sm text-gray-500 mt-5">
            Menampilkan {visibleRecords.length} record
          </p>
        </Panel>
      </div>
    )
  }

  // HALAMAN DNS MANAGEMENT
  return (
    <div className="space-y-6">
      <Heading
        subtitle="Kelola DNS zone dan records domain."
      />

      {/* DNS Summary */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_1fr_1.8fr] gap-4">

        <Panel className="p-4">
          <p className="text-sm text-gray-500 font-semibold">
            Total Zone
          </p>
          <div className="flex items-center gap-4 mt-3">
            <Globe size={29} className="text-blue-500" />
            <span className="text-3xl font-bold">{zones.length}</span>
          </div>
        </Panel>

        <Panel className="p-4">
          <p className="text-sm text-gray-500 font-semibold">
            Total Records
          </p>
          <div className="flex items-center gap-4 mt-3">
            <Server size={29} className="text-purple-500" />
            <span className="text-3xl font-bold">
              {zones.reduce((sum, zone) => sum + zone.records, 0)}
            </span>
          </div>
        </Panel>

        <Panel className="p-4 flex flex-wrap justify-between gap-4">
          <div>
            <span className="bg-green-100 text-green-700 rounded-full px-4 py-1 text-sm font-semibold">
              ● Aktif
            </span>
            <h3 className="font-bold mt-3">DNS Server Status</h3>
            <p className="text-xs text-gray-500 mt-1">
              Layanan DNS berjalan normal dan siap digunakan.
            </p>
            <div className="text-sm mt-3 space-y-2">
              <p>Primary Nameserver: <b>ns1.nexhost.id</b></p>
              <p>Secondary Nameserver: <b>ns2.nexhost.id</b></p>
            </div>
          </div>
          <ShieldCheck size={62} className="text-orange-400 self-center" />
        </Panel>
      </div>

      {/* DNS Zone List */}
      <Panel className="p-5">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">
          <div className="flex items-center gap-3">
            <GitBranch className="text-orange-400" size={23} />
            <h2 className="font-bold text-lg">Daftar DNS Zone</h2>
          </div>

          <div className="border rounded-full flex items-center px-3">
            <Search size={16} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama domain..."
              className="px-2 py-2 text-sm outline-none w-44"
            />
          </div>
        </div>

        <button
          onClick={() => {
            resetForm()
            setView('addZone')
          }}
          className="w-full h-11 bg-orange-400 hover:bg-orange-500 text-white rounded-lg flex items-center justify-center gap-2 font-semibold mb-6"
        >
          <Plus size={18} /> Tambah DNS Zone
        </button>

        <div className="space-y-5">
          {filteredZones.map((zone) => (
            <div
              key={zone.domain}
              className="border border-gray-400 rounded-lg p-4 shadow-sm flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="bg-blue-100 text-blue-600 p-2 rounded-lg">
                  <Globe size={22} />
                </div>

                <div>
                  <h3 className="font-bold text-base">
                    {zone.domain}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {zone.owner}
                  </p>
                  <p className="text-xs text-gray-600 mt-4">
                    {zone.records} Records
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-4 shrink-0">
                <span className="bg-green-400 text-green-950 text-xs font-semibold px-5 py-1 rounded-full">
                  {zone.status}
                </span>

                <button
                  onClick={() => openZone(zone)}
                  className="border border-orange-300 text-orange-600 hover:bg-orange-50 rounded-lg px-4 py-1 text-sm flex items-center gap-2"
                >
                  Kelola <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ))}

          {filteredZones.length === 0 && (
            <p className="text-center text-gray-400 py-8">
              Domain tidak ditemukan.
            </p>
          )}
        </div>

        <p className="text-sm text-gray-500 mt-6">
          Menampilkan {filteredZones.length} dari {zones.length} DNS Zone
        </p>
      </Panel>
    </div>
  )
}

function RecordFields({
  type,
  setType,
  name,
  setName,
  value,
  setValue,
  ttl,
  setTtl,
  priority,
  setPriority,
}) {
  const selected = recordTypes.find((item) => item.value === type)

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-semibold mb-2">
          Tipe Record
        </label>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full h-11 border border-gray-400 rounded-lg px-3 text-sm bg-white"
        >
          {recordTypes.map((item) => (
            <option key={item.value} value={item.value}>
              {item.value} — {item.description}
            </option>
          ))}
        </select>

        <p className="text-xs text-gray-400 mt-2">
          {selected.description}
        </p>
      </div>

      <Field
        label="Nama (Name)"
        placeholder="(contoh) www atau @"
        value={name}
        onChange={setName}
      />

      <Field
        label="Nilai (Value)"
        placeholder="(contoh) 192.168.1.10"
        value={value}
        onChange={setValue}
      />

      <Field
        label="TTL (Seconds)"
        type="number"
        value={ttl}
        onChange={setTtl}
        placeholder="3600"
      />

      <p className="text-xs text-gray-400 -mt-4">
        3600 detik = 1 jam
      </p>

      {type === 'MX' && (
        <Field
          label="Prioritas (Priority)"
          type="number"
          value={priority}
          onChange={setPriority}
          placeholder="10"
        />
      )}
    </div>
  )
}
