import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';

registerApiSession('kutakayin/rename', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const name = requireQueryParam(req, 'name');
    await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId },
        { $set: { name, updatedAt: new Date() } }
    );
    respondJsonData(res, { ok: true });
});
