import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const HOME = process.env.KITTENVOICE_HOME || path.join(os.homedir(), '.kittenvoice');
export const SETTINGS_FILE = path.join(HOME, 'settings.json');
export const RUNTIME_FILE = path.join(HOME, 'runtime.json');
export const LOG_DIR = path.join(HOME, 'logs');
export const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ENGINE_DIR = path.join(APP_ROOT, 'engine');
export const DEFAULT_PORT = 47290;
