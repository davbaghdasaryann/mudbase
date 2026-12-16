'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import * as Api from 'api';
import { useMyPackage } from './useMyPackage';

interface TrialStatus {
    isTrial: boolean;
    isTrialActive?: boolean;
    trialEndDate?: string;
    daysLeft?: number;
}

// Returns true when the user is on a trial package that has expired
export function useTrialExpired(): boolean {
    const { status } = useSession();
    const myPkg = useMyPackage();
    const [trial, setTrial] = useState<TrialStatus | null>(null);

    const isTrial = !!(myPkg as any)?.isTrial;

    useEffect(() => {
        if (status !== 'authenticated' || !isTrial) return;
        Api.requestSession<TrialStatus>({ command: 'account/trial_status' })
            .then(res => setTrial(res))
            .catch(() => {});
    }, [status, isTrial]);

    if (!isTrial) return false;
    if (trial === null) return false; // still loading
    return trial.isTrial === true && trial.isTrialActive === false;
}
