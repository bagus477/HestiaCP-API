
function writeString(buffer, value, offset, length) {
  const bytes = new TextEncoder().encode(String(value))
  buffer.set(bytes.slice(0, length), offset)
}

function writeOctal(buffer, value, offset, length) {
  const octal = Math.floor(value).toString(8)
  const text = octal.padStart(length - 1, '0') + '\0'

  writeString(buffer, text, offset, length)
}

function createHeader(name, size) {
  const header = new Uint8Array(512)

  writeString(header, name, 0, 100)
  writeOctal(header, 0o644, 100, 8)
  writeOctal(header, 0, 108, 8)
  writeOctal(header, 0, 116, 8)
  writeOctal(header, size, 124, 12)
  writeOctal(header, Math.floor(Date.now() / 1000), 136, 12)

  header.fill(32, 148, 156)

  writeString(header, '0', 156, 1)
  writeString(header, 'ustar\0', 257, 6)
  writeString(header, '00', 263, 2)

  const checksum = header.reduce((sum, byte) => sum + byte, 0)

  writeString(
    header,
    checksum.toString(8).padStart(6, '0') + '\0 ',
    148,
    8
  )

  return header
}

export function makeTar(files = []) {
  const chunks = []

  for (const file of files) {
    const content =
      typeof file.content === 'string'
        ? new TextEncoder().encode(file.content)
        : new Uint8Array(file.content)

    const header = createHeader(file.name, content.length)

    chunks.push(header)
    chunks.push(content)

    const padding = (512 - (content.length % 512)) % 512

    if (padding > 0) {
      chunks.push(new Uint8Array(padding))
    }
  }

  // Penanda akhir arsip TAR
  chunks.push(new Uint8Array(1024))

  return new Blob(chunks, {
    type: 'application/x-tar',
  })
}
