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

// Returns null while loading, false when active, true when expired
export function useTrialExpired(): boolean | null {
    const { status } = useSession();
    const [trial, setTrial] = useState<TrialStatus | null | undefined>(undefined);

    useEffect(() => {
        if (status !== 'authenticated') return;
        Api.requestSession<TrialStatus>({ command: 'account/trial_status' })
            .then(res => setTrial(res))
            .catch(() => setTrial(null));
    }, [status]);

    if (status !== 'authenticated') return false; // not logged in — no block
    if (trial === undefined) return null; // loading
    if (trial === null) return false; // fetch failed — don't block
    return trial.isTrial === true && trial.isTrialActive === false;
}
