"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import { useApp } from './app-provider';
import { useFacebook } from './facebook-provider';

// --- Types ---

export type NodeType = 'trigger' | 'message' | 'delay' | 'image' | 'condition' | 'action' | 'user_input';

export interface FlowNode {
    id: string;
    type: NodeType;
    position: { x: number; y: number };
    data: {
        label?: string;
        text?: string;
        triggerType?: 'keyword';
        keywords?: string[];
        delaySeconds?: number;
        imageUrl?: string;
        mediaUrl?: string;
        buttons?: { id: string; label: string }[];
        condition?: {
            variable: string;
            operator: 'equals' | 'contains';
            value: string;
        };
        action?: {
            type: 'add_tag' | 'remove_tag' | 'set_field';
            value: string;
            fieldName?: string;
        };
        userInput?: {
            variable: string;
            type: 'text' | 'number' | 'email' | 'phone';
        };
    };
}

export interface FlowEdge {
    id: string;
    source: string;
    target: string;
    sourceHandle?: string;
}

export interface Flow {
    id: string;
    name: string;
    nodes: FlowNode[];
    edges: FlowEdge[];
    updatedAt: string;
}

interface AutomationContextType {
    flows: Flow[];
    createFlow: (name: string) => string; // returns new ID
    updateFlow: (id: string, updates: Partial<Flow>) => void;
    deleteFlow: (id: string) => void;
    getFlow: (id: string) => Flow | undefined;
    saveFlow: (flow: Flow) => void;
    isDemoMode: boolean;
    toggleDemoMode: () => void;
}

const AutomationContext = createContext<AutomationContextType | undefined>(undefined);

