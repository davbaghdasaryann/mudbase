import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';
import { buildRentayinRows } from '../rentayin/rentayin_row_builder';

registerApiSession('kutakayin/set_estimate', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const estimateIds: string[] = req.body?.estimateIds ?? [];
    const estimateNames: string[] = req.body?.estimateNames ?? [];

    // Build rows for each estimate and concatenate
    const allRows: Db.RentayinRow[] = [];
    for (const estimateId of estimateIds) {
        const rows = await buildRentayinRows(estimateId, session.mongoAccountId);
        allRows.push(...rows);
    }

    await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId },
        {
            $set: {
                estimateIds: estimateIds.map(eid => new ObjectId(eid)),
                estimateNames,
                // keep single-value fields as first entry for backward compat
                estimateId: estimateIds[0] ? new ObjectId(estimateIds[0]) : undefined,
                estimateName: estimateNames[0] ?? '',
                rows: allRows,
                updatedAt: new Date(),
            }
        }
    );

    respondJsonData(res, { estimateNames, rows: allRows });
});
