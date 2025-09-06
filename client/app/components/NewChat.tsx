"use client";
import React, { startTransition, useState } from 'react';
import axios, { isAxiosError } from '../api/axios';
import { AxiosError } from 'axios';
import { useRouter } from 'next/navigation';


const NewChat: React.FC = () => {
    const [input, setInput] = useState('');
    const router = useRouter();
    const [initUserMessage, setInitUserMessage] = useState("");

    const sendMessage = async () => {
        if (!input.trim()) return;
        const newMessage: string = input.trim();
        setInput('');
        setInitUserMessage(newMessage);
        try {
            const response = await axios.post('/chat', { slug: '', userMessage: newMessage });
            if (response.data.actualCode === 201 || response.data.actualCode === 200) {
                const slug = response.data.slug;
                localStorage.setItem('aires', response.data.response.message);
                startTransition(() => {
                    router.push(`/chat/${slug}`);
                });
            }
        } catch (error) {
            if (isAxiosError(error)) {
                console.log((error as AxiosError).response?.data);
            } else {
                console.log(error);
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') {
            sendMessage();
        }
    };

    return (
        <div className='min-h-screen w-full flex flex-col items-center bg-[#191B1C] p-4 lg:pl-80'>
            {!initUserMessage && <div className='w-full max-w-2xl flex-1 overflow-y-auto rounded-lg shadow-md p-4 space-y-2 flex flex-col'>
                <div className='text-gray-200 text-center mt-10 text-xl'>Start a new conversation...</div>
            </div>}
            {initUserMessage && <div
                className="w-full max-w-2xl flex-1 overflow-y-auto rounded-lg shadow-md p-4 pt-9 space-y-2 flex flex-col"
            >
                <div
                    className="p-3 rounded-full max-w-[75%] break-words bg-[#242728] text-white self-end px-6"
                >
                    {initUserMessage}
                </div>
            </div>}
            <div className='w-full max-w-2xl my-4 flex items-center gap-2 fixed bottom-0 pb-6'>
                <input
                    type='text'
                    placeholder='Type a message...'
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className='flex-1 border bg-[#242729] rounded-lg p-2 text-gray-200 outline-none border-gray-700'
                />
                <button onClick={sendMessage} className='bg-blue-500 text-white p-2 rounded-lg hover:bg-blue-600 duration-200 cursor-pointer'>
                    Send
                </button>
            </div>
        </div>
    );
};

export default NewChat;
