import { v4 as uuidv4 } from 'uuid';

const DEVICE_ID_KEY = 'skillloot_device_id';
let inMemory = '';

export function getDeviceId(): string {
    if (typeof window === 'undefined') return '';
    if (inMemory) return inMemory;
    try {
        inMemory = localStorage.getItem(DEVICE_ID_KEY) || uuidv4();
        localStorage.setItem(DEVICE_ID_KEY, inMemory);
    } catch {
        // Private browsing can deny storage. Keep this tab usable.
        inMemory ||= uuidv4();
    }
    return inMemory;
}
