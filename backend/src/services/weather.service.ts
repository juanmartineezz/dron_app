import { logger } from '../utils/logger';
import { WeatherException } from '../middleware/error.middleware';

interface WeatherData {
  condition: 'Clear' | 'Stormy' | 'HighWinds' | 'Rain';
  temperature: number;
  windSpeed: number;
  probability: number;
}

export class WeatherService {
  /**
   * Check weather conditions at location
   * Simulates weather service with configurable probability
   */
  static async checkWeatherConditions(
    latitude: number,
    longitude: number
  ): Promise<WeatherData> {
    try {
      logger.debug(`Checking weather at coordinates: ${latitude}, ${longitude}`);

      // Simulate weather check
      const stormyProbability = parseFloat(process.env.STORMY_PROBABILITY || '0.2');
      const randomValue = Math.random();

      let condition: WeatherData['condition'] = 'Clear';

      if (randomValue < stormyProbability) {
        condition = 'Stormy';
      } else if (randomValue < stormyProbability + 0.15) {
        condition = 'HighWinds';
      } else if (randomValue < stormyProbability + 0.25) {
        condition = 'Rain';
      }

      const weatherData: WeatherData = {
        condition,
        temperature: 15 + Math.random() * 15, // 15-30°C
        windSpeed: Math.random() * 30, // 0-30 km/h
        probability: randomValue,
      };

      logger.info(`Weather check result: ${condition}`, {
        coordinates: { lat: latitude, lng: longitude },
        weatherData,
      });

      return weatherData;
    } catch (error) {
      logger.error('Error checking weather conditions', error);
      // Default to clear weather on error
      return {
        condition: 'Clear',
        temperature: 20,
        windSpeed: 5,
        probability: 0.5,
      };
    }
  }

  /**
   * Reject delivery if weather is too severe (UC-1: Weather Check)
   * Throws WeatherException if Stormy
   */
  static rejectIfStormy(weatherData: WeatherData): void {
    if (weatherData.condition === 'Stormy') {
      logger.warn('Delivery rejected due to stormy weather');
      throw new WeatherException(
        'Delivery rejected: Weather too severe (Stormy conditions)'
      );
    }
  }

  /**
   * Get battery consumption modifier based on weather
   * Better weather = less battery consumption
   */
  static getBatteryConsumptionModifier(condition: WeatherData['condition']): number {
    switch (condition) {
      case 'Clear':
        return 1.0;
      case 'Rain':
        return 1.1;
      case 'HighWinds':
        return 1.3;
      case 'Stormy':
        return 1.5; // Theoretically, but stormy deliveries are rejected
      default:
        return 1.0;
    }
  }

  /**
   * Check if weather affects drone operations
   */
  static isOperationalWeather(condition: WeatherData['condition']): boolean {
    return condition !== 'Stormy';
  }
}
