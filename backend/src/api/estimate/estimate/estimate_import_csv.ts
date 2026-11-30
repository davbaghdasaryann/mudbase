import multer from 'multer';
import { ObjectId } from 'mongodb';
import { registerApiSession } from '@/server/register';
import * as Db from '@/db';
import { respondJsonData } from '@/tsback/req/req_response';
import { requireMongoIdParam } from '@/tsback/mongodb/mongodb_params';
import { verify } from '@/tslib/verify';
import { updateEstimateCostById } from '@/api/estimate/estimate/estimate_calc_prices';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
expressApp_.use(`${setup_.apiRoot}/estimate/import_csv`, upload.single('file'));

/** Parse a minimal CSV (handles double-quoted fields with embedded commas/quotes). */
function parseCsv(text: string): string[][] {
    const rows: string[][] = [];
    const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
    for (const line of lines) {
        if (!line.trim()) continue;
        const cells: string[] = [];
        let i = 0;
        while (i < line.length) {
            if (line[i] === '"') {
                i++;
                let cell = '';
                while (i < line.length) {
                    if (line[i] === '"' && line[i + 1] === '"') { cell += '"'; i += 2; }
                    else if (line[i] === '"') { i++; break; }
                    else { cell += line[i++]; }
                }
                cells.push(cell);
                if (line[i] === ',') i++;
            } else {
                const end = line.indexOf(',', i);
                if (end === -1) { cells.push(line.slice(i).trim()); break; }
                cells.push(line.slice(i, end).trim());
                i = end + 1;
            }
        }
        rows.push(cells);
    }
    return rows;
}

// Detect column layout from header row.
// New format: Row, Parent, Section, Subsection, Type, Code, Name, Unit, Quantity, Norm, Unit Price, Labor Hours/Unit
// Old format: Section, Subsection, Type, Code, Name, Unit, Quantity, Unit Price, Labor Hours/Unit
interface ColMap {
    hasRowParent: boolean;   // new format has Row/Parent columns
    hasNorm: boolean;        // new format has Norm column
    section: number;
    subsection: number;
    type: number;
    code: number;
    name: number;
    unit: number;
    quantity: number;
    norm: number | null;
    unitPrice: number;
    laborHours: number;
    row: number | null;
    parent: number | null;
}

function detectCols(header: string[]): ColMap {
    const h = header.map(c => c.trim().toLowerCase());
    if (h[0] === 'row') {
        // New format
        return {
            hasRowParent: true, hasNorm: h[9] === 'norm',
            row: 0, parent: 1, section: 2, subsection: 3, type: 4,
            code: 5, name: 6, unit: 7, quantity: 8,
            norm: h[9] === 'norm' ? 9 : null,
            unitPrice: h[9] === 'norm' ? 10 : 9,
            laborHours: h[9] === 'norm' ? 11 : 10,
        };
    }
    // Old format (Section first, possibly with or without Type col)
    const hasType = h[2] === 'type';
    const base = hasType ? 2 : 2; // type at [2] or absent
    return {
        hasRowParent: false, hasNorm: false,
        row: null, parent: null,
        section: 0, subsection: 1,
        type: hasType ? 2 : -1,
        code: hasType ? 3 : 2,
        name: hasType ? 4 : 3,
        unit: hasType ? 5 : 4,
        quantity: hasType ? 6 : 5,
        norm: null,
        unitPrice: hasType ? 7 : 6,
        laborHours: hasType ? 8 : 7,
    };
}

