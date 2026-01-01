"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

type ChannelType = 'instagram' | 'facebook' | 'telegram' | 'whatsapp';

export interface SocialAccount {
    id: string;
    name: string;
    pictureUrl?: string;
    username?: string; // For Instagram
    accessToken?: string; // Page Access Token
    instagram_business_account?: {
        id: string;
        username?: string;
    };
}

interface AppContextType {
    connectedChannels: ChannelType[];
    isPro: boolean;
    contactsCount: number;
    facebookPage: SocialAccount | null;
    instagramAccount: SocialAccount | null;
    connectChannel: (channel: ChannelType, data?: SocialAccount) => void;
    disconnectChannel: (channel: ChannelType) => void;
}

const AppContext = createContext<AppContextType>({
    connectedChannels: [],
    isPro: false,
    contactsCount: 4932,
    facebookPage: null,
    instagramAccount: null,
    connectChannel: () => { },
    disconnectChannel: () => { },
});

export const useApp = () => useContext(AppContext);

export function AppProvider({ children }: { children: React.ReactNode }) {
    const [connectedChannels, setConnectedChannels] = useState<ChannelType[]>([]); // Default empty, user must connect manually
    const [isPro, setIsPro] = useState(false);
    const [contactsCount, setContactsCount] = useState(4932);

    const [facebookPage, setFacebookPage] = useState<SocialAccount | null>(null);
    const [instagramAccount, setInstagramAccount] = useState<SocialAccount | null>(null);

    // Load User Settings from LocalStorage on Mount
    useEffect(() => {
        const savedChannels = localStorage.getItem('connectedChannels');
        const savedFB = localStorage.getItem('facebookPage');
        const savedIG = localStorage.getItem('instagramAccount');

        let channels = savedChannels ? JSON.parse(savedChannels) : [];
        let fbPage = savedFB ? JSON.parse(savedFB) : null;
        let igAccount = savedIG ? JSON.parse(savedIG) : null;

        // If no channels connected, we could prompt user or leave empty
        // Previously hardcoded logic removed as the token expired. 
        // User should connect via Settings page for a fresh token.

        setConnectedChannels(channels);
        setFacebookPage(fbPage);
        setInstagramAccount(igAccount);
    }, []);

    // Save to LocalStorage on Change
    useEffect(() => {
        localStorage.setItem('connectedChannels', JSON.stringify(connectedChannels));
        localStorage.setItem('facebookPage', JSON.stringify(facebookPage));
        localStorage.setItem('instagramAccount', JSON.stringify(instagramAccount));
    }, [connectedChannels, facebookPage, instagramAccount]);

    const connectChannel = (channel: ChannelType, data?: SocialAccount) => {
        if (!connectedChannels.includes(channel)) {
            setConnectedChannels(prev => [...prev, channel]);
        }
        if (data) {
            if (channel === 'facebook') setFacebookPage(data);
            if (channel === 'instagram') setInstagramAccount(data);
        }
    };

    const disconnectChannel = (channel: ChannelType) => {
        setConnectedChannels(prev => prev.filter(c => c !== channel));
        if (channel === 'facebook') setFacebookPage(null);
        if (channel === 'instagram') setInstagramAccount(null);
    };

    return (
        <AppContext.Provider value={{
            connectedChannels,
            isPro,
            contactsCount,
            facebookPage,
            instagramAccount,
            connectChannel,
            disconnectChannel
        }}>
            {children}
        </AppContext.Provider>
    );
}
