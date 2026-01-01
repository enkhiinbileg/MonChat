"use client";

import { useEffect, useState, useRef } from 'react';
import { useApp } from "@/components/providers/app-provider";
import { useAutomation } from "@/components/providers/automation-context";
import { useFacebook } from "@/components/providers/facebook-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, MoreVertical, RefreshCw, MessageSquare, AlertCircle, Search, Filter, CheckCircle2, Phone, Video, Info, Image as ImageIcon, Heart, Smile, Facebook, Instagram, Wrench, X, AlertTriangle, Plus, ChevronDown, Edit, Mic, Zap, Bookmark } from "lucide-react";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface Conversation {
    id: string;
    updated_time: string;
    snippet: string;
    unread_count: number;
    platform?: 'facebook' | 'instagram';
    participants: {
        data: {
            id: string;
            name: string;
            email: string;
            profile_picture_url?: string; // IG Specific
            picture?: {
                data: {
                    url: string;
                }
            }
        }[];
    };
}

interface Message {
    id: string;
    created_time: string;
    message: string;
    from: {
        name: string;
        email: string;
        id: string;
    };
    attachments?: {
        data: {
            image_data?: {
                url: string;
            };
            video_data?: {
                url: string;
            };
        }[];
    };
    options?: { title: string; payload: string }[];
}

