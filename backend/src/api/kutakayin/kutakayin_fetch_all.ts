import { registerApiSession } from '@src/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@tsback/req/req_response';

registerApiSession('kutakayin/fetch_all', async (req, res, session) => {
    const records = await Db.getKutakayinsCollection()
        .find({ accountId: session.mongoAccountId, deleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .project({ rows: 0 })
        .toArray();
    respondJsonData(res, records);
});
