const API_BASE_URL = '/api/v1'
const TOKEN_KEY = 'qm_token'
const USER_KEY = 'qm_user'
const GOOGLE_URL = `${API_BASE_URL}/auth/google`

const loginTab = document.getElementById('loginTab')
const signupTab = document.getElementById('signupTab')
const loginForm = document.getElementById('loginForm')
const signupForm = document.getElementById('signupForm')
const authNotice = document.getElementById('authNotice')
const authError = document.getElementById('authError')

const loginBtn = document.getElementById('loginBtn')
const signupBtn = document.getElementById('signupBtn')
const googleBtn = document.getElementById('googleBtn')

function setLoading(button, loading, text) {
  if (!button) return
  button.disabled = loading
  button.textContent = loading ? 'Please wait...' : text
}

function setError(message) {
  authError.hidden = !message
  authError.textContent = message || ''
}

function setNotice(message) {
  authNotice.hidden = !message
  authNotice.textContent = message || ''
}

function showTab(tab) {
  const isLogin = tab === 'login'
  loginTab.classList.toggle('active', isLogin)
  signupTab.classList.toggle('active', !isLogin)
  loginForm.hidden = !isLogin
  signupForm.hidden = isLogin
  setError('')
  setNotice('')
}

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    let payload
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
    const message =
      (payload && (payload.message || payload.error)) ||
      `Request failed (${response.status})`
    throw new Error(message)
  }

  return response.json()
}

function saveSession(payload) {
  if (payload.accessToken) {
    localStorage.setItem(TOKEN_KEY, payload.accessToken)
  }
  localStorage.setItem(
    USER_KEY,
    JSON.stringify({
      username: payload.username,
      fullName: payload.fullName,
      email: payload.email,
      authProvider: payload.authProvider,
      authorities: payload.authorities || [],
    }),
  )
}

async function hydrateUser() {
  const payload = await request('/auth/me')
  saveSession(payload)
}

function handleOAuthCallback() {
  const params = new URLSearchParams(window.location.search)
  const token = params.get('token')
  const error = params.get('error')
  if (error) {
    setError(error)
    return
  }
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
    setNotice('Google sign-in successful. Loading your dashboard...')
    hydrateUser()
      .catch(() => {
        setNotice('Signed in, but could not load profile.')
      })
      .finally(() => {
        window.location.href = './dashboard.html'
      })
  }
}

loginTab.addEventListener('click', () => showTab('login'))
signupTab.addEventListener('click', () => showTab('signup'))

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  setError('')
  const username = document.getElementById('loginUsername').value.trim()
  const password = document.getElementById('loginPassword').value

  if (!username || !password) {
    setError('Please fill in all fields.')
    return
  }

  try {
    setLoading(loginBtn, true, 'Login')
    const payload = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
    saveSession(payload)
    window.location.href = './dashboard.html'
  } catch (error) {
    setError(error.message || 'Login failed.')
  } finally {
    setLoading(loginBtn, false, 'Login')
  }
})

signupForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  setError('')
  const username = document.getElementById('signupUsername').value.trim()
  const fullName = document.getElementById('signupFullName').value.trim()
  const email = document.getElementById('signupEmail').value.trim()
  const password = document.getElementById('signupPassword').value
  const confirmPassword = document.getElementById('signupConfirmPassword').value

  if (!username || !fullName || !email || !password || !confirmPassword) {
    setError('Please fill in all fields.')
    return
  }
  if (password.length < 8) {
    setError('Password must be at least 8 characters.')
    return
  }
  if (password !== confirmPassword) {
    setError('Passwords do not match.')
    return
  }

  try {
    setLoading(signupBtn, true, 'Create Account')
    const payload = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, fullName, email, password }),
    })
    saveSession(payload)
    window.location.href = './dashboard.html'
  } catch (error) {
    setError(error.message || 'Registration failed.')
  } finally {
    setLoading(signupBtn, false, 'Create Account')
  }
})

googleBtn.addEventListener('click', () => {
  window.location.href = GOOGLE_URL
})

if (localStorage.getItem(TOKEN_KEY) && !window.location.search) {
  window.location.href = './dashboard.html'
}

handleOAuthCallback()
