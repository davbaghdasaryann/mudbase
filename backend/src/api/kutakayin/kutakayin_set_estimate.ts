import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';
import { buildRentayinRows } from '../rentayin/rentayin_row_builder';

registerApiSession('kutakayin/set_estimate', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const estimateId = requireQueryParam(req, 'estimateId');
    const estimateName = requireQueryParam(req, 'estimateName');

    const rows = await buildRentayinRows(estimateId, session.mongoAccountId);

    await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId },
        { $set: { estimateId: new ObjectId(estimateId), estimateName, rows, updatedAt: new Date() } }
    );

    respondJsonData(res, { estimateName, rows });
});
