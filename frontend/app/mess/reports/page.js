'use client';
import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import RationsReportCenter from '@/components/RationsReportCenter';
import { Loader2 } from 'lucide-react';

function ReportsContent() {
    const searchParams = useSearchParams();
    const source = searchParams.get('source') === 'un' ? 'un' : 'sl';

    return <RationsReportCenter initialSource={source} />;
}

export default function MessReportsPage() {
    return (
        <Suspense fallback={
            <div className="flex justify-center items-center py-40">
                <Loader2 className="animate-spin text-amber-500" size={36} />
            </div>
        }>
            <ReportsContent />
        </Suspense>
    );
}
