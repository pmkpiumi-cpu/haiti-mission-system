'use client';
import { useRouter } from 'next/navigation';
import MessHistory from '@/components/MessHistory';

export default function MessHistoryPage() {
    const router = useRouter();

    return (
        <MessHistory onBackToInventory={() => router.push('/mess')} />
    );
}
