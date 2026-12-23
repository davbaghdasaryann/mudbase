import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';

registerApiSession('kutakayin/move_row', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const estimateRowId = requireQueryParam(req, 'estimateRowId');
    const sectionName: string = req.body?.sectionName ?? '';
    const subsectionName: string = req.body?.subsectionName ?? '';

    await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId, 'rows.estimateRowId': estimateRowId },
        {
            $set: {
                'rows.$.sectionName': sectionName,
                'rows.$.subsectionName': subsectionName,
                updatedAt: new Date(),
            }
        }
    );

    respondJsonData(res, { ok: true });
});
