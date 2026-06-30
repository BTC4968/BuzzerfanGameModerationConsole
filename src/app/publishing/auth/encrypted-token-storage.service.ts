import { Injectable } from '@angular/core';
import { Observable, defer, from, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

import { SocialPlatform, SOCIAL_PLATFORMS } from '../models/publishing.model';
import { OAuthToken } from './oauth-token.model';
import { ITokenStorage } from './token-storage.interface';

const KEY_STORAGE = 'buzzer.publishing.tokenKey';
const TOKEN_PREFIX = 'buzzer.publishing.token.';

/**
 * Browser-side token store. Tokens are AES-GCM encrypted with a per-install
 * key kept in localStorage and persisted alongside the ciphertext. This is a
 * dev-tier stand-in. Production swaps this class for a DynamoDB + KMS backed
 * implementation behind the same ITokenStorage contract.
 *
 * Threat model addressed: casual inspection of localStorage, accidental log
 * dumps of the raw JSON. Not addressed: an attacker with script execution
 * inside the page (XSS) - they read the key by the same path the service does.
 */
@Injectable({ providedIn: 'root' })
export class EncryptedTokenStorage implements ITokenStorage {
  save$(token: OAuthToken): Observable<void> {
    return defer(() => from(this.encrypt(JSON.stringify(token)))).pipe(
      map((payload) => {
        localStorage.setItem(TOKEN_PREFIX + token.platform, payload);
      }),
    );
  }

  load$(platform: SocialPlatform): Observable<OAuthToken | null> {
    const raw = localStorage.getItem(TOKEN_PREFIX + platform);
    if (raw === null) {
      return of(null);
    }
    return defer(() => from(this.decrypt(raw))).pipe(
      map((json) => JSON.parse(json) as OAuthToken),
      catchError(() => of(null)),
    );
  }

  remove$(platform: SocialPlatform): Observable<void> {
    return defer(() => {
      localStorage.removeItem(TOKEN_PREFIX + platform);
      return of(undefined);
    });
  }

  list$(): Observable<readonly OAuthToken[]> {
    return defer(() => {
      const reads = SOCIAL_PLATFORMS.map((p) => this.load$(p));
      return reads.length === 0
        ? of([])
        : from(Promise.all(reads.map((r) => firstValueOf(r)))).pipe(
            map((entries) => entries.filter((e): e is OAuthToken => e !== null)),
          );
    });
  }

  clearAll$(): Observable<void> {
    return defer(() => {
      for (const platform of SOCIAL_PLATFORMS) {
        localStorage.removeItem(TOKEN_PREFIX + platform);
      }
      return of(undefined);
    });
  }

  private async getKey(): Promise<CryptoKey> {
    const existing = localStorage.getItem(KEY_STORAGE);
    if (existing !== null) {
      const raw = base64ToBytes(existing);
      return crypto.subtle.importKey(
        'raw',
        toArrayBuffer(raw),
        'AES-GCM',
        false,
        ['encrypt', 'decrypt'],
      );
    }
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, [
      'encrypt',
      'decrypt',
    ]);
    const exported = new Uint8Array(await crypto.subtle.exportKey('raw', key));
    localStorage.setItem(KEY_STORAGE, bytesToBase64(exported));
    return key;
  }

  private async encrypt(plaintext: string): Promise<string> {
    const key = await this.getKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = new Uint8Array(
      await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv },
        key,
        toArrayBuffer(new TextEncoder().encode(plaintext)),
      ),
    );
    const combined = new Uint8Array(iv.length + cipher.length);
    combined.set(iv, 0);
    combined.set(cipher, iv.length);
    return bytesToBase64(combined);
  }

  private async decrypt(payload: string): Promise<string> {
    const key = await this.getKey();
    const combined = base64ToBytes(payload);
    const iv = combined.slice(0, 12);
    const cipher = combined.slice(12);
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      toArrayBuffer(cipher),
    );
    return new TextDecoder().decode(plain);
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) {
    binary += String.fromCharCode(b);
  }
  return btoa(binary);
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(view.byteLength);
  new Uint8Array(buffer).set(view);
  return buffer;
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function firstValueOf<T>(obs: Observable<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const sub = obs.subscribe({
      next: (v) => {
        resolve(v);
        sub.unsubscribe();
      },
      error: reject,
    });
  });
}
