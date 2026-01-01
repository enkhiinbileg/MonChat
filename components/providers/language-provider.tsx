"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

type Language = 'mn' | 'en';

const translations = {
    mn: {
        nav: {
            home: "Нүүр",
            contacts: "Харилцагчид",
            automation: "Автоматжуулалт",
            ai: "MonChat AI",
            liveChat: "Шууд Чат",
            settings: "Тохиргоо"
        },
        sidebar: {
            freePlan: "Үнэгүй",
            search: "Хайх...",
            addAccount: "Шинэ хаяг нэмэх",
            myProfile: "Миний Профайл",
            help: "Тусламж",
            freeLimit: "Үнэгүй харилцагчийн эрх",
            upgrade: "Эрхээ сунгах"
        },
        dashboard: {
            title: "Нүүр",
            greeting: "Сайн байна уу?",
            warning: {
                limit: "Та үнэгүй эрхийн хязгаарт (1,000 харилцагч) хүрсэн байна.",
                renew: "Эрхээ сунгах"
            },
            stats: {
                connected: "холбогдсон суваг",
                contacts: "харилцагч",
                insights: "Дэлгэрэнгүй харах"
            },
            start: {
                title: "Эндээс эхлэх",
                explore: "Бүх загварыг үзэх"
            },
            cards: {
                autodm: {
                    title: "Сэтгэгдэлд автоматаар хариулах",
                    desc: "Пост эсвэл Рвилл дээр сэтгэгдэл бичихэд линк илгээх"
                },
                stories: {
                    title: "Story-оос сэжим үүсгэх",
                    desc: "Story дээр хямдрал зарлаж сэжим цуглуулах"
                },
                followers: {
                    title: "Сэтгэгдлээс дагагч нэмэх",
                    desc: "Дагагч болохыг урамшуулах"
                },
                quickAuto: "Хурдан автоматжуулалт",
                popular: "Эрэлттэй"
            },
            growth: "Өсөлтийн зорилтдоо хүрэх"
        },
        contacts: {
            title: "Харилцагчид",
            export: "Экспортлох",
            add: "Хэрэглэгч нэмэх",
            searchPlaceholder: "Нэр, имэйл эсвэл утсаар хайх...",
            table: {
                user: "Хэрэглэгч",
                status: "Төлөв",
                channel: "Суваг",
                tags: "Таг",
                lastInteraction: "Сүүлчийн харилцаа",
                actions: "Үйлдэл"
            },
            status: {
                subscribed: "Бүртгүүлсэн",
                unsubscribed: "Бүртгэл цуцалсан"
            },
            totalShowing: "Нийт {count} хэрэглэгч харагдаж байна",
            sheet: {
                title: "Хэрэглэгчийн мэдээлэл засах",
                desc: "Хэрэглэгчийн мэдээллийг шинэчилж хадгална уу.",
                cancel: "Цуцлах",
                save: "Хадгалах"
            },
            form: {
                name: "Нэр",
                phone: "Утасны дугаар",
                permission: {
                    title: "Зөвшөөрөл шаардлагатай",
                    instruction: "Instagram App > Settings > Messages > Allow Access руу орж зөвшөөрөл өгнө үү."
                },
                inputPlaceholder: "Мессеж бичих...",
                simulate: "Туршилтын мессеж",
                emptyState: {
                    title: "Таны Мессежүүд",
                    desc: "Найз нөхөд эсвэл групп руу хувийн зураг болон мессеж илгээж холболтоо баталгаажуулаарай.",
                    button: "Мессеж Илгээх"
                },
                details: {
                    tags: "Тагууд",
                    addTag: "+ Таг нэмэх",
                    fields: "Талбарууд",
                    phone: "Утасны дугаар",
                    email: "Имэйл хаяг",
                    noValue: "Утга байхгүй",
                    automation: "Автоматжуулалт",
                    notes: "Тэмдэглэл",
                    notesPlaceholder: "Хэрэглэгчийн талаар тэмдэглэл бичих...",
                    others: "Бусад",
                    report: "Репорт",
                    block: "Блок",
                    delete: "Чат устгах",
                    chatID: "Чат ID",
                    welcomeFlow: "Welcome Flow",
                    triggered: "Triggered"
                },
                sampleTags: {
                    newCustomer: "New Customer",
                    vip: "VIP",
                    interested: "Interested"
                }
            },
            loading: "Ачаалж байна...",
            notFound: "Хэрэглэгч олдсонгүй"
        },
        settings: {
            title: "Тохиргоо",
            tabs: {
                general: "Ерөнхий",
                channels: "Сувгууд",
                notifications: "Мэдэгдэл",
                billing: "Төлбөр тооцоо"
            },
            status: {
                connected: "Холбогдсон",
                notConnected: "Холбогдоогүй",
                disconnect: "Салгах",
                connect: "Холбох",
                connecting: "Холбож байна..."
            },
            cards: {
                instagram: {
                    title: "Instagram",
                    desc: "Мэргэжлийн хаягаа холбоно уу",
                    info: "Instagram-г холбосноор DM хариултыг автоматжуулах боломжтой болно.",
                    btn: "Instagram холбох",
                    connectedAccount: "Холбогдсон хаяг",
                    username: "хэрэглэгчийн нэр"
                },
                facebook: {
                    title: "Facebook Messenger",
                    desc: "Facebook хуудсаа холбоно уу",
                    info: "Messenger харилцааг автоматжуулах.",
                    btn: "Facebook холбох",
                    connectedPage: "Холбогдсон хуудас",
                    pageId: "Хуудасны ID"
                }
            },
            manual: {
                title: "Гар аргаар Page ID холбох:",
                placeholder: "Хуудасны ID",
                btn: "ID Холбох"
            },
            permissions: {
                status: "Эрхийн төлөв:",
                clear: "Арилгах",
                info1: "Facebook-ээс юу зөвшөөрснийг харахын тулд 'Эрх шалгах' дээр дарж үзнэ үү.",
                info2: "Хэрэв та өөр хаягаар нэвтрэх бол эхлээд Гарах товчийг дарна уу.",
                forceLogout: "Албадан гарах"
            },
            demoPopup: {
                title: "MonChat-ыг Facebook-тэй холбох",
                accessRequest: "MonChat нь таны дараах мэдээлэлд хандах хүсэлт гаргаж байна:",
                perm1: "Таны удирддаг хуудаснуудын жагсаалтыг харах",
                perm2: "Хуудасны мессежийг удирдах, хариулах",
                perm3: "Instagram DM удирдах",
                continue: "Үргэлжлүүлэх (Continue)",
                cancel: "Болих",
                selectPageTitle: "Хуудас сонгох",
                selectPageDesc: "Та аль хуудсуудаа MonChat-тай холбохыг хүсэж байна вэ?",
                next: "Зөвшөөрөх (Next)"
            },
            demoMode: {
                title: "Demo Mode (Бичлэг хийхэд зориулсан)",
                desc: "Facebook Review-д зориулж бэлэн flows болон мэдээлэл харуулах",
                active: "Идэвхтэй",
                activate: "Идэвхжүүлэх",
                info: "Энэ горимыг идэвхжүүлснээр \"Automation\" хэсэгт бэлэн жишээ flows гарч ирнэ. Та үүнийг ашиглан Facebook-т зориулсан бичлэгээ хялбархан хийх боломжтой."
            }
        },
        liveChat: {
            demo: {
                user1: "Бат-Эрдэнэ (Demo)",
                user2: "Сүрэн (Demo)",
                msg1: "Сайн байна уу? Үнийн мэдээлэл авч болох уу?",
                msg2: "Захиалга хийх гэсэн юм."
            },
            tabs: {
                primary: "Үндсэн",
                general: "Ерөнхий",
                requests: "Хүсэлтүүд"
            },
            searchPlaceholder: "Харилцан яриа хайх...",
            noResults: "Илэрц олдсонгүй.",
            noMessages: "Мессеж алга.",
            refresh: "Дахин унших",
            loadMore: "Цааш үзэх",
            activeNow: "Идэвхтэй байна",
            account: "Хаяг",
            viewProfile: "Профайл Үзэх",
            today: "Өнөөдөр",
            permission: {
                title: "Зөвшөөрөл шаардлагатай",
                instruction: "Instagram App > Settings > Messages > Allow Access руу орж зөвшөөрөл өгнө үү."
            },
            inputPlaceholder: "Мессеж бичих...",
            simulate: "Туршилтын мессеж",
            emptyState: {
                title: "Таны Мессежүүд",
                desc: "Найз нөхөд эсвэл групп руу хувийн зураг болон мессеж илгээж холболтоо баталгаажуулаарай.",
                button: "Мессеж Илгээх"
            },
            details: {
                tags: "Тагууд",
                addTag: "+ Таг нэмэх",
                fields: "Талбарууд",
                phone: "Утасны дугаар",
                email: "Имэйл хаяг",
                noValue: "Утга байхгүй",
                automation: "Автоматжуулалт",
                notes: "Тэмдэглэл",
                notesPlaceholder: "Хэрэглэгчийн талаар тэмдэглэл бичих...",
                others: "Бусад",
                report: "Репорт",
                block: "Блок",
                delete: "Чат устгах",
                chatID: "Чат ID"
            }
        },
        automation: {
            dashboard: {
                title: "Автоматжуулалт",
                newFlow: "Шинэ Урсгал",
                searchPlaceholder: "Урсгал хайх...",
                mockFolders: {
                    greeting: "Мэндчилгээ",
                    mainReply: "Үндсэн Хариулт",
                    flowCount: "1 урсгал"
                },
                allFlows: "Бүх Урсгалууд",
                emptyState: "Одоогоор урсгал байхгүй байна. \"Шинэ Урсгал\" товчийг дарж үүсгэнэ үү.",
                status: {
                    active: "Ажиллаж байна",
                    steps: "алхам",
                    edited: "Зассан"
                },
                deleteConfirm: "Та энэ урсгалыг устгахдаа итгэлтэй байна уу?"
            },
            builder: {
                untitled: "Гарчиггүй Урсгал",
                saved: "Хадгалагдсан",
                undo: "Буцаах (Ctrl+Z)",
                redo: "Сэргээх (Ctrl+Y)",
                layout: "Цэгцлэх",
                preview: "Урьдчилан үзэх",
                publish: {
                    idle: "Нийтлэх",
                    loading: "Нийтэлж байна...",
                    success: "Нийтлэгдлээ"
                },
                tooltips: {
                    message: "Мессеж",
                    image: "Зураг",
                    delay: "Хүлээлт",
                    condition: "Нөхцөл",
                    action: "Үйлдэл",
                    userInput: "Мэдээлэл авах"
                },
                sidebar: {
                    title: "Алхам засах",
                    close: "Хаах"
                },
                properties: {
                    stepName: "Алхамын нэр",
                    keywordsLabel: "Түлхүүр үгс (Таслалаар тусгаарлах)",
                    keywordsPlaceholder: "Ж.нь: үнэ, хэд вэ, хаяг",
                    keywordsDesc: "Эдгээр үгс нь энэ урсгалыг эхлүүлнэ.",
                    messageLabel: "Мессеж",
                    messagePlaceholder: "Мессежээ энд бичнэ үү...",
                    buttonDefault: "Товчлуур",
                    addButton: "+ Товчлуур нэмэх",
                    delayLabel: "Хүлээх хугацаа (Секунд)",
                    imageLabel: "Зураг оруулах",
                    selectImage: "Зураг сонгох",
                    uploadError: "Зураг хуулахад алдаа гарлаа.",
                    networkError: "Сүлжээний алдаа.",
                    variableLabel: "Хувьсагч",
                    conditionLabel: "Нөхцөл",
                    valueLabel: "Утга",
                    operator: {
                        equals: "Тэнцүү",
                        contains: "Агуулсан"
                    },
                    actionLabel: "Үйлдэл",
                    actionTypes: {
                        addTag: "Таг нэмэх (Add Tag)",
                        removeTag: "Таг хасах (Remove Tag)",
                        setField: "Утга оноох (Set Field)"
                    },
                    fieldName: "Талбарын нэр",
                    valueTag: "Утга / Таг нэр",
                    questionLabel: "Асуулт",
                    questionPlaceholder: "Хэрэглэгчээс юу гэж асуух вэ?",
                    saveToLabel: "Хадгалах хувьсагч",
                    inputTypeLabel: "Хариултын төрөл",
                    inputTypes: {
                        text: "Текст (Text)",
                        email: "Имэйл (Email)",
                        phone: "Утас (Phone)",
                        number: "Тоо (Number)"
                    },
                    deleteStep: "Энэ алхамыг устгах"
                }
            },
            nodes: {
                trigger: {
                    title: "Эхлэх Цэг",
                    keywords: "Түлхүүр үг",
                    notSet: "Тохируулаагүй"
                },
                message: {
                    title: "Мессеж Илгээх",
                    placeholder: "Мессежээ оруулна уу..."
                },
                delay: {
                    title: "Ухаалаг Хүлээлт",
                    wait: "секунд хүлээх"
                },
                image: {
                    title: "Зураг Илгээх",
                    noImage: "Зураг сонгоогүй"
                },
                condition: {
                    title: "Нөхцөл Шалгах",
                    true: "True / Тэнцсэн",
                    false: "False / Бусад",
                    if: "ХЭРВЭЭ"
                },
                tooltips: {
                    connectButton: "Товчлуур холбох",
                    truePath: "Тэнцсэн үед",
                    falsePath: "Бусад үед"
                },
                action: {
                    title: "Үйлдэл хийх",
                    notSet: "Тохируулаагүй"
                },
                userInput: {
                    title: "Мэдээлэл авах",
                    saveTo: "ХАДГАЛАХ",
                    none: "БАЙХГҮЙ",
                    placeholder: "Асуултаа оруулна уу..."
                }
            },
            preview: {
                title: "Урьдчилан үзэх",
                restart: "Дахин эхлүүлэх",
                systemStart: "Туршилтын горим эхэллээ",
                typing: "Нийтэлж байна...",
                inputPlaceholder: "Мессеж бичих...",
                wait: "секунд хүлээж байна...",
                keywordMeta: "Түлхүүр үг таарлаа",
                inputWait: "Хариултаа бичнэ үү..."
            }
        }
    },
    en: {
        nav: {
            home: "Home",
            contacts: "Contacts",
            automation: "Automation",
            ai: "MonChat AI",
            liveChat: "Live Chat",
            settings: "Settings"
        },
        sidebar: {
            freePlan: "Free",
            search: "Search...",
            addAccount: "Add New Account",
            myProfile: "My Profile",
            help: "Help",
            freeLimit: "Free Contact Limit",
            upgrade: "Upgrade Plan"
        },
        dashboard: {
            title: "Home",
            greeting: "Hello!",
            warning: {
                limit: "You've reached your limit of 1,000 contacts on your Free account.",
                renew: "Renew Subscription"
            },
            stats: {
                connected: "connected channels",
                contacts: "contacts",
                insights: "See Insights"
            },
            start: {
                title: "Start Here",
                explore: "Explore all Templates"
            },
            cards: {
                autodm: {
                    title: "Auto-DM links from comments",
                    desc: "Send a link when people comment on a post or reel"
                },
                stories: {
                    title: "Generate leads with stories",
                    desc: "Use limited-time offers in your Stories to convert leads"
                },
                followers: {
                    title: "Grow followers from comments",
                    desc: "Incentivize a follow to grow your account"
                },
                quickAuto: "Quick Automation",
                popular: "Popular"
            },
            growth: "Hit Your Growth Goals"
        },
        contacts: {
            title: "Contacts",
            export: "Export",
            add: "Add Contact",
            searchPlaceholder: "Search by name, email or phone...",
            table: {
                user: "User",
                status: "Status",
                channel: "Channel",
                tags: "Tags",
                lastInteraction: "Last Interaction",
                actions: "Actions"
            },
            status: {
                subscribed: "Subscribed",
                unsubscribed: "Unsubscribed"
            },
            totalShowing: "Total {count} users showing",
            sheet: {
                title: "Edit Contact",
                desc: "Update contact details.",
                cancel: "Cancel",
                save: "Save"
            },
            form: {
                name: "Name",
                phone: "Phone Number",
                tags: "Tags",
                newTagPlaceholder: "New tag..."
            },
            loading: "Loading...",
            notFound: "No users found"
        },
        settings: {
            title: "Settings",
            tabs: {
                general: "General",
                channels: "Channels",
                notifications: "Notifications",
                billing: "Billing"
            },
            status: {
                connected: "Connected",
                notConnected: "Not Connected",
                disconnect: "Disconnect",
                connect: "Connect",
                connecting: "Connecting..."
            },
            cards: {
                instagram: {
                    title: "Instagram",
                    desc: "Connect your professional account",
                    info: "Connecting Instagram allows you to automate DM replies.",
                    btn: "Connect Instagram",
                    connectedAccount: "Connected Account",
                    username: "username"
                },
                facebook: {
                    title: "Facebook Messenger",
                    desc: "Connect your Facebook Page",
                    info: "Automate Messenger interactions.",
                    btn: "Connect Facebook",
                    connectedPage: "Connected Page",
                    pageId: "Page ID"
                }
            },
            manual: {
                title: "Connect Page ID Manually:",
                placeholder: "Page ID",
                btn: "Connect ID"
            },
            permissions: {
                status: "Permission Status:",
                clear: "Clear",
                info1: "Click 'Check Permissions' to see what you granted from Facebook.",
                info2: "If you want to login with another account, click Log Out first.",
                forceLogout: "Force Log Out"
            },
            demoPopup: {
                title: "Connect MonChat to Facebook",
                accessRequest: "MonChat is requesting access to your following information:",
                perm1: "View list of pages you manage",
                perm2: "Manage and reply to page messages",
                perm3: "Manage Instagram DM",
                continue: "Continue",
                cancel: "Cancel",
                selectPageTitle: "Select Page",
                selectPageDesc: "Which pages do you want to connect to MonChat?",
                next: "Next"
            },
            demoMode: {
                title: "Demo Mode (For Recording)",
                desc: "Show mock flows and data for Facebook Review",
                active: "Active",
                activate: "Activate",
                info: "Enabling this mode will show sample flows in the \"Automation\" section. You can use this to easily record your video for Facebook."
            }
        },
        liveChat: {
            demo: {
                user1: "Bat-Erdene (Demo)",
                user2: "Suren (Demo)",
                msg1: "Hello? Can I get price info?",
                msg2: "I want to place an order."
            },
            tabs: {
                primary: "Primary",
                general: "General",
                requests: "Requests"
            },
            searchPlaceholder: "Search conversations...",
            noResults: "No results found.",
            noMessages: "No messages.",
            refresh: "Refresh",
            loadMore: "Load More",
            activeNow: "Active now",
            account: "Account",
            viewProfile: "View Profile",
            today: "Today",
            permission: {
                title: "Permission Needed",
                instruction: "Open Instagram App > Settings > Messages > Allow Access."
            },
            inputPlaceholder: "Type a message...",
            simulate: "Simulate User Msg",
            emptyState: {
                title: "Your Messages",
                desc: "Send private photos and messages to friends or groups to confirm your connection.",
                button: "Send Message"
            },
            details: {
                tags: "Tags",
                addTag: "+ Add Tag",
                fields: "Fields",
                phone: "Phone Number",
                email: "Email Address",
                noValue: "No value",
                automation: "Automation",
                notes: "Notes",
                notesPlaceholder: "Write notes about the user...",
                others: "Others",
                report: "Report",
                block: "Block",
                delete: "Delete Chat",
                chatID: "Chat ID",
                welcomeFlow: "Welcome Flow",
                triggered: "Triggered"
            },
            sampleTags: {
                newCustomer: "New Customer",
                vip: "VIP",
                interested: "Interested"
            }
        },
        automation: {
            dashboard: {
                title: "Automation",
                newFlow: "New Flow",
                searchPlaceholder: "Search flows...",
                mockFolders: {
                    greeting: "Greeting",
                    mainReply: "Main Reply",
                    flowCount: "1 flow"
                },
                allFlows: "All Flows",
                emptyState: "No flows yet. Click \"New Flow\" to create one.",
                status: {
                    active: "Active",
                    steps: "steps",
                    edited: "Edited"
                },
                deleteConfirm: "Are you sure you want to delete this flow?"
            },
            builder: {
                untitled: "Untitled Flow",
                saved: "Saved",
                undo: "Undo (Ctrl+Z)",
                redo: "Redo (Ctrl+Y)",
                layout: "Auto Layout",
                preview: "Preview",
                publish: {
                    idle: "Publish",
                    loading: "Publishing...",
                    success: "Published"
                },
                tooltips: {
                    message: "Message",
                    image: "Image",
                    delay: "Delay",
                    condition: "Condition",
                    action: "Action",
                    userInput: "User Input"
                },
                sidebar: {
                    title: "Edit Node",
                    close: "Close"
                },
                properties: {
                    stepName: "Step Name",
                    keywordsLabel: "Keywords (Comma separated)",
                    keywordsPlaceholder: "e.g. price, location, buy",
                    keywordsDesc: "These words will trigger this flow.",
                    messageLabel: "Message",
                    messagePlaceholder: "Write your message here...",
                    buttonDefault: "Button",
                    addButton: "+ Add Button",
                    delayLabel: "Wait Time (Seconds)",
                    imageLabel: "Upload Image",
                    selectImage: "Select Image",
                    uploadError: "Error uploading image.",
                    networkError: "Network error.",
                    variableLabel: "Variable",
                    conditionLabel: "Condition",
                    valueLabel: "Value",
                    operator: {
                        equals: "Equals",
                        contains: "Contains"
                    },
                    actionLabel: "Action",
                    actionTypes: {
                        addTag: "Add Tag",
                        removeTag: "Remove Tag",
                        setField: "Set Field"
                    },
                    fieldName: "Field Name",
                    valueTag: "Value / Tag Name",
                    questionLabel: "Question",
                    questionPlaceholder: "What to ask the user?",
                    saveToLabel: "Save to Variable",
                    inputTypeLabel: "Input Type",
                    inputTypes: {
                        text: "Text",
                        email: "Email",
                        phone: "Phone Number",
                        number: "Number"
                    },
                    deleteStep: "Delete this step"
                }
            },
            nodes: {
                trigger: {
                    title: "Starting Step",
                    keywords: "Keyword",
                    notSet: "Not set"
                },
                message: {
                    title: "Send Message",
                    placeholder: "Enter message..."
                },
                delay: {
                    title: "Smart Delay",
                    wait: "seconds wait"
                },
                image: {
                    title: "Send Image",
                    noImage: "No image selected"
                },
                condition: {
                    title: "Check Condition",
                    true: "True / Match",
                    false: "False / Else",
                    if: "IF"
                },
                tooltips: {
                    connectButton: "Connect Button",
                    truePath: "True Path",
                    falsePath: "False Path"
                },
                action: {
                    title: "Perform Action",
                    notSet: "Not set"
                },
                userInput: {
                    title: "Get User Data",
                    saveTo: "SAVE TO",
                    none: "NONE",
                    placeholder: "Enter question..."
                }
            },
            preview: {
                title: "Preview",
                restart: "Restart",
                systemStart: "Test mode started",
                typing: "Typing...",
                inputPlaceholder: "Type a message...",
                wait: "waiting seconds...",
                keywordMeta: "Keyword matched",
                inputWait: "Enter your answer..."
            }
        }
    }
};

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType>({
    language: 'mn',
    setLanguage: () => { },
    t: (key) => key,
});

export const useLanguage = () => useContext(LanguageContext);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const [language, setLanguage] = useState<Language>('mn');

    useEffect(() => {
        const savedLang = localStorage.getItem('language') as Language;
        if (savedLang && (savedLang === 'mn' || savedLang === 'en')) {
            setLanguage(savedLang);
        }
    }, []);

    const handleSetLanguage = (lang: Language) => {
        setLanguage(lang);
        localStorage.setItem('language', lang);
    };

    const t = (key: string) => {
        const keys = key.split('.');
        let value: any = translations[language];

        for (const k of keys) {
            value = value?.[k];
            if (!value) return key;
        }

        return value;
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage: handleSetLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
}
