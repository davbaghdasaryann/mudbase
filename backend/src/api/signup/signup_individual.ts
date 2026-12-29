import { verify } from '@tslib/verify';
import * as Db from '../../db';
import { registerApiSession } from '../../server/register';
import { respondJsonData } from '../../tsback/req/req_response';

registerApiSession('signup/individual', async (req, res, session) => {
    const body = req.body as { phoneNumber?: string };

    const users = Db.getUsersCollection();
    const user = await users.findOne({ _id: session.mongoUserId });
    verify(user, `User not found`);

    const accountsCollection = Db.getAccountsCollection();
    const existingAccount = await accountsCollection.findOne({ email: user.email });
    verify(!existingAccount, 'Account already exists with this email');

    const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || (user.email ?? '');

    const newAccount: Db.EntityAccount = {
        companyName: displayName,
        companyTin: '',
        email: user.email ?? '',
        phoneNumber: body.phoneNumber ?? '',
        name: user.firstName ?? '',
        surname: user.lastName ?? '',
        login: user.email ?? '',
        password: user.password ?? '',
        createdAt: new Date(),
        accountNumber: await Db.generateNewAccountId(),
        accountType: 'individual',
        isActive: true,
        trialEndDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000),
        adminUserId: session.mongoUserId,
    };

    const insertResult = await accountsCollection.insertOne(newAccount);
    newAccount._id = insertResult.insertedId;

    await users.updateOne(
        { _id: session.mongoUserId },
        { $set: { accountId: newAccount._id, role: 'A', isActive: true, permissions: 'EST_USE,EST_CRT,DASH_USE' } }
    );

    return respondJsonData(res, newAccount);
});
