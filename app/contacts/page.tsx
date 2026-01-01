"use client";

import { useEffect, useState } from "react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Download, Edit2, Plus, X } from "lucide-react";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { Label } from "@/components/ui/label";
import { useLanguage } from "@/components/providers/language-provider";

interface Contact {
    id: string;
    name: string;
    status: "Subscribed" | "Unsubscribed";
    channel: "IG" | "FB" | "WA";
    lastInteraction: string;
    avatar: string;
    phone?: string;
    tags?: string[];
}

export default function ContactsPage() {
    const { t } = useLanguage();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
    const [isEditOpen, setIsEditOpen] = useState(false);

    // Form states
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editTags, setEditTags] = useState<string[]>([]);
    const [newTag, setNewTag] = useState("");

    const fetchContacts = async () => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/contacts");
            const data = await res.json();
            if (Array.isArray(data)) {
                setContacts(data);
            }
        } catch (error) {
            console.error("Failed to fetch contacts:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchContacts();
    }, []);

    const handleEditClick = (contact: Contact) => {
        setSelectedContact(contact);
        setEditName(contact.name);
        setEditPhone(contact.phone || "");
        setEditTags(contact.tags || []);
        setIsEditOpen(true);
    };

    const handleSave = async () => {
        if (!selectedContact) return;

        const updatedContact = {
            ...selectedContact,
            name: editName,
            phone: editPhone,
            tags: editTags,
        };

        try {
            const res = await fetch("/api/contacts", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedContact),
            });

            if (res.ok) {
                setContacts(prev => prev.map(c => c.id === selectedContact.id ? updatedContact : c));
                setIsEditOpen(false);
            }
        } catch (error) {
            console.error("Failed to save contact:", error);
        }
    };

    const addTag = () => {
        if (newTag && !editTags.includes(newTag)) {
            setEditTags([...editTags, newTag]);
            setNewTag("");
        }
    };

    const removeTag = (tag: string) => {
        setEditTags(editTags.filter(t => t !== tag));
    };

    const filteredContacts = contacts.filter(c =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.phone && c.phone.includes(searchQuery)) ||
        (c.tags && c.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())))
    );

    return (
        <div className="flex flex-col h-full bg-slate-50 dark:bg-background">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-white dark:bg-background dark:border-b-white/10">
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">{t('contacts.title')}</h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="dark:bg-transparent dark:text-white dark:hover:bg-white/10 dark:border-white/20">
                        <Download className="mr-2 h-4 w-4" />
                        {t('contacts.export')}
                    </Button>
                    <Button size="sm" className="dark:bg-blue-600 dark:text-white">
                        {t('contacts.add')}
                    </Button>
                </div>
            </div>

            <div className="p-6 space-y-4">
                <div className="flex items-center gap-2">
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            type="search"
                            placeholder={t('contacts.searchPlaceholder')}
                            className="pl-9 bg-white dark:bg-card dark:text-white dark:border-white/10"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" size="icon" className="dark:bg-card dark:text-white dark:border-white/10 dark:hover:bg-white/10">
                        <Filter className="h-4 w-4" />
                    </Button>
                </div>

                <div className="rounded-md border bg-white dark:bg-card dark:border-white/10 overflow-hidden">
                    <Table>
                        <TableHeader>
                            <TableRow className="dark:border-white/10 dark:hover:bg-white/5">
                                <TableHead className="w-[50px]">
                                    <Checkbox className="dark:border-white/50" />
                                </TableHead>
                                <TableHead className="dark:text-slate-400">{t('contacts.table.user')}</TableHead>
                                <TableHead className="dark:text-slate-400">{t('contacts.table.status')}</TableHead>
                                <TableHead className="dark:text-slate-400">{t('contacts.table.channel')}</TableHead>
                                <TableHead className="dark:text-slate-400">{t('contacts.table.tags')}</TableHead>
                                <TableHead className="dark:text-slate-400">{t('contacts.table.lastInteraction')}</TableHead>
                                <TableHead className="text-right dark:text-slate-400">{t('contacts.table.actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                                        {t('contacts.loading')}
                                    </TableCell>
                                </TableRow>
                            ) : filteredContacts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-slate-500">
                                        {t('contacts.notFound')}
                                    </TableCell>
                                </TableRow>
                            ) : filteredContacts.map((contact) => (
                                <TableRow key={contact.id} className="dark:border-white/10 dark:hover:bg-white/5">
                                    <TableCell>
                                        <Checkbox className="dark:border-white/50" />
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={contact.avatar} alt={contact.name} />
                                                <AvatarFallback className="dark:bg-gray-700 dark:text-white">{contact.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span className="font-medium text-sm text-slate-900 dark:text-white">{contact.name}</span>
                                                {contact.phone && <span className="text-xs text-slate-500">{contact.phone}</span>}
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={contact.status === 'Subscribed' ? 'default' : 'secondary'} className={contact.status === 'Subscribed' ? 'bg-green-100 text-green-700 hover:bg-green-100 border-none dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-600 hover:bg-slate-100 border-none dark:bg-slate-800 dark:text-slate-400'}>
                                            {contact.status === 'Subscribed' ? t('contacts.status.subscribed') : t('contacts.status.unsubscribed')}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-[10px] font-bold dark:border-white/20 dark:text-slate-300">{contact.channel}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex flex-wrap gap-1">
                                            {contact.tags?.map(tag => (
                                                <Badge key={tag} variant="secondary" className="text-[10px] bg-blue-50 text-blue-600 border-none dark:bg-blue-900/30 dark:text-blue-400">
                                                    {tag}
                                                </Badge>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-slate-500 text-sm">
                                        {new Date(contact.lastInteraction).toLocaleString('mn-MN', {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit'
                                        })}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleEditClick(contact)} className="dark:hover:bg-white/10">
                                            <Edit2 className="h-4 w-4 text-slate-400" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <div className="text-xs text-slate-500 text-center">
                    {t('contacts.totalShowing').replace('{count}', filteredContacts.length.toString())}
                </div>
            </div>

            <Sheet open={isEditOpen} onOpenChange={setIsEditOpen}>
                <SheetContent className="sm:max-w-md dark:bg-card dark:border-l-white/10 dark:text-white">
                    <SheetHeader>
                        <SheetTitle className="dark:text-white">{t('contacts.sheet.title')}</SheetTitle>
                        <SheetDescription className="dark:text-slate-400">
                            {t('contacts.sheet.desc')}
                        </SheetDescription>
                    </SheetHeader>
                    <div className="py-6 space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="dark:text-white">{t('contacts.form.name')}</Label>
                            <Input
                                id="name"
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                placeholder="Name"
                                className="dark:bg-background dark:border-white/10 dark:text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone" className="dark:text-white">{t('contacts.form.phone')}</Label>
                            <Input
                                id="phone"
                                value={editPhone}
                                onChange={(e) => setEditPhone(e.target.value)}
                                placeholder="Phone"
                                className="dark:bg-background dark:border-white/10 dark:text-white"
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="dark:text-white">{t('contacts.form.tags')}</Label>
                            <div className="flex flex-wrap gap-2 mb-2">
                                {editTags.map(tag => (
                                    <Badge key={tag} className="bg-blue-50 text-blue-600 hover:bg-blue-100 border-none py-1 pl-3 pr-1 flex items-center gap-1 dark:bg-blue-900/30 dark:text-blue-400">
                                        {tag}
                                        <button onClick={() => removeTag(tag)} className="hover:bg-blue-200 rounded-full p-0.5 dark:hover:bg-blue-800">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <Input
                                    value={newTag}
                                    onChange={(e) => setNewTag(e.target.value)}
                                    placeholder={t('contacts.form.newTagPlaceholder')}
                                    onKeyDown={(e) => e.key === 'Enter' && addTag()}
                                    className="dark:bg-background dark:border-white/10 dark:text-white"
                                />
                                <Button size="icon" variant="outline" onClick={addTag} className="dark:bg-background dark:border-white/10 dark:text-white dark:hover:bg-white/10">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                    <div className="flex justify-end gap-3 pt-6 border-t mt-4 dark:border-white/10">
                        <Button variant="outline" onClick={() => setIsEditOpen(false)} className="dark:bg-transparent dark:text-white dark:border-white/20 dark:hover:bg-white/10">{t('contacts.sheet.cancel')}</Button>
                        <Button onClick={handleSave} className="dark:bg-blue-600 dark:text-white">{t('contacts.sheet.save')}</Button>
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}
