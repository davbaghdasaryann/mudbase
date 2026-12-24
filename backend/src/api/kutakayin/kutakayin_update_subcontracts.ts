import { ObjectId } from 'mongodb';
import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';
import { requireQueryParam } from '@tsback/req/req_params';

registerApiSession('kutakayin/update_subcontracts', async (req, res, session) => {
    const id = new ObjectId(requireQueryParam(req, 'id'));
    const subcontracts = req.body?.subcontracts ?? [];

    await Db.getKutakayinsCollection().updateOne(
        { _id: id, accountId: session.mongoAccountId },
        { $set: { subcontracts, updatedAt: new Date() } }
    );

    respondJsonData(res, { ok: true });
});
