import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';

registerApiSession('kutakayin/create', async (req, res, session) => {
    const { name } = req.body as { name: string };
    if (!name?.trim()) { res.status(400).json({ error: 'Name is required' }); return; }

    const doc: Db.EntityKutakayin = {
        accountId: session.mongoAccountId,
        name: name.trim(),
        createdAt: new Date(),
        updatedAt: new Date(),
    };

    const result = await Db.getKutakayinsCollection().insertOne(doc);
    respondJsonData(res, { _id: result.insertedId, ...doc });
});
