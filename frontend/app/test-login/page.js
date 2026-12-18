'use client';
import { useState, useEffect } from 'react';

export default function TestPage() {
    const [count, setCount] = useState(0);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    return (
        <div style={{ padding: 50, color: 'white', background: 'black', minHeight: '100vh' }}>
            <h1>TEST PAGE HYDRATION</h1>
            <p id="test-mounted">Mounted: {mounted ? 'YES' : 'NO'}</p>
            <p id="test-count">Count: {count}</p>
            <button 
                id="test-btn" 
                onClick={() => setCount(c => c + 1)}
                style={{ padding: '10px 20px', background: 'blue', color: 'white', cursor: 'pointer' }}
            >
                INCREMENT
            </button>
        </div>
    );
}
