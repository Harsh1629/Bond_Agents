import React from 'react'
import HistoryBar from './components/HistoryBar'
import NewChat from './components/NewChat'

export default function Home() {
  return (
    <main className="flex min-h-screen bg-gray-50">
      <HistoryBar />
      <div className="flex-1">
        <div className="w-full h-full">
          <NewChat/>
        </div>
      </div>
    </main>
  )
}