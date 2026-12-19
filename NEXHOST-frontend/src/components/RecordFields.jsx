import { useState } from 'react'
import { ChevronDown } from 'lucide-react'

import { RECORD_TYPES, humanTtl } from '../services/dns'

const input =
  'w-full border border-gray-900 rounded-lg px-4 text-sm text-gray-900 bg-white outline-none placeholder:text-gray-500 focus:border-[#F59E0B] focus:ring-[3px] focus:ring-[#F59E0B]/20 disabled:bg-gray-100 disabled:text-gray-500'

const valuePlaceholder = {
  A: '(contoh) 192.168.1.10',
  AAAA: '(contoh) 2001:db8::1',
  CNAME: '(contoh) contoh.com',
  MX: '(contoh) mail.contoh.com',
  TXT: '(contoh) v=spf1 mx -all',
}

// Dropdown tipe record dengan penjelasan tiap tipe (sesuai desain)
function RecordTypeSelect({ id, label, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const index = RECORD_TYPES.findIndex((t) => t.value === value)
  const count = RECORD_TYPES.length

  const pick = (v) => {
    onChange(v)
    setOpen(false)
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape') return setOpen(false)
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) {
        setActive(index)
        return setOpen(true)
      }
      setActive((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + count) % count)
    }
    if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault()
      pick(RECORD_TYPES[active].value)
    }
  }

  return (
    <div className="relative">
      <span id={`${id}-label`} className="block text-sm font-semibold text-gray-950 mb-2">{label}</span>

      <button
        type="button"
        role="combobox"
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onKeyDown={onKeyDown}
        onClick={() => { setActive(index); setOpen(!open) }}
        className={`${input} h-[38px] flex items-center justify-between text-left`}
      >
        {value}
        <ChevronDown size={16} />
      </button>

      {open && (
        <>
          <button type="button" aria-hidden="true" tabIndex={-1} className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <ul id={`${id}-list`} role="listbox" className="absolute z-20 left-0 right-0 bg-white border border-gray-900 rounded-lg overflow-hidden shadow-lg">
            {RECORD_TYPES.map((t, i) => (
              <li key={t.value} role="option" aria-selected={t.value === value}>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => pick(t.value)}
                  onMouseEnter={() => setActive(i)}
                  className={`w-full grid grid-cols-[110px_1fr] text-left px-4 py-2 text-[13px] border-b border-gray-900 last:border-b-0 ${
                    i === active ? 'bg-[#FFB866]' : 'bg-white'
                  }`}
                >
                  <span>{t.value}</span>
                  <span>{t.description}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

/**
 * Kolom isian record DNS.
 * variant "zone"   -> label "Nama (Name)" / "Nilai (Value)", kolom prioritas selalu tampil
 * variant "record" -> label "Name / Host" / "Value / Point To", prioritas hanya untuk MX
 */
export default function RecordFields({ idPrefix, form, onChange, variant = 'zone' }) {
  const isMx = form.type === 'MX'
  const isZone = variant === 'zone'
  const set = (key) => (e) => onChange({ [key]: e.target.value })
  const label = 'block text-sm font-semibold text-gray-950 mb-2'

  return (
    <div className="space-y-4">
      <RecordTypeSelect
        id={`${idPrefix}-type`}
        label={isZone ? 'Tipe Record' : 'Type Record'}
        value={form.type}
        onChange={(type) => onChange({ type, priority: type === 'MX' ? form.priority : '' })}
      />

      <label className="block">
        <span className={label}>{isZone ? 'Nama (Name)' : 'Name / Host'}</span>
        <input value={form.name} onChange={set('name')} placeholder="(contoh) www atau @" autoComplete="off" className={`${input} h-[42px]`} />
      </label>

      <label className="block">
        <span className={label}>{isZone ? 'Nilai (Value)' : 'Value / Point To'}</span>
        <input value={form.value} onChange={set('value')} placeholder={valuePlaceholder[form.type]} autoComplete="off" className={`${input} h-[42px]`} />
      </label>

      <label className="block">
        <span className={label}>TTL (Seconds)</span>
        <input type="number" min="60" max="86400" value={form.ttl} onChange={set('ttl')} placeholder="3600" className={`${input} h-[42px]`} />
        <span className="block mt-1 text-xs text-gray-500">{humanTtl(form.ttl)}</span>
      </label>

      {(isZone || isMx) && (
        <label className="block">
          <span className={label}>Prioritas (Priority)</span>
          <input
            type={isMx ? 'number' : 'text'}
            min="0"
            max="65535"
            value={isMx ? form.priority : ''}
            onChange={set('priority')}
            disabled={!isMx}
            placeholder={isMx ? '(contoh) 10' : `Tidak diperlukan untuk tipe ${form.type}`}
            className={`${input} h-[42px]`}
          />
        </label>
      )}
    </div>
  )
}