/**
 * Tests for services data module
 */

import { describe, it, expect } from 'vitest'
import { SERVICES, SERVICE_IDS, getServiceByValue, getServiceName, type Service } from '../services'

describe('services data', () => {
  describe('SERVICES', () => {
    it('is an array of services', () => {
      expect(Array.isArray(SERVICES)).toBe(true)
      expect(SERVICES.length).toBeGreaterThan(0)
    })

    it('each service has required properties', () => {
      SERVICES.forEach((service: Service) => {
        expect(service).toHaveProperty('id')
        expect(service).toHaveProperty('name')
        expect(service).toHaveProperty('duration')
        expect(typeof service.id).toBe('string')
        expect(typeof service.name).toBe('string')
        expect(typeof service.duration).toBe('number')
      })
    })

    it('each service has positive duration', () => {
      SERVICES.forEach((service: Service) => {
        expect(service.duration).toBeGreaterThan(0)
      })
    })

    it('each service has unique id', () => {
      const ids = SERVICES.map((s: Service) => s.id)
      const uniqueIds = new Set(ids)
      expect(uniqueIds.size).toBe(ids.length)
    })
  })

  describe('SERVICE_IDS', () => {
    it('contains all service ids', () => {
      expect(SERVICE_IDS).toHaveLength(SERVICES.length)
      SERVICES.forEach((service: Service) => {
        expect(SERVICE_IDS).toContain(service.id)
      })
    })
  })

  describe('getServiceByValue', () => {
    it('returns service by id', () => {
      const service = getServiceByValue('nowa-aplikacja-rzes')
      expect(service).not.toBeNull()
      expect(service?.name).toBe('Nowa aplikacja rzęs')
    })

    it('returns service by name', () => {
      const service = getServiceByValue('Nowa aplikacja rzęs')
      expect(service).not.toBeNull()
      expect(service?.id).toBe('nowa-aplikacja-rzes')
    })

    it('returns null for invalid value', () => {
      expect(getServiceByValue('non-existent')).toBeNull()
    })

    it('returns null for null input', () => {
      expect(getServiceByValue(null)).toBeNull()
    })

    it('returns null for undefined input', () => {
      expect(getServiceByValue(undefined)).toBeNull()
    })

    it('returns null for empty string', () => {
      expect(getServiceByValue('')).toBeNull()
    })
  })

  describe('getServiceName', () => {
    it('returns service name by id', () => {
      expect(getServiceName('nowa-aplikacja-rzes')).toBe('Nowa aplikacja rzęs')
    })

    it('returns service name by name', () => {
      expect(getServiceName('Nowa aplikacja rzęs')).toBe('Nowa aplikacja rzęs')
    })

    it('returns original value if service not found', () => {
      expect(getServiceName('unknown-service')).toBe('unknown-service')
    })

    it('returns empty string for null input', () => {
      expect(getServiceName(null)).toBe('')
    })

    it('returns empty string for undefined input', () => {
      expect(getServiceName(undefined)).toBe('')
    })
  })
})
