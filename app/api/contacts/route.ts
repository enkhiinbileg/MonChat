import { NextResponse } from 'next/server';
import { getContacts, upsertContact } from '@/lib/db';

export async function GET() {
    try {
        const contacts = getContacts();
        return NextResponse.json(contacts);
    } catch (error) {
        return NextResponse.json({ error: 'Failed to fetch contacts' }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const contact = await request.json();
        if (!contact.id) {
            return NextResponse.json({ error: 'Contact ID is required' }, { status: 400 });
        }
        upsertContact(contact);
        return NextResponse.json({ success: true, contact });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to upsert contact' }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const contact = await request.json();
        if (!contact.id) {
            return NextResponse.json({ error: 'Contact ID is required' }, { status: 400 });
        }
        upsertContact(contact);
        return NextResponse.json({ success: true, contact });
    } catch (error) {
        return NextResponse.json({ error: 'Failed to update contact' }, { status: 500 });
    }
}
