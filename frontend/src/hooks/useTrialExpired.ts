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

// Returns true when the user is on an expired trial package
export function useTrialExpired(): boolean {
    const { status } = useSession();
    const [trial, setTrial] = useState<TrialStatus | null>(null);

    useEffect(() => {
        if (status !== 'authenticated') return;
        Api.requestSession<TrialStatus>({ command: 'account/trial_status' })
            .then(res => setTrial(res))
            .catch(() => {});
    }, [status]);

    if (trial === null) return false; // still loading
    return trial.isTrial === true && trial.isTrialActive === false;
}
