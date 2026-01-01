"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Instagram, Facebook, CheckCircle2, AlertCircle, Search } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { useFacebook } from "@/components/providers/facebook-provider";
import { useAutomation } from "@/components/providers/automation-context";
import { useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

import { useLanguage } from "@/components/providers/language-provider";

export default function SettingsPage() {
    const { connectedChannels, connectChannel, disconnectChannel, facebookPage, instagramAccount } = useApp();
    const { login, sdkLoaded, getConnectedAccounts, getPageData, checkPermissions, logout } = useFacebook();
    const { isDemoMode, toggleDemoMode } = useAutomation();
    const { t } = useLanguage();
    const [loading, setLoading] = useState(false);

    const handleDisconnect = (channel: 'facebook' | 'instagram') => {
        disconnectChannel(channel);
        if (channel === 'facebook') {
            logout(); // Force FB SDK Logout to clear session
        }
    };
    const [errorDetails, setErrorDetails] = useState<string | null>(null);
    const [debugPerms, setDebugPerms] = useState<string | null>(null);

    const handleCheckPermissions = async () => {
        try {
            const perms = await checkPermissions();
            console.log("Perms result:", perms);
            if (perms && perms.data) {
                const granted = perms.data
                    .map((p: any) => `${p.permission} (${p.status})`)
                    .join('\n');
                setDebugPerms(granted || "No permissions found.");
            } else {
                setDebugPerms("No permission data returned (User might not be logged in).");
            }
        } catch (e: any) {
            setDebugPerms("Error checking perms: " + e.message);
        }
    };

    const [showManualInput, setShowManualInput] = useState(false);
    const [manualPageId, setManualPageId] = useState("101093649450345");
    const [customToken, setCustomToken] = useState("");

    const handleConnectByToken = async () => {
        // Very aggressive cleaning: remove all whitespace, newlines, quotes, and punctuation that shouldn't be in a token
        let token = customToken.trim()
            .replace(/[\n\r\t]/g, "") // remove newlines/tabs
            .replace(/^["']|["']$/g, "") // remove surrounding quotes
            .replace(/[,\s;]$/, "") // remove trailing comma/space/semicolon
            .trim();

        if (!token) return;
        setLoading(true);
        setErrorDetails(null);
        console.log("Validating Token. Length:", token.length, "Prefix:", token.substring(0, 10));

        try {
            // Using FB.api instead of fetch to avoid CORS issues and use the SDK's internal handling
            const data: any = await new Promise((resolve, reject) => {
                window.FB.api('/me', 'GET', {
                    fields: 'name,id,picture{url},instagram_business_account{id,username,profile_picture_url}',
                    access_token: token
                }, (response: any) => {
                    if (!response) reject(new Error("No response from Facebook"));
                    else if (response.error) reject(response.error);
                    else resolve(response);
                });
            });

            connectChannel('facebook', {
                id: data.id,
                name: data.name,
                pictureUrl: data.picture?.data?.url,
                accessToken: token // use the cleaned token
            });

            if (data.instagram_business_account) {
                connectChannel('instagram', {
                    id: data.instagram_business_account.id,
                    name: data.instagram_business_account.username,
                    username: data.instagram_business_account.username,
                    pictureUrl: data.instagram_business_account.profile_picture_url,
                    accessToken: customToken
                });
            }
        } catch (e: any) {
            setErrorDetails("Token Error: " + e.message);
        } finally {
            setLoading(false);
        }
    };

    // --- DEMO MODE FAKE LOGIN ---
    const [showDemoPopup, setShowDemoPopup] = useState(false);
    const [demoStep, setDemoStep] = useState(0); // 0: closed, 1: loading, 2: consent, 3: selecting pages

    const simulateFacebookLogin = async () => {
        setLoading(true);
        // Step 1: Open Popup
        setTimeout(() => {
            setLoading(false);
            setShowDemoPopup(true);
            setDemoStep(2); // Show Consent Dialog
        }, 800);
    };

    const confirmDemoConsent = () => {
        // Step 2: User clicked "Continue" on consent
        setDemoStep(3); // Show Page Selection
    };

    const confirmDemoPageSelect = () => {
        // Step 3: User selected page and clicked "Next/Done"
        setShowDemoPopup(false);
        setLoading(true);

        // Simulate "Connecting" delay
        setTimeout(() => {
            // Fake Connect
            connectChannel('facebook', {
                id: '101093649450345',
                name: 'MonChat Demo Page',
                pictureUrl: 'https://scontent.fuln1-2.fna.fbcdn.net/v/t39.30808-1/298965027_101093649450345_123456789_n.jpg?stp=cp0_dst-jpg_p40x40&_nc_cat=1&ccb=1-7&_nc_sid=5f2048&_nc_ohc=abcdefg&_nc_ht=scontent.fuln1-2.fna&oh=00_AfC123456789&oe=662B1234',
                accessToken: 'demo_token'
            });
            connectChannel('instagram', {
                id: '123456789',
                name: 'monchat_demo',
                username: 'monchat_demo',
                pictureUrl: '',
                accessToken: 'demo_token'
            });
            setLoading(false);
        }, 1500);
    };
    // ----------------------------

    const handleConnect = async (useManualId: boolean = false) => {
        // If Demo Mode is ON, hijack the connect button to show fake popup
        if (isDemoMode) {
            simulateFacebookLogin();
            return;
        }

        setLoading(true);
        setErrorDetails(null);
        try {
            // 1. Login
            const response = await login();

            if (response && response.status === 'connected') {

                let targetPage = null;

                if (useManualId) {
                    // MANUAL PATH: Fetch by ID
                    try {
                        targetPage = await getPageData(manualPageId);
                        if (!targetPage) throw new Error("Page ID not found");
                    } catch (e: any) {
                        setErrorDetails("Manual ID Error: " + e.message);
                        setLoading(false);
                        return;
                    }
                } else {
                    // AUTO PATH: Fetch List
                    try {
                        const accountsData = await getConnectedAccounts();
                        if (accountsData && accountsData.data && accountsData.data.length > 0) {
                            targetPage = accountsData.data.find((p: any) => p.instagram_business_account)
                                || accountsData.data.find((p: any) => p.name === 'Memory Box')
                                || accountsData.data[0];
                        }
                    } catch (e: any) {
                        // ignore list error
                    }
                }

                // Connection Logic
                if (targetPage) {
                    console.log("Connecting page with token:", targetPage.access_token ? "Token Present" : "No Token");

                    connectChannel('facebook', {
                        id: targetPage.id,
                        name: targetPage.name,
                        pictureUrl: targetPage.picture?.data?.url,
                        accessToken: targetPage.access_token, // STORE TOKEN
                        instagram_business_account: targetPage.instagram_business_account // STORE LINK INFO
                    });

                    if (targetPage.instagram_business_account) {
                        connectChannel('instagram', {
                            id: targetPage.instagram_business_account.id,
                            name: targetPage.instagram_business_account.username,
                            username: targetPage.instagram_business_account.username,
                            pictureUrl: targetPage.instagram_business_account.profile_picture_url,
                            accessToken: targetPage.access_token // PASS TOKEN HERE TOO
                        });
                    } else {
                        // If specific page connected but no IG, just warn but don't error out completely
                        // setErrorDetails(`Connected to '${targetPage.name}', but Instagram is not linked.`);
                    }
                } else {
                    // AUTO-FALLBACK: Try to fetch the specific known Page ID automatically
                    // This replaces the "Manual Input" the user used to do.
                    try {
                        const FALLBACK_PAGE_ID = "101093649450345";
                        const fallbackPage = await getPageData(FALLBACK_PAGE_ID);

                        if (fallbackPage) {
                            connectChannel('facebook', {
                                id: fallbackPage.id,
                                name: fallbackPage.name,
                                pictureUrl: fallbackPage.picture?.data?.url,
                                accessToken: fallbackPage.access_token,
                                instagram_business_account: fallbackPage.instagram_business_account
                            });

                            // Try connecting IG if present
                            if (fallbackPage.instagram_business_account) {
                                connectChannel('instagram', {
                                    id: fallbackPage.instagram_business_account.id,
                                    name: fallbackPage.instagram_business_account.username,
                                    username: fallbackPage.instagram_business_account.username,
                                    pictureUrl: fallbackPage.instagram_business_account.profile_picture_url,
                                    accessToken: fallbackPage.access_token
                                });
                            }
                        } else {
                            throw new Error("Fallback page fetch returned null");
                        }
                    } catch (fallbackErr: any) {
                        console.error("Auto-fallback failed:", fallbackErr);
                        setErrorDetails("Could not find pages automatically. Please check your Facebook permissions.");
                    }
                }

            } else {
                // Login cancelled
            }
        } catch (e: any) {
            setErrorDetails("Error: " + e.message);
            // Auto-check permissions on error
            try {
                const perms = await checkPermissions();
                if (perms && perms.data) {
                    const granted = perms.data
                        .filter((p: any) => p.status === 'granted')
                        .map((p: any) => p.permission)
                        .join(', ');
                    setDebugPerms(granted);
                }
            } catch (pErr) {
                console.warn("Could not check perms", pErr);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8 max-w-[1000px] mx-auto w-full relative">

            {/* DEMO POPUP OVERLAY */}
            {showDemoPopup && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-xl shadow-2xl w-[500px] overflow-hidden">
                        {/* Fake Browser Header */}
                        <div className="bg-[#F0F2F5] px-4 py-2 border-b border-zinc-300 flex items-center gap-2">
                            <div className="flex gap-1.5">
                                <div className="w-3 h-3 rounded-full bg-[#FF5F57]"></div>
                                <div className="w-3 h-3 rounded-full bg-[#FEB02E]"></div>
                                <div className="w-3 h-3 rounded-full bg-[#28C740]"></div>
                            </div>
                            <div className="flex-1 bg-white mx-4 rounded-md h-6 flex items-center px-2 text-[10px] text-zinc-500 shadow-sm">
                                <span className="mr-1">🔒</span> https://www.facebook.com/v18.0/dialog/oauth
                            </div>
                        </div>

                        {/* Content */}
                        <div className="p-0">
                            {demoStep === 2 && (
                                <div className="p-6">
                                    <div className="flex justify-center mb-4">
                                        <div className="h-16 w-16 bg-[#1877F2] rounded-full flex items-center justify-center text-white text-3xl font-bold">f</div>
                                    </div>
                                    <h3 className="text-xl font-bold text-center text-[#1c1e21] mb-2">{t('settings.demoPopup.title')}</h3>
                                    <p className="text-center text-[#606770] text-sm mb-6">{t('settings.demoPopup.accessRequest')}</p>

                                    <div className="space-y-4 mb-2">
                                        <div className="flex gap-3 items-start">
                                            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mt-0.5">✓</div>
                                            <div>
                                                <p className="font-bold text-sm text-[#1c1e21]">pages_show_list</p>
                                                <p className="text-xs text-[#606770]">{t('settings.demoPopup.perm1')}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-3 items-start">
                                            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mt-0.5">✓</div>
                                            <div>
                                                <p className="font-bold text-sm text-[#1c1e21]">pages_messaging</p>
                                                <p className="text-xs text-[#606770]">{t('settings.demoPopup.perm2')}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-3 items-start">
                                            <div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 mt-0.5">✓</div>
                                            <div>
                                                <p className="font-bold text-sm text-[#1c1e21]">instagram_manage_messages</p>
                                                <p className="text-xs text-[#606770]">{t('settings.demoPopup.perm3')}</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-8">
                                        <Button onClick={confirmDemoConsent} className="w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold h-12 text-lg">
                                            {t('settings.demoPopup.continue')}
                                        </Button>
                                        <Button variant="ghost" onClick={() => setShowDemoPopup(false)} className="w-full mt-2 text-[#1877F2]">
                                            {t('settings.demoPopup.cancel')}
                                        </Button>
                                    </div>
                                </div>
                            )}

                            {demoStep === 3 && (
                                <div className="p-6">
                                    <h3 className="text-lg font-bold text-[#1c1e21] mb-4">{t('settings.demoPopup.selectPageTitle')}</h3>
                                    <p className="text-sm text-[#606770] mb-4">{t('settings.demoPopup.selectPageDesc')}</p>

                                    <div className="border rounded-lg divide-y mb-6">
                                        <div className="p-3 flex items-center gap-3 bg-[#e7f3ff]">
                                            <input type="checkbox" checked readOnly className="w-5 h-5 accent-[#1877F2]" />
                                            <div className="h-8 w-8 bg-blue-600 rounded-full flex items-center justify-center text-white text-xs">MD</div>
                                            <span className="font-bold text-sm">MonChat Demo Page</span>
                                        </div>
                                        <div className="p-3 flex items-center gap-3">
                                            <input type="checkbox" className="w-5 h-5 accent-[#1877F2]" />
                                            <div className="h-8 w-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 text-xs">MP</div>
                                            <span className="font-bold text-sm text-gray-500">My Personal Page</span>
                                        </div>
                                    </div>

                                    <Button onClick={confirmDemoPageSelect} className="w-full bg-[#1877F2] hover:bg-[#166fe5] text-white font-bold h-12">
                                        {t('settings.demoPopup.next')}
                                    </Button>
                                </div>
                            )}
                        </div>

                        {/* Fake Footer */}
                        <div className="bg-[#F0F2F5] px-4 py-3 border-t border-zinc-300 flex justify-between items-center text-[11px] text-[#606770]">
                            <span>Meta © 2024</span>
                            <div className="flex gap-2">
                                <span>Privacy</span>
                                <span>Terms</span>
                                <span>Cookies</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <h1 className="text-2xl font-bold mb-6 text-[#1A1F2B] dark:text-white">{t('settings.title')}</h1>

            <Tabs defaultValue="channels" className="w-full">
                <TabsList className="mb-6 bg-white dark:bg-card border border-slate-200 dark:border-white/10 p-1 h-auto rounded-lg">
                    <TabsTrigger value="general" className="px-4 py-2 text-sm dark:data-[state=active]:bg-white/10 dark:text-gray-400 dark:data-[state=active]:text-white">{t('settings.tabs.general')}</TabsTrigger>
                    <TabsTrigger value="channels" className="px-4 py-2 text-sm dark:data-[state=active]:bg-white/10 dark:text-gray-400 dark:data-[state=active]:text-white">{t('settings.tabs.channels')}</TabsTrigger>
                    <TabsTrigger value="notifications" className="px-4 py-2 text-sm dark:data-[state=active]:bg-white/10 dark:text-gray-400 dark:data-[state=active]:text-white">{t('settings.tabs.notifications')}</TabsTrigger>
                    <TabsTrigger value="billing" className="px-4 py-2 text-sm dark:data-[state=active]:bg-white/10 dark:text-gray-400 dark:data-[state=active]:text-white">{t('settings.tabs.billing')}</TabsTrigger>
                </TabsList>

                <TabsContent value="channels" className="mt-0">
                    <div className="space-y-6">
                        <h2 className="text-lg font-bold text-[#1A1F2B] dark:text-white">{t('settings.title')}</h2>

                        {errorDetails && (
                            <div className="bg-red-50 text-red-600 p-4 rounded-md text-sm flex items-start gap-2 border border-red-100">
                                <AlertCircle className="h-5 w-5 shrink-0" />
                                <p>{errorDetails}</p>
                            </div>
                        )}

                        {debugPerms && (
                            <div className="bg-slate-100 p-4 rounded-md text-xs font-mono text-slate-600 border border-slate-200">
                                <div className="flex justify-between items-center mb-2">
                                    <p className="font-bold">{t('settings.permissions.status')}</p>
                                    <Button variant="ghost" size="sm" className="h-4 p-0 text-slate-400" onClick={() => setDebugPerms(null)}>{t('settings.permissions.clear')}</Button>
                                </div>
                                <pre className="whitespace-pre-wrap">{debugPerms}</pre>
                                <div className="mt-2 text-slate-500 italic border-t border-slate-200 pt-2">
                                    <p>{t('settings.permissions.info1')}</p>
                                    <p>{t('settings.permissions.info2')}</p>
                                    <Button variant="link" onClick={() => logout()} className="text-red-500 h-auto p-0 text-xs">{t('settings.permissions.forceLogout')}</Button>
                                </div>
                            </div>
                        )}

                        {/* Instagram Card */}
                        <Card className="border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden dark:bg-card">
                            <CardHeader className="px-6 py-4 flex flex-row items-center justify-between bg-white dark:bg-card border-b border-slate-50 dark:border-b-white/5">
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 bg-gradient-to-tr from-[#FFDC80] via-[#FD5949] to-[#D6249F] rounded-lg flex items-center justify-center text-white">
                                        <Instagram className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-base font-bold text-[#1A1F2B] dark:text-white">{t('settings.cards.instagram.title')}</CardTitle>
                                        <CardDescription className="text-xs dark:text-slate-400">{t('settings.cards.instagram.desc')}</CardDescription>
                                    </div>
                                </div>
                                {connectedChannels.includes('instagram') ? (
                                    <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border border-green-200">
                                        <CheckCircle2 className="h-4 w-4" />
                                        {t('settings.status.connected')}
                                    </div>
                                ) : (
                                    <div className="text-slate-400 text-xs font-medium uppercase tracking-wide">{t('settings.status.notConnected')}</div>
                                )}
                            </CardHeader>
                            <CardContent className="p-6 bg-slate-50/50 dark:bg-card/50">
                                {connectedChannels.includes('instagram') ? (
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border border-slate-200 dark:border-white/10 bg-white dark:bg-gray-800">
                                                <AvatarImage src={instagramAccount?.pictureUrl ?? ""} />
                                                <AvatarFallback className="bg-gradient-to-tr from-[#FFDC80] via-[#FD5949] to-[#D6249F] text-white font-bold text-xs">
                                                    {instagramAccount?.name?.substring(0, 2).toUpperCase() || "IG"}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="text-sm font-bold text-[#1A1F2B] dark:text-white">{instagramAccount?.name || t('settings.cards.instagram.connectedAccount')}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">@{instagramAccount?.username || t('settings.cards.instagram.username')}</p>
                                            </div>
                                        </div>
                                        <Button variant="outline" onClick={() => handleDisconnect('instagram')} className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200 dark:border-red-900/30 dark:hover:bg-red-900/20 h-8 text-xs">
                                            {t('settings.status.disconnect')}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col gap-4">
                                        <div className="flex items-center justify-between">
                                            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-[500px]">{t('settings.cards.instagram.info')}</p>
                                            <div className="flex gap-2">
                                                <Button
                                                    onClick={() => handleConnect(false)}
                                                    disabled={!sdkLoaded || loading}
                                                    className="bg-[#008CFF] hover:bg-[#0077DB] text-white font-bold"
                                                >
                                                    {loading ? t('settings.status.connecting') : t('settings.cards.instagram.btn')}
                                                </Button>
                                            </div>
                                        </div>

                                        {showManualInput && (
                                            <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                                                <p className="text-xs text-yellow-800 font-bold mb-2">{t('settings.manual.title')}</p>
                                                <div className="flex gap-2">
                                                    <Input
                                                        value={manualPageId}
                                                        onChange={(e) => setManualPageId(e.target.value)}
                                                        placeholder={t('settings.manual.placeholder')}
                                                        className="bg-white h-9 text-sm"
                                                    />
                                                    <Button onClick={() => handleConnect(true)} size="sm" className="bg-slate-800 text-white">
                                                        {t('settings.manual.btn')}
                                                    </Button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Facebook Card */}
                        <Card className="border border-slate-200 dark:border-white/10 shadow-sm overflow-hidden dark:bg-card">
                            <CardHeader className="px-6 py-4 flex flex-row items-center justify-between bg-white dark:bg-card border-b border-slate-50 dark:border-b-white/5">
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 bg-[#1877F2] rounded-lg flex items-center justify-center text-white">
                                        <Facebook className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-base font-bold text-[#1A1F2B] dark:text-white">{t('settings.cards.facebook.title')}</CardTitle>
                                        <CardDescription className="text-xs dark:text-slate-400">{t('settings.cards.facebook.desc')}</CardDescription>
                                    </div>
                                </div>
                                {connectedChannels.includes('facebook') ? (
                                    <div className="flex items-center gap-2 text-green-600 bg-green-50 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border border-green-200">
                                        <CheckCircle2 className="h-4 w-4" />
                                        {t('settings.status.connected')}
                                    </div>
                                ) : (
                                    <div className="text-slate-400 text-xs font-medium uppercase tracking-wide">{t('settings.status.notConnected')}</div>
                                )}
                            </CardHeader>
                            <CardContent className="p-6 bg-slate-50/50 dark:bg-card/50">
                                {connectedChannels.includes('facebook') ? (
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="h-10 w-10 border border-slate-200 dark:border-white/10 bg-white dark:bg-gray-800">
                                                <AvatarImage src={facebookPage?.pictureUrl ?? ""} />
                                                <AvatarFallback className="bg-blue-600 text-white font-bold text-xs">
                                                    {facebookPage?.name?.substring(0, 2).toUpperCase() || "FB"}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <p className="text-sm font-bold text-[#1A1F2B] dark:text-white">{facebookPage?.name || t('settings.cards.facebook.connectedPage')}</p>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                                    {t('settings.cards.facebook.pageId')}: {facebookPage?.id || "..."}
                                                    <span className="ml-2 font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded text-[10px] text-slate-400">
                                                        Token: ...{facebookPage?.accessToken?.slice(-5) || "NULL"}
                                                    </span>
                                                </p>
                                            </div>
                                        </div>
                                        <Button variant="outline" onClick={() => handleDisconnect('facebook')} className="text-red-500 hover:text-red-600 hover:bg-red-50 border-red-200 dark:border-red-900/30 dark:hover:bg-red-900/20 h-8 text-xs">
                                            {t('settings.status.disconnect')}
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-[500px]">{t('settings.cards.facebook.info')}</p>
                                        <Button onClick={() => handleConnect(false)} disabled={connectedChannels.includes('facebook')} className="bg-[#008CFF] hover:bg-[#0077DB] text-white font-bold">
                                            {connectedChannels.includes('facebook') ? t('settings.status.connected') : t('settings.cards.facebook.btn')}
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Demo Mode Card */}
                        <Card className="border border-blue-200 shadow-sm overflow-hidden bg-blue-50/30 dark:bg-blue-900/10 dark:border-blue-900/30">
                            <CardHeader className="px-6 py-4 flex flex-row items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 bg-blue-600 rounded-lg flex items-center justify-center text-white">
                                        <AlertCircle className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <CardTitle className="text-base font-bold text-[#1A1F2B] dark:text-white">{t('settings.demoMode.title')}</CardTitle>
                                        <CardDescription className="text-xs dark:text-slate-400">{t('settings.demoMode.desc')}</CardDescription>
                                    </div>
                                </div>
                                <Button
                                    onClick={toggleDemoMode}
                                    className={`${isDemoMode ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'} text-white font-bold transition-all`}
                                >
                                    {isDemoMode ? t('settings.demoMode.active') : t('settings.demoMode.activate')}
                                </Button>
                            </CardHeader>
                            <CardContent className="px-6 pb-6">
                                <p className="text-sm text-blue-800">
                                    {t('settings.demoMode.info')}
                                </p>
                            </CardContent>
                        </Card>

                    </div>
                </TabsContent>
            </Tabs>
        </div >
    );
}
