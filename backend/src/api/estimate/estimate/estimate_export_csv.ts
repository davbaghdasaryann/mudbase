import { ObjectId } from 'mongodb';
import { registerApiSession } from '@/server/register';
import * as Db from '@/db';
import { requireMongoIdParam } from '@/tsback/mongodb/mongodb_params';
import { verify } from '@/tslib/verify';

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

registerApiSession('estimate/export_csv', async (req, res, session) => {
    const estimateId = requireMongoIdParam(req, 'estimateId');

    const estimate = await Db.getEstimatesCollection().findOne({ _id: estimateId });
    verify(estimate, 'Estimate not found');
    verify(estimate!.accountId?.toString() === session.mongoAccountId?.toString(), 'Not authorized');

    const sections = await Db.getEstimateSectionsCollection()
        .find({ estimateId })
        .sort({ displayIndex: 1, _id: 1 })
        .toArray();

    const lines: string[] = [];
    lines.push(csvRow(['Row', 'Parent', 'Section', 'Subsection', 'Type', 'Code', 'Name', 'Unit', 'Quantity', 'Norm', 'Unit Price', 'Labor Hours/Unit']));

    let rowNum = 0;

    for (const section of sections) {
        const subsections = await Db.getEstimateSubsectionsCollection()
            .find({ estimateSectionId: section._id })
            .sort({ displayIndex: 1, _id: 1 })
            .toArray();

        for (const subsection of subsections) {
            const laborItems = await Db.getEstimateLaborItemsCollection()
                .find({ estimateSubsectionId: subsection._id, isHidden: { $ne: true } })
                .sort({ displayIndex: 1, _id: 1 })
                .toArray();

            for (const item of laborItems) {
                rowNum++;
                const laborRowNum = rowNum;

                let code = '';
                let unitSymbol = '';
                if (item.laborItemId) {
                    const catalogItem = await Db.getLaborItemsCollection().findOne({ _id: new ObjectId(item.laborItemId) });
                    if (catalogItem) code = catalogItem.fullCode ?? '';
                }
                if (item.measurementUnitMongoId) {
                    const unit = await Db.getMeasurementUnitCollection().findOne({ _id: new ObjectId(item.measurementUnitMongoId) });
                    if (unit) unitSymbol = unit.representationSymbol ?? '';
                }

                lines.push(csvRow([
                    laborRowNum,
                    '',
                    section.name ?? '',
                    subsection.name ?? '',
                    'labor',
                    code,
                    item.laborOfferItemName ?? '',
                    unitSymbol,
                    item.quantity ?? 0,
                    '',
                    item.changableAveragePrice ?? item.averagePrice ?? 0,
                    item.laborHours ?? 0,
                ]));

                // Material items linked to this labor row
                const matItems = await Db.getEstimateMaterialItemsCollection()
                    .find({ estimatedLaborId: item._id })
                    .toArray();

                for (const mat of matItems) {
                    rowNum++;
                    let matCode = '';
                    let matUnit = '';
                    if (mat.materialItemId) {
                        const catMat = await Db.getMaterialItemsCollection().findOne({ _id: new ObjectId(mat.materialItemId) });
                        if (catMat) matCode = catMat.fullCode ?? '';
                    }
                    if (mat.measurementUnitMongoId) {
                        const unit = await Db.getMeasurementUnitCollection().findOne({ _id: new ObjectId(mat.measurementUnitMongoId) });
                        if (unit) matUnit = unit.representationSymbol ?? '';
                    }
                    lines.push(csvRow([
                        rowNum,
                        laborRowNum,
                        section.name ?? '',
                        subsection.name ?? '',
                        'material',
                        matCode,
                        mat.materialOfferItemName ?? '',
                        matUnit,
                        mat.quantity ?? 0,
                        mat.materialConsumptionNorm ?? '',
                        '',
                        '',
                    ]));
                }
            }
        }
    }

    // Other expenses section (blank separator + rows with Type=other)
    const otherExpenses = Array.isArray(estimate!.otherExpenses) ? estimate!.otherExpenses : [];
    if (otherExpenses.length > 0) {
        lines.push('');
        const otherSectionName = 'Այլ ծախսեր';
        for (const exp of otherExpenses) {
            const key = Object.keys(exp)[0];
            if (!key || key === 'typeOfCost') continue;
            rowNum++;
            lines.push(csvRow([rowNum, '', otherSectionName, '', 'other', '', key, '%', exp[key], '', '', '']));
        }
    }

    const csv = lines.join('\r\n');
    const safeName = (estimate!.name ?? 'estimate').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
    const today = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}_${today}.csv"`);
    res.send('﻿' + csv);
});
