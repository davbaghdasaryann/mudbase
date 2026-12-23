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

    // Lazily populate rows if estimates are linked but rows were never stored
    if (!doc.rows || doc.rows.length === 0) {
        const ids: string[] = (doc as any).estimateIds?.map((e: any) => e.toString())
            ?? (doc.estimateId ? [doc.estimateId.toString()] : []);
        if (ids.length > 0) {
            const allRows: Db.RentayinRow[] = [];
            for (const eid of ids) {
                const rows = await buildRentayinRows(eid, session.mongoAccountId);
                allRows.push(...rows);
            }
            if (allRows.length > 0) {
                await Db.getKutakayinsCollection().updateOne(
                    { _id: doc._id },
                    { $set: { rows: allRows, updatedAt: new Date() } }
                );
                doc.rows = allRows;
            }
        }
    }

    respondJsonData(res, doc);
});
