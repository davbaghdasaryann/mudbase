import { style, getStyles, cssRule, createTypeStyle } from 'typestyle';
import beautify from "js-beautify";
import ExcelJS from 'exceljs';

import { TFunction } from 'i18next';

import { formatCurrency } from '@/lib/format_currency';
// Logo embedded at build time (avoids HTTP request from PDF/DOCX renderer)
const LOGO_DATA_URI = 'data:image/png;base64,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';

import { fixedToThree, roundToThree } from '@/tslib/parse';


interface ExportOptions {
    groupMode?: 'closed' | 'open';
    otherCostsMode?: 'separated' | 'included';
    selectedCostNames?: string[];
}

function computeEntryDisplayTotal(laborData: any, otherMultiplier: number, groupMode: string, otherCostsMode: string): number {
    const labor = laborData.labor ?? laborData;
    if (groupMode === 'closed' && labor.parentGroupRowId) return 0;
    const isGroupRow = labor.isGroupRow === true;
    const materials: any[] = laborData.materials || [];
    const materialsTotal = materials.reduce((s: number, m: any) => s + ((m.changableAveragePrice || 0) * (m.quantity || 0)), 0);
    const totalRaw = isGroupRow
        ? (labor.groupAbsoluteTotalCost || 0)
        : (labor.changableAveragePrice || 0) * (labor.quantity || 0) + materialsTotal;
    return otherCostsMode === 'included' ? totalRaw * otherMultiplier : totalRaw;
}

