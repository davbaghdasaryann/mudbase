import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { ObjectId } from 'mongodb';

const TRIAL_PACKAGE_ID = new ObjectId('6abcfb2bb80ec73a5ec59f35');

registerApiSession('account/trial_status', async (req, res, session) => {
    const accounts = Db.getAccountsCollection();
    const account = await accounts.findOne({ _id: session.mongoAccountId });

    const now = new Date();

    // Active paid subscription overrides everything.
    if (account?.packageEndDate) {
        const packageEndDate = new Date(account.packageEndDate);
        if (packageEndDate >= now) {
            return respondJsonData(res, { isTrial: false });
        }
        // Subscription expired — block.
        return respondJsonData(res, { isTrial: true, isTrialActive: false, trialEndDate: packageEndDate, daysLeft: 0 });
    }

    // No subscription — check trial.
    if (!account?.trialEndDate) {
        return respondJsonData(res, { isTrial: false });
    }

    const trialEndDate = new Date(account.trialEndDate);
    const isTrialActive = trialEndDate > now;
    const msLeft = trialEndDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

    // Trial expired but already on a paid package (no packageEndDate means indefinite access).
    if (!isTrialActive && account.packageId?.toString() !== TRIAL_PACKAGE_ID.toString()) {
        return respondJsonData(res, { isTrial: false });
    }

    return respondJsonData(res, {
        isTrial: true,
        isTrialActive,
        trialEndDate,
        daysLeft: isTrialActive ? daysLeft : 0,
    });
});
