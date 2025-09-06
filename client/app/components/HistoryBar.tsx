/* eslint-disable react-hooks/exhaustive-deps */
'use client';

import React, { useState } from 'react';
import { Bars3Icon, XMarkIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import Link from 'next/link';
import { useAppContext } from '../context/AppContext';
import axios from '../api/axios';
import { useRouter } from 'next/navigation';
import { ChatBubbleOvalLeftEllipsisIcon } from '@heroicons/react/24/solid';
interface HistoryBarProps {
    activeChatId?: string;
}

const HistoryBar: React.FC<HistoryBarProps> = ({ activeChatId }) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { chatHistory, setchatHistory, setChatActive } = useAppContext();
    const router = useRouter();

    async function fetchChats() {
        const response = await axios.get('/chats');
        const chats = response.data.chats;
        const formattedchats = chats.map((chat: { slug: string; title: string; timestamp: Date }) => {
            return {
                id: chat.slug,
                title: chat.title,
                timestamp: new Date(chat.timestamp)
            }
        })
        setchatHistory(formattedchats);
    }

    React.useEffect(() => {
        fetchChats();
    }, []);

    async function handleDeleteChat(chatId: string) {
        const response = await axios.delete(`/chat/${chatId}`);
        if(response.status === 200){
            setchatHistory(chatHistory.filter((chat) => chat.id !== chatId));
            if(chatId === activeChatId){
                setChatActive('');
                router.push('/');
            }
        }
        else{
            console.log(response.data);
        }
    }

    return (
        <div className='h-screen fixed left-0 top-0 w-80 z-[40]'>
            <button
                onClick={() => setIsMobileMenuOpen(true)}
                className="lg:hidden fixed top-4 left-4 z-20 p-2 rounded-lg text-gray-700 hover:text-gray-900 hover:bg-gray-100 transition-all duration-200 cursor-pointer"
            >
                <Bars3Icon className="w-6 h-6" />
            </button>

            {isMobileMenuOpen && (
                <div
                    className="lg:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
                    onClick={() => setIsMobileMenuOpen(false)}
                />
            )}

            <div
                className={`
                    fixed lg:static inset-y-0 left-0 z-40
                    w-screen lg:w-80 bg-[#111313] text-gray-100 
                    transform transition-transform duration-300 ease-in-out
                    lg:transform-none lg:translate-x-0 h-full
                    ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
                `}
            >
                <div className="h-16 flex items-center justify-between px-4 border-b border-gray-800">
                    <div className="text-sm font-medium">Chat History</div>
                    <div className="flex items-center gap-2">
                        <Link
                            href="/"
                            className="p-2 hover:bg-[#242729] rounded-lg transition-colors cursor-pointer flex items-center gap-2 text-sm"
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            <PlusIcon className="w-5 h-5" />
                            <span className="hidden lg:inline">New Chat</span>
                        </Link>
                        <button
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="lg:hidden p-2 hover:bg-gray-800 rounded-lg transition-colors cursor-pointer"
                        >
                            <XMarkIcon className="w-7 h-7" />
                        </button>
                    </div>
                </div>

                <div className="flex-1 overflow-y-auto mt-4 space-y-1">
                    {chatHistory?.map((chat) => (
                        <Link
                            key={chat.id}
                            href={`/chat/${chat.id}`}
                            className={`flex items-center gap-3 p-3 mx-2 rounded-lg cursor-pointer ${activeChatId === chat.id
                                ? 'bg-[#242729]'
                                : 'hover:bg-[#191B1C]'
                                }`}
                            onClick={() => setIsMobileMenuOpen(false)}
                        >
                            <ChatBubbleOvalLeftEllipsisIcon className="w-5 h-5 text-gray-400 flex-shrink-0" />
                            <div className="flex-1 min-w-0">
                                <p className="truncate text-sm">{chat.title}</p>
                                <p className="text-xs text-gray-400">
                                    {new Date(chat.timestamp).toLocaleDateString()}
                                </p>
                            </div>
                            <button onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleDeleteChat(chat.id)
                            }} className='cursor-pointer rounded-full p-[4px] hover:bg-red-600 duration-200 text-gray-400 hover:text-white'>
                                <TrashIcon className="w-5 h-5 flex-shrink-0" />
                            </button>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default HistoryBar; 