export function generateEstimateHTML(data: any, t: TFunction, opts: ExportOptions = {}) {
    const groupMode = opts.groupMode ?? 'closed';
    const otherCostsMode = opts.otherCostsMode ?? 'separated';

    const totalOtherPct = ((data.expences ?? []) as any[]).reduce((sum: number, e: any) => {
        if (e.name === 'typeOfCost') return sum;
        return sum + (Number(e.value) || 0);
    }, 0);
    const otherMultiplier = 1 + totalOtherPct / 100;

    const estimate = data.estimate;
    // Common styles
    const headerTableCol1Width = '200px';


    const ts = createTypeStyle();

    ts.cssRule('body', {
        fontFamily: 'Noto Sans Armenian, Arial, sans-serif',
        fontOpticalSizing: 'auto',
        margin: 0,
        padding: 0,
        fontSize: 12,
    });

    ts.cssRule('h1, h3', {
        textAlign: 'center',
    });

    ts.cssRule('.container', {
        //   display: flex;
        //   flex-direction: column;
        //   align-items: center
        paddingTop: 10,
        paddingLeft: 10,
        paddingRight: 10,
    });

    ts.cssRule('.stackContainer', {
        display: 'flex',
    });

    ts.cssRule('.columnHalf', {
        flex: 1,
        boxSizing: 'border-box',
    });

    ts.cssRule('.header', {
        width: '100%',
        // display: block;
        // justify-content: space-between;
        // align-items: left;

        /* margin-top: 30px; */
    });

    ts.cssRule('.logo', {
        width: 100,
        height: 'auto',
    });

//   .lightBlue{
//     background-color: lightblue;
//   }
//   .lightGreen{
//     background-color: lightgreen;
//   }

    ts.cssRule('.lightBlue', {
        backgroundColor: '#b4ccd6',
    });

    ts.cssRule('.lightGreen', {
        backgroundColor: '#e2efd9',
    });

    ts.cssRule('.lightGray', {
        backgroundColor: 'lightgray',
    });


    ts.cssRule('.headerTable', {
        borderCollapse: 'collapse',
        width: '100%',
        // marginTop: 15,
        // textAlign: 'left',
    })

    ts.cssRule('.headerTableName', {
        border: '1px solid black',
        fontStyle: 'italic',
        width: headerTableCol1Width,
        paddingLeft: 4,
        paddingRight: 4,
    });

    ts.cssRule('.headerTableValue', {
        paddingLeft: 4,
        paddingRight: 4,
    });

    // ts.cssRule('.headerTableCurrency', {
    //     textAlign: 'center',
    //     fontWeight: 'bolder',
    // });

    ts.cssRule('.center', {
        textAlign: 'center',
    });

    ts.cssRule('.bold', {
        fontWeight: 'bolder',
    });


    ts.cssRule('.estimateTable', {
        borderCollapse: 'collapse',
        width: '100%',
        // border: '1px solid black',
    });

    ts.cssRule('.estimateTable td, .estimateTable th', {
        border: '1px solid black',
        textAlign: 'center',
        paddingLeft: 4,
        paddingRight: 4,
    });

    ts.cssRule('.section', {
        fontWeight: 'bold',
        textTransform: 'capitalize',
        textAlign: 'center',
        paddingTop: 8,
        paddingBottom: 8,
    });


    ts.cssRule('.subsection', {
        fontWeight: 'bold',
        textTransform: 'capitalize',
        textAlign: 'center',
        paddingTop: 8,
        paddingBottom: 8,
    });

    ts.cssRule('.importantInfo', {
        fontWeight: 'bold',
        textAlign: 'left',
    });






    // ts.cssRule('table', {
    //     width: '100%;',
    //     borderCollapse: 'collapse',
    //     marginTop: 15,
    // });

    // ts.cssRule('th, td', {
    //     border: `1px solid #ddd`,
    //     padding: 5,
    //     textAlign: 'center',
    // });

    // ts.cssRule('th', {
    //     backgroundColor: '#f2f2f2',
    // });



    // log_.info(data);

    // body {
    //     font-family: Arial, sans-serif;
    //     margin: 0;
    //     padding: 0;
    //     font-size: 12px;
    // }

//   .table-header {
//     background-color: #d9d9d9;
//   }
  
//   .headerParagraph{
//     font-weight:bold;

//   }


    const styles = beautify.css(ts.getStyles());

    const vertSpacer = `<div>&nbsp;</div>\n`;

        // ${ts.getStyles()}


    let html = `
<!DOCTYPE html>
<html>
<head>
<title>Estimate Report</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Armenian:wght@100..900&display=swap" rel="stylesheet">

<style>
${styles}
</style>
`;

html += `
<body>
<div class="container">
`;


// Estimate report main header table
html += `
<div class="stackContainer">
<div style="flex: 1; box-sizing: border-box">
    <table class="headerTable">
        <tr>
            <td class="headerTableName lightGreen">Նախահաշվի անվանումը</td>
            <td class="headerTableValue bold">${ensureNotUndefined(estimate.name)}</td>
        </tr>

        <tr>
            <td class="headerTableName lightGreen">Հասցե</td>
            <td class="headerTableValue">${ensureNotUndefined(estimate.address)}</td>
        </tr>

        <tr>
            <td class="headerTableName lightGreen">Գեներացման ամսաթիվ</td>
            <td class="headerTableValue bold">${formatEstimateDate(new Date())}</td>
        </tr>
    </table>
</div>

<div style="box-sizing: border-box">
<img src="${LOGO_DATA_URI}" alt="Logo" style="height: 38px; width: auto; margin-right: 20px; margin-top: 5px;"/>

</div>
</div>
`;

html += vertSpacer;


// Estimate report subheader tables
// first column
html += `
<div class="stackContainer">
<div class="columnHalf">
<table class="headerTable">
    <tr>
        <td class="headerTableName lightGray">Կազմակերպության անվանումը</td>
        <td class="headerTableValue">${ensureNotUndefined(data.accountName)}</td>
    </tr>

    <tr>
        <td class="headerTableName lightGray">Շինարարության տեսակը</td>
        <td class="headerTableValue">${ensureNotUndefined(t(estimate.constructionType))}</td>
    </tr>

    <tr>
        <td class="headerTableName lightGray">Կառուցապատման մակերեսը</td>
        <td class="headerTableValue">${ensureNotUndefined(estimate.constructionSurface)}</td>
    </tr>

    <tr>
        <td class="headerTableName lightGray">Կառուցապատված մակերեսը</td>
        <td class="headerTableValue">${ensureNotUndefined(estimate.builtUpArea)}</td>
    </tr>
</table>
</div>
<div class="columnHalf">
<table style="border-collapse:collapse;">
    <tr>
        <td class="headerTableName lightGray">Ընդհանուր արժեքը</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCostWithOtherExpenses)}</td>
    </tr>

    <tr>
        <td class="headerTableName lightGray">Ուղղակի ծախսեր</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCost)}</td>
    </tr>

    <tr>
        <td class="headerTableName lightGray">Այլ ծախսեր</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCostWithOtherExpenses - estimate.totalCost)}</td>
    </tr>
</table>
</div>
</div>
`;

    html += vertSpacer;


    // <div class="header">
    //     <h1>${ensureNotUndefined(data.estimate.name)}</h1>
    //     <!--<img src="logo.png" alt="Logo" class="logo" />-->
    // </div>

    //   <p>Գեներացման ամսաթիվ: <span class='headerParagraph'>${formatEstimateDate(new Date())} </span> </p>
    //   <p>Կազմակերպության անվանումը:  <span class='headerParagraph'> ${ensureNotUndefined(data.accountName)}  </span> </p>
    //   <p>Շինարարության տեսակը:  <span class='headerParagraph'> ${ensureNotUndefined(t(estimate.constructionType))} </span> </p>
    //   <p>Կառուցապատման մակերեսը: <span class='headerParagraph'>${ensureNotUndefined(estimate.constructionSurface)} </span> </p>
    //   <p>Նախահաշվային արժեք:  <span class='headerParagraph'> ${ensureNotUndefined(formatEstimateCurrency(estimate.totalCost))} AMD</span> </p>
    //   <p>Այլ Ծախսեր:  <span class='headerParagraph'> ${ensureNotUndefined(formatEstimateCurrency(estimate.totalCostWithOtherExpenses - estimate.totalCost))} AMD</span> </p>

    const smallw = "24px";
    const codew = "50px";
    const qtyw = "60px"; // quantity
    const costw = "60px"; // cost
    const unithw = "60px"; // unit/hour
    const namew = "100px";

html += `
      <table class="estimateTable">
        <colgroup>
            <col style="min-width: ${smallw}; max-width: ${smallw}"> <!-- index -->
            <col style="min-width: ${codew}; max-width: ${codew}"> <!-- code -->
            <col style="min-width: ${namew};"> <!-- name -->
            <col style="min-width: ${smallw}; max-width: ${smallw}"> <!-- MU -->
            <col style="min-width: ${qtyw}; max-width: ${qtyw}"> <!-- Quantity -->
            <col style="min-width: ${costw}; max-width: ${costw}"> <!-- Cost -->
            <col style="min-width: ${unithw}; max-width: ${unithw}"> <!-- Unit/hours -->

            <col style="min-width: ${codew}; max-width: ${codew}"> <!-- code -->
            <col style="min-width: ${namew};"> <!-- name -->
            <col style="min-width: ${smallw}; max-width: ${smallw}"> <!-- MU -->
            <col style="min-width: ${qtyw}; max-width: ${qtyw}"> <!-- Quantity -->
            <col style="min-width: ${qtyw}; max-width: ${qtyw}"> <!-- Quantity -->
            <col style="min-width: ${costw}; max-width: ${costw}"> <!-- Cost -->
            <col style="min-width: ${costw}; max-width: ${costw}"> <!-- Cost -->


            <col style="min-width: ${costw}; max-width: ${costw}"> <!-- Cost -->
            <col style="min-width: ${costw}; max-width: ${costw}"> <!-- Cost -->

        </colgroup>

        <thead>
          <tr class="table-header">
            <th class="lightBlue" rowspan="2">Հ/հ</th>
            <th class="lightBlue" rowspan="2">Կոդը</th>
            <th class="lightBlue" rowspan="2">Աշխատանքի անվանումը</th>
            <th class="lightBlue" rowspan="2">Չ․Մ․</th>
            <th class="lightBlue" rowspan="2">Քանակը</th>
            <th class="lightBlue" rowspan="2">Արժեքը</th>
            <th class="lightBlue" rowspan="2">Միավոր/ ժամ</th>
            <th class="lightGreen" colspan="7">Հաշվարկային նյութածախս</th>
            <th class="lightGray" rowspan="2">Աշխատ․ միավոր արժեքը</th>
            <th class="lightGray" rowspan="2">Ընդհանուր միավոր արժեքը</th>
          </tr>

          <tr>
            <th class="lightGreen">Կոդ</th>
            <th class="lightGreen">Նյութի անվանումը</th>
            <th class="lightGreen">Չ․Մ․</th>
            <th class="lightGreen">Նորմա ծախս</th>
            <th class="lightGreen">Քանակ</th>
            <th class="lightGreen">Նյութի արժեքը</th>
            <th class="lightGreen">Նյութի ընդհանուր արժեքը</th>
          </tr>
        </thead>

        <tbody>
  `;

    let sectionIndex = 0;
    let laborTotalIndex = 0;

    for (const sectionData of data.sections) {
        ++sectionIndex;
        const sectionComputedTotal = sectionData.subsections.reduce((sum: number, sub: any) =>
            sum + (sub.labors || []).reduce((s: number, l: any) => s + computeEntryDisplayTotal(l, otherMultiplier, groupMode, otherCostsMode), 0), 0);
        html += `
            <tr>
                <td class="section" colspan="14">${sectionIndex}. ${ensureNotUndefined(sectionData.section.name || sectionData.section._id)}</td>
                <td class="section" colspan="2"> ${formatEstimateCurrency(sectionComputedTotal)}</td>
            </tr>`;

        let subSectIndex = 0;
        for (const subsectionData of sectionData.subsections) {
            ++subSectIndex;
            if (subsectionData.subsection.name) {
                const subComputedTotal = (subsectionData.labors || []).reduce((s: number, l: any) => s + computeEntryDisplayTotal(l, otherMultiplier, groupMode, otherCostsMode), 0);
                html += `
                <tr>
                    <td class="lightBlue subsection" colspan="14"> ${sectionIndex}.${subSectIndex} ${ensureNotUndefined(subsectionData.subsection.name)}</td>
                    <td class="lightBlue subsection" colspan="2"> ${formatEstimateCurrency(subComputedTotal)}</td>
                </tr>`;
            }

            let laborIndex = 0;

            //     for (const laborData of subsectionData.labors) {

            //         ++laborIndex;
            //         html += `
            //   <tr >
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${laborIndex}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${laborData.labor.laborItemId}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${laborData.labor.laborOfferItemName}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${laborData.labor.measurementUnitMongoId}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${fmt(laborData.labor.quantity)}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${fmt(laborData.labor.changableAveragePrice)}</td>
            //     <td rowspan='${laborData.materials.length ? laborData.materials.length : 1}'> ${laborData.labor.laborHours}</td>
            //     `;

            //         if (laborData.materials && laborData.materials.length > 0) {

            //             if (laborData.materials && laborData.materials.length > 0) {
            //                 const materialsTotal = laborData.materials
            //                     .reduce((sum: any, m: any) => sum + (m.changableAveragePrice * m.quantity), 0);
            //                 const totalLaborCost = laborData.labor.changableAveragePrice * laborData.labor.quantity;
            //                 const totalCost = totalLaborCost + materialsTotal;
            //                 const unitCost = laborData.labor.quantity
            //                     ? totalCost / laborData.labor.quantity
            //                     : 0;
            //                 const rowspan = laborData.materials.length;

            //                 let materialId = 0;
            //                 for (const material of laborData.materials) {
            //                     ++materialId;

            //                     html += `
            //                     ${materialId !== 1 ? '<tr>' : ''}
            //                     <td>${ensureNotUndefined(material.materialItemId)}</td>
            //                     <td>${ensureNotUndefined(material.materialOfferItemName)}</td>
            //                     <td>${ensureNotUndefined(material.measurementUnitMongoId)}</td>
            //                     <td>${fmt(material.materialConsumptionNorm ?? 0)}</td>
            //                     <td>${fmt(material.quantity)}</td>
            //                     <td>${fmt(material.changableAveragePrice)}</td>
            //                     <td>${fmt(material.changableAveragePrice * material.quantity)}</td>
            //                     ${materialId === 1
            //                             ? `<td rowspan="${rowspan}">${fmt(unitCost)}</td>
            //                             <td rowspan="${rowspan}">${fmt(totalCost)}</td>`
            //                             : ''
            //                         }
            //                     </tr>
            //                     `;
            //                 }

            //                 ++laborTotalIndex;
            //             }

            //         } else {
            //             html += `
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   <td> </td>
            //   `;
            //         }
            //     }

            for (const laborData of subsectionData.labors) {
                const labor = laborData.labor ?? laborData;

                // Apply groupMode filter
                if (groupMode === 'closed' && labor.parentGroupRowId) continue; // hide children of groups

                ++laborIndex;

                // 1) Compute all totals up‐front, even if there are no materials:
                const isGroupRow = labor.isGroupRow === true;
                const isGroupRowOpen = groupMode === 'open' && isGroupRow;
                const isChildRow = groupMode === 'open' && !!labor.parentGroupRowId;
                const materialsTotal = (laborData.materials || []).reduce(
                    (sum: any, m: any) => sum + (m.changableAveragePrice * m.quantity),
                    0
                );
                const totalLaborCost = labor.changableAveragePrice * labor.quantity;
                const groupUnitCost  = isGroupRow ? (labor.groupTotalCost         || 0) : 0; // all-in unit cost → col 15
                const groupLaborPrice = isGroupRow ? (labor.groupLaborUnitCost    || 0) : 0; // labor-only → col 6
                const totalCostRaw = isGroupRow
                    ? (labor.groupAbsoluteTotalCost || 0)  // actual sum of children's totals → col 16
                    : totalLaborCost + materialsTotal;
                const unitCostRaw = isGroupRow
                    ? groupUnitCost  // all-in unit cost → col 15
                    : (labor.quantity > 0 ? totalCostRaw / labor.quantity : totalCostRaw);

                // Apply otherCostsMode multiplier
                const unitCost = otherCostsMode === 'included' ? unitCostRaw * otherMultiplier : unitCostRaw;
                const totalCostDisplay = otherCostsMode === 'included' ? totalCostRaw * otherMultiplier : totalCostRaw;

                // If materials.length is zero, we'll treat rowspan as 1
                const rowspan = laborData.materials.length || 1;

                // 2) Start the <tr> for the labor fields:
                const trBg = isGroupRowOpen ? '#dbedf0' : isChildRow ? '#f0f9fa' : '';
                html += `
                        <tr${trBg ? ` style="background-color:${trBg};"` : ''}>
                        <td rowspan="${rowspan}">${laborIndex}</td>
                        <td rowspan="${rowspan}">${labor.laborItemId}</td>
                        <td rowspan="${rowspan}" style="text-align:left;">${labor.laborOfferItemName}</td>
                        <td rowspan="${rowspan}">${labor.measurementUnitMongoId}</td>
                        <td rowspan="${rowspan}">${fmt(labor.quantity)}</td>
                        <td rowspan="${rowspan}">${formatEstimateCurrency(isGroupRow ? (labor.quantity > 0 ? totalCostDisplay / labor.quantity : totalCostDisplay) : labor.changableAveragePrice)}</td>
                        <td rowspan="${rowspan}">${labor.laborHours}</td>
                        `;

                // 3a) If there *are* materials:
                if (laborData.materials && laborData.materials.length > 0) {
                    let materialId = 0;
                    for (const material of laborData.materials) {
                        ++materialId;

                        // For all but the first material, open a new <tr>
                        html += materialId !== 1 ? `<tr${trBg ? ` style="background-color:${trBg};"` : ''}>` : '';

                        html += `
                        <td>${ensureNotUndefined(material.materialItemId)}</td>
                        <td style="text-align:left;">${ensureNotUndefined(material.materialOfferItemName)}</td>
                        <td>${ensureNotUndefined(material.measurementUnitMongoId)}</td>
                        <td>${fmt(material.materialConsumptionNorm ?? 0)}</td>
                        <td>${fmt(material.quantity)}</td>
                        <td>${formatEstimateCurrency(material.changableAveragePrice)}</td>
                        <td>${formatEstimateCurrency(material.changableAveragePrice * material.quantity)}</td>
                        ${
                            // On the first material row, emit the two cost‐cells with rowspan
                            materialId === 1
                                ? `<td rowspan="${rowspan}">${formatEstimateCurrency(unitCost)}</td>
                                <td rowspan="${rowspan}">${formatEstimateCurrency(totalCostDisplay)}</td>`
                                : ''
                            }
                        </tr>
                                `;
                    }
                }
                // 3b) If there are *no* materials, emit 7 empty <td> + cost <td>s, then close this single row:
                else {
                    html += `
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td></td>
                        <td>${formatEstimateCurrency(unitCost)}</td>
                        <td>${formatEstimateCurrency(totalCostDisplay)}</td>
                        </tr>
                            `;
                }

                ++laborTotalIndex;
            }

        }
    }

    // adding gap
    html += `
    <tr><td style="border:none;">&nbsp;</td></tr>

    `;

    if (otherCostsMode === 'separated') {
        html += `
            <tr class="lightBlue">
                <td class="subsection" colspan="14">ԱՅԼ ԾԱԽՍԵՐ</td>
                <td class="subsection" colspan="2">${formatEstimateCurrency(data.estimate.totalCostWithOtherExpenses - data.estimate.totalCost)}</td>
            </tr>
        `;
        for (const expence of (data.expences ?? [])) {
            if (expence.name === 'typeOfCost') continue;
            html += `
                <tr>
                <td class="importantInfo" colspan="14">${t(expence.name)}</td>
                <td class='bold'>${expence.value}%</td>
                <td class="bold">${formatEstimateCurrency((estimate.totalCost * expence.value) / 100)}</td>
                </tr>
            `;
        }
    }

    html += `
        </tbody>
      </table>
      `;

      html += `
      </div>
    </body>
    </html>
  `;

    return html;
}