registerApiSession('estimate/import_csv', async (req, res, session) => {
    if (!req.file) throw new Error('No file uploaded');

    const estimateId = requireMongoIdParam(req, 'estimateId');
    const estimate = await Db.getEstimatesCollection().findOne({ _id: estimateId });
    verify(estimate, 'Estimate not found');
    verify(estimate!.accountId?.toString() === session.mongoAccountId?.toString(), 'Not authorized');

    const csv = req.file.buffer.toString('utf-8').replace(/^﻿/, '');
    const rows = parseCsv(csv);
    if (rows.length < 2) throw new Error('CSV is empty or has only a header row');

    const cols = detectCols(rows[0]);

    // --- Delete all existing sections (cascades subsections + labor + material items) ---
    const sectionsCol = Db.getEstimateSectionsCollection();
    const subsectionsCol = Db.getEstimateSubsectionsCollection();
    const laborCol = Db.getEstimateLaborItemsCollection();
    const materialCol = Db.getEstimateMaterialItemsCollection();

    const existingSections = await sectionsCol.find({ estimateId }).toArray();
    for (const sec of existingSections) {
        const subs = await subsectionsCol.find({ estimateSectionId: sec._id }).toArray();
        for (const sub of subs) {
            const labors = await laborCol.find({ estimateSubsectionId: sub._id }).toArray();
            for (const labor of labors) {
                await materialCol.deleteMany({ estimatedLaborId: labor._id });
            }
            await laborCol.deleteMany({ estimateSubsectionId: sub._id });
        }
        await subsectionsCol.deleteMany({ estimateSectionId: sec._id });
    }
    await sectionsCol.deleteMany({ estimateId });

    // Maps for dedup
    const sectionMap = new Map<string, ObjectId>();
    const subsectionMap = new Map<string, ObjectId>();
    // Map from CSV Row# (string) → inserted labor item _id and quantity (for material Norm calc)
    const rowToLabor = new Map<string, { _id: ObjectId; quantity: number; subsectionId: ObjectId }>();

    let importedCount = 0;
    let skippedCount = 0;

    for (let ri = 1; ri < rows.length; ri++) {
        const row = rows[ri];
        const get = (idx: number) => (idx >= 0 ? (row[idx] ?? '') : '').trim();

        const sectionName = get(cols.section);
        const subsectionName = get(cols.subsection);
        const type = cols.type >= 0 ? get(cols.type).toLowerCase() : 'labor';
        const code = get(cols.code);
        const name = get(cols.name);
        const quantity = parseFloat(get(cols.quantity)) || 0;
        const norm = cols.norm != null ? parseFloat(get(cols.norm)) || 0 : 0;
        const unitPrice = parseFloat(get(cols.unitPrice)) || 0;
        const laborHours = parseFloat(get(cols.laborHours)) || 0;
        const rowNumStr = cols.row != null ? get(cols.row) : '';
        const parentStr = cols.parent != null ? get(cols.parent) : '';

        if (!sectionName && !code && !name) continue;

        // --- Material rows ---
        if (type === 'material') {
            if (!parentStr) { skippedCount++; continue; }
            const parentLabor = rowToLabor.get(parentStr);
            if (!parentLabor) { skippedCount++; continue; }

            let materialItemId: ObjectId | undefined;
            let measurementUnitMongoId: ObjectId | undefined;
            if (code) {
                const catMat = await Db.getMaterialItemsCollection().findOne({ fullCode: code });
                if (catMat) {
                    materialItemId = catMat._id;
                    measurementUnitMongoId = catMat.measurementUnitMongoId;
                }
            }
            if (!materialItemId && !name) { skippedCount++; continue; }

            const unitCell = get(cols.unit);
            if (!measurementUnitMongoId && unitCell) {
                const unit = await Db.getMeasurementUnitCollection().findOne({ representationSymbol: unitCell });
                if (unit) measurementUnitMongoId = unit._id;
            }
            if (!measurementUnitMongoId) { skippedCount++; continue; }

            const matNorm = norm || (parentLabor.quantity > 0 ? quantity / parentLabor.quantity : 0);
            const matQty = matNorm > 0 ? matNorm * parentLabor.quantity : quantity;

            // Look up latest offer price for this material item
            let matPrice = 0;
            if (materialItemId) {
                const offer = await Db.getMaterialOffersCollection().findOne(
                    { itemId: materialItemId, accountId: estimate!.accountId },
                    { sort: { createdAt: -1 } }
                );
                if (offer && typeof offer.price === 'number') matPrice = offer.price;
            }

            await materialCol.insertOne({
                estimateId,
                estimateSubsectionId: parentLabor.subsectionId,
                estimatedLaborId: parentLabor._id,
                materialItemId: materialItemId!,
                measurementUnitMongoId,
                materialOfferItemName: name || (code ?? ''),
                materialConsumptionNorm: matNorm,
                quantity: matQty,
                averagePrice: matPrice,
                changableAveragePrice: matPrice,
            } as any);
            importedCount++;
            continue;
        }

        // --- Labor rows ---
        if (sectionName && !sectionMap.has(sectionName)) {
            const ins = await sectionsCol.insertOne({ estimateId, name: sectionName } as any);
            sectionMap.set(sectionName, ins.insertedId);
        }
        const sectionId = sectionMap.get(sectionName);
        if (!sectionId) { skippedCount++; continue; }

        const subKey = `${sectionName}|||${subsectionName}`;
        if (!subsectionMap.has(subKey)) {
            const ins = await subsectionsCol.insertOne({ estimateId, estimateSectionId: sectionId, name: subsectionName } as any);
            subsectionMap.set(subKey, ins.insertedId);
        }
        const subsectionId = subsectionMap.get(subKey)!;

        let laborItemId: ObjectId | undefined;
        let measurementUnitMongoId: ObjectId | undefined;
        if (code) {
            const catalogItem = await Db.getLaborItemsCollection().findOne({ fullCode: code });
            if (catalogItem) {
                laborItemId = catalogItem._id;
                measurementUnitMongoId = catalogItem.measurementUnitMongoId;
            }
        }
        if (!laborItemId && !name) { skippedCount++; continue; }

        const unitCell = get(cols.unit);
        if (!measurementUnitMongoId && unitCell) {
            const unit = await Db.getMeasurementUnitCollection().findOne({ representationSymbol: unitCell });
            if (unit) measurementUnitMongoId = unit._id;
        }
        if (!measurementUnitMongoId) { skippedCount++; continue; }

        const ins = await laborCol.insertOne({
            estimateId,
            estimateSubsectionId: subsectionId,
            laborItemId: laborItemId!,
            measurementUnitMongoId,
            laborOfferItemName: name || (code ?? ''),
            quantity,
            averagePrice: unitPrice,
            changableAveragePrice: unitPrice,
            laborHours,
        } as any);
        importedCount++;

        if (rowNumStr) {
            rowToLabor.set(rowNumStr, { _id: ins.insertedId, quantity, subsectionId });
        }
    }

    // Restore other expenses from 'other' type rows (Type col, Name col, Quantity col)
    const otherRows = rows.slice(1).filter(r => (r[cols.type >= 0 ? cols.type : 4] ?? '').trim().toLowerCase() === 'other');
    if (otherRows.length > 0) {
        const otherExpenses = otherRows.map(r => {
            const nameCell = (r[cols.name] ?? '').trim();
            const valueCell = (r[cols.quantity] ?? '').trim();
            return { [nameCell]: parseFloat(valueCell) || 0 };
        }).filter(e => Object.keys(e)[0] !== '');
        if (otherExpenses.length > 0) {
            await Db.getEstimatesCollection().updateOne({ _id: estimateId }, { $set: { otherExpenses } });
        }
    }

    await updateEstimateCostById(estimateId);

    respondJsonData(res, { ok: true, importedCount, skippedCount });
});
