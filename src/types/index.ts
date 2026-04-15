export interface RegisterRequest {
  username: string
  fullName: string
  email: string
  password: string
}

export interface LoginRequest {
  username: string
  password: string
}

export interface AuthResponse {
  tokenType: string
  accessToken: string | null
  expiresAt: string | null
  username: string
  email: string
  fullName: string
  authProvider: string
  authorities: string[]
}

export interface OAuthCallbackParams {
  token?: string
  email?: string
  username?: string
  provider?: string
  error?: string
}

export interface User {
  username: string
  email: string
  fullName: string
  authProvider: string
  authorities: string[]
}

export type QuantityType = 'length' | 'weight' | 'temperature' | 'volume'
export type ActionType = 'comparison' | 'conversion' | 'arithmetic'
export type ArithmeticOp = '+' | '-' | '*' | '/'
export type MeasurementType =
  | 'LengthUnit'
  | 'WeightUnit'
  | 'TemperatureUnit'
  | 'VolumeUnit'

export interface QuantityUnitDTO {
  value: number
  unit: string
  measurementType: MeasurementType
}

export interface QuantityInputDTO {
  thisQuantityDTO: QuantityUnitDTO
  thatQuantityDTO?: QuantityUnitDTO
}

export interface QuantityMeasurementDTO {
  operation?: string
  thisValue?: number
  thisUnit?: string
  thisMeasurementType?: MeasurementType
  thatValue?: number
  thatUnit?: string
  thatMeasurementType?: MeasurementType
  resultString?: string
  resultValue?: number
  resultUnit?: string
  resultMeasurementType?: MeasurementType
  error?: boolean
  errorMessage?: string
}

export interface MeasurementTypeMetadata {
  name: MeasurementType
  label: string
  arithmeticSupported: boolean
  units: string[]
}

export interface OperationMetadata {
  name: 'ADD' | 'SUBTRACT' | 'MULTIPLY' | 'DIVIDE' | 'COMPARE' | 'CONVERT'
  label: string
  requiresSecondQuantity: boolean
  allowsTargetUnit: boolean
  requiresTargetUnit: boolean
}

export interface MeasurementCatalogResponse {
  googleOAuthEnabled: boolean
  measurementTypes: MeasurementTypeMetadata[]
  operations: OperationMetadata[]
}

export interface CompareRequest {
  type: QuantityType
  value1: number
  unit1: string
  value2: number
  unit2: string
}

export interface ConvertRequest {
  type: QuantityType
  value: number
  fromUnit: string
  toUnit: string
}

export interface ArithmeticRequest {
  type: QuantityType
  value1: number
  unit1: string
  value2: number
  unit2: string
  operator: ArithmeticOp
}