function formatEstimateDate(date: Date) {
    return date.toLocaleDateString('hy-AM')
}




function fmt(x?: number): string {
    if (x == null) return '';
    const rounded = roundToThree(x);
    const raw = Number.isInteger(rounded)
        ? formatCurrency(rounded)
        : formatCurrency(fixedToThree(rounded));
    return raw ?? '';
}

function ensureNotUndefined<T>(value: T | undefined | null): string {
    return value == null ? '' : String(value);
}

function formatEstimateCurrency(value: number | null | undefined) {
    if (value === null || value === undefined) return 0;
    const intPart = Math.round(value);
    return intPart.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function formatEstimateCurrencySymbol(value: number) {
    return formatEstimateCurrency(value) + ' AMD';
}

export function generateBoQHTML(data: any, t: TFunction, opts: ExportOptions = {}) {
    const otherCostsMode = opts.otherCostsMode ?? 'separated';
    const estimate = data.estimate;
    const allExpences = ((data.expences ?? []) as any[]).filter((e: any) => e.name !== 'typeOfCost');
    const selectedCostNames = opts.selectedCostNames;

    // Split expenses: included in unit price vs shown as separate section
    let includedExpences: any[];
    let separatedExpences: any[];
    if (otherCostsMode === 'included') {
        includedExpences = selectedCostNames ? allExpences.filter(e => selectedCostNames.includes(e.name)) : allExpences;
        separatedExpences = selectedCostNames ? allExpences.filter(e => !selectedCostNames.includes(e.name)) : [];
    } else {
        includedExpences = [];
        separatedExpences = selectedCostNames ? allExpences.filter(e => selectedCostNames.includes(e.name)) : allExpences;
    }

    const includedPct = includedExpences.reduce((sum: number, e: any) => sum + (Number(e.value) || 0), 0);
    const otherMultiplier = 1 + includedPct / 100;
    const headerTableCol1Width = '200px';

    const ts = createTypeStyle();

    ts.cssRule('body', {
        fontFamily: 'Noto Sans Armenian, Arial, sans-serif',
        fontOpticalSizing: 'auto',
        margin: 0,
        padding: 0,
        fontSize: 12,
    });

    ts.cssRule('h1, h3', {
        textAlign: 'center',
    });

    ts.cssRule('.container', {
        paddingTop: 10,
        paddingLeft: 10,
        paddingRight: 10,
    });

    ts.cssRule('.stackContainer', {
        display: 'flex',
        alignItems: 'flex-start',
    });

    ts.cssRule('.columnHalf', {
        flex: 1,
        boxSizing: 'border-box',
    });

    ts.cssRule('.header', {
        width: '100%',
    });

    ts.cssRule('.lightBlue', {
        backgroundColor: '#b4ccd6',
    });

    ts.cssRule('.lightGreen', {
        backgroundColor: '#e2efd9',
    });

    ts.cssRule('.lightGray', {
        backgroundColor: 'lightgray',
    });

    ts.cssRule('.headerTable', {
        borderCollapse: 'collapse',
        width: '100%',
    });

    ts.cssRule('.headerTableName', {
        border: '1px solid black',
        fontStyle: 'italic',
        width: headerTableCol1Width,
        paddingLeft: 4,
        paddingRight: 4,
    });

    ts.cssRule('.headerTableValue', {
        paddingLeft: 4,
        paddingRight: 4,
    });

    ts.cssRule('.center', {
        textAlign: 'center',
    });

    ts.cssRule('.bold', {
        fontWeight: 'bolder',
    });

    ts.cssRule('.boqTable', {
        borderCollapse: 'collapse',
        width: '100%',
    });

    ts.cssRule('.boqTable td, .boqTable th', {
        border: '1px solid black',
        textAlign: 'center',
        paddingLeft: 4,
        paddingRight: 4,
        paddingTop: 6,
        paddingBottom: 6,
    });

    ts.cssRule('.section', {
        fontWeight: 'bold',
        textTransform: 'capitalize',
        textAlign: 'left',
        paddingTop: 8,
        paddingBottom: 8,
    });

    ts.cssRule('.subsection', {
        fontWeight: 'bold',
        textAlign: 'left',
        paddingTop: 8,
        paddingBottom: 8,
        paddingLeft: 20,
    });

    const styles = beautify.css(ts.getStyles());
    const vertSpacer = `<div>&nbsp;</div>\n`;

    let html = `
<!DOCTYPE html>
<html>
<head>
<title>Bill of Quantities</title>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Armenian:wght@100..900&display=swap" rel="stylesheet">
<style>
${styles}
</style>
</head>
<body>
<div class="container">
`;

    // Header
    html += `
<div class="stackContainer">
<div style="flex: 1; box-sizing: border-box">
    <table class="headerTable">
        <tr>
            <td class="headerTableName lightGreen">Նախահաշվի անվանումը</td>
            <td class="headerTableValue bold">${ensureNotUndefined(estimate.name)}</td>
        </tr>
        <tr>
            <td class="headerTableName lightGreen">Հասցե</td>
            <td class="headerTableValue">${ensureNotUndefined(estimate.address)}</td>
        </tr>
        <tr>
            <td class="headerTableName lightGreen">Գեներացման ամսաթիվ</td>
            <td class="headerTableValue bold">${formatEstimateDate(new Date())}</td>
        </tr>
    </table>
</div>
<div style="box-sizing: border-box">
<img src="${LOGO_DATA_URI}" alt="Logo" style="height: 38px; width: auto; margin-right: 20px; margin-top: 5px;"/>
</div>
</div>
`;

    html += vertSpacer;

    html += `
<div class="stackContainer">
<div class="columnHalf">
<table class="headerTable">
    <tr>
        <td class="headerTableName lightGray">Կազմակերպության անվանումը</td>
        <td class="headerTableValue">${ensureNotUndefined(data.accountName)}</td>
    </tr>
    <tr>
        <td class="headerTableName lightGray">Շինարարության տեսակը</td>
        <td class="headerTableValue">${ensureNotUndefined(t(estimate.constructionType))}</td>
    </tr>
    <tr>
        <td class="headerTableName lightGray">Կառուցապատման մակերեսը</td>
        <td class="headerTableValue">${ensureNotUndefined(estimate.constructionSurface)}</td>
    </tr>
</table>
</div>
<div class="columnHalf">
<table style="border-collapse:collapse;">
    <tr>
        <td class="headerTableName lightGray">Ընդհանուր արժեքը</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCostWithOtherExpenses)}</td>
    </tr>
    <tr>
        <td class="headerTableName lightGray">Ուղղակի ծախսեր</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCost)}</td>
    </tr>
    <tr>
        <td class="headerTableName lightGray">Այլ ծախսեր</td>
        <td class="headerTableValue bold" style="white-space:nowrap;padding-left:6px;">${formatEstimateCurrencySymbol(estimate.totalCostWithOtherExpenses - estimate.totalCost)}</td>
    </tr>
</table>
</div>
</div>
`;

    html += vertSpacer;

    // BoQ Table
    html += `
<h3 style="margin-top: 20px; margin-bottom: 10px;">ՔԱՆԱԿԱԿԱՆ ՎԵՐԼՈՒԾՈՒԹՅՈՒՆ (Bill of Quantities)</h3>
<table class="boqTable">
    <thead>
        <tr class="lightBlue">
            <th style="width: 40px;">Հ/հ</th>
            <th>Անվանումը</th>
            <th style="width: 60px;">Չ․Մ․</th>
            <th style="width: 80px;">Քանակը</th>
            <th style="width: 100px;">Միավորի արժեքը</th>
            <th style="width: 120px;">Ընդհանուր արժեքը</th>
        </tr>
    </thead>
    <tbody>
`;

    let itemIndex = 0;
    let sectionIndex = 0;

    for (const sectionData of data.sections) {
        ++sectionIndex;

        html += `
        <tr>
            <td class="section lightGray" colspan="6">${sectionIndex}. ${ensureNotUndefined(sectionData.section.name || sectionData.section._id)}</td>
        </tr>`;

        let subSectIndex = 0;
        for (const subsectionData of sectionData.subsections) {
            ++subSectIndex;

            if (subsectionData.subsection.name) {
                html += `
                <tr>
                    <td class="subsection lightBlue" colspan="6">${sectionIndex}.${subSectIndex} ${ensureNotUndefined(subsectionData.subsection.name)}</td>
                </tr>`;
            }

            for (const laborData of subsectionData.labors) {
                // Skip child rows of a group (same as closed groupMode in estimation export)
                if (laborData.labor.parentGroupRowId) continue;
                ++itemIndex;

                const isGroupRow = laborData.labor.isGroupRow === true;
                const laborUnit = isGroupRow
                    ? (laborData.labor.groupAbsoluteTotalCost || 0) * otherMultiplier / Math.max(laborData.labor.quantity || 1, 1)
                    : laborData.labor.changableAveragePrice * otherMultiplier;
                const totalCost = isGroupRow
                    ? (laborData.labor.groupAbsoluteTotalCost || 0) * otherMultiplier
                    : laborUnit * laborData.labor.quantity;

                html += `
                <tr>
                    <td>${itemIndex}</td>
                    <td style="text-align:left;">${laborData.labor.laborOfferItemName}</td>
                    <td>${laborData.labor.measurementUnitMongoId}</td>
                    <td>${fmt(laborData.labor.quantity)}</td>
                    <td>${formatEstimateCurrency(laborUnit)}</td>
                    <td>${formatEstimateCurrency(totalCost)}</td>
                </tr>`;

            }
        }
    }

    // Other costs shown as separate section
    if (separatedExpences.length > 0) {
        const separatedTotal = separatedExpences.reduce((sum: number, e: any) => sum + estimate.totalCost * (Number(e.value) || 0) / 100, 0);
        html += `
            <tr class="lightBlue">
                <td class="subsection bold" colspan="5">ԱՅԼ ԾԱԽՍԵՐ</td>
                <td class="bold">${formatEstimateCurrency(separatedTotal)}</td>
            </tr>`;
        for (const expence of separatedExpences) {
            html += `
                <tr>
                    <td colspan="5" style="text-align:left; padding-left: 10px;">${t(expence.name)}</td>
                    <td>${expence.value}%</td>
                </tr>`;
        }
    }

    const grandTotal = estimate.totalCost * otherMultiplier + separatedExpences.reduce((sum: number, e: any) => sum + estimate.totalCost * (Number(e.value) || 0) / 100, 0);
    html += `
    <tr><td style="border:none;">&nbsp;</td></tr>
    <tr class="lightGray bold">
        <td colspan="5" style="text-align: right; padding-right: 10px;">ԸՆԴԱՄԵՆԸ՝</td>
        <td>${formatEstimateCurrency(grandTotal)}</td>
    </tr>
    </tbody>
</table>
`;

    html += `
</div>
</body>
</html>
`;

    return html;
}

export async function generateEstimateExcel(data: any, t: TFunction, opts: ExportOptions = {}): Promise<Buffer> {
    const groupMode = opts.groupMode ?? 'closed';
    const otherCostsMode = opts.otherCostsMode ?? 'separated';
    const estimate = data.estimate;

    const totalOtherPct = ((data.expences ?? []) as any[]).reduce((sum: number, e: any) => {
        if (e.name === 'typeOfCost') return sum;
        return sum + (Number(e.value) || 0);
    }, 0);
    const otherMultiplier = 1 + totalOtherPct / 100;

    const wb = new ExcelJS.Workbook();
    wb.creator = 'Mudbase';
    const ws = wb.addWorksheet('Նախահաշիվ', { views: [{ state: 'frozen', ySplit: 3 }] });

    // Column widths
    ws.columns = [
        { width: 6 },   // #
        { width: 12 },  // Code
        { width: 40 },  // Name
        { width: 8 },   // Unit
        { width: 10 },  // Qty
        { width: 14 },  // Labor cost
        { width: 10 },  // Hours
        { width: 12 },  // Mat code
        { width: 30 },  // Mat name
        { width: 8 },   // Mat unit
        { width: 10 },  // Mat norm
        { width: 10 },  // Mat qty
        { width: 14 },  // Mat price
        { width: 14 },  // Mat total
        { width: 14 },  // Unit cost
        { width: 14 },  // Total cost
    ];

    const BLUE  = 'FFB4CCD6';
    const GREEN = 'FFE2EFD9';
    const GRAY  = 'FFD9D9D9';
    const WHITE = 'FFFFFFFF';

    function headerCell(ws: ExcelJS.Worksheet, row: number, col: number, value: string, bg: string) {
        const cell = ws.getCell(row, col);
        cell.value = value;
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.font = { bold: true, size: 9 };
        cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' },
        };
    }

    // Row 1: header info
    ws.mergeCells('A1:P1');
    const titleCell = ws.getCell('A1');
    titleCell.value = `${estimate.name || ''} — Նախահաշիվ — ${new Date().toLocaleDateString('hy-AM')}`;
    titleCell.font = { bold: true, size: 11 };
    titleCell.alignment = { horizontal: 'center' };

    // Row 2-3: column headers
    const h = (col: number, val: string, bg = BLUE) => headerCell(ws, 2, col, val, bg);
    h(1,  'Հ/հ');       h(2, 'Կոդ');         h(3, 'Անվ.');
    h(4,  'Չ.Մ.');      h(5, 'Քանակ');       h(6, 'Արժ.');
    h(7,  'Ժ/Ա');
    h(8,  'Կոդ',   GREEN); h(9, 'Նյութ', GREEN); h(10, 'Չ.Մ.', GREEN);
    h(11, 'Նորմ',  GREEN); h(12, 'Քան.',  GREEN); h(13, 'Արժ.', GREEN);
    h(14, 'Ընդ.',  GREEN);
    h(15, 'Մ/Արժ', GRAY);  h(16, 'Ընդ.Արժ', GRAY);

    // merge rows 2-3 for single-row headers
    for (let c = 1; c <= 16; c++) {
        ws.mergeCells(2, c, 3, c);
    }

    function dataCell(ws: ExcelJS.Worksheet, row: number, col: number, value: any, opts: { bold?: boolean; bg?: string; align?: ExcelJS.Alignment['horizontal']; num?: boolean } = {}) {
        const cell = ws.getCell(row, col);
        cell.value = value ?? '';
        if (opts.bold) cell.font = { bold: true, size: 9 };
        else cell.font = { size: 9 };
        if (opts.bg) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: opts.bg } };
        cell.alignment = { horizontal: opts.align ?? 'center', vertical: 'middle', wrapText: true };
        cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' },
        };
        if (opts.num && typeof value === 'number') {
            cell.numFmt = '#,##0';
        }
    }

    let rowIdx = 4;
    let laborIndex = 0;
    let sectionIndex = 0;

    for (const sectionData of data.sections) {
        ++sectionIndex;
        const xlSectionTotal = sectionData.subsections.reduce((sum: number, sub: any) =>
            sum + (sub.labors || []).reduce((s: number, l: any) => s + computeEntryDisplayTotal(l, otherMultiplier, groupMode, otherCostsMode), 0), 0);
        // Section header row
        ws.mergeCells(rowIdx, 1, rowIdx, 14);
        dataCell(ws, rowIdx, 1, `${sectionIndex}. ${sectionData.section.name || ''}`, { bold: true, bg: BLUE, align: 'center' });
        dataCell(ws, rowIdx, 15, '', { bg: BLUE });
        dataCell(ws, rowIdx, 16, Math.round(xlSectionTotal), { bold: true, bg: BLUE, num: true });
        rowIdx++;

        let subSectIndex = 0;
        for (const subsectionData of sectionData.subsections) {
            ++subSectIndex;
            if (subsectionData.subsection.name) {
                const xlSubTotal = (subsectionData.labors || []).reduce((s: number, l: any) => s + computeEntryDisplayTotal(l, otherMultiplier, groupMode, otherCostsMode), 0);
                ws.mergeCells(rowIdx, 1, rowIdx, 14);
                dataCell(ws, rowIdx, 1, `${sectionIndex}.${subSectIndex} ${subsectionData.subsection.name}`, { bold: true, bg: BLUE, align: 'left' });
                dataCell(ws, rowIdx, 15, '', { bg: BLUE });
                dataCell(ws, rowIdx, 16, Math.round(xlSubTotal), { bold: true, bg: BLUE, num: true });
                rowIdx++;
            }

            for (const laborData of subsectionData.labors) {
                const labor = laborData.labor;
                if (groupMode === 'closed' && labor.parentGroupRowId) continue;

                ++laborIndex;
                const isGroupRowXl = labor.isGroupRow === true;
                const isGroupRowOpenXl = groupMode === 'open' && isGroupRowXl;
                const isChildRowXl = groupMode === 'open' && !!labor.parentGroupRowId;
                const xlBg = isGroupRowOpenXl ? 'FFDBEDF0' : isChildRowXl ? 'FFF0F9FA' : undefined;
                const materialsTotal = (laborData.materials || []).reduce(
                    (s: number, m: any) => s + ((m.changableAveragePrice || 0) * (m.quantity || 0)), 0
                );
                const groupUnitCostXl    = isGroupRowXl ? (labor.groupTotalCost         || 0) : 0; // all-in unit cost → col 15
                const groupLaborPriceXl  = isGroupRowXl ? (labor.groupLaborUnitCost      || 0) : 0; // labor-only → col 6
                const totalRaw = isGroupRowXl
                    ? (labor.groupAbsoluteTotalCost || 0)  // actual sum of children's totals → col 16
                    : (labor.changableAveragePrice || 0) * (labor.quantity || 0) + materialsTotal;
                const unitRaw = isGroupRowXl
                    ? groupUnitCostXl  // all-in unit cost → col 15
                    : (labor.quantity > 0 ? totalRaw / labor.quantity : totalRaw);
                const unitCost  = otherCostsMode === 'included' ? unitRaw  * otherMultiplier : unitRaw;
                const totalCost = otherCostsMode === 'included' ? totalRaw * otherMultiplier : totalRaw;

                const mats = laborData.materials || [];
                const rowspan = mats.length || 1;
                const startRow = rowIdx;

                if (mats.length > 0) {
                    let mi = 0;
                    for (const mat of mats) {
                        dataCell(ws, rowIdx, 8,  mat.materialItemId || '', {});
                        dataCell(ws, rowIdx, 9,  mat.materialOfferItemName || '', { align: 'left' });
                        dataCell(ws, rowIdx, 10, mat.measurementUnitMongoId || '', {});
                        dataCell(ws, rowIdx, 11, mat.materialConsumptionNorm ?? 0, { num: true });
                        dataCell(ws, rowIdx, 12, mat.quantity, { num: true });
                        dataCell(ws, rowIdx, 13, Math.round(mat.changableAveragePrice), { num: true });
                        dataCell(ws, rowIdx, 14, Math.round(mat.changableAveragePrice * mat.quantity), { num: true });
                        rowIdx++;
                        mi++;
                    }
                } else {
                    for (let c = 8; c <= 14; c++) dataCell(ws, rowIdx, c, '');
                    rowIdx++;
                }

                // Merge labor columns across material rows
                const endRow = rowIdx - 1;
                if (endRow > startRow) {
                    for (const c of [1,2,3,4,5,6,7,15,16]) {
                        ws.mergeCells(startRow, c, endRow, c);
                    }
                }
                dataCell(ws, startRow, 1,  laborIndex, {});
                dataCell(ws, startRow, 2,  labor.laborItemId || '', {});
                dataCell(ws, startRow, 3,  labor.laborOfferItemName || '', { align: 'left' });
                dataCell(ws, startRow, 4,  labor.measurementUnitMongoId || '', {});
                dataCell(ws, startRow, 5,  labor.quantity, { num: true });
                dataCell(ws, startRow, 6,  isGroupRowXl ? Math.round(labor.quantity > 0 ? totalCost / labor.quantity : totalCost) : Math.round(labor.changableAveragePrice), { num: true });
                dataCell(ws, startRow, 7,  labor.laborHours || '', {});
                dataCell(ws, startRow, 15, Math.round(unitCost),  { num: true });
                dataCell(ws, startRow, 16, Math.round(totalCost), { num: true, bold: true });

                if (xlBg) {
                    for (let r = startRow; r < rowIdx; r++) {
                        for (let c = 1; c <= 16; c++) {
                            ws.getCell(r, c).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: xlBg } };
                        }
                    }
                }
            }
        }
    }

    // Other costs section
    if (otherCostsMode === 'separated') {
        ws.mergeCells(rowIdx, 1, rowIdx, 14);
        dataCell(ws, rowIdx, 1, 'ԱՅԼ ԾԱԽՍԵՐ', { bold: true, bg: BLUE, align: 'center' });
        dataCell(ws, rowIdx, 15, '', { bg: BLUE });
        dataCell(ws, rowIdx, 16, Math.round(estimate.totalCostWithOtherExpenses - estimate.totalCost), { bold: true, bg: BLUE, num: true });
        rowIdx++;

        for (const expence of (data.expences ?? [])) {
            if (expence.name === 'typeOfCost') continue;
            ws.mergeCells(rowIdx, 1, rowIdx, 14);
            dataCell(ws, rowIdx, 1, t(expence.name), { align: 'left' });
            dataCell(ws, rowIdx, 15, `${expence.value}%`, {});
            dataCell(ws, rowIdx, 16, Math.round((estimate.totalCost * expence.value) / 100), { num: true, bold: true });
            rowIdx++;
        }
    }

    // Total row
    ws.mergeCells(rowIdx, 1, rowIdx, 14);
    dataCell(ws, rowIdx, 1, 'ԸՆԴԱՄԵՆԸ՝', { bold: true, bg: GRAY, align: 'right' });
    const grandTotal = otherCostsMode === 'included'
        ? Math.round(estimate.totalCost * otherMultiplier)
        : Math.round(estimate.totalCostWithOtherExpenses);
    dataCell(ws, rowIdx, 15, '', { bg: GRAY });
    dataCell(ws, rowIdx, 16, grandTotal, { bold: true, bg: GRAY, num: true });

    const arrayBuffer = await wb.xlsx.writeBuffer();
    return Buffer.from(arrayBuffer);
}
