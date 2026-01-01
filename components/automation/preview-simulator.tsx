"use client";

import React, { useState, useEffect, useRef } from 'react';
import { Flow, FlowNode } from '@/components/providers/automation-context';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { X, Send, Smartphone, User, Bot, Clock, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useLanguage } from "@/components/providers/language-provider";

interface Message {
    id: string;
    type: 'incoming' | 'outgoing' | 'system';
    content: string;
    contentType?: 'text' | 'image';
    imageUrl?: string;
    buttons?: { id: string; label: string }[];
}

interface PreviewSimulatorProps {
    flow: Flow;
    onClose: () => void;
}

export function PreviewSimulator({ flow, onClose }: PreviewSimulatorProps) {
    const [messages, setMessages] = useState<Message[]>([]);
    const [isTyping, setIsTyping] = useState(false);
    const [currentNodeId, setCurrentNodeId] = useState<string | null>(null);
    const [userInput, setUserInput] = useState("");
    const [waitingForInput, setWaitingForInput] = useState<{ variable: string; type: string } | null>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const sessionRef = useRef(0);
    const { t } = useLanguage();

    // Initialize Simulator
    useEffect(() => {
        restartFlow();
    }, [flow.id]);

    // Auto-scroll to bottom
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [messages, isTyping]);

    const restartFlow = () => {
        const sessionID = ++sessionRef.current;
        setMessages([{ id: 'sys-1', type: 'system', content: t('automation.preview.systemStart') }]);
        const trigger = flow.nodes.find(n => n.type === 'trigger');
        if (trigger) {
            executeNode(trigger.id, sessionID);
        }
    };

    const executeNode = async (nodeId: string, sessionID: number) => {
        const node = flow.nodes.find(n => n.id === nodeId);
        if (!node || sessionID !== sessionRef.current) return;

        setCurrentNodeId(nodeId);

        if (node.type === 'message') {
            setIsTyping(true);
            await new Promise(r => setTimeout(r, 800));
            if (sessionID !== sessionRef.current) return;
            setIsTyping(false);

            const newMessage: Message = {
                id: crypto.randomUUID(),
                type: 'incoming',
                content: node.data.text || '',
                buttons: node.data.buttons
            };
            setMessages(prev => [...prev, newMessage]);

            // If no buttons, auto-proceed
            if (!node.data.buttons || node.data.buttons.length === 0) {
                proceedFromNode(node.id, sessionID);
            }
        }
        else if (node.type === 'image') {
            setIsTyping(true);
            await new Promise(r => setTimeout(r, 1000));
            if (sessionID !== sessionRef.current) return;
            setIsTyping(false);

            const newMessage: Message = {
                id: crypto.randomUUID(),
                type: 'incoming',
                content: '',
                contentType: 'image',
                imageUrl: node.data.imageUrl || node.data.mediaUrl
            };
            setMessages(prev => [...prev, newMessage]);
            proceedFromNode(node.id, sessionID);
        }
        else if (node.type === 'delay') {
            const seconds = node.data.delaySeconds || 3;
            setMessages(prev => [...prev, { id: crypto.randomUUID(), type: 'system', content: `${seconds} ${t('automation.preview.wait')}` }]);
            await new Promise(r => setTimeout(r, seconds * 1000));
            if (sessionID !== sessionRef.current) return;
            proceedFromNode(node.id, sessionID);
        }
        else if (node.type === 'user_input') {
            setIsTyping(true);
            await new Promise(r => setTimeout(r, 500));
            if (sessionID !== sessionRef.current) return;
            setIsTyping(false);

            setMessages(prev => [...prev, {
                id: crypto.randomUUID(),
                type: 'incoming',
                content: node.data.text || t('automation.preview.inputWait')
            }]);
            setWaitingForInput(node.data.userInput || { variable: 'input', type: 'text' });
        }
        else if (node.type === 'trigger') {
            // Show first keyword as a user message to simulate triggering the flow
            if (node.data.keywords && node.data.keywords.length > 0) {
                const keyword = node.data.keywords[0];
                setMessages(prev => [...prev, { id: crypto.randomUUID(), type: 'outgoing', content: keyword }]);
            }
            proceedFromNode(node.id, sessionID);
        }
        else if (node.type === 'action') {
            // Just proceed to next node
            proceedFromNode(node.id, sessionID);
        }
        else if (node.type === 'condition') {
            // For preview, we'll just follow 'true' path for now or ask user if complicated
            // Let's just follow the first outgoing edge
            proceedFromNode(node.id, sessionID);
        }
    };

    const proceedFromNode = (nodeId: string, sessionID: number, handleId?: string) => {
        if (sessionID !== sessionRef.current) return;

        const edges = flow.edges.filter(e => e.source === nodeId && (handleId ? e.sourceHandle === handleId : true));
        edges.forEach((edge, index) => {
            // Stagger the branches slightly if there are multiple
            setTimeout(() => executeNode(edge.target, sessionID), 500 + (index * 600));
        });
    };

    const handleSendMessage = () => {
        if (!userInput.trim()) return;

        const input = userInput.trim();
        setMessages(prev => [...prev, { id: crypto.randomUUID(), type: 'outgoing', content: input }]);
        setUserInput("");

        // 1. If waiting for user input node
        if (waitingForInput && currentNodeId) {
            setWaitingForInput(null);
            proceedFromNode(currentNodeId, sessionRef.current);
            return;
        }

        // 2. Check if input matches any trigger keyword in the current flow
        const triggerNode = flow.nodes.find(n =>
            n.type === 'trigger' &&
            n.data.keywords?.some(k => k.toLowerCase() === input.toLowerCase())
        );

        if (triggerNode) {
            // Restart flow from this trigger
            const sessionID = ++sessionRef.current;
            setMessages(prev => [...prev, { id: crypto.randomUUID(), type: 'system', content: `${t('automation.preview.keywordMeta')}: ${input}` }]);
            executeNode(triggerNode.id, sessionID);
        }
    };

    const handleButtonClick = (buttonId: string, label: string) => {
        setMessages(prev => [...prev, { id: crypto.randomUUID(), type: 'outgoing', content: label }]);
        if (currentNodeId) {
            proceedFromNode(currentNodeId, sessionRef.current, buttonId);
        }
    };

    return (
        <div className="flex flex-col h-screen bg-white dark:bg-card border-l border-zinc-200 dark:border-white/10 shadow-2xl animate-in slide-in-from-right duration-300 w-[400px] relative z-50 transition-colors">
            <div className="h-16 px-4 border-b border-zinc-100 dark:border-white/5 flex items-center justify-between shrink-0 bg-white dark:bg-card">
                <div className="flex items-center gap-2 font-bold text-zinc-800 dark:text-white">
                    <Smartphone className="w-5 h-5 text-blue-500" />
                    <span>{t('automation.preview.title')}</span>
                </div>
                <div className="flex items-center gap-1">
                    <Button variant="ghost" size="icon" onClick={restartFlow} className="h-8 w-8 dark:hover:bg-white/10" title={t('automation.preview.restart')}>
                        <RotateCcw className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 dark:hover:bg-white/10">
                        <X className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-[#F0F2F5] dark:bg-[#0a0a0a]">
                <div className="flex flex-col gap-3">
                    {messages.map((msg) => (
                        <div key={msg.id} className={cn(
                            "flex flex-col max-w-[85%]",
                            msg.type === 'outgoing' ? "ml-auto items-end" : "mr-auto items-start",
                            msg.type === 'system' && "mx-auto"
                        )}>
                            {msg.type === 'system' ? (
                                <div className="text-[10px] uppercase font-bold text-zinc-400 bg-white/50 dark:bg-white/5 px-2 py-0.5 rounded-full border border-zinc-200 dark:border-white/10">
                                    {msg.content}
                                </div>
                            ) : (
                                <>
                                    <div className={cn(
                                        "rounded-2xl px-4 py-2 text-sm shadow-sm",
                                        msg.type === 'outgoing'
                                            ? "bg-blue-600 text-white rounded-tr-none"
                                            : "bg-white dark:bg-zinc-800 text-zinc-800 dark:text-white rounded-tl-none border border-zinc-100 dark:border-white/5"
                                    )}>
                                        {msg.contentType === 'image' ? (
                                            <img src={msg.imageUrl} alt="Preview" className="max-w-full rounded-lg" />
                                        ) : (
                                            <div className="whitespace-pre-wrap">{msg.content}</div>
                                        )}
                                    </div>

                                    {msg.buttons && msg.buttons.length > 0 && (
                                        <div className="flex flex-col gap-2 mt-2 w-full">
                                            {msg.buttons.map(btn => (
                                                <button
                                                    key={btn.id}
                                                    onClick={() => handleButtonClick(btn.id, btn.label)}
                                                    className="w-full py-2 px-4 bg-white dark:bg-zinc-800 border border-blue-500 dark:border-blue-500/50 text-blue-500 dark:text-blue-400 text-sm font-medium rounded-xl hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors shadow-sm"
                                                >
                                                    {btn.label}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    ))}

                    {isTyping && (
                        <div className="mr-auto items-start max-w-[85%]">
                            <div className="bg-white dark:bg-zinc-800 text-zinc-800 dark:text-white rounded-2xl rounded-tl-none border border-zinc-100 dark:border-white/5 px-4 py-2 shadow-sm italic text-xs flex items-center gap-1">
                                <span className="flex gap-0.5">
                                    <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce" />
                                    <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                                    <span className="w-1 h-1 bg-zinc-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                                </span>
                                {t('automation.preview.typing')}
                            </div>
                        </div>
                    )}

                    <div ref={scrollRef} />
                </div>
            </div>

            <div className="p-4 bg-white dark:bg-card border-t border-zinc-100 dark:border-white/5 shrink-0 z-10">
                <div className="flex gap-2">
                    <Input
                        placeholder={waitingForInput ? t('automation.preview.inputWait') : t('automation.preview.inputPlaceholder')}
                        value={userInput}
                        onChange={(e) => setUserInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        className="rounded-full bg-zinc-100 dark:bg-zinc-800 dark:text-white border-none px-4 h-11 shadow-none focus-visible:ring-1 focus-visible:ring-blue-500 placeholder:text-zinc-500 dark:placeholder:text-zinc-400"
                    />
                    <Button
                        size="icon"
                        onClick={handleSendMessage}
                        className="rounded-full h-11 w-11 bg-blue-600 hover:bg-blue-700 shrink-0 shadow-lg active:scale-95 transition-transform"
                    >
                        <Send className="w-5 h-5" />
                    </Button>
                </div>
            </div>
        </div>
    );
}
