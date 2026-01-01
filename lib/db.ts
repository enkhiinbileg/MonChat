import fs from 'fs';
import path from 'path';

const DATA_FILE = path.join(process.cwd(), 'data', 'contacts.json');

export interface Contact {
    id: string;
    name: string;
    status: "Subscribed" | "Unsubscribed";
    channel: "IG" | "FB" | "WA";
    lastInteraction: string;
    avatar: string;
    phone?: string;
    tags?: string[];
}

function ensureDataFile() {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
        fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
    }
}

export function getContacts(): Contact[] {
    ensureDataFile();
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(data);
    } catch (e) {
        console.error("Failed to read contacts:", e);
        return [];
    }
}

export function saveContacts(contacts: Contact[]) {
    ensureDataFile();
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(contacts, null, 2));
    } catch (e) {
        console.error("Failed to save contacts:", e);
    }
}

export function upsertContact(contact: Partial<Contact> & { id: string }) {
    const contacts = getContacts();
    const index = contacts.findIndex(c => c.id === contact.id);

    if (index !== -1) {
        contacts[index] = { ...contacts[index], ...contact };
    } else {
        const newContact: Contact = {
            id: contact.id,
            name: contact.name || 'Unknown',
            status: contact.status || 'Subscribed',
            channel: contact.channel || 'FB',
            lastInteraction: contact.lastInteraction || new Date().toISOString(),
            avatar: contact.avatar || '',
            phone: contact.phone || '',
            tags: contact.tags || [],
            ...contact
        };
        contacts.push(newContact);
    }
    saveContacts(contacts);
    return contact;
}
