import httpClient from '../utils/http'
import type { MeasurementCatalogResponse } from '../types'

export const metadataService = {
  getMeasurements: async (): Promise<MeasurementCatalogResponse> => {
    const response = await httpClient.get<MeasurementCatalogResponse>(
      '/metadata/measurements',
    )
    return response.data
  },
}
