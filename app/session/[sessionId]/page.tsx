'use client';

import {
  ConnectWallet,
  Wallet,
  WalletDropdown,
  WalletDropdownLink,
  WalletDropdownDisconnect,
} from '@coinbase/onchainkit/wallet';
import {
  Address,
  Avatar,
  Name,
  Identity,
  EthBalance,
} from '@coinbase/onchainkit/identity';
import { Transaction, TransactionButton, TransactionSponsor, TransactionStatus, TransactionStatusAction, TransactionStatusLabel } from "@coinbase/onchainkit/transaction"
import { encodeFunctionData, Hex } from 'viem';
import { AttendanceAbi, attendenceContract, parseSession } from '@/app/lib/Attendance';
import { useAccount, useChainId, useReadContract, useSwitchChain } from 'wagmi';
import { baseSepolia } from 'viem/chains';
import { useEffect } from 'react';

// Helper function to format Unix timestamp to readable date/time
function formatDateTime(timestamp: number): string {
  if (!timestamp || timestamp === 0) return 'Not set';
  const date = new Date(timestamp * 1000); // Convert from Unix timestamp
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

// Helper function to calculate attendance percentage
function calculateAttendancePercentage(attended: number, total: number): string {
  if (total === 0) return '0';
  return ((attended / total) * 100).toFixed(1);
}

export default function App({ params }: {params: {sessionId: string}}) {
    // state for connected wallet
    const account = useAccount()

    // state for querying totalSessions
    const {data: totalSessions, isLoading} = useReadContract({
        abi: AttendanceAbi, 
        address: attendenceContract, 
        functionName: "totalSessions"
    })

    // state for querying a session's data
    const {data: sessionRaw, isLoading: isSessionLoading} = useReadContract({
        abi: AttendanceAbi,
        address: attendenceContract,
        functionName: "sessions",
        args: [BigInt(params.sessionId)]
    })

    // state for querying if an account has attended a session
    const {data: hasAttended} = useReadContract({
        abi: AttendanceAbi, 
        address: attendenceContract, 
        functionName: "hasAttended", 
        args: [BigInt(params.sessionId), account.address as Hex]
    })

    // state for querying user's total attendance count
    const {data: totalAttendance} = useReadContract({
        abi: AttendanceAbi,
        address: attendenceContract,
        functionName: "totalAttendence",
        args: [account.address as Hex]
    })

    // state for wallet's currently connected chain
    const chainId = useChainId()

    // Enforce that users are connected to base sepolia
    const {switchChain} = useSwitchChain()
    useEffect(() => {
        if (chainId && chainId !== baseSepolia.id) {
            switchChain({ chainId: baseSepolia.id })
        }
    }, [chainId, switchChain])

    const session = parseSession(sessionRaw)
    console.log({session})

    return isLoading || isSessionLoading ? (
        // Loading state
        <div className='flex flex-col text-center justify-center min-h-screen'>
            <div className="animate-pulse">
                <div className="text-2xl mb-2">Loading session data...</div>
                <div className="text-gray-500">Please wait while we fetch the information from the blockchain</div>
            </div>
        </div>
    ) : parseInt(params.sessionId) >= (totalSessions ?? 0) ? (
        // If session id is greater than total sessions, session does not exist
        <div className='flex flex-col text-center justify-center min-h-screen'>Session does not exist.</div>
    ) : (
        // If session exists, display session data
        <div className="flex flex-col items-center justify-center min-h-screen font-sans dark:bg-background dark:text-white bg-white text-black">
            <div className='flex flex-col space-y-6 mb-12 w-full max-w-2xl px-4'>
                {/* Session Header */}
                <div className='text-center'>
                    <h1 className='text-4xl font-bold mb-2'>Session #{params.sessionId}</h1>
                </div>
                
                {/* Session Details Card */}
                <div className='bg-gray-100 dark:bg-gray-800 rounded-lg p-6 space-y-4'>
                    {/* Start and End Times */}
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                        <div>
                            <div className='text-sm text-gray-500 dark:text-gray-400 font-semibold'>Start Time</div>
                            <div className='text-lg'>{formatDateTime(session?.start ?? 0)}</div>
                        </div>
                        <div>
                            <div className='text-sm text-gray-500 dark:text-gray-400 font-semibold'>End Time</div>
                            <div className='text-lg'>{formatDateTime(session?.end ?? 0)}</div>
                        </div>
                    </div>
                    
                    {/* Divider */}
                    <div className='border-t border-gray-300 dark:border-gray-600'></div>
                    
                    {/* Attendance Stats */}
                    <div className='space-y-3'>
                        <div className='flex justify-between items-center'>
                            <span className='text-gray-600 dark:text-gray-400'>Total Attendees:</span>
                            <span className='text-2xl font-bold'>{session?.totalAttended ?? 0}</span>
                        </div>
                        
                        {/* Attendance Percentage (assuming max capacity or showing as info) */}
                        {session?.totalAttended !== undefined && session.totalAttended > 0 && (
                            <div className='bg-blue-50 dark:bg-blue-900/30 rounded-lg p-3'>
                                <div className='text-sm text-gray-600 dark:text-gray-400 mb-1'>Attendance Rate</div>
                                <div className='text-3xl font-bold text-blue-600 dark:text-blue-400'>
                                    {calculateAttendancePercentage(session.totalAttended, Math.max(session.totalAttended, 100))}%
                                </div>
                                <div className='text-xs text-gray-500 mt-1'>Based on estimated capacity</div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Show user's total attendance count if connected */}
                {account.address && totalAttendance !== undefined && (
                    <div className='text-center p-4 bg-green-50 dark:bg-green-900/30 rounded-lg'>
                        <div className='text-sm text-gray-600 dark:text-gray-400'>Your Total Attendance</div>
                        <div className='text-2xl font-bold text-green-600 dark:text-green-400'>
                            {totalAttendance.toString()} sessions
                        </div>
                    </div>
                )}
            </div>
            {/* If user is not connected, display connect wallet button */}
            {!account.address ? (
                <Wallet>
                    <ConnectWallet>
                    <Avatar className="h-6 w-6" />
                    <Name />
                    </ConnectWallet>
                </Wallet>
            ) : (
                <>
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
                    <div className='w-1/4'>
                    {/* If user has not attended session, display attend session button */}
                    {!hasAttended ? (
                        <Transaction calls={[{
                            to: attendenceContract, 
                            data: encodeFunctionData({
                                abi: AttendanceAbi, 
                                functionName: "attendSession", 
                                args: [BigInt(params.sessionId)]
                            })
                        }]}>
                            <TransactionButton text={"Attend"} />
                            <TransactionSponsor />
                            <TransactionStatus>
                                <TransactionStatusLabel />
                                <TransactionStatusAction />
                            </TransactionStatus>
                        </Transaction>  
                    ) : (
                        // If user has attended session, display message
                        <div className='text-center'>You have already attended this session.</div>
                    )}
                    </div>
                </>
            )}
        </div>
    );
}