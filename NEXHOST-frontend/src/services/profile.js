import api from './api'
import { getUser } from './auth'

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'
const KEY = 'nexhost_profile'

function defaults() {
  const user = getUser()
  const username = user?.username ?? 'user'
  return {
    name: user?.name ?? 'User',
    username,
    email: `${username}@example.com`,
    phone: '08123456789',
  }
}

function readSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

export async function getProfile() {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300))
    return { ...defaults(), ...readSaved() }
  }
  const { data } = await api.get('/profile')
  return data
}

export async function updateProfile(profile) {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500))
    localStorage.setItem(KEY, JSON.stringify(profile))
    return profile
  }
  const { data } = await api.put('/profile', profile)
  return data
}