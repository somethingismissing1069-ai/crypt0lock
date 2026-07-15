import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';
import { env } from '../config/env';
import { EncryptionResult } from '../types';
import { logger } from '../utils/logger';

const ALGORITHM = 'aes-256-cbc';
const KEY_LENGTH = 32; // 256 bits
const IV_LENGTH = 16; // 128 bits for AES

export class EncryptionService {
  private masterKey: Buffer;

  constructor() {
    // Derive a proper 256-bit master key from the env variable
    this.masterKey = crypto
      .createHash('sha256')
      .update(env.ENCRYPTION_MASTER_KEY)
      .digest();
  }

  /**
   * Generate a random AES-256 key for file encryption
   */
  generateFileKey(): Buffer {
    return crypto.randomBytes(KEY_LENGTH);
  }

  /**
   * Generate a random IV for AES-CBC
   */
  generateIV(): Buffer {
    return crypto.randomBytes(IV_LENGTH);
  }

  /**
   * Encrypt the file encryption key with the master key for secure storage
   */
  encryptFileKey(fileKey: Buffer): string {
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.masterKey, iv);
    const encrypted = Buffer.concat([cipher.update(fileKey), cipher.final()]);
    // Store as: iv:encryptedKey (both hex encoded)
    return `${iv.toString('hex')}:${encrypted.toString('hex')}`;
  }

  /**
   * Decrypt the file encryption key using the master key
   */
  decryptFileKey(encryptedKey: string): Buffer {
    const [ivHex, encryptedHex] = encryptedKey.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const encrypted = Buffer.from(encryptedHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, this.masterKey, iv);
    return Buffer.concat([decipher.update(encrypted), decipher.final()]);
  }

  /**
   * Encrypt a file using AES-256-CBC with streaming
   * This is memory-efficient for large files
   */
  async encryptFile(
    sourcePath: string,
    destPath: string
  ): Promise<EncryptionResult> {
    const fileKey = this.generateFileKey();
    const iv = this.generateIV();

    // Ensure destination directory exists
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    // Create cipher stream
    const cipher = crypto.createCipheriv(ALGORITHM, fileKey, iv);

    // Create read and write streams
    const readStream = fs.createReadStream(sourcePath);
    const writeStream = fs.createWriteStream(destPath);

    // Pipe: read -> cipher -> write
    await pipeline(readStream, cipher, writeStream);

    // Get encrypted file size
    const stats = fs.statSync(destPath);

    // Encrypt the file key for storage (never store raw key)
    const encryptedFileKey = this.encryptFileKey(fileKey);

    logger.debug('File encrypted successfully', {
      sourcePath,
      destPath,
      encryptedSize: stats.size,
    });

    return {
      encryptedPath: destPath,
      encryptedSize: stats.size,
      key: encryptedFileKey,
      iv: iv.toString('hex'),
      algorithm: ALGORITHM,
    };
  }

  /**
   * Decrypt a file using AES-256-CBC with streaming
   */
  async decryptFile(
    sourcePath: string,
    destPath: string,
    encryptedKey: string,
    ivHex: string
  ): Promise<string> {
    // Decrypt the file key
    const fileKey = this.decryptFileKey(encryptedKey);
    const iv = Buffer.from(ivHex, 'hex');

    // Ensure destination directory exists
    const destDir = path.dirname(destPath);
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    // Create decipher stream
    const decipher = crypto.createDecipheriv(ALGORITHM, fileKey, iv);

    // Create read and write streams
    const readStream = fs.createReadStream(sourcePath);
    const writeStream = fs.createWriteStream(destPath);

    // Pipe: read -> decipher -> write
    await pipeline(readStream, decipher, writeStream);

    logger.debug('File decrypted successfully', { sourcePath, destPath });

    return destPath;
  }

  /**
   * Decrypt a file and return a readable stream (for direct download)
   */
  getDecryptStream(
    sourcePath: string,
    encryptedKey: string,
    ivHex: string
  ): NodeJS.ReadableStream {
    const fileKey = this.decryptFileKey(encryptedKey);
    const iv = Buffer.from(ivHex, 'hex');
    const decipher = crypto.createDecipheriv(ALGORITHM, fileKey, iv);
    const readStream = fs.createReadStream(sourcePath);
    return readStream.pipe(decipher);
  }

  /**
   * Generate SHA-256 checksum of a file
   */
  async generateChecksum(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);

      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', (error) => reject(error));
    });
  }
}

export const encryptionService = new EncryptionService();
