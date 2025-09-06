"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

interface AppContextType {
    chatHistory: chatProcess[];
    setchatHistory: React.Dispatch<React.SetStateAction<chatProcess[]>>;
    chatSelected: string | null;
    setChatSelected: React.Dispatch<React.SetStateAction<string | null>>;
    chatActive: string;
    setChatActive: React.Dispatch<React.SetStateAction<string>>;
}

interface chatProcess {
    id: string;
    title: string;
    timestamp: Date;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
    const [chatHistory, setchatHistory] = useState<chatProcess[]>([]);
    const [chatSelected, setChatSelected] = useState<string | null>(null);
    const [chatActive, setChatActive] = useState<string>("");

    return (
        <AppContext.Provider value={{
            chatHistory,
            setchatHistory,
            chatSelected,
            setChatSelected,
            chatActive,
            setChatActive
        }}>
            {children}
        </AppContext.Provider>
    );
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error("useAppContext must be used within a AppProvider");
    }
    return context;
};
