"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';

interface FacebookContextType {
    sdkLoaded: boolean;
    login: () => Promise<any>;
    logout: () => void;
    getConnectedAccounts: () => Promise<any>;
    checkPermissions: () => Promise<any>;
    getMe: () => Promise<any>;
    rawApiCall: (path: string) => Promise<any>;
    getPageData: (pageId: string) => Promise<any>;

    // Chat API
    api_getConversations: (pageId: string, accessToken: string, platform?: 'instagram' | 'messenger', after?: string) => Promise<any>;
    api_getIGConversations: (igUserId: string, accessToken: string, after?: string) => Promise<any>;
    api_getMessages: (conversationId: string, accessToken: string) => Promise<any>;
    api_sendMessage: (pageId: string, recipientId: string, text: string, accessToken: string, attachment?: any) => Promise<any>;
}

const FacebookContext = createContext<FacebookContextType>({
    sdkLoaded: false,
    login: async () => null,
    logout: () => { },
    getConnectedAccounts: async () => null,
    checkPermissions: async () => null,
    getMe: async () => null,
    rawApiCall: async () => null,
    getPageData: async () => null,
    api_getConversations: async () => null,
    api_getIGConversations: async () => null,
    api_getMessages: async () => null,
    api_sendMessage: async () => null,
});

export const useFacebook = () => useContext(FacebookContext);

