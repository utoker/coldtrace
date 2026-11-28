export type ReadingStatus = 'NORMAL' | 'WARNING' | 'CRITICAL';

// A reading more than this many °C outside the device's range is CRITICAL;
// anything closer (but still outside) is WARNING.
export const CRITICAL_EXCURSION_C = 2;

export const BATTERY_CRITICAL_PERCENT = 5;
export const BATTERY_WARNING_PERCENT = 20;

/**
 * How far a temperature sits outside [minTemp, maxTemp], in °C.
 * 0 when it is inside the range or on a bound. A missing bound (null or
 * undefined) means no limit on that side; 0 is a real bound.
 */
export function excursionDegrees(
  temperature: number,
  minTemp?: number | null,
  maxTemp?: number | null
): number {
  if (minTemp != null && temperature < minTemp) return minTemp - temperature;
  if (maxTemp != null && temperature > maxTemp) return temperature - maxTemp;
  return 0;
}

/**
 * Status for a single reading. Temperature excursions take precedence;
 * battery level is only considered when the temperature is in range.
 */
export function getReadingStatus(
  temperature: number,
  minTemp?: number | null,
  maxTemp?: number | null,
  battery?: number | null
): ReadingStatus {
  const excursion = excursionDegrees(temperature, minTemp, maxTemp);
  if (excursion > 0) {
    return excursion > CRITICAL_EXCURSION_C ? 'CRITICAL' : 'WARNING';
  }

  if (battery != null) {
    if (battery < BATTERY_CRITICAL_PERCENT) return 'CRITICAL';
    if (battery < BATTERY_WARNING_PERCENT) return 'WARNING';
  }

  return 'NORMAL';
}
