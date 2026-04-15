const API_BASE_URL = '/api/v1'
const TOKEN_KEY = 'qm_token'
const USER_KEY = 'qm_user'

const FALLBACK_CATALOG = {
  measurementTypes: [
    {
      name: 'LengthUnit',
      label: 'Length',
      arithmeticSupported: true,
      units: ['INCH', 'FEET', 'YARDS', 'CENTIMETERS'],
      icon: '📏',
    },
    {
      name: 'WeightUnit',
      label: 'Weight',
      arithmeticSupported: true,
      units: ['GRAM', 'KILOGRAM', 'POUND'],
      icon: '⚖️',
    },
    {
      name: 'TemperatureUnit',
      label: 'Temperature',
      arithmeticSupported: false,
      units: ['CELSIUS', 'FAHRENHEIT', 'KELVIN'],
      icon: '🌡️',
    },
    {
      name: 'VolumeUnit',
      label: 'Volume',
      arithmeticSupported: true,
      units: ['LITRE', 'MILLILITRE', 'GALLON'],
      icon: '🧪',
    },
  ],
}

const state = {
  catalog: FALLBACK_CATALOG,
  selectedType: FALLBACK_CATALOG.measurementTypes[0].name,
  action: 'comparison',
}

const typeGrid = document.getElementById('typeGrid')
const welcomeText = document.getElementById('welcomeText')
const logoutBtn = document.getElementById('logoutBtn')
const tabs = document.querySelectorAll('.logic-tab')

const metaNotice = document.getElementById('metaNotice')
const dashError = document.getElementById('dashError')
const logicForm = document.getElementById('logicForm')

const value1El = document.getElementById('value1')
const value2El = document.getElementById('value2')
const unit1El = document.getElementById('unit1')
const unit2El = document.getElementById('unit2')
const targetUnitEl = document.getElementById('targetUnit')
const operatorEl = document.getElementById('operator')

const operatorView = document.getElementById('operatorView')
const value2Block = document.getElementById('value2Block')
const targetUnitBlock = document.getElementById('targetUnitBlock')
const operatorBlock = document.getElementById('operatorBlock')
const executeBtn = document.getElementById('executeBtn')

const resultSection = document.getElementById('resultSection')
const resultText = document.getElementById('resultText')
const resultValue = document.getElementById('resultValue')

function setError(message) {
  dashError.hidden = !message
  dashError.textContent = message || ''
}

function setNotice(message) {
  metaNotice.hidden = !message
  metaNotice.textContent = message || ''
}

function selectedTypeObj() {
  return (
    state.catalog.measurementTypes.find((t) => t.name === state.selectedType) ||
    state.catalog.measurementTypes[0]
  )
}

function setLoading(flag) {
  executeBtn.disabled = flag
  executeBtn.textContent = flag ? 'Please wait...' : '▶ Execute'
}

function onUnauthorized() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  window.location.href = './index.html'
}

async function request(path, options = {}) {
  const token = localStorage.getItem(TOKEN_KEY)
  if (!token) {
    onUnauthorized()
    throw new Error('Unauthorized')
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  })

  if (response.status === 401) {
    onUnauthorized()
    throw new Error('Session expired')
  }

  const data = await response.json()
  if (!response.ok) {
    throw new Error(data.message || data.error || `Request failed (${response.status})`)
  }
  return data
}

function fillSelect(select, units) {
  select.innerHTML = units.map((u) => `<option value="${u}">${u}</option>`).join('')
}

function resetUnitsAndValues() {
  const type = selectedTypeObj()
  fillSelect(unit1El, type.units)
  fillSelect(unit2El, type.units)
  fillSelect(targetUnitEl, type.units)
  value1El.value = ''
  value2El.value = ''
  resultSection.hidden = true
  setError('')
}

function renderTypeButtons() {
  typeGrid.innerHTML = state.catalog.measurementTypes
    .map((type) => {
      const active = type.name === state.selectedType ? 'active' : ''
      const icon = type.icon || '📐'
      return `<button class="type-btn ${active}" data-type="${type.name}" type="button">
        <div class="type-badge">${icon}</div>
        <div class="type-label">${type.label}</div>
      </button>`
    })
    .join('')

  typeGrid.querySelectorAll('.type-btn').forEach((button) => {
    button.addEventListener('click', () => {
      state.selectedType = button.dataset.type
      renderTypeButtons()
      resetUnitsAndValues()
      syncActionUI()
    })
  })
}

