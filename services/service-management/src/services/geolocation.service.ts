import axios from 'axios';
import { logger } from '../utils/logger';
import cacheService from './cache.service';

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface Location {
  address: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  coordinates: Coordinates;
}

interface DistanceResult {
  distance: number;
  unit: 'km' | 'miles';
}

export class GeolocationService {
  private readonly GEOCODING_API_KEY = process.env.GOOGLE_MAPS_API_KEY || '';
  private readonly CACHE_TTL = 86400; // 24 hours

  async geocodeAddress(address: string): Promise<Coordinates | null> {
    try {
      const cacheKey = `geocode:${address}`;
      const cached = await cacheService.get<Coordinates>(cacheKey);
      if (cached) return cached;

      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json`,
        {
          params: {
            address,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK' && response.data.results.length > 0) {
        const location = response.data.results[0].geometry.location;
        const coordinates: Coordinates = {
          latitude: location.lat,
          longitude: location.lng
        };

        await cacheService.set(cacheKey, coordinates, this.CACHE_TTL);
        return coordinates;
      }

      return null;
    } catch (error) {
      logger.error('Geocoding error:', error);
      return null;
    }
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<Location | null> {
    try {
      const cacheKey = `reverse:${latitude},${longitude}`;
      const cached = await cacheService.get<Location>(cacheKey);
      if (cached) return cached;

      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/geocode/json`,
        {
          params: {
            latlng: `${latitude},${longitude}`,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK' && response.data.results.length > 0) {
        const result = response.data.results[0];
        const location = this.parseGoogleMapsResult(result);
        location.coordinates = { latitude, longitude };

        await cacheService.set(cacheKey, location, this.CACHE_TTL);
        return location;
      }

      return null;
    } catch (error) {
      logger.error('Reverse geocoding error:', error);
      return null;
    }
  }

  calculateDistance(
    point1: Coordinates,
    point2: Coordinates,
    unit: 'km' | 'miles' = 'km'
  ): number {
    const R = unit === 'km' ? 6371 : 3959; // Earth's radius
    const dLat = this.toRadians(point2.latitude - point1.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(point1.latitude)) *
        Math.cos(this.toRadians(point2.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  async findNearbyServices(
    coordinates: Coordinates,
    radiusKm: number,
    serviceIds: string[]
  ): Promise<Array<{ serviceId: string; distance: number }>> {
    // This would query the database for services within the radius
    // For now, return empty array
    return [];
  }

  isWithinRadius(
    point1: Coordinates,
    point2: Coordinates,
    radiusKm: number
  ): boolean {
    const distance = this.calculateDistance(point1, point2, 'km');
    return distance <= radiusKm;
  }

  getBoundingBox(
    center: Coordinates,
    radiusKm: number
  ): {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  } {
    const latDelta = radiusKm / 111.32; // 1 degree latitude ≈ 111.32 km
    const lngDelta = radiusKm / (111.32 * Math.cos(this.toRadians(center.latitude)));

    return {
      minLat: center.latitude - latDelta,
      maxLat: center.latitude + latDelta,
      minLng: center.longitude - lngDelta,
      maxLng: center.longitude + lngDelta
    };
  }

  async getTimezone(coordinates: Coordinates): Promise<string | null> {
    try {
      const cacheKey = `timezone:${coordinates.latitude},${coordinates.longitude}`;
      const cached = await cacheService.get<string>(cacheKey);
      if (cached) return cached;

      const timestamp = Math.floor(Date.now() / 1000);
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/timezone/json`,
        {
          params: {
            location: `${coordinates.latitude},${coordinates.longitude}`,
            timestamp,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK') {
        const timezone = response.data.timeZoneId;
        await cacheService.set(cacheKey, timezone, this.CACHE_TTL);
        return timezone;
      }

      return null;
    } catch (error) {
      logger.error('Timezone lookup error:', error);
      return null;
    }
  }

  async getElevation(coordinates: Coordinates): Promise<number | null> {
    try {
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/elevation/json`,
        {
          params: {
            locations: `${coordinates.latitude},${coordinates.longitude}`,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK' && response.data.results.length > 0) {
        return response.data.results[0].elevation;
      }

      return null;
    } catch (error) {
      logger.error('Elevation lookup error:', error);
      return null;
    }
  }

  async autocompleteAddress(input: string): Promise<string[]> {
    try {
      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/place/autocomplete/json`,
        {
          params: {
            input,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK') {
        return response.data.predictions.map((p: any) => p.description);
      }

      return [];
    } catch (error) {
      logger.error('Address autocomplete error:', error);
      return [];
    }
  }

  validateCoordinates(coordinates: Coordinates): boolean {
    return (
      coordinates.latitude >= -90 &&
      coordinates.latitude <= 90 &&
      coordinates.longitude >= -180 &&
      coordinates.longitude <= 180
    );
  }

  formatCoordinates(coordinates: Coordinates, format: 'dms' | 'decimal' = 'decimal'): string {
    if (format === 'decimal') {
      return `${coordinates.latitude.toFixed(6)}, ${coordinates.longitude.toFixed(6)}`;
    }

    // DMS format
    const latDMS = this.toDMS(coordinates.latitude, 'lat');
    const lngDMS = this.toDMS(coordinates.longitude, 'lng');
    return `${latDMS}, ${lngDMS}`;
  }

  private toDMS(decimal: number, type: 'lat' | 'lng'): string {
    const absolute = Math.abs(decimal);
    const degrees = Math.floor(absolute);
    const minutesNotTruncated = (absolute - degrees) * 60;
    const minutes = Math.floor(minutesNotTruncated);
    const seconds = ((minutesNotTruncated - minutes) * 60).toFixed(2);

    const direction = type === 'lat'
      ? decimal >= 0 ? 'N' : 'S'
      : decimal >= 0 ? 'E' : 'W';

    return `${degrees}°${minutes}'${seconds}"${direction}`;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private parseGoogleMapsResult(result: any): Location {
    const components = result.address_components;
    const location: Partial<Location> = {
      address: result.formatted_address,
      city: '',
      state: '',
      country: '',
      postalCode: ''
    };

    components.forEach((component: any) => {
      if (component.types.includes('locality')) {
        location.city = component.long_name;
      }
      if (component.types.includes('administrative_area_level_1')) {
        location.state = component.short_name;
      }
      if (component.types.includes('country')) {
        location.country = component.short_name;
      }
      if (component.types.includes('postal_code')) {
        location.postalCode = component.long_name;
      }
    });

    return location as Location;
  }

  async getDistanceMatrix(
    origins: Coordinates[],
    destinations: Coordinates[]
  ): Promise<number[][]> {
    try {
      const originsStr = origins.map(c => `${c.latitude},${c.longitude}`).join('|');
      const destinationsStr = destinations.map(c => `${c.latitude},${c.longitude}`).join('|');

      const response = await axios.get(
        `https://maps.googleapis.com/maps/api/distancematrix/json`,
        {
          params: {
            origins: originsStr,
            destinations: destinationsStr,
            key: this.GEOCODING_API_KEY
          }
        }
      );

      if (response.data.status === 'OK') {
        return response.data.rows.map((row: any) =>
          row.elements.map((element: any) =>
            element.status === 'OK' ? element.distance.value / 1000 : Infinity
          )
        );
      }

      return [];
    } catch (error) {
      logger.error('Distance matrix error:', error);
      return [];
    }
  }

  getCardinalDirection(bearing: number): string {
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const index = Math.round(bearing / 45) % 8;
    return directions[index];
  }

  calculateBearing(point1: Coordinates, point2: Coordinates): number {
    const lat1 = this.toRadians(point1.latitude);
    const lat2 = this.toRadians(point2.latitude);
    const dLon = this.toRadians(point2.longitude - point1.longitude);

    const y = Math.sin(dLon) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) -
              Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLon);

    const bearing = Math.atan2(y, x);
    return (bearing * 180 / Math.PI + 360) % 360;
  }
}

export default new GeolocationService();
