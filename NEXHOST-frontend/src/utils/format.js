// 1229 -> "1.2 GB", 350 -> "350 MB"
export const formatSize = (mb) =>
  mb >= 1024 ? `${parseFloat((mb / 1024).toFixed(1))} GB` : `${Math.round(mb)} MB`

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

// "2026-11-28" -> "28 Nov 2026"
export function formatDateLong(iso) {
  const [y, m, d] = iso.split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1]} ${y}`
}

// Memicu unduhan file dari data di browser
export function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}