import api from './api'

// Mode dummy dipakai selama backend belum siap (sama seperti api.js).
const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const STORAGE_KEY = 'nexhost_auth'
const PW_KEY = 'nexhost_dummy_pw'

// Akun dummy untuk pengujian
const DUMMY_USER = { username: 'admin', password: 'admin123', name: 'Admin', role: 'admin' }

// Password dummy (bisa diubah lewat halaman Profil)
const dummyPassword = () => localStorage.getItem(PW_KEY) ?? DUMMY_USER.password

function read() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) // null jika kosong
  } catch {
    return null
  }
}

export const isLoggedIn = () => Boolean(read()?.token)
export const getUser = () => read()?.user ?? null
export const getToken = () => read()?.token ?? null

export async function login(username, password) {
  let session

  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500)) // simulasi jaringan
    if (username !== DUMMY_USER.username || password !== dummyPassword()) {
      throw new Error('Username atau password salah.')
    }
    session = {
      token: 'dummy-token',
      user: { username: DUMMY_USER.username, name: DUMMY_USER.name, role: DUMMY_USER.role },
    }
  } else {
    // Backend diharapkan membalas: { token, user }
    const { data } = await api.post('/auth/login', { username, password })
    session = { token: data.token, user: data.user }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
  return session.user
}

export async function changePassword(oldPassword, newPassword) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500))
    if (oldPassword !== dummyPassword()) throw new Error('Password lama salah.')
    localStorage.setItem(PW_KEY, newPassword)
    return
  }
  await api.put('/auth/password', { oldPassword, newPassword })
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY)
}

// Kirim token di setiap request ke backend
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})