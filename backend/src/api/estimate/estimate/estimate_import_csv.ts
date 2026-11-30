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

registerApiSession('estimate/import_csv', async (req, res, session) => {
    if (!req.file) throw new Error('No file uploaded');

    const estimateId = requireMongoIdParam(req, 'estimateId');
    const estimate = await Db.getEstimatesCollection().findOne({ _id: estimateId });
    verify(estimate, 'Estimate not found');
    verify(estimate!.accountId?.toString() === session.mongoAccountId?.toString(), 'Not authorized');

    const csv = req.file.buffer.toString('utf-8').replace(/^﻿/, ''); // strip BOM
    const rows = parseCsv(csv);
    if (rows.length < 2) throw new Error('CSV is empty or has only a header row');

    // --- Delete all existing sections (cascades subsections + labor items) ---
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

    // --- Parse and import rows (skip header row 0) ---
    // Header: Section, Subsection, Code, Name, Unit, Quantity, Unit Price, Labor Hours/Unit
    const sectionMap = new Map<string, ObjectId>(); // sectionName → _id
    const subsectionMap = new Map<string, ObjectId>(); // "sectionName|||subsectionName" → _id

    let importedCount = 0;
    let skippedCount = 0;

    // Support both old format (no Type column) and new format (Type column at index 2)
    const hasTypeCol = rows[0]?.[2]?.trim().toLowerCase() === 'type';
    const codeIdx = hasTypeCol ? 3 : 2;

    for (let ri = 1; ri < rows.length; ri++) {
        const row = rows[ri];
        const sectionName = (row[0] ?? '').trim();
        const subsectionName = (row[1] ?? '').trim();
        const type = hasTypeCol ? (row[2] ?? 'labor').trim().toLowerCase() : 'labor';
        const code = (row[codeIdx] ?? '').trim();
        const name = (row[codeIdx + 1] ?? '').trim();
        // unit symbol col: not used for lookup
        const quantity = parseFloat(row[codeIdx + 3] ?? '') || 0;
        const unitPrice = parseFloat(row[codeIdx + 4] ?? '') || 0;
        const laborHours = parseFloat(row[codeIdx + 5] ?? '') || 0;

        if (!sectionName && !code && !name) continue; // blank row

        // Ensure section exists
        if (sectionName && !sectionMap.has(sectionName)) {
            const ins = await sectionsCol.insertOne({ estimateId, name: sectionName } as any);
            sectionMap.set(sectionName, ins.insertedId);
        }
        const sectionId = sectionMap.get(sectionName);
        if (!sectionId) { skippedCount++; continue; }

        // Ensure subsection exists
        const subKey = `${sectionName}|||${subsectionName}`;
        if (!subsectionMap.has(subKey)) {
            const ins = await subsectionsCol.insertOne({ estimateId, estimateSectionId: sectionId, name: subsectionName } as any);
            subsectionMap.set(subKey, ins.insertedId);
        }
        const subsectionId = subsectionMap.get(subKey)!;

        // Look up catalog item by fullCode using the correct collection based on type
        let laborItemId: ObjectId | undefined;
        let measurementUnitMongoId: ObjectId | undefined;
        if (code) {
            const col = type === 'material' ? Db.getMaterialItemsCollection() : Db.getLaborItemsCollection();
            const catalogItem = await col.findOne({ fullCode: code });
            if (catalogItem) {
                laborItemId = catalogItem._id;
                measurementUnitMongoId = catalogItem.measurementUnitMongoId;
            }
        }
        if (!laborItemId && !name) { skippedCount++; continue; }

        // If no catalog match, fall back to measurement_unit by symbol or leave undefined
        const unitSymbolCell = row[codeIdx + 2];
        if (!measurementUnitMongoId && unitSymbolCell) {
            const unit = await Db.getMeasurementUnitCollection().findOne({ representationSymbol: unitSymbolCell.trim() });
            if (unit) measurementUnitMongoId = unit._id;
        }
        if (!measurementUnitMongoId) { skippedCount++; continue; }

        await laborCol.insertOne({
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
    }

    await updateEstimateCostById(estimateId);

    respondJsonData(res, { ok: true, importedCount, skippedCount });
});