export function AutomationProvider({ children }: { children: React.ReactNode }) {
    const [flows, setFlows] = useState<Flow[]>([]);
    const [isLoaded, setIsLoaded] = useState(false);
    const [isDemoMode, setIsDemoMode] = useState(false);

    const demoFlows: Flow[] = [
        {
            id: 'demo-support',
            name: 'Customer Support Bot (Demo)',
            updatedAt: new Date().toISOString(),
            nodes: [
                { id: 'tr-1', type: 'trigger', position: { x: 50, y: 150 }, data: { label: 'Keyword Trigger', triggerType: 'keyword', keywords: ['hello', 'help', 'price'] } },
                { id: 'msg-1', type: 'message', position: { x: 450, y: 150 }, data: { label: 'Welcome Message', text: 'Сайн байна уу! MonChat туршилтын системд тавтай морилно уу. Танд юугаар туслах вэ?' } },
                { id: 'msg-2', type: 'message', position: { x: 850, y: 100 }, data: { label: 'Price Info', text: 'Манай үнийн саналууд:\n1. Basic - 0₮\n2. Pro - 50,000₮' } },
                { id: 'msg-3', type: 'message', position: { x: 850, y: 250 }, data: { label: 'Contact Support', text: 'Манай ажилтан тантай удахгүй холбогдох болно.' } }
            ],
            edges: [
                { id: 'ed-1', source: 'tr-1', target: 'msg-1' },
                { id: 'ed-2', source: 'msg-1', target: 'msg-2' },
                { id: 'ed-3', source: 'msg-1', target: 'msg-3' }
            ]
        },
        {
            id: 'demo-ecommerce',
            name: 'Order Confirmation (Demo)',
            updatedAt: new Date().toISOString(),
            nodes: [
                { id: 'tr-2', type: 'trigger', position: { x: 50, y: 100 }, data: { label: 'Order Trigger', triggerType: 'keyword', keywords: ['order', 'buy'] } },
                { id: 'inp-1', type: 'user_input', position: { x: 450, y: 100 }, data: { label: 'Get Phone', text: 'Төлбөр баталгаажуулахын тулд утасны дугаараа үлдээнэ үү?', userInput: { variable: 'phone', type: 'phone' } } },
                { id: 'msg-4', type: 'message', position: { x: 850, y: 100 }, data: { label: 'Success', text: 'Баярлалаа! Таны захиалга амжилттай бүртгэгдлээ.' } }
            ],
            edges: [
                { id: 'ed-4', source: 'tr-2', target: 'inp-1' },
                { id: 'ed-5', source: 'inp-1', target: 'msg-4' }
            ]
        }
    ];

    // Load isDemoMode from LocalStorage
    useEffect(() => {
        const saved = localStorage.getItem('monchat_demo_mode');
        if (saved === 'true') {
            setIsDemoMode(true);
        }
    }, []);

    // Save isDemoMode to LocalStorage
    useEffect(() => {
        localStorage.setItem('monchat_demo_mode', isDemoMode.toString());
    }, [isDemoMode]);

    const activeFlows = isDemoMode ? [...demoFlows, ...flows] : flows;

    const toggleDemoMode = () => {
        setIsDemoMode(prev => !prev);
    };

    // Load from LocalStorage & Sync across tabs
    useEffect(() => {
        const loadFlows = () => {
            const saved = localStorage.getItem('monchat_flows');
            if (saved) {
                try {
                    setFlows(JSON.parse(saved));
                } catch (e) {
                    console.error("Failed to parse flows", e);
                }
            } else {
                // Seed with a demo flow if empty
                const demoFlow: Flow = {
                    id: 'demo-1',
                    name: 'Welcome Flow',
                    updatedAt: new Date().toISOString(),
                    nodes: [
                        { id: 'n1', type: 'trigger', position: { x: 100, y: 100 }, data: { label: 'Start', triggerType: 'keyword', keywords: ['hi', 'hello'] } },
                        { id: 'n2', type: 'message', position: { x: 400, y: 100 }, data: { label: 'Welcome', text: 'Hello! Welcome to our page.' } },
                    ],
                    edges: [
                        { id: 'e1', source: 'n1', target: 'n2' }
                    ]
                };
                setFlows([demoFlow]);
            }
            setIsLoaded(true);
        };

        loadFlows();

        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'monchat_flows') {
                console.log("Syncing flows from other tab...");
                loadFlows();
            }
        };

        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, []);

    // Save to LocalStorage
    useEffect(() => {
        if (isLoaded) {
            localStorage.setItem('monchat_flows', JSON.stringify(flows));
        }
    }, [flows, isLoaded]);

    const createFlow = (name: string) => {
        const newFlow: Flow = {
            id: crypto.randomUUID(),
            name,
            updatedAt: new Date().toISOString(),
            nodes: [
                { id: 'start-node', type: 'trigger', position: { x: 100, y: 200 }, data: { label: 'Starting Step', triggerType: 'keyword', keywords: [] } }
            ],
            edges: []
        };
        setFlows(prev => [...prev, newFlow]);
        return newFlow.id;
    };

    const updateFlow = (id: string, updates: Partial<Flow>) => {
        setFlows(prev => prev.map(f => f.id === id ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f));
    };

    const saveFlow = (flow: Flow) => {
        setFlows(prev => prev.map(f => f.id === flow.id ? { ...flow, updatedAt: new Date().toISOString() } : f));
    };

    const deleteFlow = (id: string) => {
        setFlows(prev => prev.filter(f => f.id !== id));
    };

    const getFlow = (id: string) => activeFlows.find(f => f.id === id);

    // --- GLOBAL AUTOMATION ENGINE ---
    const { facebookPage, instagramAccount } = useApp();
    const { api_getConversations, api_getIGConversations, api_sendMessage } = useFacebook();
    const [processedMessageIds, setProcessedMessageIds] = useState<Set<string>>(new Set());

    // Load processed IDs from storage to prevent re-triggering on refresh
    useEffect(() => {
        const savedIds = localStorage.getItem('processed_message_ids');
        if (savedIds) {
            try {
                setProcessedMessageIds(new Set(JSON.parse(savedIds)));
            } catch (e) {
                console.error("Failed to load processed IDs", e);
            }
        }
    }, []);

    // Save processed IDs whenever they change
    useEffect(() => {
        if (processedMessageIds.size > 0) {
            localStorage.setItem('processed_message_ids', JSON.stringify(Array.from(processedMessageIds)));
        }
    }, [processedMessageIds]);

    // Headless Execution (No UI updates, just API)
    const executeNode = async (nodeId: string, context: { conversationId: string, platform: string, recipientId: string }) => {
        let foundNode: any = null;
        let activeFlow: any = null;

        for (const f of activeFlows) {
            foundNode = f.nodes.find(n => n.id === nodeId);
            if (foundNode) {
                activeFlow = f;
                break;
            }
        }
        if (!foundNode) return;

        // Process Node
        if (foundNode.type === 'message') {
            const botText = foundNode.data.text || "";
            const usePageId = context.platform === 'instagram' ? instagramAccount?.id : facebookPage?.id;
            // Access token resolution
            let useToken = context.platform === 'instagram' ? instagramAccount?.accessToken : facebookPage?.accessToken;
            if (!useToken && context.platform === 'instagram') useToken = facebookPage?.accessToken;

            if (usePageId && useToken && context.recipientId) {
                try {
                    console.log("[GlobalAuto] Sending:", botText);

                    let attachment = undefined;
                    // Buttons
                    if (foundNode.data.buttons && foundNode.data.buttons.length > 0) {
                        if (context.platform === 'instagram') {
                            attachment = { type: "template", payload: { template_type: "generic", elements: [{ title: botText || "Choose", buttons: foundNode.data.buttons.map((b: any) => ({ type: "postback", title: b.label, payload: b.id })) }] } };
                        } else {
                            attachment = { type: "template", payload: { template_type: "button", text: botText || "Choose:", buttons: foundNode.data.buttons.map((b: any) => ({ type: "postback", title: b.label, payload: b.id })) } };
                        }
                    }

                    const textToSend = attachment ? "" : botText;
                    if (textToSend || attachment) {
                        await api_sendMessage(usePageId, context.recipientId, textToSend, useToken, attachment);
                    }
                } catch (e) {
                    console.error("[GlobalAuto] Send Error:", e);
                }
            }
        }
        else if (foundNode.type === 'image') {
            const imageUrl = foundNode.data.imageUrl || foundNode.data.mediaUrl || ""; // Support both keys
            const usePageId = context.platform === 'instagram' ? instagramAccount?.id : facebookPage?.id;
            let useToken = context.platform === 'instagram' ? instagramAccount?.accessToken : facebookPage?.accessToken;
            if (!useToken && context.platform === 'instagram') useToken = facebookPage?.accessToken;

            if (usePageId && useToken && context.recipientId && imageUrl) {
                try {
                    console.log("[GlobalAuto] Sending Image:", imageUrl);
                    let attachment: any = { type: "image", payload: { url: imageUrl, is_reusable: true } };

                    // Localhost/Blob Handling (CRITICAL FOR DEV/UPLOADED IMAGES)
                    if (imageUrl.includes("localhost") || imageUrl.startsWith("/") || imageUrl.startsWith("blob:")) {
                        try {
                            const blob = await fetch(imageUrl).then(r => r.blob());
                            attachment = {
                                type: "image",
                                filedata: blob // Pass Blob to Provider
                            };
                        } catch (err) {
                            console.error("[GlobalAuto] Failed to fetch local image:", err);
                        }
                    }

                    await api_sendMessage(usePageId, context.recipientId, "", useToken, attachment);
                } catch (e) {
                    console.error("[GlobalAuto] Image Error:", e);
                }
            }
        }
        else if (foundNode.type === 'delay') {
            setTimeout(() => {
                const edge = activeFlow.edges.find((e: any) => e.source === foundNode.id);
                if (edge) executeNode(edge.target, context);
            }, (foundNode.data.delaySeconds || 3) * 1000);
            return; // Loop handles next step
        }

        // Auto-proceed
        const outgoingEdges = activeFlow.edges.filter((e: any) => e.source === foundNode.id);
        outgoingEdges.forEach((e: any, index: number) => {
            setTimeout(() => executeNode(e.target, context), 400 + (index * 500));
        });
    };


    // Global Polling
    const checkTriggers = async () => {
        // console.log("[GlobalAuto] Polling...");
        const promises = [];
        if (facebookPage?.id && facebookPage.accessToken) {
            promises.push(api_getConversations(facebookPage.id, facebookPage.accessToken).then((res: any) => res?.data || []).catch(() => []));
        }
        if (instagramAccount?.id && facebookPage?.accessToken) {
            // Use FB Page Token for IG if needed, or IG specific if available
            promises.push(api_getIGConversations(instagramAccount.id, facebookPage.accessToken).then((res: any) => res?.data || []).catch(() => []));
        }

        const results = await Promise.all(promises);
        const allRawConvos = results.flat();

        // Deduplicate Conversations (Standardize on ID)
        const uniqueConvosMap = new Map();
        allRawConvos.forEach((c: any) => {
            if (c.id) uniqueConvosMap.set(c.id, c);
        });
        const allConvos = Array.from(uniqueConvosMap.values());

        allConvos.forEach((conv: any) => {
            // Standardize platform
            if (!conv.platform) conv.platform = conv.participants?.data?.[0]?.username ? 'instagram' : 'facebook';

            const lastMsg = conv.messages?.data?.[0];
            const msgId = lastMsg?.id;
            if (!msgId) return;

            if (processedMessageIds.has(msgId)) return;

            // Own Message Check
            const myId = conv.platform === 'instagram'
                ? (instagramAccount?.id || (facebookPage as any)?.instagram_business_account?.id)
                : facebookPage?.id;

            if (!myId || !lastMsg.from?.id || String(lastMsg.from.id) === String(myId)) {
                // Mark as seen to avoid re-check
                setProcessedMessageIds(prev => new Set(prev).add(msgId));
                return;
            }

            const text = (conv.snippet || lastMsg.message || "").toLowerCase();

            // Check Keywords
            const matchingFlow = activeFlows.find(f => {
                const triggers = f.nodes.filter(n => n.type === 'trigger');
                return triggers.some(n => {
                    const keywords = n.data.keywords || [];
                    return keywords.some(k => text.includes(k.toLowerCase()));
                });
            });

            if (matchingFlow) {
                console.log(`[GlobalAuto] Trigger Found for [${conv.id}]: "${text}"`);
                setProcessedMessageIds(prev => new Set(prev).add(msgId));

                const triggerNode = matchingFlow.nodes.find(n => n.type === 'trigger');
                const outgoingEdges = matchingFlow.edges.filter(e => e.source === triggerNode?.id);
                const recipientId = conv.participants.data.find((p: any) => p.id !== myId)?.id;

                if (recipientId) {
                    outgoingEdges.forEach((e, i) => {
                        setTimeout(() => executeNode(e.target, {
                            conversationId: conv.id,
                            platform: conv.platform,
                            recipientId: recipientId
                        }), i * 500);
                    });
                }
            }
        });
    };

    const latestCheck = React.useRef(checkTriggers);
    useEffect(() => {
        latestCheck.current = checkTriggers;
    });

    useEffect(() => {
        if (!facebookPage?.id && !instagramAccount?.id) return;
        const interval = setInterval(() => latestCheck.current(), 5000);
        return () => clearInterval(interval);
    }, [facebookPage?.id, instagramAccount?.id]);


    return (
        <AutomationContext.Provider value={{
            flows: activeFlows,
            createFlow,
            updateFlow,
            deleteFlow,
            getFlow,
            saveFlow,
            isDemoMode,
            toggleDemoMode
        }}>
            {children}
        </AutomationContext.Provider>
    );
}

export const useAutomation = () => {
    const context = useContext(AutomationContext);
    if (context === undefined) {
        throw new Error('useAutomation must be used within an AutomationProvider');
    }
    return context;
};
