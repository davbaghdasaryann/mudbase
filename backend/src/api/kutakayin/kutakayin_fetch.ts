import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';
import { buildRentayinRows } from '../rentayin/rentayin_row_builder';

registerApiSession('kutakayin/fetch', async (req, res, session) => {
    const id = requireQueryParam(req, 'id');
    const doc = await Db.getKutakayinsCollection().findOne({
        _id: new ObjectId(id),
        accountId: session.mongoAccountId,
        deleted: { $ne: true },
    });
    if (!doc) { respondJsonData(res, null); return; }

    // Lazily populate rows if the estimate is linked but rows were never stored
    if (doc.estimateId && (!doc.rows || doc.rows.length === 0)) {
        const rows = await buildRentayinRows(doc.estimateId.toString(), session.mongoAccountId);
        if (rows.length > 0) {
            await Db.getKutakayinsCollection().updateOne(
                { _id: doc._id },
                { $set: { rows, updatedAt: new Date() } }
            );
            doc.rows = rows;
        }
    }

    respondJsonData(res, doc);
});