export default function LiveChatPage() {
    const { facebookPage, instagramAccount, connectedChannels } = useApp();
    const { api_getConversations, api_getIGConversations, api_getMessages, api_sendMessage, checkPermissions, sdkLoaded, login } = useFacebook();
    const { t } = useLanguage();

    const [conversations, setConversations] = useState<Conversation[]>([]);

    // Derived IDs
    const knownMyIds = [facebookPage?.id, instagramAccount?.id].filter(Boolean);
    const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");

    // UI State
    const [activeTab, setActiveTab] = useState<'primary' | 'general' | 'requests'>('primary');
    const [searchQuery, setSearchQuery] = useState("");
    const [showDetails, setShowDetails] = useState(true);

    // Status
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [debugInfo, setDebugInfo] = useState<string>("");
    const [permissionsInfo, setPermissionsInfo] = useState<string>("");
    const [showDebug, setShowDebug] = useState(false);

    // Loading States
    const [isLoadingConvos, setIsLoadingConvos] = useState(false);
    const [igAccessError, setIgAccessError] = useState<string | null>(null);
    const [waitingForInput, setWaitingForInput] = useState<Record<string, { nodeId: string, variable: string }>>({});
    const [userVariables, setUserVariables] = useState<Record<string, Record<string, string>>>({}); // convId -> { var: val }
    const [isLoadingMessages, setIsLoadingMessages] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [rawResponse, setRawResponse] = useState<string>("");

    // Pagination
    const [nextCursors, setNextCursors] = useState<{ facebook?: string; instagram?: string; igDirect?: string }>({});
    const [isFetchingMore, setIsFetchingMore] = useState(false);

    // Automation
    const { flows, isDemoMode } = useAutomation();
    const [processedMessageIds, setProcessedMessageIds] = useState<Set<string>>(new Set<string>());
    const [processingConvoIds, setProcessingConvoIds] = useState<Set<string>>(new Set<string>());
    const [userTags, setUserTags] = useState<Record<string, string[]>>({}); // convId -> tags[]
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Initial Load from Cache (Restored for Hydration Safety)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const cached = localStorage.getItem('last_conversations');
            if (cached) {
                try {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setConversations(parsed);
                    }
                } catch (e) {
                    console.warn("Failed to parse cached conversations");
                }
            }
        }
    }, []);


    // Auto-reply Effect
    useEffect(() => {
        if (!selectedConversation || messages.length === 0) return;

        const lastMsg = messages[messages.length - 1];
        const isMe = knownMyIds.includes(lastMsg.from.id);

        if (!isMe && !processedMessageIds.has(lastMsg.id)) {
            // It's a new message from the user
            const text = lastMsg.message.toLowerCase();
            const convId = selectedConversation?.id || "default";

            // Allow processing this message only once
            setProcessedMessageIds((prev: Set<string>) => new Set(prev).add(lastMsg.id));

            // Check if we were waiting for input for this conversation
            const inputState = waitingForInput[convId];
            if (inputState) {
                // Save the input
                setUserVariables((prev: Record<string, Record<string, string>>) => ({
                    ...prev,
                    [convId]: { ...(prev[convId] || {}), [inputState.variable]: lastMsg.message }
                }));
                // Clear wait state
                setWaitingForInput((prev: Record<string, { nodeId: string, variable: string }>) => {
                    const newState = { ...prev };
                    delete newState[convId];
                    return newState;
                });
                // Find next node from the user_input node
                const activeFlow = flows.find(f => f.nodes.some(n => n.id === inputState.nodeId));
                if (activeFlow) {
                    const edge = activeFlow.edges.find(e => e.source === inputState.nodeId);
                    if (edge) {
                        setTimeout(() => executeNode(edge.target), 600);
                        return; // Done with this message
                    }
                }
            }

            // Find triggering flow (only if not waiting for input)
            console.log("Checking triggers against flows:", flows.length);
            const matchingFlow = flows.find(f => {
                const triggers = f.nodes.filter(n => n.type === 'trigger');
                return triggers.some(n => {
                    const keywords = n.data.keywords || [];
                    const match = keywords.some(k => text.includes(k.toLowerCase()));
                    if (match) console.log(`Matched Flow: ${f.name} (Keyword: ${keywords})`);
                    return match;
                });
            });

            if (matchingFlow) {
                console.log("Executing flow:", matchingFlow.name);
                const triggerNode = matchingFlow.nodes.find(n => n.type === 'trigger');
                // Find next node from trigger
                // FIX: Support Parallel Execution (Multiple Edges)
                const outgoingEdges = matchingFlow.edges.filter(e => e.source === triggerNode?.id);
                if (outgoingEdges.length > 0) {
                    outgoingEdges.forEach((e, index) => {
                        setTimeout(() => executeNode(e.target), index * 500);
                    });
                    // Force refresh logs
                    setDebugInfo(prev => prev + ` | Triggered: ${matchingFlow.name}`);
                }
            } else {
                console.log("No matching flow found for text:", text);
            }
        }
    }, [messages, selectedConversation, flows, knownMyIds, processedMessageIds, waitingForInput]);

    // FLOW ENGINE
    // FLOW ENGINE (Modified to be Global)
    const executeNode = async (nodeId: string, context?: { conversationId: string, platform: string, recipientId: string }) => {
        // Find the node in ALL flows
        let foundNode: any = null;
        let activeFlow: any = null;

        for (const f of flows) {
            foundNode = f.nodes.find(n => n.id === nodeId);
            if (foundNode) {
                activeFlow = f;
                break;
            }
        }

        if (!foundNode) return;

        // Context Resolution
        const targetConvId = context?.conversationId || selectedConversation?.id;
        if (!targetConvId) return;

        const isVisible = selectedConversation?.id === targetConvId;

        // Process Node
        if (foundNode.type === 'message') {
            const botText = foundNode.data.text || "";

            // 1. Optimistic UI (Only if visible)
            if (isVisible) {
                const botMsg: Message = {
                    id: crypto.randomUUID(),
                    created_time: new Date().toISOString(),
                    message: botText,
                    from: {
                        name: "Bot",
                        email: "",
                        id: facebookPage?.id || instagramAccount?.id || "me"
                    },
                    options: foundNode.data.buttons?.map((b: any) => ({
                        title: b.label,
                        payload: b.id
                    }))
                };
                setMessages(prev => [...prev, botMsg]);
            }

            // Sync Sidebar (Always)
            updateConversationPreview(targetConvId, botText || (foundNode.data.buttons ? "Sent buttons" : "Sent a message"));


            // 2. Real API Send
            const platform = context?.platform || selectedConversation?.platform;
            const usePageId = platform === 'instagram' ? instagramAccount?.id : facebookPage?.id;
            let useToken = platform === 'instagram' ? instagramAccount?.accessToken : facebookPage?.accessToken;
            // Fallback
            if (!useToken && platform === 'instagram') useToken = facebookPage?.accessToken;


            if (usePageId && useToken) {
                const recipientId = context?.recipientId || selectedConversation?.participants.data.find((p: any) => p.id !== usePageId)?.id;

                if (recipientId) {
                    try {
                        console.log("Auto-sending message:", botText);

                        let attachment = undefined;

                        // 2a. Check for Buttons
                        if (foundNode.data.buttons && foundNode.data.buttons.length > 0) {
                            const isInstagram = selectedConversation.platform === 'instagram';

                            if (isInstagram) {
                                // Instagram uses Generic Template
                                attachment = {
                                    type: "template",
                                    payload: {
                                        template_type: "generic",
                                        elements: [
                                            {
                                                title: botText || "Choose an option",
                                                buttons: foundNode.data.buttons.map((b: any) => ({
                                                    type: "postback",
                                                    title: b.label,
                                                    payload: b.id
                                                }))
                                            }
                                        ]
                                    }
                                };
                            } else {
                                // Messenger can use Button Template
                                attachment = {
                                    type: "template",
                                    payload: {
                                        template_type: "button",
                                        text: botText || "Choose an option:",
                                        buttons: foundNode.data.buttons.map((b: any) => ({
                                            type: "postback",
                                            title: b.label,
                                            payload: b.id
                                        }))
                                    }
                                };
                            }
                        }

                        const textToSend = attachment ? "" : botText;
                        if (textToSend || attachment) {
                            const res = await api_sendMessage(usePageId, recipientId, textToSend, useToken, attachment);
                            if (res.error) {
                                console.error("Rich send failed:", res.error);
                                // Fallback: Send text only if attachment failed
                                if (attachment && botText) {
                                    setDebugInfo(prev => prev + ' | Fallback to text');
                                    await api_sendMessage(usePageId, recipientId, botText, useToken);
                                } else {
                                    setDebugInfo(prev => prev + ` | API ERR: ${res.error.message}`);
                                }
                            }
                        } else {
                            console.warn("Skipping empty message send");
                        }
                    } catch (e: any) {
                        console.error("Auto-send exception:", e);
                        setDebugInfo(prev => prev + ` | Exception: ${e.message}`);
                    }
                }
            }

            // Auto-proceed (Sequentially with await)
            const outgoingEdges = activeFlow.edges.filter((e: any) => e.source === foundNode.id);
            if (outgoingEdges.length > 0) {
                // Sort edges if needed? usually one.
                for (let i = 0; i < outgoingEdges.length; i++) {
                    // Add small delay between steps
                    await new Promise(resolve => setTimeout(resolve, 500));
                    // No need to await the next recursion entirely, but starting it after delay helps order
                    executeNode(outgoingEdges[i].target, context);
                }
            }
        } else if (foundNode.type === 'image') {
            const imageUrl = foundNode.data.mediaUrl || "";

            const botMsg: Message = {
                id: crypto.randomUUID(),
                created_time: new Date().toISOString(),
                message: "",
                from: {
                    name: "Bot",
                    email: "",
                    id: facebookPage?.id || instagramAccount?.id || "me"
                },
                attachments: {
                    data: [{
                        image_data: {
                            url: imageUrl
                        }
                    }]
                }
            };
            setMessages(prev => [...prev, botMsg]);

            // Real API Send Image
            const platform = context?.platform || selectedConversation?.platform;
            const usePageId = platform === 'instagram' ? instagramAccount?.id : facebookPage?.id;
            let useToken = platform === 'instagram' ? instagramAccount?.accessToken : facebookPage?.accessToken;
            if (!useToken && platform === 'instagram') useToken = facebookPage?.accessToken; // Fallback

            if (usePageId && useToken && imageUrl) {
                const recipientId = context?.recipientId || selectedConversation?.participants.data.find((p: any) => p.id !== usePageId)?.id;

                if (recipientId) {
                    let attachment: any = {
                        type: "image",
                        payload: {
                            url: imageUrl,
                            is_reusable: true
                        }
                    };

                    // Check for localhost -> Convert to Direct Upload (Blob)
                    if (imageUrl.includes("localhost") || imageUrl.startsWith("/")) {
                        try {
                            setDebugInfo(prev => prev + ' | Uploading Local Image...');
                            const blob = await fetch(imageUrl).then(r => r.blob());
                            attachment = {
                                type: "image",
                                filedata: blob // Pass Blob to Provider
                            };
                        } catch (err) {
                            console.error("Failed to fetch local image for upload:", err);
                            alert("Failed to prepare local image for upload.");
                            return;
                        }
                    }

                    try {
                        const res = await api_sendMessage(usePageId, recipientId, "", useToken, attachment);
                        if (res.error) {
                            console.error("Image send failed:", res.error);
                            setDebugInfo(prev => prev + ` | Upload Err: ${res.error.message}`);
                        } else {
                            setDebugInfo(prev => prev + ' | Image Sent!');
                        }
                    } catch (e: any) {
                        console.error("Image send exception:", e);
                        setDebugInfo(prev => prev + ` | Exception: ${e.message}`);
                    }
                }
            }


            // Auto-proceed (Loop all outputs)
            const outgoingEdges = activeFlow.edges.filter((e: any) => e.source === foundNode.id);
            outgoingEdges.forEach((e: any, index: number) => {
                // Pass context recursively on delay/conditionals
                setTimeout(() => executeNode(e.target, context), 200 + (index * 500));
            });
        }
        else if (foundNode.type === 'delay') {
            // Wait then proceed
            setTimeout(() => {
                const edge = activeFlow.edges.find((e: any) => e.source === foundNode.id);
                if (edge) {
                    executeNode(edge.target, context);
                }
            }, (foundNode.data.delaySeconds || 3) * 1000);
        }
        else if (foundNode.type === 'condition') {
            // Logic: Check variable (Global Vars needed)
            const vars = userVariables[targetConvId] || {};
            const varValue = vars[foundNode.data.condition?.variable || ''] || '';
            const targetVal = foundNode.data.condition?.value || '';

            let isTrue = false;
            if (foundNode.data.condition?.operator === 'equals') {
                isTrue = varValue === targetVal;
            } else if (foundNode.data.condition?.operator === 'contains') {
                isTrue = varValue.includes(targetVal);
            }

            const edge = activeFlow.edges.find((e: any) => e.source === foundNode.id && e.sourceHandle === (isTrue ? 'true' : 'false'));
            if (edge) {
                executeNode(edge.target, context);
            } else {
                const anyEdge = activeFlow.edges.find((e: any) => e.source === foundNode.id);
                if (anyEdge) executeNode(anyEdge.target, context);
            }
        }
        else if (foundNode.type === 'action') {
            const action = foundNode.data.action;
            if (action) {
                console.log(`[ACTION] ${action.type}: ${action.value} for ${targetConvId}`);
                if (action.type === 'add_tag') {
                    setUserVariables(prev => ({
                        ...prev,
                        [targetConvId]: { ...(prev[targetConvId] || {}), [`tag_${action.value}`]: 'true' }
                    }));
                } else if (action.type === 'set_field' && action.fieldName) {
                    setUserVariables(prev => ({
                        ...prev,
                        [targetConvId]: { ...(prev[targetConvId] || {}), [action.fieldName!]: action.value }
                    }));
                }
            }
            // Auto-proceed
            const edge = activeFlow.edges.find((e: any) => e.source === foundNode.id);
            if (edge) setTimeout(() => executeNode(edge.target, context), 400);
        }
        else if (foundNode.type === 'user_input') {
            const convId = selectedConversation?.id || "default";
            const botMsg: Message = {
                id: crypto.randomUUID(),
                created_time: new Date().toISOString(),
                message: foundNode.data.text || "Асуултаа оруулна уу...",
                from: {
                    name: "Bot",
                    email: "",
                    id: facebookPage?.id || instagramAccount?.id || "me"
                }
            };
            setMessages(prev => [...prev, botMsg]);

            // Set wait state
            setWaitingForInput(prev => ({
                ...prev,
                [convId]: { nodeId: foundNode.id, variable: foundNode.data.userInput?.variable || 'unknown' }
            }));
        }
    };

    const handleOptionClick = (payload: string, msgId: string) => {
        // payload is the Button ID. We need to find the node that generated this message.
        // This is tricky without persisting state.
        // SIMPLIFICATION: We iterate through flows to find the edge starting from a handle with this payload ID.

        // Remove options from the clicked message (optional, but good UX)
        // setMessages(prev => prev.map(m => m.id === msgId ? { ...m, options: [] } : m));

        let foundEdge: any = null;
        for (const f of flows) {
            foundEdge = f.edges.find(e => e.sourceHandle === payload);
            if (foundEdge) break;
        }

        if (foundEdge) {
            // Execute target
            executeNode(foundEdge.target);
        } else {
            console.log("No edge found for payload:", payload);
        }
    };

    const simulateIncomingMessage = () => {
        const fakeMsg: Message = {
            id: `incoming-${Date.now()}`,
            created_time: new Date().toISOString(),
            message: "Hello, what is the price?",
            from: {
                name: "Test User",
                email: "test@example.com",
                id: "test-user-id"
            }
        };
        setMessages(prev => [...prev, fakeMsg]);
    };

    // 1. Fetch Conversations (Wait for SDK)
    useEffect(() => {
        if (sdkLoaded && (facebookPage?.id || instagramAccount?.id)) {
            fetchConversations();
            loadPermissions();
        }
    }, [facebookPage, instagramAccount, connectedChannels, sdkLoaded]);

    // Background Registration Effect
    useEffect(() => {
        if (conversations.length > 0) {
            registerParticipants(conversations);
        }
    }, [conversations]);

    const registerParticipants = async (convs: Conversation[]) => {
        const myIds = [facebookPage?.id, instagramAccount?.id].filter(Boolean);
        const participantsToRegister: any[] = [];

        convs.forEach(conv => {
            conv.participants.data.forEach(p => {
                if (!myIds.includes(p.id)) {
                    participantsToRegister.push({
                        id: p.id,
                        name: p.name || (p as any).username || 'Unknown',
                        channel: conv.platform === 'instagram' ? 'IG' : 'FB',
                        lastInteraction: conv.updated_time,
                        avatar: p.picture?.data?.url || (p as any).profile_picture_url || '',
                        status: 'Subscribed'
                    });
                }
            });
        });

        // Batch upsert (Sequential for simplicity in small scale)
        for (const p of participantsToRegister) {
            try {
                await fetch('/api/contacts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(p)
                });
            } catch (e) {
                console.warn("Failed to register participant:", p.name, e);
            }
        }
    };

    const loadPermissions = async () => {
        try {
            const res = await checkPermissions();
            if (res && res.data) {
                const perms = res.data.map((p: any) => `${p.permission} (${p.status})`).join(", ");
                setPermissionsInfo(perms);
            }
        } catch (e) {
            setPermissionsInfo("Failed to load permissions");
        }
    };

    // 2. Fetch Messages
    useEffect(() => {
        if (selectedConversation) {
            let useToken = selectedConversation.platform === 'instagram'
                ? instagramAccount?.accessToken
                : facebookPage?.accessToken;

            if (!useToken && selectedConversation.platform === 'instagram') {
                useToken = facebookPage?.accessToken;
            }
            if (useToken) fetchMessages(selectedConversation.id, useToken);
        }
    }, [selectedConversation]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
    }, [messages]);

    const fetchConversations = async (afterObj?: { fb?: string, igUnified?: string, igDirect?: string }) => {
        if (!sdkLoaded) return;
        const isMore = !!afterObj;

        // Optimized Loading: Only block UI if we really have NO data and NO cache
        const hasCache = typeof window !== 'undefined' && !!localStorage.getItem('last_conversations');
        if (isMore) setIsFetchingMore(true);
        else if (conversations.length === 0 && !hasCache) setIsLoadingConvos(true);

        // Debug Status (Non-blocking)
        setDebugInfo(isMore ? "Loading more..." : (conversations.length > 0 ? "Refreshing..." : "Loading..."));

        let currentConvos: Conversation[] = isMore ? [...conversations] : [];
        let errors: string[] = [];
        let newCursors = { ...nextCursors };

        try {
            console.log("fetchConversations started. SDK:", sdkLoaded, "isMore:", isMore);

            const fetchPromises: Promise<any>[] = [];

            // 1. Prepare FB Promise
            if (facebookPage?.id && facebookPage?.accessToken) {
                if (!isMore || afterObj?.fb) {
                    fetchPromises.push((async () => {
                        console.log("Fetching FB Unified...");
                        const res = await api_getConversations(facebookPage.id, facebookPage.accessToken || "", undefined, afterObj?.fb || "");
                        return { type: 'fb', res };
                    })());
                }
            }

            // 2. Prepare IG Promises
            const igId = (facebookPage as any)?.instagram_business_account?.id || instagramAccount?.id;
            const token = facebookPage?.accessToken || instagramAccount?.accessToken;

            if (connectedChannels.includes('instagram') && token) {
                // IG Unified
                if (!isMore || afterObj?.igUnified) {
                    if (facebookPage?.id && facebookPage?.accessToken) {
                        fetchPromises.push((async () => {
                            console.log("Fetching IG Unified...");
                            const res = await api_getConversations(facebookPage.id, facebookPage.accessToken || "", 'instagram', afterObj?.igUnified || "");
                            return { type: 'igUnified', res };
                        })());
                    }
                }

                // IG Direct
                if (!isMore || afterObj?.igDirect) {
                    if (igId && token) {
                        fetchPromises.push((async () => {
                            console.log("Fetching IG Direct...");
                            const res = await api_getIGConversations(igId, token || "", afterObj?.igDirect || "");
                            return { type: 'igDirect', res };
                        })());
                    }
                }
            }

            // Execute all in parallel
            const results = await Promise.all(fetchPromises);
            console.log("All fetch results:", results);

            results.forEach(({ type, res }) => {
                if (!res) {
                    console.warn(`No response for ${type}`);
                    return;
                }

                if (res.error) {
                    console.error(`Error in ${type}:`, res.error);
                    const errorMsg = res.error.message || JSON.stringify(res.error);
                    if (type === 'igUnified' && (res.error.code === -2 || res.error.error_subcode === 2534084)) {
                        setIgAccessError("Advanced Access Needed");
                    }
                    errors.push(`${type.toUpperCase()}: ${errorMsg}`);
                    // If IG fails, show its error in raw response for the user to copy
                    if (type.startsWith('ig')) setRawResponse(JSON.stringify(res, null, 2));
                    return;
                }

                if (res.data) {
                    console.log(`${type} returned ${res.data.length} conversations`);
                    const mapped = res.data.map((c: any) => ({
                        ...c,
                        platform: (type === 'fb') ? (c.platform || 'facebook') : 'instagram'
                    }));
                    currentConvos = [...currentConvos, ...mapped];

                    if (type === 'fb') {
                        if (res.paging?.cursors?.after) newCursors.facebook = res.paging.cursors.after;
                        else delete newCursors.facebook;
                    } else if (type === 'igUnified') {
                        if (res.paging?.cursors?.after) newCursors.instagram = res.paging.cursors.after;
                        else delete newCursors.instagram;
                    } else if (type === 'igDirect') {
                        if (res.paging?.cursors?.after) newCursors.igDirect = res.paging.cursors.after;
                        else delete newCursors.igDirect;
                    }

                    // If we found data for IG, make sure we can see it in debug
                    if (type.startsWith('ig') && res.data.length > 0) {
                        setRawResponse(JSON.stringify(res, null, 2));
                    }
                }
            });

            // ERROR HANDLING: If we have NO convos and we had errors, show them
            if (currentConvos.length === 0 && errors.length > 0) {
                setFetchError(errors.join('\n'));
            } else {
                setFetchError(null);
            }

            // DEDUPLICATE & SORT
            const uniqueMap = new Map();
            currentConvos.forEach(c => {
                if (c && c.id) uniqueMap.set(c.id, c);
            });
            const uniqueConvos = Array.from(uniqueMap.values());

            uniqueConvos.sort((a, b) => {
                const timeA = a.updated_time ? new Date(a.updated_time).getTime() : 0;
                const timeB = b.updated_time ? new Date(b.updated_time).getTime() : 0;
                return timeB - timeA;
            });



            setConversations(uniqueConvos);

            // DEMO MODE INJECTION
            if (isDemoMode) {
                const demoConvos: Conversation[] = [
                    {
                        id: 'demo-convo-1',
                        updated_time: new Date().toISOString(),
                        snippet: t('liveChat.demo.msg1'),
                        unread_count: 1,
                        platform: 'facebook',
                        participants: {
                            data: [
                                { id: 'demo-user-1', name: t('liveChat.demo.user1'), email: 'bat@demo.com', picture: { data: { url: 'https://i.pravatar.cc/150?u=bat' } } }
                            ]
                        }
                    },
                    {
                        id: 'demo-convo-2',
                        updated_time: new Date().toISOString(),
                        snippet: t('liveChat.demo.msg2'),
                        unread_count: 0,
                        platform: 'instagram',
                        participants: {
                            data: [
                                { id: 'demo-user-2', name: t('liveChat.demo.user2'), email: 'suren@demo.com', profile_picture_url: 'https://i.pravatar.cc/150?u=suren' }
                            ]
                        }
                    }
                ];
                setConversations(prev => {
                    const combined = [...demoConvos, ...prev];
                    const unique = new Map();
                    combined.forEach(c => unique.set(c.id, c));
                    return Array.from(unique.values());
                });
            }

            setNextCursors(newCursors);

            // Save to cache for instant loading next time
            localStorage.setItem('last_conversations', JSON.stringify(uniqueConvos));

            const fbCount = uniqueConvos.filter(c => c.platform !== 'instagram').length;
            const igCount = uniqueConvos.filter(c => c.platform === 'instagram').length;
            const timeStr = new Date().toLocaleTimeString();

            // Save to cache for instant loading next time
            localStorage.setItem('last_conversations', JSON.stringify(uniqueConvos));
        } catch (e: any) {
            console.error("Fetch Error:", e);
            setDebugInfo(`Fatal Error: ${e.message}`);
        } finally {
            setIsLoadingConvos(false);
            setIsFetchingMore(false);
        }
    };



    // Message Polling & Initial Fetch
    useEffect(() => {
        if (!selectedConversation) return;

        // Initial fetch
        const token = facebookPage?.accessToken || "";
        fetchMessages(selectedConversation.id, token);

        // Polling every 3s
        const interval = setInterval(() => {
            if (!document.hidden && facebookPage?.accessToken) {
                fetchMessages(selectedConversation.id, facebookPage.accessToken, true, true); // retain=true, silent=true
            }
        }, 3000);

        return () => clearInterval(interval);
    }, [selectedConversation, facebookPage?.accessToken]);

    // Debug Log Update
    useEffect(() => {
        const activePageId = facebookPage?.id || "None";
        const activeIgId = (facebookPage as any)?.instagram_business_account?.id || instagramAccount?.id || "None";

        setDebugInfo(prev => {
            // Keep existing ERR but update counts
            const parts = prev.split('| ERR:');
            const errPart = parts.length > 1 ? ` | ERR:${parts[1]}` : "";

            const fbCount = conversations.filter(c => c.platform !== 'instagram').length;
            const igCount = conversations.filter(c => c.platform === 'instagram').length;
            return `IDs: FB[${activePageId}] IG[${activeIgId}] | FB: ${fbCount} | IG: ${igCount} | Flows: ${flows.length}${errPart}`;
        });
    }, [facebookPage, instagramAccount, conversations, flows]);

    const fetchMessages = async (threadId: string, accessToken: string, shouldRetain = false, silent = false) => {
        if (!silent) {
            setIsLoadingMessages(true);
            setFetchError(null);
            if (!shouldRetain) setMessages([]);
        }

        try {
            const res = await api_getMessages(threadId, accessToken);
            if (res && res.data) {
                // FORCE CHRONOLOGICAL SORT by Time (Oldest First)
                // FB API returns Newest First (Index 0 = Newest)
                // If times are equal, we must treat Higher Index as Older
                const withIndex = res.data.map((m: any, idx: number) => ({ ...m, _origIdx: idx }));
                const sorted = withIndex.sort((a: any, b: any) => {
                    const timeDiff = new Date(a.created_time).getTime() - new Date(b.created_time).getTime();
                    if (timeDiff !== 0) return timeDiff;
                    // Tie-breaker: Higher index (older message) comes first
                    return b._origIdx - a._origIdx;
                });

                // Map to internal format if needed
                const mapped = sorted.map((m: any) => {
                    let options: any[] = [];

                    // Extract buttons from attachments (Templates)
                    if (m.attachments && m.attachments.data) {
                        m.attachments.data.forEach((att: any) => {
                            // 1. Button Template
                            if (att.type === 'template' && att.payload && att.payload.buttons) {
                                options = [...options, ...att.payload.buttons];
                            }
                            // 2. Generic Template Elements (Instagram style - Full Object)
                            if (att.type === 'template' && att.payload && att.payload.template_type === 'generic' && att.payload.elements) {
                                att.payload.elements.forEach((el: any) => {
                                    if (el.buttons) {
                                        options = [...options, ...el.buttons];
                                    }
                                });
                            }
                            // 3. SPECIAL: Generic Template (Top-level Key from simple field request)
                            if (att.generic_template && att.generic_template.cta) {
                                att.generic_template.cta.forEach((c: any) => {
                                    options.push({
                                        // Based on log observation: url holds the label ("avah"), title holds payload/UUID
                                        title: c.url || c.title,
                                        payload: c.title,
                                        type: c.type
                                    });
                                });
                            }
                        });
                    }

                    return {
                        id: m.id,
                        created_time: m.created_time,
                        message: m.message || "",
                        from: m.from,
                        attachments: m.attachments,
                        sticker: m.sticker,
                        options: options.length > 0 ? options : undefined
                    };
                });

                setMessages(mapped);
                if (mapped.length === 0 && !silent) setFetchError("No messages.");
            } else if (isDemoMode && threadId.startsWith('demo-')) {
                // Mock messages for Demo Mode
                const demoMessages: Message[] = threadId === 'demo-convo-1' ? [
                    { id: 'm1', created_time: new Date(Date.now() - 10000).toISOString(), message: 'Сайн байна уу?', from: { id: 'demo-user-1', name: 'Бат-Эрдэнэ', email: '' } },
                    { id: 'm2', created_time: new Date(Date.now() - 5000).toISOString(), message: 'Үнийн мэдээлэл авч болох уу?', from: { id: 'demo-user-1', name: 'Бат-Эрдэнэ', email: '' } }
                ] : [
                    { id: 'm3', created_time: new Date(Date.now() - 20000).toISOString(), message: 'Захиалга хийх гэсэн юм.', from: { id: 'demo-user-2', name: 'Suren', email: '' } }
                ];
                setMessages(demoMessages);
            } else {
                if (!silent) setFetchError(res.error ? (res.error.message || JSON.stringify(res.error)) : "API Error");
            }
        } catch (e: any) {
            if (!silent) setFetchError(e.message);
        } finally {
            if (!silent) setIsLoadingMessages(false);
        }
    };

    // Helper: Update local conversation snippet
    const updateConversationPreview = (convId: string, lastMessage: string) => {
        setConversations(prev => {
            const index = prev.findIndex(c => c.id === convId);
            if (index === -1) return prev;

            const updated = { ...prev[index] };
            updated.snippet = lastMessage;
            updated.updated_time = new Date().toISOString();

            // Move to top
            const newList = [...prev];
            newList.splice(index, 1);
            return [updated, ...newList];
        });
    };

    const sendText = async (text: string) => {
        if (!text.trim() || !selectedConversation) return;

        const usePageId = selectedConversation.platform === 'instagram' ? instagramAccount?.id : facebookPage?.id;
        let useToken = selectedConversation.platform === 'instagram' ? instagramAccount?.accessToken : facebookPage?.accessToken;

        // Fallback for IG using FB token
        if (!useToken && selectedConversation.platform === 'instagram') {
            useToken = facebookPage?.accessToken;
        }

        if (!usePageId || !useToken) {
            alert(`Missing credentials: PageID=${!!usePageId}, Token=${!!useToken}`);
            return;
        }

        // Optimistic UI: Add message immediately
        const tempId = `temp-${Date.now()}`;
        const optimisticMsg: Message = {
            id: tempId,
            created_time: new Date().toISOString(),
            message: text,
            from: {
                name: "Me",
                email: "",
                id: usePageId
            }
        };

        setMessages(prev => [...prev, optimisticMsg]);
        if (selectedConversation) {
            updateConversationPreview(selectedConversation.id, text);
        }
        setNewMessage(""); // Clear input immediately

        // Scroll to bottom
        setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 10);

        try {
            const recipient = selectedConversation.participants.data.find(p => p.id !== usePageId);
            if (recipient) {
                const res = await api_sendMessage(usePageId, recipient.id, text, useToken);
                console.log("Send Result:", res);

                // Refresh silently to get real ID
                await fetchMessages(selectedConversation.id, useToken, true, true);
            } else {
                console.warn("No recipient found");
                alert("Could not determine recipient");
                // Remove optimistic msg on error
                setMessages(prev => prev.filter(m => m.id !== tempId));
            }
        } catch (e: any) {
            console.error("Send Failed Exception:", e);
            // Remove optimistic msg on error
            setMessages(prev => prev.filter(m => m.id !== tempId));

            const errStr = e.message || JSON.stringify(e);
            if (errStr.includes("(#10)") || errStr.includes("outside of allowed window")) {
                alert("⚠️ Cannot send message: 24-Hour Rule.\n\nThe user has not interacted with your page in the last 24 hours. They must message you first to re-open the window.");
            } else {
                alert(`Failed to send: ${errStr}`);
            }
        }
    };

    // Emoji & File State
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const EMOJIS = ["😀", "😂", "🥰", "😎", "🤔", "👍", "👎", "🔥", "❤️", "🎉"];

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        setShowEmojiPicker(false);
        await sendText(newMessage);
    };

    const handleHeartClick = () => sendText("❤️");
    const handleMicClick = () => alert("Voice messages coming soon!");

    // Image Upload Simulation
    const handleImageClick = () => {
        if (fileInputRef.current) {
            fileInputRef.current.click();
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // 1. Read the file locally
            const reader = new FileReader();
            reader.onload = (event) => {
                const imageUrl = event.target?.result as string;

                // 2. Create a fake "optimistic" message
                const fakeId = `temp-${Date.now()}`;
                const newMessageObj: Message = {
                    id: fakeId,
                    created_time: new Date().toISOString(),
                    message: "",
                    from: {
                        name: "Me",
                        email: "",
                        id: facebookPage?.id || instagramAccount?.id || "me"
                    },
                    attachments: {
                        data: [
                            {
                                image_data: {
                                    url: imageUrl
                                }
                            }
                        ]
                    }
                };

                // 3. Add to UI immediately
                setMessages(prev => [...prev, newMessageObj]);
                if (selectedConversation) {
                    updateConversationPreview(selectedConversation.id, "Sent an image");
                }
            };
            reader.readAsDataURL(file);
        }
    };

    // Emoji Logic
    const handleEmojiClick = (emoji: string) => {
        setNewMessage(prev => prev + emoji);
        setShowEmojiPicker(false);
    };

    const toggleEmojiPicker = () => setShowEmojiPicker(!showEmojiPicker);

    const getAvatarUrl = (p: any, isInstagram?: boolean) => {
        if (!p) return null;
        if (p.profile_picture_url) return p.profile_picture_url;
        if (p.picture?.data?.url) return p.picture.data.url;

        // Fallback for Facebook PSIDs (Page-Scoped IDs)
        if (p.id && !isInstagram) {
            const token = facebookPage?.accessToken;
            if (token) {
                return `https://graph.facebook.com/${p.id}/picture?type=large&access_token=${token}`;
            }
        }
        return null;
    }

    // Participants Logic
    // knownMyIds is defined at the top
    const currentParticipant = selectedConversation
        ? selectedConversation.participants.data.find(p => !knownMyIds.includes(p.id))
        : null;
    const avatarUrl = getAvatarUrl(currentParticipant, selectedConversation?.platform === 'instagram');

    // Derived State: Filtering
    const filteredConversations = conversations.filter(c => {
        // 1. Search Filter
        if (searchQuery) {
            const p = c.participants.data.find(p => !knownMyIds.includes(p.id));
            const nameMatch = p?.name.toLowerCase().includes(searchQuery.toLowerCase());
            const snippetMatch = c.snippet?.toLowerCase().includes(searchQuery.toLowerCase());
            if (!nameMatch && !snippetMatch) return false;
        }

        // 2. Tab Filter (Mock Logic)
        if (activeTab === 'general') return false; // Mock: Empty
        if (activeTab === 'requests') return false; // Mock: Empty

        return true; // 'primary' shows all for now
    });

    if (!facebookPage && !instagramAccount) return <div className="p-10 text-center">{t('liveChat.connectAccounts')}</div>;

    return (
        <div className="flex bg-white dark:bg-black h-full overflow-hidden font-sans relative text-zinc-900 dark:text-zinc-100 selection:bg-blue-100 dark:selection:bg-blue-900">

            {/* DEBUGGER */}
            {showDebug && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
                    <div className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-xl w-[800px] h-[600px] flex flex-col shadow-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                        <div className="flex items-center justify-between p-4 border-b border-zinc-800 dark:border-zinc-700">
                            <h3 className="font-bold">Debug Info</h3>
                            <Button variant="ghost" size="icon" onClick={() => setShowDebug(false)}><X className="h-4 w-4" /></Button>
                        </div>
                        <div className="flex-1 overflow-auto p-4 text-xs font-mono">
                            <p className="mb-2 font-bold text-yellow-500">Connected: {JSON.stringify(connectedChannels)}</p>
                            <p className="opacity-70">{debugInfo || "No errors"}</p>
                            <Separator className="my-2 bg-zinc-800" />
                            <p>Permissions: {permissionsInfo}</p>
                            <Separator className="my-2 bg-zinc-800" />
                            <p className="font-bold text-blue-500">Raw API Response:</p>
                            <pre className="mt-1 bg-zinc-50 p-2 rounded border border-zinc-200 overflow-auto max-h-[300px] text-[10px]">{rawResponse || "No response captured"}</pre>
                            <Separator className="my-4 bg-zinc-200" />
                            <div className="flex flex-col gap-2">
                                <p className="text-sm font-bold text-red-500">Instagram Capability Error #3 гарсаар байна уу?</p>
                                <p className="text-xs text-zinc-500 mb-2">Хэрэв та тохиргоогоо (Allow Access) хийсэн ч алдаа гарсаар байвал доорх товчийг дарж эрхээ шинэчилнэ үү.</p>
                                <Button
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                                    onClick={async () => {
                                        const res = await login();
                                        if (res && res.authResponse) {
                                            window.location.reload();
                                        }
                                    }}
                                >
                                    Login with Facebook (Refresh Token)
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <Button variant="ghost" size="icon" className="absolute bottom-4 right-4 z-40 h-8 w-8 opacity-20 hover:opacity-100 text-white" onClick={() => setShowDebug(true)}>
                <Wrench className="h-4 w-4" />
            </Button>

            {/* LEFT SIDEBAR */}
            <div className="w-[398px] border-r border-zinc-200 dark:border-zinc-800 flex flex-col shrink-0 bg-white dark:bg-black">
                {/* Header */}
                <div className="h-[60px] flex items-center justify-between px-5 pt-2 shrink-0">
                    <div className="flex items-center gap-1 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => alert("Account switcher coming soon")}>
                        <span className="font-bold text-[16px] text-zinc-900 dark:text-zinc-100">{instagramAccount?.username || facebookPage?.name || "username"}</span>
                        <ChevronDown className="h-4 w-4 text-zinc-900" />
                    </div>
                    <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100" onClick={() => fetchConversations()} title="Ачаалах">
                            <RefreshCw className={`h-4 w-4 ${isLoadingConvos ? 'animate-spin' : ''}`} />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-zinc-100 hover:text-zinc-600 dark:text-zinc-800 dark:hover:text-zinc-400 h-8 w-8" onClick={() => setShowDebug(true)} title="Debug">
                            <Wrench className="h-4 w-4" />
                        </Button>
                    </div>
                </div>

                <div className="px-5 pb-3 shrink-0">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                        <Input
                            className="w-full bg-zinc-100 dark:bg-zinc-900 border-none rounded-lg h-9 pl-9 text-sm placeholder:text-zinc-400 focus-visible:ring-0 text-zinc-900 dark:text-zinc-100"
                            placeholder="Хайх"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                </div>

                <div className="px-5 pb-3">
                    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
                        <TabsList className="w-full bg-zinc-100 dark:bg-zinc-900 p-1 h-auto grid grid-cols-3 rounded-lg">
                            <TabsTrigger value="primary" className="text-xs py-1.5 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 data-[state=active]:shadow-sm dark:text-zinc-400 dark:data-[state=active]:text-zinc-100">{t('liveChat.tabs.primary')}</TabsTrigger>
                            <TabsTrigger value="general" className="text-xs py-1.5 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 data-[state=active]:shadow-sm dark:text-zinc-400 dark:data-[state=active]:text-zinc-100">{t('liveChat.tabs.general')}</TabsTrigger>
                            <TabsTrigger value="requests" className="text-xs py-1.5 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-zinc-800 data-[state=active]:shadow-sm dark:text-zinc-400 dark:data-[state=active]:text-zinc-100">{t('liveChat.tabs.requests')}</TabsTrigger>
                        </TabsList>
                    </Tabs>
                </div>

                {/* IG Access Level Warning */}
                {igAccessError && (
                    <div className="mx-5 mb-4 p-3 bg-red-50 border border-red-100 rounded-xl relative group">
                        <div className="flex gap-2">
                            <div className="bg-red-500 p-1.5 rounded-full h-fit mt-0.5 shrink-0">
                                <AlertCircle className="h-3 w-3 text-white" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-bold text-red-700 leading-tight">Instagram "Advanced Access" шаардлагатай</p>
                                <p className="text-[10px] text-red-600 mt-1 leading-normal opacity-80">
                                    Meta API таны IG чатыг ачаалж чадсангүй (Timeout). Та developers.facebook.com дээр App Review орж "Advanced Access" авах шаардлагатай. Одоогоор зөвхөн "Tester" эрхтэй хүмүүстэй чаталж болно.
                                </p>
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="h-5 w-5 opacity-0 group-hover:opacity-100 absolute top-2 right-2"
                                onClick={() => setIgAccessError(null)}
                            >
                                <X className="h-3 w-3" />
                            </Button>
                        </div>
                    </div>
                )}

                {/* Note Bubble (Mock) */}
                <div className="px-6 py-4 flex gap-4 overflow-x-auto no-scrollbar shrink-0">
                    <div className="flex flex-col items-center gap-1 cursor-pointer group">
                        <div className="relative">
                            <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-zinc-800 rounded-lg px-2 py-1 text-[10px] text-white whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-sm">
                                Тэмдэглэл...
                            </div>
                            <div className="h-[72px] w-[72px] rounded-full p-[2px] border border-zinc-200 dark:border-zinc-800 relative group-hover:border-zinc-400 dark:group-hover:border-zinc-600 transition-colors">
                                <Avatar className="h-full w-full">
                                    <AvatarImage src={instagramAccount?.pictureUrl ?? ""} />
                                    <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">Me</AvatarFallback>
                                </Avatar>
                                <div className="absolute -top-1 -right-1 bg-white dark:bg-black p-1 rounded-full">
                                    <div className="bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-400 dark:text-zinc-500 h-4 w-4 flex items-center justify-center rounded-full text-[10px] shadow-sm">+</div>
                                </div>
                            </div>
                        </div>
                        <span className="text-[11px] text-zinc-500 font-medium">Тэмдэглэл</span>
                    </div>
                </div>

                {/* Debug Warning - Dismissible */}
                {debugInfo.includes('CHECKPHONE') && !localStorage.getItem('hide_mobile_alert') && (
                    <div className="mx-6 mb-2 bg-blue-50 border border-blue-100 rounded-lg p-3 relative group animate-in fade-in slide-in-from-top-2">
                        <button
                            onClick={() => {
                                localStorage.setItem('hide_mobile_alert', 'true');
                                setDebugInfo(prev => prev.replace('CHECKPHONE', ''));
                            }}
                            className="absolute top-2 right-2 text-blue-400 opacity-50 hover:opacity-100 transition-opacity"
                        >
                            <X className="h-3 w-3" />
                        </button>
                        <div className="flex items-center gap-2 font-bold text-sm text-blue-600 mb-1">
                            <Instagram className="h-4 w-4" />
                            <span>{t('liveChat.permission.title')}</span>
                        </div>
                        <p className="text-[11px] text-blue-600/80 leading-tight pr-4">
                            {t('liveChat.permission.instruction')}
                        </p>
                    </div>
                )}




                {/* CONVERSATION LIST */}
                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    {/* Show spinner ONLY if we have NO data */}
                    {isLoadingConvos && conversations.length === 0 && <div className="p-10 text-center text-zinc-400 text-sm">{t('liveChat.loading')}</div>}

                    {!isLoadingConvos && filteredConversations.length === 0 && conversations.length === 0 && (
                        <div className="p-10 text-center space-y-4">
                            <div className="text-zinc-400 text-sm">
                                {searchQuery ? t('liveChat.noResults') : t('liveChat.noMessages')}
                            </div>
                            <Button
                                variant="outline"
                                className="gap-2 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-800"
                                onClick={() => {
                                    setSearchQuery("");
                                    fetchConversations();
                                }}
                            >
                                <RefreshCw className="h-4 w-4" />
                                {t('liveChat.refresh')}
                            </Button>
                        </div>
                    )}

                    {!isLoadingConvos && (
                        filteredConversations.map(convo => {
                            const pData = convo.participants?.data || [];
                            const p = pData.find(p => !knownMyIds.includes(p.id)) || pData[0];
                            const isSelected = selectedConversation?.id === convo.id;
                            const pUrl = getAvatarUrl(p, convo.platform === 'instagram');

                            return (
                                <div
                                    key={convo.id}
                                    onClick={() => setSelectedConversation(convo)}
                                    className={`px-6 py-3 cursor-pointer transition-all duration-200 flex items-center gap-3 relative
                                        ${isSelected ? 'bg-zinc-100 dark:bg-zinc-900' : 'hover:bg-zinc-50 dark:hover:bg-zinc-900/50'}
                                    `}
                                >
                                    {isSelected && <div className="absolute left-0 top-0 bottom-0 w-1 bg-black dark:bg-white rounded-r-full" />}

                                    <Avatar className="h-14 w-14 shrink-0">
                                        <AvatarImage src={pUrl ?? ""} />
                                        <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400">
                                            {p?.name?.substring(0, 2) || "U"}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-center mb-0.5">
                                            <span className={`text-[14px] truncate ${isSelected ? 'font-semibold text-zinc-900 dark:text-zinc-50' : 'font-normal text-zinc-900 dark:text-zinc-100'}`}>
                                                {p?.name || "Unknown"}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                                            <span className="truncate max-w-[170px] opacity-100 text-[13px] text-zinc-500 dark:text-zinc-400">{convo.snippet || "Attachment"}</span>
                                            <span className="opacity-40">·</span>
                                            <span className="shrink-0 opacity-60 text-[12px]">{convo.updated_time ? new Date(convo.updated_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }).toLowerCase() : ''}</span>
                                        </div>
                                    </div>
                                    {convo.unread_count > 0 && <div className="h-2.5 w-2.5 bg-blue-500 rounded-full shrink-0 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />}
                                </div>
                            );
                        })
                    )}

                    {/* Load More Button */}
                    {Object.keys(nextCursors).length > 0 && (
                        <div className="p-4 flex justify-center border-t border-zinc-50 dark:border-zinc-900">
                            <Button
                                variant="ghost"
                                size="sm"
                                disabled={isFetchingMore}
                                onClick={() => fetchConversations({
                                    fb: nextCursors.facebook,
                                    igUnified: nextCursors.instagram,
                                    igDirect: nextCursors.igDirect
                                })}
                                className="text-xs h-8 text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 w-full mx-6 transition-all"
                            >
                                {isFetchingMore ? (
                                    <RefreshCw className="w-3 h-3 mr-2 animate-spin" />
                                ) : (
                                    <ChevronDown className="w-3 h-3 mr-2" />
                                )}
                                {t('liveChat.loadMore')}
                            </Button>
                        </div>
                    )}
                </div>
            </div >

            {/* MIDDLE CHAT */}
            <div className={`flex-1 flex flex-col min-w-[400px] transition-all duration-300 ${selectedConversation ? 'bg-white dark:bg-black' : 'bg-white dark:bg-black'}`}>
                {
                    selectedConversation ? (
                        <>
                            {/* Header */}
                            <div className="h-[75px] border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6 shrink-0 w-full z-10 bg-white dark:bg-zinc-900 sticky top-0">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-10 w-10 ring-2 ring-white">
                                        <AvatarImage src={avatarUrl ?? ""} />
                                        <AvatarFallback className="bg-zinc-100 text-zinc-500">{currentParticipant?.name?.substring(0, 1)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <div className="font-semibold text-[16px] text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                                            {currentParticipant?.name}
                                            <Button size="sm" variant="outline" className="h-6 text-[10px] px-2 dark:border-zinc-700 dark:text-zinc-300" onClick={simulateIncomingMessage}>
                                                {t('liveChat.simulate')}
                                            </Button>
                                        </div>
                                        <div className="text-[13px] text-zinc-500 dark:text-zinc-400">{t('liveChat.activeNow')}</div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-6 text-zinc-900 dark:text-zinc-100">
                                    <Phone className="h-7 w-7 stroke-[1.5] cursor-pointer hover:text-blue-500 dark:hover:text-blue-400" />
                                    <Video className="h-7 w-7 stroke-[1.5] cursor-pointer hover:text-blue-500 dark:hover:text-blue-400" />
                                    <Info className="h-7 w-7 stroke-[1.5] cursor-pointer hover:text-blue-500 dark:hover:text-blue-400" onClick={() => setShowDetails(!showDetails)} />
                                </div>
                            </div>

                            {/* Messages */}
                            {/* Messages */}
                            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-0.5 custom-scrollbar bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:20px_20px] dark:bg-black">
                                {/* Profile Hero */}
                                <div className="flex flex-col items-center mt-12 mb-12 animate-in fade-in zoom-in-95 duration-500">
                                    <Avatar className="h-28 w-28 mb-4 border-4 border-white dark:border-zinc-900 shadow-xl">
                                        <AvatarImage src={avatarUrl ?? ""} />
                                        <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-4xl text-zinc-500 dark:text-zinc-400">{currentParticipant?.name?.substring(0, 1)}</AvatarFallback>
                                    </Avatar>
                                    <h3 className="font-bold text-2xl mb-1 text-zinc-900 dark:text-zinc-100">{currentParticipant?.name}</h3>
                                    <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-5 capitalize font-medium">{selectedConversation.platform} {t('liveChat.account')}</p>
                                    <Button className="bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 hover:scale-105 transition-all text-zinc-900 dark:text-zinc-100 text-sm h-9 px-6 rounded-lg font-semibold shadow-sm">{t('liveChat.viewProfile')}</Button>
                                </div>

                                {
                                    (() => {
                                        const grouped: { type: 'date' | 'message', content: any, id: string }[] = [];
                                        let lastDate = "";

                                        messages.forEach((msg, idx) => {
                                            const msgDate = new Date(msg.created_time).toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
                                            if (msgDate !== lastDate) {
                                                grouped.push({ type: 'date', content: msgDate, id: `date-${msg.id}` });
                                                lastDate = msgDate;
                                            }
                                            grouped.push({ type: 'message', content: msg, id: msg.id });
                                        });

                                        return grouped.map((item, idx) => {
                                            if (item.type === 'date') {
                                                const today = new Date().toLocaleDateString([], { year: 'numeric', month: 'long', day: 'numeric' });
                                                const label = item.content === today ? t('liveChat.today') : item.content;
                                                return (
                                                    <div key={item.id} className="flex justify-center my-6">
                                                        <span className="bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400 text-[10px] uppercase font-bold px-3 py-1 rounded-full">{label}</span>
                                                    </div>
                                                );
                                            }

                                            const msg = item.content;
                                            const isMe = knownMyIds.includes(msg.from.id);

                                            // Quick Grouping Logic
                                            const prevMsg = idx > 0 && grouped[idx - 1].type === 'message' ? grouped[idx - 1].content : null;
                                            const nextMsg = idx < grouped.length - 1 && grouped[idx + 1].type === 'message' ? grouped[idx + 1].content : null;

                                            const isFirstInGroup = !prevMsg || prevMsg.from.id !== msg.from.id;
                                            const isLastInGroup = !nextMsg || nextMsg.from.id !== msg.from.id;

                                            const showAvatar = !isMe && isLastInGroup;
                                            const hasAttachment = msg.attachments && msg.attachments.data;

                                            return (
                                                <div key={msg.id} className={`flex w-full group ${isMe ? 'justify-end' : 'justify-start items-end gap-2'} ${isFirstInGroup ? 'mt-4' : 'mt-1'}`}>
                                                    {!isMe && showAvatar && (
                                                        <Avatar className="h-8 w-8 mb-0.5 shrink-0 ring-2 ring-white dark:ring-zinc-900 shadow-sm transition-transform hover:scale-110">
                                                            <AvatarImage src={avatarUrl ?? ""} />
                                                            <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-[10px] text-zinc-500 dark:text-zinc-400">{currentParticipant?.name?.substring(0, 1)}</AvatarFallback>
                                                        </Avatar>
                                                    )}
                                                    {!isMe && !showAvatar && <div className="w-8 shrink-0" />}

                                                    <div className="relative group/msg">
                                                        <div className={`absolute -top-8 ${isMe ? 'right-0' : 'left-0'} opacity-0 group-hover/msg:opacity-100 transition-all duration-200 bg-white dark:bg-zinc-800 shadow-lg border border-zinc-100 dark:border-zinc-700 rounded-full flex items-center gap-1 px-2 py-1 z-20 hover:scale-105 pointer-events-auto`}>
                                                            {EMOJIS.slice(0, 6).map(e => (
                                                                <button key={e} onClick={() => alert(`Reacted with ${e}`)} className="hover:scale-125 transition-transform text-sm">{e}</button>
                                                            ))}
                                                        </div>

                                                        <div className={`px-4 py-2.5 max-w-[400px] text-[15px] leading-snug break-words transition-all duration-200 relative
                                                            ${isMe
                                                                ? `bg-[#0084FF] text-white ${isFirstInGroup ? 'rounded-tl-[22px]' : 'rounded-tl-[8px]'} ${isLastInGroup ? 'rounded-bl-[22px]' : 'rounded-bl-[8px]'} rounded-tr-[8px] rounded-br-[8px]`
                                                                : `bg-[#F0F0F0] dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 ${isFirstInGroup ? 'rounded-tr-[22px]' : 'rounded-tr-[8px]'} ${isLastInGroup ? 'rounded-br-[22px]' : 'rounded-br-[8px]'} rounded-tl-[8px] rounded-bl-[8px]`
                                                            }
                                                            ${isFirstInGroup && isMe ? 'rounded-tr-[22px]' : ''}
                                                            ${isLastInGroup && isMe ? 'rounded-br-[22px]' : ''}
                                                            ${isFirstInGroup && !isMe ? 'rounded-tl-[22px]' : ''}
                                                            ${isLastInGroup && !isMe ? 'rounded-bl-[22px]' : ''}
                                                            shadow-sm hover:brightness-95
                                                        `}
                                                        >
                                                            {msg.message}
                                                            {hasAttachment && !msg.options && (
                                                                <div className="mt-2 space-y-1">
                                                                    {msg.attachments.data.map((att: any, aIdx: number) => (
                                                                        att.image_data?.url ? (
                                                                            <img
                                                                                key={aIdx}
                                                                                src={att.image_data.url}
                                                                                alt="Attachment"
                                                                                className="rounded-xl max-w-full max-h-[300px] object-cover border border-black/5 shadow-sm transition-transform hover:scale-[1.02]"
                                                                            />
                                                                        ) : att.video_data?.url ? (
                                                                            <video key={aIdx} src={att.video_data.url} controls className="rounded-xl max-w-full max-h-[300px]" />
                                                                        ) : (
                                                                            <div key={aIdx} className="italic opacity-80 flex items-center gap-1.5 text-xs bg-black/5 px-3 py-2 rounded-lg">
                                                                                <ImageIcon className="h-4 w-4" /> Attachment
                                                                            </div>
                                                                        )
                                                                    ))}
                                                                </div>
                                                            )}

                                                            {/* Buttons / Options */}
                                                            {msg.options && msg.options.length > 0 && (
                                                                <div className="flex flex-col gap-2 mt-4 pt-3 border-t border-black/5">
                                                                    {msg.options.map((opt, oIdx) => (
                                                                        <button
                                                                            key={oIdx}
                                                                            onClick={() => handleOptionClick(opt.payload, msg.id)}
                                                                            className="w-full bg-white text-blue-600 font-bold py-2 px-4 rounded-xl border border-blue-50 shadow-sm hover:bg-blue-50 hover:border-blue-200 transition-all text-sm active:scale-95"
                                                                        >
                                                                            {opt.title}
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Timestamp on hover */}
                                                    <div className={`opacity-0 group-hover:opacity-100 transition-opacity flex items-center px-1 ${isMe ? 'order-first' : ''}`}>
                                                        <span className="text-[10px] text-zinc-400 font-medium bg-zinc-50 dark:bg-zinc-800 px-1.5 py-0.5 rounded-md border border-zinc-100 dark:border-zinc-700 shadow-sm">
                                                            {new Date(msg.created_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        });
                                    })()
                                }
                                < div ref={messagesEndRef} />
                            </div >

                            {/* Input */}
                            <div className="p-4 px-5">
                                <form onSubmit={handleSendMessage} className="w-full flex items-center bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 rounded-[22px] px-3 py-2 min-h-[44px]">
                                    {/* Emoji Picker Popover */}
                                    {showEmojiPicker && (
                                        <div className="absolute bottom-16 left-4 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-xl rounded-xl p-2 grid grid-cols-5 gap-2 z-50 animate-in zoom-in-95 duration-200">
                                            {EMOJIS.map(emoji => (
                                                <button
                                                    key={emoji}
                                                    type="button"
                                                    onClick={() => handleEmojiClick(emoji)}
                                                    className="text-xl hover:bg-zinc-100 dark:hover:bg-zinc-700 p-1.5 rounded-lg transition-colors"
                                                >
                                                    {emoji}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {/* Hidden File Input */}
                                    <input
                                        type="file"
                                        ref={fileInputRef}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleFileChange}
                                    />

                                    <div className="cursor-pointer text-zinc-900 dark:text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-100 transition-colors mr-3" onClick={toggleEmojiPicker}>
                                        <Smile className="h-6 w-6 stroke-[1.5]" />
                                    </div>
                                    <div className="cursor-pointer text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors mr-3" onClick={() => alert("Quick Replies coming soon!")} title="Quick Replies">
                                        <Bookmark className="h-5 w-5 stroke-[1.5]" />
                                    </div>
                                    <Input
                                        className="flex-1 border-none shadow-none focus-visible:ring-0 bg-transparent text-zinc-900 dark:text-zinc-100 text-[14px] placeholder:text-zinc-500 h-full py-0 px-0"
                                        placeholder="Мессеж бичих..."
                                        value={newMessage}
                                        onChange={(e) => setNewMessage(e.target.value)}
                                        // Close picker on focus
                                        onFocus={() => setShowEmojiPicker(false)}
                                    />
                                    {newMessage.trim() ? (
                                        <button type="submit" className="ml-3 font-semibold text-blue-500 text-sm hover:text-blue-700">Илгээх</button>
                                    ) : (
                                        <div className="flex items-center gap-3 ml-3 text-zinc-900 dark:text-zinc-400">
                                            <Mic className="h-6 w-6 stroke-[1.5] cursor-pointer hover:text-zinc-600 dark:hover:text-zinc-100" onClick={handleMicClick} />
                                            <ImageIcon className="h-6 w-6 stroke-[1.5] cursor-pointer hover:text-zinc-600 dark:hover:text-zinc-100" onClick={handleImageClick} />
                                            <Heart className="h-6 w-6 stroke-[1.5] cursor-pointer hover:text-zinc-600 dark:hover:text-zinc-100" onClick={handleHeartClick} />
                                        </div>
                                    )}
                                </form>
                            </div >
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in-95">
                            <div className="relative mb-6 group">
                                <div className="absolute inset-0 bg-blue-500/10 blur-xl rounded-full group-hover:bg-blue-500/20 transition-all duration-500"></div>
                                <div className="h-28 w-28 border-[3px] border-zinc-100 rounded-full flex items-center justify-center relative bg-white z-10 shadow-lg">
                                    <Send className="h-12 w-12 text-zinc-300 -rotate-12 translate-x-[-2px] translate-y-[2px] group-hover:scale-110 group-hover:text-blue-500 transition-all duration-300" />
                                </div>
                            </div>
                            <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-100 mb-2">{t('liveChat.emptyState.title')}</h2>
                            <p className="text-zinc-500 dark:text-zinc-400 text-sm mb-6 max-w-xs leading-relaxed">{t('liveChat.emptyState.desc')}</p><Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-full px-6 py-2 shadow-lg shadow-blue-500/20 transition-all hover:scale-105">
                                {t('liveChat.emptyState.button')}
                            </Button>
                        </div>
                    )
                }
            </div >

            {/* RIGHT DETAILS */}
            {
                showDetails && selectedConversation && (
                    <div className="w-[340px] border-l border-zinc-200 dark:border-zinc-800 flex flex-col shrink-0 overflow-y-auto bg-white dark:bg-black animate-in slide-in-from-right-10 duration-300 custom-scrollbar">
                        <div className="p-6 space-y-8">
                            {/* Profile Section */}
                            <div className="flex flex-col items-center text-center">
                                <Avatar className="h-20 w-20 mb-3 ring-4 ring-zinc-50 dark:ring-zinc-900 shadow-sm">
                                    <AvatarImage src={avatarUrl ?? ""} />
                                    <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-2xl text-zinc-500 dark:text-zinc-400">{currentParticipant?.name?.substring(0, 1)}</AvatarFallback>
                                </Avatar>
                                <h3 className="font-bold text-lg text-zinc-900 dark:text-zinc-100">{currentParticipant?.name}</h3>
                                <p className="text-xs text-zinc-400 dark:text-zinc-500 font-medium">{t('liveChat.details.chatID')}: {selectedConversation.id.substring(0, 12)}...</p>
                            </div>

                            <Separator className="bg-zinc-100 dark:bg-zinc-800" />

                            {/* Tags Section */}
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-[13px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{t('liveChat.details.tags')}</h4>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-zinc-400 hover:text-blue-500 dark:text-zinc-500 dark:hover:text-blue-400"
                                        onClick={() => {
                                            const newTag = prompt(t('contacts.form.newTagPlaceholder'));
                                            if (newTag && selectedConversation) {
                                                setUserTags(prev => ({
                                                    ...prev,
                                                    [selectedConversation.id]: [...(prev[selectedConversation.id] || []), newTag]
                                                }));
                                            }
                                        }}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {(userTags[selectedConversation.id] || [t('liveChat.sampleTags.newCustomer')]).map((tag, idx) => (
                                        <div
                                            key={idx}
                                            onClick={() => {
                                                if (confirm("Remove tag?")) {
                                                    setUserTags(prev => ({
                                                        ...prev,
                                                        [selectedConversation.id]: prev[selectedConversation.id]?.filter(t => t !== tag) || []
                                                    }));
                                                }
                                            }}
                                            className="px-2.5 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg text-[11px] font-bold border border-blue-100 dark:border-blue-800 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30 dark:hover:text-red-400 transition-colors cursor-pointer group"
                                            title="Click to remove"
                                        >
                                            {tag}
                                        </div>
                                    ))}
                                    <div
                                        onClick={() => {
                                            const newTag = prompt(t('contacts.form.newTagPlaceholder'));
                                            if (newTag && selectedConversation) {
                                                setUserTags(prev => ({
                                                    ...prev,
                                                    [selectedConversation.id]: [...(prev[selectedConversation.id] || []), newTag]
                                                }));
                                            }
                                        }}
                                        className="px-2.5 py-1 border border-dashed border-zinc-200 dark:border-zinc-700 text-zinc-400 dark:text-zinc-500 rounded-lg text-[11px] font-medium hover:border-zinc-400 dark:hover:border-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition-all cursor-pointer"
                                    >
                                        {t('liveChat.details.addTag')}
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-zinc-100" />

                            {/* Custom Fields Section */}
                            <div className="space-y-4">
                                <h4 className="font-bold text-[13px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{t('liveChat.details.fields')}</h4>
                                <div className="space-y-3">
                                    <div className="group">
                                        <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase mb-1 block">{t('liveChat.details.phone')}</label>
                                        <div className="text-sm text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 p-2 rounded-lg border border-transparent group-hover:border-zinc-200 dark:group-hover:border-zinc-700 transition-all">
                                            {userVariables[selectedConversation.id]?.phone || currentParticipant?.id || t('liveChat.details.noValue')}
                                        </div>
                                    </div>
                                    <div className="group">
                                        <label className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase mb-1 block">{t('liveChat.details.email')}</label>
                                        <div className="text-sm text-zinc-600 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 p-2 rounded-lg border border-transparent group-hover:border-zinc-200 dark:group-hover:border-zinc-700 transition-all">
                                            {userVariables[selectedConversation.id]?.email || currentParticipant?.email || t('liveChat.details.noValue')}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-zinc-100" />

                            {/* Automation History */}
                            <div className="space-y-3">
                                <h4 className="font-bold text-[13px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{t('liveChat.details.automation')}</h4>
                                <div className="space-y-2">
                                    <div className="p-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 flex items-center gap-3">
                                        <Zap className="h-4 w-4 text-amber-500" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs font-bold text-zinc-700 dark:text-zinc-300 truncate">{t('liveChat.details.welcomeFlow')}</p>
                                            <p className="text-[10px] text-zinc-400 dark:text-zinc-500">{t('liveChat.details.triggered')}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <Separator className="bg-zinc-100" />

                            {/* Notes Section */}
                            <div className="space-y-3">
                                <h4 className="font-bold text-[13px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500">{t('liveChat.details.notes')}</h4>
                                <textarea
                                    className="w-full min-h-[100px] bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500/50 resize-none transition-all placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-600"
                                    placeholder={t('liveChat.details.notesPlaceholder')}
                                />
                            </div>

                            <Separator className="bg-zinc-100" />

                            {/* Actions Section */}
                            <div className="space-y-1">
                                <h4 className="font-bold text-[13px] uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3">{t('liveChat.details.others')}</h4>
                                {[t('liveChat.details.report'), t('liveChat.details.block'), t('liveChat.details.delete')].map((action) => (
                                    <div key={action} className="text-sm font-bold text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/10 px-3 py-2.5 rounded-xl cursor-pointer transition-all">
                                        {action}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    );
}
