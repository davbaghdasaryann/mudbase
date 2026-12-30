import * as Db from '../../db';
import { registerApiSession } from '../../server/register';
import { respondJsonData } from '../../tsback/req/req_response';

registerApiSession('personnel-bank/fetch_individuals', async (req, res, session) => {
    const accounts = Db.getAccountsCollection();
    const users = Db.getUsersCollection();

    const individualAccounts = await accounts
        .find({ accountType: 'individual', isDeleted: { $ne: true } })
        .toArray();

    const accountIds = individualAccounts.map(a => a._id);

    const userList = await users
        .find({ accountId: { $in: accountIds } })
        .project({ email: 1, firstName: 1, lastName: 1, phoneNumber: 1, createdAt: 1, accountId: 1 })
        .toArray();

    const accountMap = new Map(individualAccounts.map(a => [a._id!.toString(), a]));

    const result = userList.map(u => {
        const account = accountMap.get(u.accountId?.toString() ?? '');
        return {
            _id: u._id,
            email: u.email,
            firstName: u.firstName,
            lastName: u.lastName,
            phoneNumber: (u.phoneNumber || account?.phoneNumber) ?? '',
            createdAt: account?.createdAt ?? null,
        };
    });

    respondJsonData(res, result);
});
