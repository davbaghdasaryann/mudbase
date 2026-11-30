import { registerApiSession } from '@/server/register';
import * as Db from '@/db';
import { getReqParam } from '@/tsback/req/req_params';

function csvEscape(val: any): string {
    const s = val == null ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
        return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
}

function csvRow(cells: any[]): string {
    return cells.map(csvEscape).join(',');
}

registerApiSession('catalog/export_csv', async (req, res, _session) => {
    const type = getReqParam(req, 'type') ?? 'labor'; // 'labor' | 'material'
    const laborItems = Db.getLaborItemsCollection();
    const materialItems = Db.getMaterialItemsCollection();

    const lookupSubcategory = (from: string, as: string) => ({
        $lookup: {
            from,
            localField: 'subcategoryId',
            foreignField: '_id',
            as,
        },
    });

    const lookupCategory = (from: string, localField: string, as: string) => ({
        $lookup: {
            from,
            localField,
            foreignField: '_id',
            as,
        },
    });

    const lookupUnit = {
        $lookup: {
            from: 'measurement_unit',
            localField: 'measurementUnitMongoId',
            foreignField: '_id',
            as: 'unitData',
        },
    };

    // --- Labor items ---
    const laborPipeline: any[] = [
        { $sort: { fullCode: 1 } },
        lookupSubcategory('labor_subcategories', 'subcat'),
        { $unwind: { path: '$subcat', preserveNullAndEmptyArrays: true } },
        lookupCategory('labor_categories', 'subcat.categoryId', 'cat'),
        { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
        lookupUnit,
        { $unwind: { path: '$unitData', preserveNullAndEmptyArrays: true } },
        {
            $lookup: {
                from: 'labor_offers',
                let: { itemId: '$_id' },
                pipeline: [
                    { $match: { $expr: { $eq: ['$itemId', '$$itemId'] }, $or: [{ isArchived: false }, { isArchived: { $exists: false } }] } },
                    { $group: { _id: null, avgPrice: { $avg: '$price' }, avgHours: { $avg: '$laborHours' } } },
                ],
                as: 'offerStats',
            },
        },
        { $unwind: { path: '$offerStats', preserveNullAndEmptyArrays: true } },
    ];

    const lines: string[] = [];
    const today = new Date().toISOString().slice(0, 10);
    let filename = '';

    if (type === 'labor') {
        const laborDocs = await laborItems.aggregate(laborPipeline).toArray();
        lines.push(csvRow(['Code', 'Name', 'Category', 'Subcategory', 'Unit', 'Avg Price', 'Labor Hours/Unit']));
        for (const d of laborDocs) {
            lines.push(csvRow([
                d.fullCode ?? '',
                d.name ?? '',
                d.cat?.name ?? '',
                d.subcat?.name ?? '',
                d.unitData?.representationSymbol ?? '',
                d.offerStats?.avgPrice != null ? Math.round(d.offerStats.avgPrice) : '',
                d.offerStats?.avgHours != null ? d.offerStats.avgHours.toFixed(3) : '',
            ]));
        }
        filename = `mudbase_labor_${today}.csv`;
    } else {
        const materialPipeline: any[] = [
            { $sort: { fullCode: 1 } },
            lookupSubcategory('material_subcategories', 'subcat'),
            { $unwind: { path: '$subcat', preserveNullAndEmptyArrays: true } },
            lookupCategory('material_categories', 'subcat.categoryId', 'cat'),
            { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
            lookupUnit,
            { $unwind: { path: '$unitData', preserveNullAndEmptyArrays: true } },
        ];
        const materialDocs = await materialItems.aggregate(materialPipeline).toArray();
        lines.push(csvRow(['Code', 'Name', 'Category', 'Subcategory', 'Unit', 'Avg Price']));
        for (const d of materialDocs) {
            lines.push(csvRow([
                d.fullCode ?? '',
                d.name ?? '',
                d.cat?.name ?? '',
                d.subcat?.name ?? '',
                d.unitData?.representationSymbol ?? '',
                d.averagePrice != null ? Math.round(d.averagePrice) : '',
            ]));
        }
        filename = `mudbase_materials_${today}.csv`;
    }

    const csv = lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send('﻿' + csv);
});
