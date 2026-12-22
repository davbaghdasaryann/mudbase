import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';

registerApiSession('kutakayin/delete', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const result = await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId },
        { $set: { deleted: true, updatedAt: new Date() } }
    );
    respondJsonData(res, result);
});
