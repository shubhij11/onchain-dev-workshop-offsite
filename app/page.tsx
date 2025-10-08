'use client';

import { Address, Avatar, EthBalance, Identity, Name } from "@coinbase/onchainkit/identity";
import { ConnectWallet, Wallet, WalletDropdown, WalletDropdownDisconnect, WalletDropdownLink } from "@coinbase/onchainkit/wallet";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";

async function fetchSessions() {
  const response = await fetch("/sessions");
  if (!response.ok) {
    throw new Error("Failed to fetch sessions");
  }
  return response.json();
}

export default function App() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["sessions"],
    queryFn: fetchSessions,
  });

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsCreating(true);

    try {
      // Convert datetime-local to Unix timestamp
      const start = Math.floor(new Date(startTime).getTime() / 1000);
      const end = Math.floor(new Date(endTime).getTime() / 1000);

      if (end <= start) {
        setError('End time must be after start time');
        setIsCreating(false);
        return;
      }

      const response = await fetch('/sessions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ start, end }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Failed to create session');
      }

      // Success! Reset form and refresh sessions
      setStartTime('');
      setEndTime('');
      setShowCreateForm(false);
      refetch(); // Refresh the sessions list
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create session');
    } finally {
      setIsCreating(false);
    }
  };

  return isLoading ? (<></>) : (
    <div className="flex flex-col items-center justify-center min-h-screen font-sans dark:bg-background dark:text-white bg-white text-black">
        <div className='absolute top-4 right-4'>
          <Wallet>
              <ConnectWallet>
                  <Avatar className="h-6 w-6" />
                  <Name />
              </ConnectWallet>
              <WalletDropdown>
                  <Identity className="px-4 pt-3 pb-2" hasCopyAddressOnClick>
                      <Avatar />
                      <Name />
                      <Address />
                      <EthBalance />
                  </Identity>
                  <WalletDropdownLink
                      icon="wallet"
                      href="https://keys.coinbase.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      >
                      Wallet
                  </WalletDropdownLink>
                  <WalletDropdownDisconnect />
              </WalletDropdown>
          </Wallet>
      </div>
      <div className="flex flex-col items-center space-y-8">
        {/* Display total sessions count */}
        <div className="text-center">
          <h1 className="text-4xl font-bold mb-2">Attendance Sessions</h1>
          <p className="text-xl text-gray-600 dark:text-gray-400">
            Total Sessions: {data?.totalSessions ?? 0}
          </p>
          {/* Create Session Button */}
          <button
            onClick={() => setShowCreateForm(true)}
            className="mt-6 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg shadow-lg transition-colors duration-200"
          >
            + Create New Session
          </button>
        </div>

        {/* Create Session Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg p-8 max-w-md w-full shadow-2xl">
              <h2 className="text-2xl font-bold mb-6">Create New Session</h2>
              
              <form onSubmit={handleCreateSession} className="space-y-4">
                <div>
                  <label htmlFor="startTime" className="block text-sm font-medium mb-2">
                    Start Time
                  </label>
                  <input
                    type="datetime-local"
                    id="startTime"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-black dark:text-white"
                  />
                </div>

                <div>
                  <label htmlFor="endTime" className="block text-sm font-medium mb-2">
                    End Time
                  </label>
                  <input
                    type="datetime-local"
                    id="endTime"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    required
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-black dark:text-white"
                  />
                </div>

                {error && (
                  <div className="bg-red-100 dark:bg-red-900/30 border border-red-400 dark:border-red-600 text-red-700 dark:text-red-400 px-4 py-3 rounded">
                    {error}
                  </div>
                )}

                <div className="flex space-x-3 pt-4">
                  <button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white font-semibold rounded-lg transition-colors duration-200"
                  >
                    {isCreating ? 'Creating...' : 'Create Session'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setError('');
                      setStartTime('');
                      setEndTime('');
                    }}
                    className="flex-1 px-4 py-2 bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-700 text-black dark:text-white font-semibold rounded-lg transition-colors duration-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {!data?.sessions?.length ? (
          // If no sessions have been created, display message
          <div className="text-center">No sessions created. <br /> Call POST /sessions or transact directly onchain. </div>
        ) : (
          // If sessions have been created, display list of sessions
          <ul className="w-1/4 text-center flex flex-col space-y-4">
            {data?.sessions?.map((session: { sessionId: number; start: number; end: number; totalAttended: number }) => (
              <Link key={session.sessionId} href={`/session/${session.sessionId}`} className="hover:underline">Session #{session.sessionId}</Link>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}