function syncActionUI() {
  const type = selectedTypeObj()
  tabs.forEach((tab) => {
    const action = tab.dataset.action
    const isArithmetic = action === 'arithmetic'
    tab.disabled = isArithmetic && !type.arithmeticSupported
    tab.classList.toggle('active', state.action === action)
  })

  if (state.action === 'comparison') {
    operatorView.textContent = 'vs'
    value2Block.hidden = false
    targetUnitBlock.hidden = true
    operatorBlock.hidden = true
  } else if (state.action === 'conversion') {
    operatorView.textContent = 'to'
    value2Block.hidden = true
    targetUnitBlock.hidden = false
    operatorBlock.hidden = true
  } else {
    operatorView.textContent = 'op'
    value2Block.hidden = false
    targetUnitBlock.hidden = true
    operatorBlock.hidden = false
  }
}

function showResult(payload) {
  resultSection.hidden = false
  if (payload.error) {
    resultText.textContent = payload.errorMessage || 'Operation failed'
    resultValue.textContent = ''
    return
  }
  resultText.textContent = payload.resultString || ''
  const value =
    payload.resultValue !== undefined
      ? `${payload.resultValue}${payload.resultUnit ? ` ${payload.resultUnit}` : ''}`
      : ''
  resultValue.textContent = value
}

function buildInput() {
  const type = selectedTypeObj()
  return {
    thisQuantityDTO: {
      value: Number(value1El.value),
      unit: unit1El.value,
      measurementType: type.name,
    },
    thatQuantityDTO: {
      value: Number(value2El.value),
      unit: unit2El.value,
      measurementType: type.name,
    },
  }
}

async function execute() {
  setError('')
  resultSection.hidden = true
  const type = selectedTypeObj()

  if (!value1El.value) {
    setError('Please enter Value 1')
    return
  }
  if (state.action !== 'conversion' && !value2El.value) {
    setError('Please enter Value 2')
    return
  }

  let endpoint = '/quantities/compare'
  if (state.action === 'conversion') {
    endpoint = `/quantities/convert?targetUnit=${encodeURIComponent(targetUnitEl.value)}`
  } else if (state.action === 'arithmetic') {
    const opMap = { '+': 'add', '-': 'subtract', '*': 'multiply', '/': 'divide' }
    endpoint = `/quantities/${opMap[operatorEl.value]}`
    if (!type.arithmeticSupported) {
      setError('Arithmetic is not supported for this type.')
      return
    }
  }

  try {
    setLoading(true)
    const payload = await request(endpoint, {
      method: 'POST',
      body: JSON.stringify(buildInput()),
    })
    showResult(payload)
  } catch (error) {
    setError(error.message || 'Operation failed.')
  } finally {
    setLoading(false)
  }
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => {
    const nextAction = tab.dataset.action
    if (nextAction === 'arithmetic' && !selectedTypeObj().arithmeticSupported) {
      setError('Arithmetic is not supported for this measurement type.')
      return
    }
    state.action = nextAction
    syncActionUI()
    setError('')
  })
})

logicForm.addEventListener('submit', (event) => {
  event.preventDefault()
  void execute()
})

logoutBtn.addEventListener('click', () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
  window.location.href = './index.html'
})

async function loadCatalog() {
  try {
    const payload = await request('/metadata/measurements')
    state.catalog = {
      measurementTypes: payload.measurementTypes.map((type) => ({
        ...type,
        icon:
          {
            LengthUnit: '📏',
            WeightUnit: '⚖️',
            TemperatureUnit: '🌡️',
            VolumeUnit: '🧪',
          }[type.name] || '📐',
      })),
    }
    setNotice('')
  } catch {
    state.catalog = FALLBACK_CATALOG
    setNotice('Loaded fallback measurements because metadata endpoint is unavailable.')
  }
}

function loadUser() {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) {
    onUnauthorized()
    return
  }
  try {
    const user = JSON.parse(raw)
    welcomeText.textContent = `Welcome, ${user.fullName || user.username || 'User'}`
  } catch {
    welcomeText.textContent = 'Welcome'
  }
}

async function init() {
  loadUser()
  await loadCatalog()
  state.selectedType = state.catalog.measurementTypes[0].name
  renderTypeButtons()
  resetUnitsAndValues()
  syncActionUI()
}

void init()
