import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class LoggerService {
  info(message: string, ...rest: unknown[]): void {
    console.info(`[INFO] ${message}`, ...rest);
  }

  warn(message: string, ...rest: unknown[]): void {
    console.warn(`[WARN] ${message}`, ...rest);
  }

  error(message: string, error?: unknown, ...rest: unknown[]): void {
    console.error(`[ERROR] ${message}`, error, ...rest);
  }
}
