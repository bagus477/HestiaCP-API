import React, { useMemo, useState } from "react";
import "./index.css";

const menuItems = [
  ["Dashboard", "dashboard"],
  ["Users", "users"],
  ["Website", "globe"],
  ["DNS", "network"],
  ["Mail", "mail"],
  ["Database", "database"],
  ["Backups", "archive"],
];

function Icon({ name, size = 22, strokeWidth = 2.2 }) {
  const common = {
    width: size, height: size, viewBox: "0 0 24 24",
    fill: "none", stroke: "currentColor", strokeWidth,
    strokeLinecap: "round", strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    dashboard: <><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="9.5" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    globe: <><circle cx="12" cy="12" r="9.5"/><path d="M2.8 12h18.4M12 2.5a15 15 0 0 1 0 19M12 2.5a15 15 0 0 0 0 19"/></>,
    network: <><circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M8.5 16.5 15.5 8M6 15V5m0 0 3 3M6 5 3 8"/></>,
    mail: <><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><path d="m3.5 6 8.5 7 8.5-7"/></>,
    database: <><ellipse cx="12" cy="5" rx="8.5" ry="3"/><path d="M3.5 5v14c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3V5M3.5 12c0 1.7 3.8 3 8.5 3s8.5-1.3 8.5-3"/></>,
    archive: <><rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8M10 12h4"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    help: <><circle cx="12" cy="12" r="9.5"/><path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-1.2 1.1-2 1.5-2 3M12 17.5h.01"/></>,
    user: <><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9a7 7 0 0 1 12-2L20 12M4 12l2.5 5a7 7 0 0 0 12-2"/></>,
    server: <><rect x="3" y="3" width="18" height="7" rx="1.5"/><rect x="3" y="14" width="18" height="7" rx="1.5"/><path d="M7 6.5h.01M7 17.5h.01M11 6.5h6M11 17.5h6"/></>,
    cpu: <><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1.5v3M15 1.5v3M9 19.5v3M15 19.5v3M1.5 9h3M1.5 15h3M19.5 9h3M19.5 15h3M10 10h4v4h-4z"/></>,
    shield: <><path d="M12 2.5 21 6v6c0 5.1-3.7 8.3-9 10-5.3-1.7-9-4.9-9-10V6z"/><path d="m8 12 2.5 2.5L16 9"/></>,
    clock: <><circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    check: <><path d="m5 12 4 4L19 6"/></>,
    monitor: <><rect x="3" y="3" width="18" height="14" rx="2"/><path d="M8 21h8M12 17v4M8 9l3 3 5-5"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    trash: <><path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 10v7M14 10v7"/></>,
    copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></>,
  };

  return <svg {...common}>{paths[name] || paths.dashboard}</svg>;
}

function Brand({ dark = false }) {
  return (
    <div className={`brand ${dark ? "brand-dark" : ""}`}>
      <img
        src={dark ? "/nexhost-logo-orange.svg" : "/nexhost-logo.svg"}
        alt="Logo NexHost"
      />
      <span>NexHost</span>
    </div>
  );
}

function Header() {
  const [query, setQuery] = useState("");

  return (
    <header className="topbar">
      <Brand />

      <label className="top-search">
        <Icon name="search" size={22} />
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search..."
        />
      </label>

      <div className="top-actions">
        <button aria-label="Notifikasi" className="top-icon notification">
          <Icon name="bell" size={23}/>
          <i />
        </button>

        <button aria-label="Bantuan" className="top-icon">
          <Icon name="help" size={23}/>
        </button>

        <button aria-label="Profil" className="profile-button">
          <Icon name="user" size={20}/>
        </button>
      </div>
    </header>
  );
}

