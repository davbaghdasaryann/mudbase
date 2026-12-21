'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import * as Api from 'api';

interface TrialStatus {
    isTrial: boolean;
    isTrialActive?: boolean;
    trialEndDate?: string;
    daysLeft?: number;
}

const CACHE_KEY = 'ts_cache';

function readCache(): TrialStatus | undefined {
    try { const r = sessionStorage.getItem(CACHE_KEY); return r ? JSON.parse(r) : undefined; } catch { return undefined; }
}
function writeCache(s: TrialStatus) {
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(s)); } catch {}
}

// Returns null while loading (first visit, no cache), false when active, true when expired.
// sessionStorage caches the result so hard-refresh resolves synchronously with no flash.
export function useTrialExpired(): boolean | null {
    const { status } = useSession();
    const [trial, setTrial] = useState<TrialStatus | undefined>(() => readCache());

    useEffect(() => {
        if (status !== 'authenticated') return;
        Api.requestSession<TrialStatus>({ command: 'account/trial_status' })
            .then(res => { writeCache(res); setTrial(res); })
            .catch(() => {});
    }, [status]);

    if (status !== 'authenticated') return false;
    if (trial === undefined) return null; // first visit, still loading
    return trial.isTrial === true && trial.isTrialActive === false;
}
