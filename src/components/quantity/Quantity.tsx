import React, { useEffect, useState } from 'react'
import { metadataService } from '../../services/metadataService'
import { quantityService } from '../../services/quantityService'
import type {
  MeasurementCatalogResponse,
  MeasurementType,
  MeasurementTypeMetadata,
  QuantityInputDTO,
  QuantityMeasurementDTO,
} from '../../types'
import './Quantity.css'

type ActionType = 'comparison' | 'conversion' | 'arithmetic'
type ArithmeticOp = '+' | '-' | '*' | '/'

const FALLBACK_CATALOG: MeasurementCatalogResponse = {
  googleOAuthEnabled: false,
  measurementTypes: [
    {
      name: 'LengthUnit',
      label: 'Length',
      arithmeticSupported: true,
      units: ['INCH', 'FEET', 'YARDS', 'CENTIMETERS'],
    },
    {
      name: 'WeightUnit',
      label: 'Weight',
      arithmeticSupported: true,
      units: ['GRAM', 'KILOGRAM', 'POUND'],
    },
    {
      name: 'TemperatureUnit',
      label: 'Temperature',
      arithmeticSupported: false,
      units: ['CELSIUS', 'FAHRENHEIT', 'KELVIN'],
    },
    {
      name: 'VolumeUnit',
      label: 'Volume',
      arithmeticSupported: true,
      units: ['LITRE', 'MILLILITRE', 'GALLON'],
    },
  ],
  operations: [
    {
      name: 'ADD',
      label: 'Add',
      requiresSecondQuantity: true,
      allowsTargetUnit: true,
      requiresTargetUnit: false,
    },
    {
      name: 'SUBTRACT',
      label: 'Subtract',
      requiresSecondQuantity: true,
      allowsTargetUnit: true,
      requiresTargetUnit: false,
    },
    {
      name: 'MULTIPLY',
      label: 'Multiply',
      requiresSecondQuantity: true,
      allowsTargetUnit: true,
      requiresTargetUnit: false,
    },
    {
      name: 'DIVIDE',
      label: 'Divide',
      requiresSecondQuantity: true,
      allowsTargetUnit: false,
      requiresTargetUnit: false,
    },
    {
      name: 'COMPARE',
      label: 'Compare',
      requiresSecondQuantity: true,
      allowsTargetUnit: false,
      requiresTargetUnit: false,
    },
    {
      name: 'CONVERT',
      label: 'Convert',
      requiresSecondQuantity: false,
      allowsTargetUnit: true,
      requiresTargetUnit: true,
    },
  ],
}

const TYPE_BADGES: Record<MeasurementType, string> = {
  LengthUnit: '📏',
  WeightUnit: '⚖️',
  TemperatureUnit: '🌡️',
  VolumeUnit: '🧪',
}

const ARITHMETIC_OPS: ArithmeticOp[] = ['+', '-', '*', '/']

const getDefaultUnits = (measurementType: MeasurementTypeMetadata) => ({
  first: measurementType.units[0] || '',
  second:
    measurementType.units[Math.min(1, measurementType.units.length - 1)] ||
    measurementType.units[0] ||
    '',
  target: measurementType.units[0] || '',
})

const parseErrorMessage = (err: unknown, fallback: string) => {
  const responseData =
    err && typeof err === 'object' && 'response' in err
      ? (
          err as {
            response?: { data?: { message?: string; error?: string } | string }
          }
        ).response?.data
      : undefined

  if (typeof responseData === 'string') {
    return responseData
  }

  if (responseData && typeof responseData === 'object') {
    return responseData.message || responseData.error || fallback
  }

  return fallback
}

