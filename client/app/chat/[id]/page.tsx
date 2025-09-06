/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import HistoryBar from "../../components/HistoryBar";
import axios, { isAxiosError } from "@/app/api/axios";
import { useParams } from "next/navigation";
import { useRouter } from "next/navigation";
import { useAppContext } from "@/app/context/AppContext";
import { AxiosError } from "axios";

interface textType {
    flag: boolean
    message: string
    type: string
}

interface MessageType {
    text: textType;
    sender: "user" | "bot";
}

export default function ChatPage() {
    const params = useParams();
    const [messages, setMessages] = useState<MessageType[]>([]);
    const [input, setInput] = useState("");
    const [id, setId] = useState("");
    const [loading, setLoading] = useState(false);
    const { setChatActive } = useAppContext();
    const router = useRouter();
    const chatRef = useRef<HTMLDivElement>(null);
    const [chatLoading, setChatLoading] = useState(false);

    const sendMessage = async () => {
        if (!input.trim()) return;
        const newMessage: string = input.trim();
        setInput("");
        setChatLoading(true);
        try {
            setMessages((prev) => [...prev, { text: { flag: false, message: newMessage, type: "" }, sender: "user" }]);
            const response = await axios.post("/chat", { slug: id, userMessage: newMessage });
            if (response.data.actualCode === 201 || response.data.actualCode === 200) {
                simulateTyping(response.data.response.message);
            }
        } catch (error) {
            if (isAxiosError(error)) {
                console.log((error as AxiosError).response?.data);
            } else {
                console.log(error);
            }
        }
        setChatLoading(false);
    };

    useEffect(() => {
        setId(params.id as string);
    }, [params]);

    useEffect(()=>{
        if(chatRef.current){
            scrollToBottom(chatRef.current);
        }
    },[chatRef.current])

    async function fetchChatData() {
        try {
            setLoading(true);
            const response = await axios.get(`/chat/${id}`);
            const chatHistory = response.data.chatHistory;
            if (chatHistory.length > 0) {
                const formattedChatHistory = chatHistory.map((message: MessageType) => ({
                    text: message.text,
                    sender: message.sender,
                }));
                setMessages(formattedChatHistory);
                if (formattedChatHistory.length === 1) {
                    const aires = localStorage.getItem("aires");
                    if (aires) {
                        simulateTyping(aires);
                    }
                } else {
                    setMessages(formattedChatHistory);
                }
            } else {
                router.push("/");
            }
        } catch (error) {
            router.push("/");
            console.error("Error fetching chat data:", error);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (id) {
            fetchChatData();
            setChatActive(id);
        }
    }, [id]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if(chatLoading){
            return;
        }
        if (e.key === "Enter") {
            sendMessage();
        }
    };

    const simulateTyping = (text: string) => {
        const words = text.split(" ");
        let index = 0;
        const botMessage: MessageType = { text: {flag: false, message: "", type: "" }, sender: "bot" };

        setMessages((prev) => [...prev, botMessage]);

        const interval = setInterval(() => {
            if (index < words.length) {
                setMessages((prev) => {
                    const newMessages = [...prev];
                    newMessages[newMessages.length - 1] = {
                        ...botMessage,
                        text: { ...botMessage.text, message: words.slice(0, index + 1).join(" ") },
                    };
                    return newMessages;
                });
                index++;
            } else {
                clearInterval(interval);
            }
        }, 15);
    };

    const scrollToBottom = (element: HTMLElement) => {
        if (element) {
            element.scrollTop = element.scrollHeight;
        }
    };

    useEffect(() => {
        if (chatRef.current) {
            chatRef.current.scrollTop = chatRef.current.scrollHeight;
        }
    }, [messages]);

    return (
        <main className="flex h-screen bg-[#191B1C] overflow-y-hidden">
            <HistoryBar activeChatId={id} />
            <div className="w-full min-h-full">
                <div className="w-full h-full">
                    <div className="w-full h-full flex flex-col items-center bg-[#191B1C] px-4 pt-10 lg:pl-80">
                        {/* Chat Messages Box */}
                        <div className="w-full h-[85%] flex justify-center items-center">
                            <div
                                ref={chatRef}
                                className="w-full h-full max-w-2xl flex-1 overflow-y-auto hiddenScroll rounded-lg p-4 space-y-2 flex flex-col"
                            >
                                {loading ? (
                                    <div className="text-gray-200 text-center mt-10 text-xl">
                                        <div className="flex justify-center items-center"></div>
                                    </div>
                                ) : (
                                    messages.map((msg, index) => (
                                        <div
                                            key={index}
                                            className={`p-3 rounded-full max-w-[75%] whitespace-pre-wrap break-words ${msg.sender === "user"
                                                ? "bg-[#242728] text-white self-end px-6"
                                                : "text-gray-200 self-start rounded-bl-none"
                                                }`}
                                        >
                                            <ReactMarkdown>
                                                {msg.text.message}
                                            </ReactMarkdown>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        {/* Input Box */}
                        <div className="w-full flex justify-center items-center">
                            <div className="w-full h-full max-w-2xl my-4 flex items-center gap-2">
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Type a message..."
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    className="flex-1 border bg-[#242729] rounded-lg p-2 text-gray-200 outline-none border-gray-700"
                                />
                                <button
                                    disabled={chatLoading}
                                    onClick={sendMessage}
                                    className={`${!chatLoading?"bg-blue-500 hover:bg-blue-600 cursor-pointer":"bg-blue-900 cursor-not-allowed"} text-white p-2 rounded-lg duration-200`}
                                >
                                    Send
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