export function FacebookProvider({ children }: { children: React.ReactNode }) {
    const [sdkLoaded, setSdkLoaded] = useState(false);

    useEffect(() => {
        const initFB = () => {
            if (window.FB) {
                window.FB.init({
                    appId: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID || '879931464482281', // Fallback for safety
                    cookie: true,
                    xfbml: true,
                    version: 'v19.0'
                });
                setSdkLoaded(true);
                console.log("Facebook SDK Initialized");
            }
        };

        if (window.FB) {
            initFB();
            return;
        }

        if (document.getElementById('facebook-jssdk')) {
            // Script already exists, wait for it to load if not yet ready
            const checkFB = setInterval(() => {
                if (window.FB) {
                    initFB();
                    clearInterval(checkFB);
                }
            }, 100);
            setTimeout(() => clearInterval(checkFB), 5000); // Timeout after 5s
            return;
        }

        const script = document.createElement('script');
        script.id = 'facebook-jssdk';
        script.src = "https://connect.facebook.net/en_US/sdk.js";
        script.async = true;
        script.defer = true;
        script.crossOrigin = "anonymous";

        script.onload = initFB;

        document.body.appendChild(script);

        // --- CONSOLE PATCH ---
        // Prevents the "overriding current access token" warning from popping up as a Next.js error overlay.
        // This warning is often triggered incorrectly in React dev environments when calling FB.api.
        const originalError = console.error;
        console.error = (...args: any[]) => {
            if (args[0] && typeof args[0] === 'string' &&
                (args[0].includes('overriding current access token') ||
                    args[0].includes('Facebook SDK is being initialized twice'))) {
                // Use log instead of warn to be less intrusive in some dev tools
                console.log("[FB SDK CLIP]", ...args);
                return;
            }
            originalError.apply(console, args);
        };
    }, []);

    const login = async (): Promise<any> => {
        if (!window.FB) return { error: "SDK not loaded" };

        return new Promise((resolve) => {
            window.FB.login((response: any) => {
                resolve(response);
            }, {
                scope: 'public_profile,email,pages_show_list,pages_read_engagement,instagram_basic,instagram_manage_messages,pages_manage_metadata,pages_messaging',
                return_scopes: true,
                auth_type: 'rerequest' // Forces prompt if permissions were previously declined/missing
            });
        });
    };

    const logout = () => {
        if (window.FB) {
            window.FB.logout(() => {
                console.log("Logged out");
            });
        }
    };

    const getConnectedAccounts = async (): Promise<any> => {
        if (!window.FB) return null;

        const fetchAccounts = (fields: string) => {
            return new Promise((resolve) => {
                const params: any = { fields };
                const currentToken = window.FB.getAccessToken();
                if (currentToken) params.access_token = currentToken;

                window.FB.api('/me/accounts', 'GET', params, (response: any) => resolve(response));
            });
        };

        // 1. Try Rich Fetch (Includes IG info)
        let response: any = await fetchAccounts('name,id,picture{url},access_token,instagram_business_account{id,username,profile_picture_url}');

        // 2. Fallback: Minimal Fetch (If Rich Fetch fails or returns empty unexpectedly)
        if (!response || response.error || (response.data && response.data.length === 0)) {
            console.warn("Rich fetch failed/empty, trying minimal fetch...", response);
            const fallbackResponse: any = await fetchAccounts('name,id,access_token,picture{url}');
            if (fallbackResponse && !fallbackResponse.error && fallbackResponse.data && fallbackResponse.data.length > 0) {
                return { data: fallbackResponse.data };
            }
        }

        return { data: response && !response.error ? response.data : [] };
    };

    const getPageData = async (pageId: string): Promise<any> => {
        if (!window.FB) return null;
        return new Promise((resolve, reject) => {
            const params: any = {
                fields: 'name,id,picture{url},access_token,instagram_business_account{id,username,profile_picture_url}'
            };

            const currentToken = window.FB.getAccessToken();
            if (currentToken) params.access_token = currentToken;

            window.FB.api(
                `/${pageId}`,
                'GET',
                params,
                (response: any) => {
                    if (response && !response.error) {
                        resolve(response);
                    } else {
                        reject(response.error);
                    }
                }
            );
        });
    }

    const checkPermissions = async (): Promise<any> => {
        if (!window.FB) return null;
        return new Promise((resolve) => {
            window.FB.api('/me/permissions', (response: any) => {
                resolve(response);
            });
        });
    };

    const getMe = async (): Promise<any> => {
        if (!window.FB) return null;
        return new Promise((resolve) => {
            window.FB.api('/me', { fields: 'name,id' }, (response: any) => {
                resolve(response);
            });
        });
    }

    const rawApiCall = async (path: string): Promise<any> => {
        if (!window.FB) return { error: "No SDK" };
        return new Promise((resolve) => {
            window.FB.api(path, (response: any) => resolve(response));
        });
    }

    // --- RAW FETCH HELPER (REFACTORED TO USE SDK) ---
    const graphApiCall = async (endpoint: string, method: string, params: any, accessToken: string): Promise<any> => {
        if (!window.FB) {
            throw { message: "Facebook SDK not loaded. Please wait or refresh." };
        }

        return new Promise((resolve, reject) => {
            // Merge access token into parameters
            const apiParams = { ...params, access_token: accessToken };

            window.FB.api(
                endpoint,
                method,
                apiParams,
                (response: any) => {
                    if (!response) {
                        reject({ message: "No response from Facebook API" });
                    } else if (response.error) {
                        // Ensure error object has a message property and handles empty objects
                        const errorObj = typeof response.error === 'object' ? response.error : { message: String(response.error) };
                        if (!errorObj.message) {
                            errorObj.message = response.error.error_user_msg || response.error.error_subcode || "Unknown Facebook API Error";
                        }
                        console.warn("FB.api Error:", errorObj);
                        reject(errorObj);
                    } else {
                        resolve(response);
                    }
                }
            );
        });
    };

    // --- CHAT API ---

    const api_getConversations = async (pageId: string, accessToken: string, platform?: 'instagram' | 'messenger', after?: string): Promise<any> => {
        // Fallback or specific logic
        const fetchWithFields = async (fields: string, limit: number) => {
            const params: any = {
                fields: fields,
                limit: limit
            };
            if (after) params.after = after;
            if (platform) params.platform = platform;

            return await graphApiCall(`/${pageId}/conversations`, 'GET', params, accessToken);
        };

        try {
            // Choose fields based on platform
            const commonFields = 'updated_time,unread_count,snippet,messages.limit(1){id,message,from}';
            const fieldString = platform === 'instagram'
                ? `participants{username,name,id,profile_picture_url},${commonFields}`
                : `participants{name,id,picture{url}},${commonFields}`;

            const fetchLimit = platform === 'instagram' ? 5 : 10;
            const res = await fetchWithFields(fieldString, fetchLimit) as any;
            return { data: res.data, paging: res.paging };
        } catch (e) {
            console.warn("Full fetch failed, trying minimal fallback...", e);
            try {
                const resFallback = await fetchWithFields('id,updated_time,snippet,participants{name,id}', 5) as any;
                return { data: resFallback.data };
            } catch (e2) {
                return { error: e };
            }
        }
    }

    const api_getIGConversations = async (igUserId: string, accessToken: string, after?: string): Promise<any> => {
        const params: any = {
            fields: 'id,updated_time,snippet,participants{username,name,id,profile_picture_url},messages.limit(1){id,message,from}',
            limit: 5
        };
        if (after) params.after = after;

        try {
            return await graphApiCall(`/${igUserId}/conversations`, 'GET', params, accessToken);
        } catch (e) {
            return { error: e };
        }
    }

    const api_getMessages = async (conversationId: string, accessToken: string): Promise<any> => {
        try {
            return await graphApiCall(`/${conversationId}/messages`, 'GET', {
                fields: 'message,created_time,from,to,attachments,sticker',
                limit: 50
            }, accessToken);
        } catch (e) {
            return { error: e };
        }
    }

    const api_sendMessage = async (pageId: string, recipientId: string, text: string, accessToken: string, attachment?: any): Promise<any> => {
        try {
            const body: any = {
                recipient: { id: recipientId },
                message: {}
            };

            if (text) body.message.text = text;
            if (attachment) {
                // Check for direct file upload (Localhost support)
                // STRATEGY: 2-Step Upload (MonChat Logic)
                // 1. Upload to message_attachments to get ID
                // 2. Send message with attachment_id
                if (attachment.filedata) {
                    try {
                        const formData = new FormData();
                        formData.append('message', JSON.stringify({
                            attachment: {
                                type: "image",
                                payload: { is_reusable: true }
                            }
                        }));
                        formData.append('filedata', attachment.filedata, 'image.jpg');
                        // access_token removed from body, put in URL

                        // Step 1: Upload to media endpoint
                        console.log("Step 1: Uploading to message_attachments...");
                        const uploadRes = await fetch(`https://graph.facebook.com/v19.0/${pageId}/message_attachments?access_token=${accessToken}`, {
                            method: 'POST',
                            body: formData
                        });
                        const uploadData = await uploadRes.json();
                        console.log("Step 1 Result:", uploadData);

                        if (uploadData.error) throw uploadData.error;
                        if (!uploadData.attachment_id) throw { message: "No attachment_id returned" };

                        console.log("Step 1 Success. ID:", uploadData.attachment_id);

                        // Step 2: Send Message with ID
                        body.message.attachment = {
                            type: "image",
                            payload: {
                                attachment_id: uploadData.attachment_id
                            }
                        };

                    } catch (err) {
                        console.error("Upload Failed:", err);
                        return { error: err };
                    }
                } else {
                    body.message.attachment = attachment;
                }
            }

            return await graphApiCall(`/${pageId}/messages`, 'POST', body, accessToken);
        } catch (e) {
            return { error: e };
        }
    }

    return (
        <FacebookContext.Provider value={{
            sdkLoaded,
            login,
            logout,
            getConnectedAccounts,
            checkPermissions,
            getMe,
            rawApiCall,
            getPageData,
            api_getConversations,
            api_getIGConversations,
            api_getMessages,
            api_sendMessage
        }}>
            {children}
        </FacebookContext.Provider>
    );
}

declare global {
    interface Window {
        FB: any;
    }
}
