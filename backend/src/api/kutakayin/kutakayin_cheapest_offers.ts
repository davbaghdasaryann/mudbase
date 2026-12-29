import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';

registerApiSession('kutakayin/cheapest_offers', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));

    const doc = await Db.getKutakayinsCollection().findOne(
        { _id: id, accountId: session.mongoAccountId, deleted: { $ne: true } },
        { projection: { rows: 1 } }
    );
    if (!doc?.rows?.length) { respondJsonData(res, []); return; }

    // Collect unique laborItemIds from rows
    const itemIdStrs = [...new Set(doc.rows.map(r => (r as any).laborItemId as string).filter(Boolean))];
    const itemIdObjs = itemIdStrs.map(s => new ObjectId(s));

    // Find cheapest active offer per itemId
    const offers = await Db.getLaborOffersCollection().aggregate([
        {
            $match: {
                itemId: { $in: itemIdObjs },
                isActive: { $ne: false },
                isArchived: { $ne: true },
                price: { $gt: 0 },
            }
        },
        { $sort: { price: 1 } },
        {
            $group: {
                _id: '$itemId',
                price: { $first: '$price' },
                accountId: { $first: '$accountId' },
            }
        }
    ]).toArray();

    if (!offers.length) { respondJsonData(res, []); return; }

    // Fetch company names for the winning accountIds
    const accountIds = [...new Set(offers.map(o => o.accountId.toString()))].map(s => new ObjectId(s));
    const accounts = await Db.getAccountsCollection()
        .find({ _id: { $in: accountIds } }, { projection: { _id: 1, companyName: 1 } })
        .toArray();
    const accountMap = new Map(accounts.map(a => [a._id.toString(), a.companyName as string]));

    const result = offers.map(o => ({
        laborItemId: o._id.toString(),
        price: o.price,
        companyId: o.accountId.toString(),
        companyName: accountMap.get(o.accountId.toString()) ?? '',
    }));

    respondJsonData(res, result);
});