export const Quantity: React.FC = () => {
  const [catalog, setCatalog] = useState<MeasurementCatalogResponse>(
    FALLBACK_CATALOG,
  )
  const [selectedTypeName, setSelectedTypeName] = useState<MeasurementType>(
    FALLBACK_CATALOG.measurementTypes[0].name,
  )
  const [action, setAction] = useState<ActionType>('comparison')
  const [value1, setValue1] = useState('')
  const [value2, setValue2] = useState('')
  const [unit1, setUnit1] = useState(
    getDefaultUnits(FALLBACK_CATALOG.measurementTypes[0]).first,
  )
  const [unit2, setUnit2] = useState(
    getDefaultUnits(FALLBACK_CATALOG.measurementTypes[0]).second,
  )
  const [targetUnit, setTargetUnit] = useState(
    getDefaultUnits(FALLBACK_CATALOG.measurementTypes[0]).target,
  )
  const [operator, setOperator] = useState<ArithmeticOp>('+')
  const [result, setResult] = useState<QuantityMeasurementDTO | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [metadataNotice, setMetadataNotice] = useState('')

  const selectedType =
    catalog.measurementTypes.find((type) => type.name === selectedTypeName) ||
    catalog.measurementTypes[0]

  useEffect(() => {
    metadataService
      .getMeasurements()
      .then((response) => {
        setCatalog(response)
        setSelectedTypeName((current) => {
          const nextType = response.measurementTypes.find(
            (type) => type.name === current,
          )
          return nextType ? nextType.name : response.measurementTypes[0].name
        })
        setMetadataNotice('')
      })
      .catch(() => {
        setCatalog(FALLBACK_CATALOG)
        setMetadataNotice(
          'Loaded fallback measurement definitions because backend metadata was unavailable.',
        )
      })
  }, [])

  useEffect(() => {
    const nextSelectedType =
      catalog.measurementTypes.find((type) => type.name === selectedTypeName) ||
      catalog.measurementTypes[0]
    const defaults = getDefaultUnits(nextSelectedType)
    setUnit1(defaults.first)
    setUnit2(defaults.second)
    setTargetUnit(defaults.target)
    setValue1('')
    setValue2('')
    setResult(null)
    setError('')

  }, [catalog, selectedTypeName])

  useEffect(() => {
    if (!selectedType.arithmeticSupported && action === 'arithmetic') {
      setAction('comparison')
      setOperator('+')
    }
  }, [action, selectedType])

  const buildQuantityInput = (): QuantityInputDTO => ({
    thisQuantityDTO: {
      value: Number(value1),
      unit: unit1,
      measurementType: selectedType.name,
    },
    thatQuantityDTO: {
      value: Number(value2),
      unit: unit2,
      measurementType: selectedType.name,
    },
  })

  const handleCompare = async () => {
    if (!value1 || !value2) {
      setError('Please enter both values')
      return
    }

    setLoading(true)
    setError('')
    try {
      const response = await quantityService.compare(buildQuantityInput())
      setResult(response)
    } catch (err: unknown) {
      setError(parseErrorMessage(err, 'Comparison failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleConvert = async () => {
    if (!value1) {
      setError('Please enter a value')
      return
    }

    setLoading(true)
    setError('')
    try {
      const input: QuantityInputDTO = {
        thisQuantityDTO: {
          value: Number(value1),
          unit: unit1,
          measurementType: selectedType.name,
        },
      }

      const response = await quantityService.convert(input, targetUnit)
      setResult(response)
    } catch (err: unknown) {
      setError(parseErrorMessage(err, 'Conversion failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleArithmetic = async () => {
    if (!value1 || !value2) {
      setError('Please enter both values')
      return
    }

    if (!selectedType.arithmeticSupported) {
      setError('Arithmetic operations are not supported for this measurement type')
      return
    }

    setLoading(true)
    setError('')
    try {
      const input = buildQuantityInput()

      let response: QuantityMeasurementDTO
      switch (operator) {
        case '+':
          response = await quantityService.add(input)
          break
        case '-':
          response = await quantityService.subtract(input)
          break
        case '*':
          response = await quantityService.multiply(input)
          break
        case '/':
          response = await quantityService.divide(input)
          break
      }

      setResult(response)
    } catch (err: unknown) {
      setError(parseErrorMessage(err, 'Arithmetic operation failed'))
    } finally {
      setLoading(false)
    }
  }

  const handleExecute = () => {
    setResult(null)

    switch (action) {
      case 'comparison':
        void handleCompare()
        break
      case 'conversion':
        void handleConvert()
        break
      case 'arithmetic':
        void handleArithmetic()
        break
    }
  }

  const selectAction = (nextAction: ActionType) => {
    if (nextAction === 'arithmetic' && !selectedType.arithmeticSupported) {
      setError('Arithmetic operations are not supported for Temperature')
      return
    }

    setAction(nextAction)
    setResult(null)
    setError('')
  }

  return (
    <div className="quantity-container">
      <div className="quantity-types">
        {catalog.measurementTypes.map((type) => (
          <button
            key={type.name}
            type="button"
            className={`type-button ${selectedType.name === type.name ? 'active' : ''}`}
            onClick={() => setSelectedTypeName(type.name)}
          >
            <span className="type-icon">{TYPE_BADGES[type.name]}</span>
            <span className="type-label">{type.label}</span>
          </button>
        ))}
      </div>

      <div className="quantity-card">
        <div className="action-tabs">
          <button
            type="button"
            className={`tab ${action === 'comparison' ? 'active' : ''}`}
            onClick={() => selectAction('comparison')}
          >
            <span className="tab-icon" aria-hidden="true">
              ⚖️
            </span>
            Compare
          </button>
          <button
            type="button"
            className={`tab ${action === 'conversion' ? 'active' : ''}`}
            onClick={() => selectAction('conversion')}
          >
            <span className="tab-icon" aria-hidden="true">
              🔄
            </span>
            Convert
          </button>
          <button
            type="button"
            className={`tab ${action === 'arithmetic' ? 'active' : ''}`}
            onClick={() => selectAction('arithmetic')}
            disabled={!selectedType.arithmeticSupported}
            title={
              !selectedType.arithmeticSupported
                ? 'Not available for Temperature'
                : ''
            }
          >
            <span className="tab-icon" aria-hidden="true">
              ➗
            </span>
            Arithmetic
          </button>
        </div>

        {metadataNotice && <div className="metadata-notice">{metadataNotice}</div>}
        {error && <div className="error-message">{error}</div>}

        <div className="input-section">
          {action === 'comparison' && (
            <>
              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    ①
                  </span>{' '}
                  Value 1
                </label>
                <div className="input-row">
                  <input
                    type="number"
                    placeholder="Enter value"
                    value={value1}
                    onChange={(e) => setValue1(e.target.value)}
                    disabled={loading}
                  />
                  <select
                    value={unit1}
                    onChange={(e) => setUnit1(e.target.value)}
                    disabled={loading}
                  >
                    {selectedType.units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="operator">vs</div>

              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    ②
                  </span>{' '}
                  Value 2
                </label>
                <div className="input-row">
                  <input
                    type="number"
                    placeholder="Enter value"
                    value={value2}
                    onChange={(e) => setValue2(e.target.value)}
                    disabled={loading}
                  />
                  <select
                    value={unit2}
                    onChange={(e) => setUnit2(e.target.value)}
                    disabled={loading}
                  >
                    {selectedType.units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          {action === 'conversion' && (
            <>
              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    🔢
                  </span>{' '}
                  Value
                </label>
                <div className="input-row">
                  <input
                    type="number"
                    placeholder="Enter value"
                    value={value1}
                    onChange={(e) => setValue1(e.target.value)}
                    disabled={loading}
                  />
                  <select
                    value={unit1}
                    onChange={(e) => setUnit1(e.target.value)}
                    disabled={loading}
                  >
                    {selectedType.units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="operator">to</div>

              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    🎯
                  </span>{' '}
                  Target Unit
                </label>
                <select
                  value={targetUnit}
                  onChange={(e) => setTargetUnit(e.target.value)}
                  disabled={loading}
                >
                  {selectedType.units.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {action === 'arithmetic' && (
            <>
              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    ①
                  </span>{' '}
                  Value 1
                </label>
                <div className="input-row">
                  <input
                    type="number"
                    placeholder="Enter value"
                    value={value1}
                    onChange={(e) => setValue1(e.target.value)}
                    disabled={loading}
                  />
                  <select
                    value={unit1}
                    onChange={(e) => setUnit1(e.target.value)}
                    disabled={loading}
                  >
                    {selectedType.units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    🧮
                  </span>{' '}
                  Operator
                </label>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value as ArithmeticOp)}
                  disabled={loading}
                >
                  {ARITHMETIC_OPS.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label>
                  <span className="label-icon" aria-hidden="true">
                    ②
                  </span>{' '}
                  Value 2
                </label>
                <div className="input-row">
                  <input
                    type="number"
                    placeholder="Enter value"
                    value={value2}
                    onChange={(e) => setValue2(e.target.value)}
                    disabled={loading}
                  />
                  <select
                    value={unit2}
                    onChange={(e) => setUnit2(e.target.value)}
                    disabled={loading}
                  >
                    {selectedType.units.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          )}

          <button
            type="button"
            className="execute-button"
            onClick={handleExecute}
            disabled={loading}
          >
            <span className="execute-icon" aria-hidden="true">
              ▶
            </span>
            {loading ? 'Processing...' : 'Execute'}
          </button>
        </div>

        {result && (
          <div className="result-section">
            {result.error ? (
              <div className="result-error">{result.errorMessage}</div>
            ) : (
              <>
                <h3>
                  <span className="result-title-icon" aria-hidden="true">
                    ✅
                  </span>{' '}
                  Result
                </h3>
                {result.resultString && (
                  <p className="result-text">{result.resultString}</p>
                )}
                {result.resultValue !== undefined && (
                  <p className="result-value">
                    {result.resultValue}
                    {result.resultUnit ? ` ${result.resultUnit}` : ''}
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