function Sidebar({ page, setPage }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-title">MAIN MENU</div>

      <nav>
        {menuItems.map(([label, icon]) => (
          <button
            key={label}
            onClick={() =>
              (label === "Dashboard" || label === "DNS") && setPage(label)
            }
            className={`sidebar-link ${page === label ? "active" : ""}`}
            title={label}
          >
            <Icon name={icon} size={25}/>
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}

function SectionHeading({ icon, children, action }) {
  return (
    <div className="section-heading">
      <div className="section-heading-title">
        <Icon name={icon} size={29}/>
        <h2>{children}</h2>
      </div>
      {action}
    </div>
  );
}

const stats = [
  { title: "Total Pengguna", value: "120", growth: "+2%", icon: "users", tone: "orange" },
  { title: "Domain Web", value: "150", growth: "+1%", icon: "globe", tone: "blue" },
  { title: "Website Aktif", value: "15", growth: "+8%", icon: "monitor", tone: "purple" },
  { title: "Total Database", value: "85", growth: "+6%", icon: "database", tone: "gray" },
];

function StatCard({ item }) {
  return (
    <article className="stat-card">
      <h3>{item.title}</h3>

      <div className="stat-bottom">
        <strong>{item.value}</strong>
        <span className="growth">
          <span className="up-arrow">↑</span>
          {item.growth}
        </span>
        <span className={`stat-icon ${item.tone}`}>
          <Icon name={item.icon} size={25}/>
        </span>
      </div>
    </article>
  );
}

const resources = [
  ["CPU", 62],
  ["RAM", 76],
  ["Disk", 46],
  ["Jaringan", 42],
];

function ResourceCard() {
  return (
    <section className="panel resource-panel">
      <SectionHeading icon="cpu">
        Penggunaan Sumber Daya
      </SectionHeading>

      <div className="resource-list">
        {resources.map(([label, value]) => (
          <div className="resource-row" key={label}>
            <span>{label}</span>

            <div className="progress-track">
              <div
                className="progress-value"
                style={{ width: `${value}%` }}
              />
            </div>

            <strong>{value}%</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

const serverRows = [
  ["Hostname", "server.nexhost.local"],
  ["Sistem Operasi", "Debian 12"],
  ["Alamat IP", "192.168.1.10"],
  ["Virtualisasi", "KVM"],
  ["Waktu Pembaruan", "16.45.20 WIB"],
];

function ServerCard() {
  return (
    <section className="panel server-panel">
      <SectionHeading icon="server">
        Informasi Server
      </SectionHeading>

      <span className="os-badge">Debian 12</span>

      <div className="server-rows">
        {serverRows.map(([label, value]) => (
          <div className="server-row" key={label}>
            <span>{label}</span>
            <span className="server-colon">:</span>
            <span>{value}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

const services = [
  ["Web Server", "globe", "green", "Aktif"],
  ["Database", "database", "green", "Aktif"],
  ["DNS Server", "server", "green", "Aktif"],
  ["Mail Server", "mail", "red", "Tidak Aktif"],
  ["SSH Service", "terminal", "green", "Aktif"],
];

function ServiceIcon({ name }) {
  if (name === "terminal") {
    return <span className="terminal-icon">›_</span>;
  }

  return <Icon name={name} size={32}/>;
}

function StatusCard() {
  return (
    <section className="panel status-panel">
      <SectionHeading icon="shield">
        Status Layanan Server
      </SectionHeading>

      <div className="service-list">
        {services.map(([label, icon, state, text]) => (
          <div className="service-row" key={label}>
            <span className={`service-symbol ${icon}`}>
              <ServiceIcon name={icon}/>
            </span>

            <span className="service-name">{label}</span>

            <span className={`status-pill ${state}`}>
              <span className="status-dot">
                {state === "red" ? "×" : "•"}
              </span>
              {text}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ActivityCard() {
  return (
    <section className="panel activity-panel">
      <SectionHeading
        icon="clock"
        action={
          <button className="text-action">
            Lihat Semua <Icon name="arrow" size={17}/>
          </button>
        }
      >
        Aktivitas Terbaru
      </SectionHeading>

      <div className="activity-table">
        <div className="activity-row">
          <div>Waktu</div>
          <div>22/11/2026, 16:40:12</div>
        </div>

        <div className="activity-row">
          <div>Aktivitas</div>
          <div className="activity-description">
            <span className="activity-user">
              <Icon name="users" size={23}/>
            </span>
            Pengguna baru<br/>ditambahkan
          </div>
        </div>

        <div className="activity-row">
          <div>Pengguna</div>
          <div>Admin</div>
        </div>
      </div>
    </section>
  );
}

function Dashboard() {
  const [refreshed, setRefreshed] = useState(false);

  return (
    <main className="main-content">
      <div className="dashboard-toolbar">
        <span className="last-updated">
          <i/>
          Data terakhir diperbarui: 16:45:20 WIB
        </span>

        <button
          className="refresh-button"
          onClick={() => {
            setRefreshed(true);
            setTimeout(() => setRefreshed(false), 1500);
          }}
          aria-label="Refresh"
        >
          <Icon name="refresh" size={20}/>
        </button>

        <span className="success-label">
          <span><Icon name="check" size={17}/></span>
          {refreshed ? "Diperbarui" : "Berhasil"}
        </span>
      </div>

      <div className="page-intro">
        <div className="page-title">
          <Icon name="dashboard" size={31}/>
          <h1>Dashboard</h1>
        </div>

        <p>Pantau kondisi server dan layanan anda secara real-time.</p>
      </div>

      <div className="stats-grid">
        {stats.map(item => (
          <StatCard key={item.title} item={item}/>
        ))}
      </div>

      <div className="dashboard-grid top-grid">
        <ServerCard/>
        <ResourceCard/>
      </div>

      <div className="dashboard-grid bottom-grid">
        <StatusCard/>
        <ActivityCard/>
      </div>
    </main>
  );
}

// ========================
// DNS MANAGEMENT
// ========================

const initialZones = [
  { domain: "birdsongcafe.com", status: "Aktif", records: 8, updated: "22/11/2026" },
  { domain: "nexhost.id", status: "Aktif", records: 12, updated: "21/11/2026" },
  { domain: "example.net", status: "Nonaktif", records: 5, updated: "18/11/2026" },
];

const initialRecords = [
  { type: "A", name: "@", value: "192.168.1.10", ttl: "14400", priority: "-", status: "Aktif" },
  { type: "A", name: "www", value: "192.168.1.10", ttl: "14400", priority: "-", status: "Aktif" },
  { type: "CNAME", name: "mail", value: "birdsongcafe.com", ttl: "14400", priority: "-", status: "Aktif" },
  { type: "MX", name: "@", value: "mail.birdsongcafe.com", ttl: "14400", priority: "10", status: "Aktif" },
  { type: "TXT", name: "@", value: "v=spf1 include:mail.birdsongcafe.com ~all", ttl: "14400", priority: "-", status: "Aktif" },
];

function DNSPage() {
  const [zones, setZones] = useState(initialZones);
  const [selected, setSelected] = useState("birdsongcafe.com");
  const [records, setRecords] = useState(initialRecords);
  const [search, setSearch] = useState("");
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [showRecordForm, setShowRecordForm] = useState(false);
  const [zoneName, setZoneName] = useState("");

  const [recordForm, setRecordForm] = useState({
    type: "A",
    name: "",
    value: "",
    ttl: "14400",
    priority: "-",
  });

  const filtered = useMemo(
    () => records.filter(record =>
      `${record.type} ${record.name} ${record.value}`
        .toLowerCase()
        .includes(search.toLowerCase())
    ),
    [records, search]
  );

  function addZone(e) {
    e.preventDefault();

    const clean = zoneName.trim().toLowerCase();

    if (!clean || zones.some(zone => zone.domain === clean)) {
      return;
    }

    setZones([
      ...zones,
      {
        domain: clean,
        status: "Aktif",
        records: 0,
        updated: "10/12/2026",
      },
    ]);

    setSelected(clean);
    setZoneName("");
    setShowZoneForm(false);
    setRecords([]);
  }

  function addRecord(e) {
    e.preventDefault();

    if (!recordForm.name.trim() || !recordForm.value.trim()) {
      return;
    }

    setRecords([
      ...records,
      { ...recordForm, status: "Aktif" },
    ]);

    setZones(zones.map(zone =>
      zone.domain === selected
        ? {
            ...zone,
            records: zone.records + 1,
            updated: "10/12/2026",
          }
        : zone
    ));

    setRecordForm({
      type: "A",
      name: "",
      value: "",
      ttl: "14400",
      priority: "-",
    });

    setShowRecordForm(false);
  }

  function deleteRecord(index) {
    setRecords(records.filter((_, i) => i !== index));

    setZones(zones.map(zone =>
      zone.domain === selected
        ? { ...zone, records: Math.max(0, zone.records - 1) }
        : zone
    ));
  }

  return (
    <main className="main-content dns-content">
      <div className="page-intro dns-intro">
        <div className="page-title">
          <Icon name="network" size={31}/>
          <h1>DNS Management</h1>
        </div>

        <p>Kelola DNS Zone dan DNS Records domain Anda.</p>
      </div>

      <div className="dns-toolbar">
        <div className="dns-toolbar-title">
          <h2>DNS Zone</h2>
          <span className="count-badge">{zones.length} Zone</span>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowZoneForm(true)}
        >
          <Icon name="plus" size={18}/>
          Tambah DNS Zone
        </button>
      </div>

      <section className="panel zone-panel">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Status</th>
                <th>DNS Records</th>
                <th>Terakhir Diperbarui</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {zones.map(zone => (
                <tr
                  key={zone.domain}
                  className={selected === zone.domain ? "selected-row" : ""}
                >
                  <td>
                    <button
                      className="domain-link"
                      onClick={() => {
                        setSelected(zone.domain);
                        setRecords(
                          zone.domain === "birdsongcafe.com"
                            ? initialRecords
                            : []
                        );
                      }}
                    >
                      {zone.domain}
                    </button>
                  </td>

                  <td>
                    <span className={`table-status ${zone.status === "Aktif" ? "green" : "red"}`}>
                      {zone.status}
                    </span>
                  </td>

                  <td>{zone.records}</td>
                  <td>{zone.updated}</td>

                  <td>
                    <button
                      className="small-action"
                      onClick={() => setSelected(zone.domain)}
                      title="Lihat detail"
                    >
                      <Icon name="arrow" size={18}/>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dns-detail-heading">
        <div>
          <h2>DNS Records</h2>
          <p>
            Domain terpilih: <strong>{selected}</strong>
          </p>
        </div>

        <button
          className="primary-button"
          onClick={() => setShowRecordForm(true)}
        >
          <Icon name="plus" size={18}/>
          Tambah Record
        </button>
      </div>

      <section className="panel records-panel">
        <div className="records-toolbar">
          <div className="record-summary">
            Daftar record untuk <strong>{selected}</strong>
          </div>

          <label className="record-search">
            <Icon name="search" size={18}/>
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari record..."
            />
          </label>
        </div>

        <div className="table-scroll">
          <table className="data-table records-table">
            <thead>
              <tr>
                <th>Tipe</th>
                <th>Nama</th>
                <th>Nilai / Tujuan</th>
                <th>TTL</th>
                <th>Prioritas</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map(record => {
                const index = records.indexOf(record);

                return (
                  <tr key={`${record.type}-${record.name}-${index}`}>
                    <td>
                      <span className={`record-type type-${record.type.toLowerCase()}`}>
                        {record.type}
                      </span>
                    </td>

                    <td>{record.name}</td>
                    <td className="record-value">{record.value}</td>
                    <td>{record.ttl}</td>
                    <td>{record.priority}</td>

                    <td>
                      <span className="table-status green">
                        {record.status}
                      </span>
                    </td>

                    <td>
                      <button
                        className="small-action danger-action"
                        onClick={() => deleteRecord(index)}
                        title="Hapus record"
                      >
                        <Icon name="trash" size={17}/>
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="empty-state">
                    Belum ada DNS record untuk domain ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel nameserver-panel">
        <SectionHeading icon="server">
          Nameserver
        </SectionHeading>

        <div className="nameserver-list">
          <div>
            <span>Nameserver 1</span>
            <strong>ns1.nexhost.id</strong>
            <button onClick={() => navigator.clipboard?.writeText("ns1.nexhost.id")}>
              <Icon name="copy" size={16}/>
              Salin
            </button>
          </div>

          <div>
            <span>Nameserver 2</span>
            <strong>ns2.nexhost.id</strong>
            <button onClick={() => navigator.clipboard?.writeText("ns2.nexhost.id")}>
              <Icon name="copy" size={16}/>
              Salin
            </button>
          </div>
        </div>
      </section>

      {showZoneForm && (
        <Modal
          title="Tambah DNS Zone"
          onClose={() => setShowZoneForm(false)}
        >
          <form onSubmit={addZone} className="modal-form">
            <label>
              Nama domain
              <input
                value={zoneName}
                onChange={e => setZoneName(e.target.value)}
                placeholder="contoh.com"
                required
              />
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowZoneForm(false)}
              >
                Batal
              </button>

              <button className="primary-button">
                Simpan Zone
              </button>
            </div>
          </form>
        </Modal>
      )}

      {showRecordForm && (
        <Modal
          title="Tambah DNS Record"
          onClose={() => setShowRecordForm(false)}
        >
          <form onSubmit={addRecord} className="modal-form">
            <label>
              Tipe record
              <select
                value={recordForm.type}
                onChange={e =>
                  setRecordForm({ ...recordForm, type: e.target.value })
                }
              >
                {["A", "AAAA", "CNAME", "MX", "TXT", "NS"].map(type => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>

            <label>
              Nama / Host
              <input
                value={recordForm.name}
                onChange={e =>
                  setRecordForm({ ...recordForm, name: e.target.value })
                }
                placeholder="www atau @"
                required
              />
            </label>

            <label>
              Nilai / Tujuan
              <input
                value={recordForm.value}
                onChange={e =>
                  setRecordForm({ ...recordForm, value: e.target.value })
                }
                placeholder="Alamat IP atau hostname"
                required
              />
            </label>

            <div className="modal-two">
              <label>
                TTL
                <input
                  value={recordForm.ttl}
                  onChange={e =>
                    setRecordForm({ ...recordForm, ttl: e.target.value })
                  }
                />
              </label>

              <label>
                Prioritas
                <input
                  value={recordForm.priority}
                  onChange={e =>
                    setRecordForm({ ...recordForm, priority: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setShowRecordForm(false)}
              >
                Batal
              </button>

              <button className="primary-button">
                Simpan Record
              </button>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}

function Modal({ title, children, onClose }) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={e =>
        e.target === e.currentTarget && onClose()
      }
    >
      <section className="modal">
        <div className="modal-header">
          <h2>{title}</h2>
          <button onClick={onClose} aria-label="Tutup">×</button>
        </div>

        {children}
      </section>
    </div>
  );
}

function Login({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(e) {
    e.preventDefault();

    if (!username.trim() || !password.trim()) {
      setError("Masukkan username dan password.");
      return;
    }

    onLogin();
  }

  return (
    <div className="login-page">
      <section className="login-left">
        <Brand/>
        <p>Kelola hosting Anda<br/>dengan lebih mudah!</p>

        <div className="login-illustration">
          <img
            src="/server-cloud.svg"
            alt="Ilustrasi cloud server NexHost"
          />
        </div>
      </section>

      <section className="login-right">
        <div className="login-form-wrap">
          <Brand dark/>

          <h1>Selamat Datang!</h1>
          <p>Masuk untuk melanjutkan ke panel Anda</p>

          <form onSubmit={submit}>
            <label>
              Username
              <div className="login-input">
                <Icon name="user" size={23}/>
                <input
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Masukkan username Anda"
                />
              </div>
            </label>

            <label>
              Password
              <div className="login-input">
                <Icon name="shield" size={23}/>
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                />
              </div>
            </label>

            {error && <small className="form-error">{error}</small>}

            <button className="login-submit">
              Masuk <Icon name="arrow" size={22}/>
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("Dashboard");
  const [loggedIn, setLoggedIn] = useState(true);

  return loggedIn ? (
    <div className="app-shell">
      <Header/>
      <Sidebar page={page} setPage={setPage}/>
      {page === "DNS" ? <DNSPage/> : <Dashboard/>}
    </div>
  ) : (
    <Login onLogin={() => setLoggedIn(true)}/>
  );
}