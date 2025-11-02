export interface Point {
  latitude: number;
  longitude: number;
}

export class DistanceCalculator {
  private readonly EARTH_RADIUS_KM = 6371;
  private readonly EARTH_RADIUS_MI = 3959;

  calculateHaversine(point1: Point, point2: Point, unit: 'km' | 'mi' = 'km'): number {
    const radius = unit === 'km' ? this.EARTH_RADIUS_KM : this.EARTH_RADIUS_MI;

    const lat1Rad = this.toRadians(point1.latitude);
    const lat2Rad = this.toRadians(point2.latitude);
    const deltaLat = this.toRadians(point2.latitude - point1.latitude);
    const deltaLon = this.toRadians(point2.longitude - point1.longitude);

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1Rad) *
        Math.cos(lat2Rad) *
        Math.sin(deltaLon / 2) *
        Math.sin(deltaLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return radius * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private toDegrees(radians: number): number {
    return radians * (180 / Math.PI);
  }

  calculateBearing(point1: Point, point2: Point): number {
    const lat1 = this.toRadians(point1.latitude);
    const lat2 = this.toRadians(point2.latitude);
    const deltaLon = this.toRadians(point2.longitude - point1.longitude);

    const y = Math.sin(deltaLon) * Math.cos(lat2);
    const x =
      Math.cos(lat1) * Math.sin(lat2) -
      Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon);

    const bearing = this.toDegrees(Math.atan2(y, x));
    return (bearing + 360) % 360;
  }

  findNearestPoint(origin: Point, points: Point[]): { point: Point; distance: number } | null {
    if (points.length === 0) return null;

    let nearest = points[0];
    let minDistance = this.calculateHaversine(origin, nearest);

    for (let i = 1; i < points.length; i++) {
      const distance = this.calculateHaversine(origin, points[i]);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = points[i];
      }
    }

    return { point: nearest, distance: minDistance };
  }

  sortByDistance(origin: Point, points: Point[]): Array<{ point: Point; distance: number }> {
    return points
      .map(point => ({
        point,
        distance: this.calculateHaversine(origin, point),
      }))
      .sort((a, b) => a.distance - b.distance);
  }

  isWithinRadius(center: Point, point: Point, radius: number, unit: 'km' | 'mi' = 'km'): boolean {
    const distance = this.calculateHaversine(center, point, unit);
    return distance <= radius;
  }

  filterByRadius(center: Point, points: Point[], radius: number, unit: 'km' | 'mi' = 'km'): Point[] {
    return points.filter(point => this.isWithinRadius(center, point, radius, unit));
  }
}

export const distanceCalculator = new DistanceCalculator();
