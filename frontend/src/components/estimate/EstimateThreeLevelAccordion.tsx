import React, { useCallback, useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react';
import { CircularProgress, Typography, IconButton, Button, MenuItem, Menu, Box, Stack, Tooltip } from '@mui/material';
import { Accordion, AccordionSummary, AccordionDetails } from '@mui/material';

import { useTranslation } from 'react-i18next';

import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import SvgIcon from '@mui/material/SvgIcon';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import StarIcon from '@mui/icons-material/Star';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import WorkspacesOutlinedIcon from '@mui/icons-material/WorkspacesOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';

import * as Api from '@/api';
import * as EstimateApi from '@/api/estimate';
import * as EstimateItemsApi from '@/api/estimate_items';
import * as GD from '@/data/global_dispatch';

import { EstimateSubsectionsDisplayData } from '@/data/estimate_subsections_display_data';
import UserPageAddEstimateItemDialog from '@/app/offers/UserPageAddEstimateItemDIalog';
import { EstimateLaborItemDisplayData } from '@/data/estimate_items_data';
import EstimateSubsectionButtonDialog from './EstimateAddSubsectionDialog';
import { EstimateLaborEditDialog } from './EstimateLaborEditDialog';
import { EstimateMaterialsListDialog } from './EstimateMaterialsListDialog';
import EstimateImportFromFavoritesDialog from './EstimateImportFromFavoritesDialog';

import * as EstimateSectionsApi from '@/api/estimate';
import { EstimateSectionsDisplayData } from '../../data/estimate_sections_display_data';
import ProgressIndicator from '../../tsui/ProgressIndicator';
import EstimateSectionButtonDialog from './EstimateAddSectionDialog';
import EstimateAddGroupDialog from './EstimateAddGroupDialog';
import { EstimateRenameDialog } from './EstimateRenameDIalog';
import EstimatedItemPresentViewDialog from './EstimatedItemPresentViewDialog';
import { validateDoubleInteger } from '@/tslib/validate';
import { usePermissions } from '@/api/auth';
import { confirmDialog } from '../ConfirmationDialog';
import DataTableComponent from '../DataTableComponent';
import { GridEditInputCell } from '@mui/x-data-grid-pro';
import { mainIconColor, materialIconHeight } from '../../theme';
import ImgElement from '../../tsui/DomElements/ImgElement';

import { normalizeArmenianDecimalPoint, parseThousandsSeparator, roundNumber, roundToThree } from '@/tslib/parse';
import { evaluateFormula } from '@/components/FormulaTextField';
import { PageButton } from '@/tsui/Buttons/PageButton';
import { formatCurrency, formatCurrencyRoundedSymbol, formatCurrencyThree } from '@/lib/format_currency';
import { EstimateRootAccordion, EstimateRootAccordionDetails, EstimateRootAccordionSummary } from '@/components/AccordionComponent';
import MaterialsTwoPartDialog from '@/app/offers/MaterialsTwoPartDialog';
import { makeMultilineTableCell } from '@/lib/format_date';
import { MSpacer } from '@/tsui';

// ✅ Define Interface
interface AccordionItem {
    _id: string;
    label: string;
    totalCost: number;
    isLoading?: boolean;
    children?: AccordionItem[]; // Holds nested children
    fullCode?: string;
    itemName?: string;
    itemChangableName?: string;
    itemMeasurementUnit?: string;
    itemFullCode?: string;
    companyNameMadeOffer?: string;

    presentItemOfferAveragePrice?: number;

    itemLaborHours?: number; //🔴 TODO: this will need us in version 2 🔴
    quantity?: number;
    itemChangableAveragePrice?: number;
    itemAveragePrice?: number;
    itemUnitPrice?: number;
    itemTotalCost?: number;

    itemWithoutMaterial?: number;

    materialUnitPrice?: number;
    materialTotalCost?: number;
    materialQuantity?: number;

    priceWithMaterial?: number;

    unitPrice?: number;

    /** 'market' | 'my_offer' - for cell background (blue = market, yellow = my price) */
    priceSource?: 'market' | 'my_offer';

    /** When true, price is fixed locally and won't write back to catalog. */
    isFixed?: boolean;
    /** Snapshot price saved when Fix Values was clicked. */
    fixedPrice?: number;

    /** When true, not counted in estimation; row shown as inactive. */
    isHidden?: boolean;

    /** When true, row was created via "Create Group" button. */
    isGroupRow?: boolean;

    /** For group rows: sum of all child works' (labor + material) costs. */
    groupTotalCost?: number | null;
    /** For group rows: sum of all child works' material costs. */
    groupMaterialCost?: number | null;
    /** For group rows: sum of all child works' labor costs (qty × price, without materials). */
    groupLaborTotalCost?: number | null;
    /** For group rows: sum of all child works' quantities. */
    groupTotalQuantity?: number | null;
    /** For group rows: sum of all child works' unit prices (changableAveragePrice). */
    groupSumPrice?: number | null;
    /** For group rows: sum of all child works' unit prices including materials (when qty > 0). */
    groupSumUnitPrice?: number | null;
}

const MARKET_PRICE_EPS = 0.01; /* allow small rounding differences */
const isMarketPriceRow = (row: AccordionItem) =>
    row.itemAveragePrice != null &&
    row.itemChangableAveragePrice != null &&
    Math.abs(row.itemChangableAveragePrice - row.itemAveragePrice!) < MARKET_PRICE_EPS;
const isMyPriceRow = (row: AccordionItem) => row.priceSource === 'my_offer';
const isHiddenRow = (row: AccordionItem) => row.isHidden === true;

// ✅ Simulated API Call (Replace with real API)
const fetchData = async (parentId: string, level: number) => {
    return new Promise<any[]>((resolve) => {
        if (level === 2) {
            Api.requestSession<EstimateApi.ApiEstimateSubsection[]>({
                command: `estimate/fetch_subsections`,
                args: { estimateSectionId: parentId },
            })
                .then((estimateSubsectionsList) => {
                    let estimateSubsectionsData: EstimateSubsectionsDisplayData[] = [];

                    for (let estimateSubsection of estimateSubsectionsList) {
                        estimateSubsectionsData.push(new EstimateSubsectionsDisplayData(estimateSubsection));
                    }

                    resolve(estimateSubsectionsData);
                    // console.log('laborSubcategoriesData', estimateSubsectionsData);
                })
                .catch();
        } else if (level === 3) {
            Api.requestSession<EstimateItemsApi.ApiEstimateLaborItem[]>({
                command: 'estimate/fetch_labor_items',
                args: { estimateSubsectionId: parentId },
            })
                .then((estimateLaborItemsResData) => {
                    // console.log('estimateLaborItemsResData: ', estimateLaborItemsResData);

                    let estimateLaborItemsData: EstimateLaborItemDisplayData[] = [];

                    for (let estimateLaborItem of estimateLaborItemsResData) {
                        estimateLaborItemsData.push(new EstimateLaborItemDisplayData(estimateLaborItem));
                    }

                    // console.log('estimateLaborItemsData', estimateLaborItemsData);
                    resolve(estimateLaborItemsData);
                })
                .catch();
        }
    });
};

// ✅ Function to Find Parent and Add Children in Correct Position
const updateNestedChildren = (items: AccordionItem[], parentId: string, newChildren: AccordionItem[], isLoading: boolean): AccordionItem[] => {
    return items.map((item) => {
        if (item._id === parentId) {
            return { ...item, children: isLoading ? undefined : newChildren, isLoading }; // ✅ Direct match
        } else if (item.children) {
            return { ...item, children: updateNestedChildren(item.children, parentId, newChildren, isLoading) }; // ✅ Recursively search in children
        }
        return item;
    });
};

// ✅ Nested Accordion Component

interface EstimateThreeLevelNestedAccordionProps {
    estimateId: string;
    isOnlyEstInfo?: boolean;
    onDataUpdated?: (updated: boolean) => void;
    /** When true, labor rows show checkboxes and selection is tracked for "Import from Library" (market prices for selected only). */
    selectMode?: boolean;
    /** Called when row selection changes (for toolbar: disable Delete/Move/Hide until selection). */
    onSelectionChange?: (selectedIds: string[]) => void;
}

export interface EstimateThreeLevelNestedAccordionRef {
    openAddSectionDialog: () => void;
    openAddGroupDialog: () => void;
    calcMarketPrices: (estimatedLaborIds?: string[]) => void;
    importMyPrices: (estimatedLaborIds?: string[]) => void;
    refreshEverything: (showProgIndic?: boolean) => Promise<void>;
    getSelectedLaborIds: () => string[];
    getSelectedLaborDetails: () => { id: string; isHidden: boolean }[];
    clearSelection: () => void;
    undo: () => Promise<void>;
    redo: () => Promise<void>;
    canUndo: () => boolean;
    canRedo: () => boolean;
}

const EstimateThreeLevelNestedAccordion = forwardRef<EstimateThreeLevelNestedAccordionRef, EstimateThreeLevelNestedAccordionProps>(function EstimateThreeLevelNestedAccordion(props, ref) {
    const { session, status, permissionsSet } = usePermissions();

    const permAddFields = session?.user && permissionsSet?.has?.('EST_ADD_FLDS');

    const [openAddSubsectionDialog, setOpenAddSubsectionDialog] = useState(false);
    const [openAddSubsectionDialogCurrentSectionId, setOpenAddSubsectionDialogCurrentSectionId] = useState<string | null>(null);
    const [openAddSectionDialog, setOpenAddSectionDialog] = useState(false);
    const [openAddGroupDialog, setOpenAddGroupDialog] = useState(false);
    const [openAsGroupRow, setOpenAsGroupRow] = useState(false);

    const [estimateRenameId, setEstimateRenameId] = useState<string | null>(null);
    const [estimateRenameDialogLabel, setEstimateRenameDialogLabel] = useState<string | null>(null);
    const [estimateRenameDialogType, setEstimateRenameDialogType] = useState<'section' | 'subsection' | null>(null);

    const [showSubsectionImportDialog, setShowSubsectionImportDialog] = useState<string | null>(null);
    /** Row id that opened the import dialog; only this row shows the filled star so it "moves" when clicking another row. */
    const [rowIdThatOpenedImportDialog, setRowIdThatOpenedImportDialog] = useState<string | null>(null);
    /** Only one section/subsection shows the header star: the one that was last expanded. */
    const [accordionIdShowingStar, setAccordionIdShowingStar] = useState<string | null>(null);

    const [undoStack, setUndoStack] = useState<Array<{ id: string; oldRow: any; newRow: any }>>([]);
    const [redoStack, setRedoStack] = useState<Array<{ id: string; oldRow: any; newRow: any }>>([]);

    const [estimatedLaborItemDetailsId, setEstimatedLaborItemDetailsId] = useState<string | null>(null);
    const [estimatedLaborItemName, setEstimatedLaborItemName] = useState<string | null>(null);

    const [editLaborEstimateLaborItemIdEditId, setEditLaborEstimateLaborItemId] = useState<string | null>(null);
    const [editMaterialsEstimateLaborItemId, setEditMaterialsEstimateLaborItemId] = useState<string | null>(null);
    const [removeLaborEstimateLaborItemId, setRemoveLaborEstimateLaborItemId] = useState<string | null>(null);

    const [openAddOfferDialogType, setOpenAddOfferDialogType] = useState<'labor' | 'material' | null>(null);

    /** Selected labor row ids by grid key (section_empty or subsection id). Used when selectMode is on. */
    const [selectionByGridKey, setSelectionByGridKey] = useState<Record<string, string[]>>({});

    useEffect(() => {
        props.onSelectionChange?.(Object.values(selectionByGridKey).flat());
    }, [selectionByGridKey, props.onSelectionChange]);
    const [openAddOfferDialogTypeWithouSubsection, setOpenAddOfferDialogTypeWithouSubsection] = useState<'labor' | 'material' | null>(null);
    const [selectedChildId, setSelectedChildId] = useState<string | null>(null);

    const [estimatedLaborOfferViewId, setEstimatedLaborOfferViewId] = useState<string | null>(null);
    const [estimatedLaborOfferViewChangableItemName, setEstimatedLaborOfferViewChangableItemName] = useState<string | null>(null);

    const [estimatedLaborItemId, setEstimatedLaborItemId] = useState<string | null>(null);

    const [sections, setSections] = useState<AccordionItem[]>([]);
    const sectionsRef = useRef<AccordionItem[]>([]);

    const [expandedAccordions, setExpandedAccordions] = useState<string[]>([]);
    const expandedAccordionsRef = useRef<string[]>([]);

    const [anchorEl, setAnchorEl] = useState(null);

    const mounted = useRef(false);
    const [dataRequested, setDataRequested] = useState(false);
    const [progIndic, setProgIndic] = useState(false);
    const [t] = useTranslation();

    const [currentSectionId, setCurrentSectionId] = useState<string | null>(null);
    const [currentSubsectionId, setCurrentSubsectionId] = useState<string | null>(null);

    // Measurement units for dropdown
    const [measurementUnits, setMeasurementUnits] = useState<{ value: string; label: string }[]>([]);

    // const onCancelDialog = React.useCallback((event, reason) => {
    //     if (reason && (reason === 'backdropClick' || reason === 'escapeKeyDown')) return;
    // }, []);

    useEffect(() => {
        setProgIndic(true);

        mounted.current = true;
        if (!dataRequested) {
            Api.requestSession<EstimateSectionsApi.ApiEstimateSecttion[]>({
                command: 'estimate/fetch_sections',
                args: {
                    estimateId: props.estimateId, //TODO remove this hard code
                },
            })
                .then((estimateSectionsList) => {
                    if (mounted.current) {
                        // console.log('estimate sections: ', estimateSectionsList);
                        let estimateSectionsData: EstimateSectionsDisplayData[] = [];

                        for (let estimateSection of estimateSectionsList) {
                            estimateSectionsData.push(new EstimateSectionsDisplayData(estimateSection));
                        }

                        const accordionData = [] as any;

                        estimateSectionsData.forEach((chosenCategory) => {
                            accordionData.push({
                                _id: chosenCategory._id,
                                label: chosenCategory.name,
                                totalCost: chosenCategory.totalCost ? roundNumber(chosenCategory.totalCost) : 0,
                                children: [],
                                // content: (<AdminPageSubcategory />),
                            });
                        });
                        sectionsRef.current = accordionData;
                        setSections(sectionsRef.current);
                    }
                    setProgIndic(false);
                })
                .catch();
            setDataRequested(true);

            return;
        }
        return () => {
            mounted.current = false;
        };
    }, [dataRequested]);

    // Fetch measurement units
    useEffect(() => {
        Api.requestSession<any[]>({
            command: 'measurement_unit/fetch',
        }).then((units) => {
            const options = units.map((unit) => ({
                value: unit._id,
                label: unit.representationSymbol,
            }));
            setMeasurementUnits(options);
        }).catch((error) => {
            console.error('Failed to fetch measurement units:', error);
        });
    }, []);

    // React.useEffect(() => {
    //     setItems(props.data);
    //     console.log('props.data', props.data)
    // }, [])

    const handleClick = useCallback((event) => {
        setAnchorEl(event.currentTarget);
    }, []);

    const handleClose = useCallback(() => {
        setAnchorEl(null);
    }, []);

    const handleEditLabor = useCallback((currentOfferItemEditId: string) => {
        // setOfferItemEditId(currentOfferItemEditId)
        setEditLaborEstimateLaborItemId(currentOfferItemEditId);
        setAnchorEl(null);
    }, []);

    const handleRemoveLabor = (currentOfferItemEditId: string) => {
        setAnchorEl(null);

        confirmDialog(
            t('confirm_remove_item', { name: estimatedLaborItemName }),
            undefined,
            { noTitle: true, confirmText: t('Delete'), cancelText: t('Cancel'), confirmColor: '#DC3741' }
        ).then((result) => {
            if (result.isConfirmed) {
                Api.requestSession<any>({
                    command: 'estimate/remove_labor_item',
                    args: {
                        estimateLaborItemId: currentOfferItemEditId,
                    },
                })
                    .then(() => {
                        refreshEverything(true);
                    })
                    .finally(() => {
                        setRemoveLaborEstimateLaborItemId(null);
                        setEstimatedLaborItemName(null);
                    });
            }
        });
    };

    const onRemove = (type: 'section' | 'subsection', id: string) => {
        confirmDialog(
            t('confirm_delete'),
            undefined,
            { noTitle: true, confirmText: t('Delete'), cancelText: t('Cancel'), confirmColor: '#DC3741' }
        ).then((result) => {
            if (result.isConfirmed) {
                if (type === 'section') {
                    Api.requestSession<any>({
                        command: 'estimate/remove_section',
                        args: { estimateSectionId: id },
                    }).then(() => {
                        refreshEverythingAfterRemovingSecOrSubsec(true);
                    });
                } else if (type === 'subsection') {
                    Api.requestSession<any>({
                        command: 'estimate/remove_subsection',
                        args: { estimateSubsectionId: id },
                    }).then(() => {
                        refreshEverythingAfterRemovingSecOrSubsec(true);
                    });
                }
            }
        });
    };

    const handleUpdateRow = async (newRow, oldRow) => {
        if (JSON.stringify(newRow) === JSON.stringify(oldRow)) {
            console.log('No changes detected, skipping update');
            return oldRow; // Return the old row without sending an update
        }

        if (!newRow || !newRow._id || !oldRow || !oldRow._id) {
            console.error('Invalid row data:', { newRow, oldRow });
            return oldRow; // Revert to oldRow if newRow is invalid
        }

        // Evaluate inline formulas BEFORE validation
        for (const field of ['quantity', 'itemChangableAveragePrice', 'itemLaborHours']) {
            if (typeof newRow[field] === 'string') {
                const result = evaluateFormula(newRow[field]);
                if (result !== null) newRow[field] = String(result);
            }
        }
        const isPositiveInteger: boolean = validateDoubleInteger(newRow.quantity);
        // const isPositiveIntegerPrice: boolean = validatePositiveDoubleInteger(newRow.itemChangableAveragePrice);
        const isPositiveIntegerPrice: boolean = validateDoubleInteger(newRow.itemChangableAveragePrice);
        const isPositiveIntegerLaborHours: boolean = validateDoubleInteger(newRow.itemLaborHours);
        if (
            (newRow.quantity && !isPositiveInteger) ||
            (newRow.itemChangableAveragePrice && !isPositiveIntegerPrice) ||
            (newRow.itemLaborHours && !isPositiveIntegerLaborHours)
        ) {
            return oldRow;
        }
        // For group rows: if the user left quantity empty (started from blank), treat as no change
        if ((oldRow as AccordionItem).isGroupRow && newRow.quantity === '') {
            return oldRow;
        }
        newRow.quantity = normalizeArmenianDecimalPoint(newRow.quantity);
        newRow.itemChangableAveragePrice = normalizeArmenianDecimalPoint(newRow.itemChangableAveragePrice);
        newRow.itemLaborHours = normalizeArmenianDecimalPoint(newRow.itemLaborHours);

        // If measurement unit changed, we need to send the ObjectId, not the symbol
        // The newRow.itemMeasurementUnit will be the ObjectId if changed via dropdown
        // (MUI DataGrid singleSelect automatically uses the value field)

        const response = await Api.requestSession<Api.ApiEstimateLaborItem>({
            command: `estimate/update_labor_item`,
            args: { estimatedLaborId: oldRow._id },
            json: newRow,
        });

        // console.log(' Successfully updated row:', response);
        setUndoStack(prev => [...prev.slice(-19), { id: oldRow._id, oldRow: { ...oldRow }, newRow: { ...newRow } }]);
        setRedoStack([]);

        // For group rows: immediately persist the new quantity in local state so it doesn't
        // revert before refreshEverything completes.
        if ((oldRow as AccordionItem).isGroupRow) {
            const newQty = parseFloat(String(newRow.quantity));
            if (!isNaN(newQty)) {
                const updated = sectionsRef.current.map((section) => ({
                    ...section,
                    children: section.children?.map((sub) => ({
                        ...sub,
                        children: sub.children?.map((item) =>
                            item._id === (oldRow as AccordionItem)._id ? { ...item, quantity: newQty } : item
                        ) ?? [],
                    })) ?? [],
                }));
                sectionsRef.current = updated;
                setSections(updated);
            }
        }

        refreshEverything(true);

        return { ...newRow }; //  Ensure a new object is returned
    };

    const updateSubsectionChildren = (sectionsList: AccordionItem[], subsectionId: string, newChildren: AccordionItem[]): AccordionItem[] =>
        sectionsList.map((sec) => ({
            ...sec,
            children: sec.children?.map((sub) => (sub._id === subsectionId ? { ...sub, children: newChildren } : sub)) ?? [],
        }));

    const handleRowOrderChange = (subsectionId: string, currentRows: AccordionItem[]) => (params: { row: AccordionItem; targetIndex: number; oldIndex: number }) => {
        const { oldIndex, targetIndex } = params;
        const rows = [...(currentRows || [])];
        const [removed] = rows.splice(oldIndex, 1);
        if (!removed) return;
        rows.splice(targetIndex, 0, removed);
        const orderedIds = rows.map((r) => r._id);
        Api.requestSession({
            command: 'estimate/reorder_labor_items',
            args: { estimateSubsectionId: subsectionId },
            json: { estimatedLaborIds: orderedIds },
        }).then(() => {
            setSections((prev) => {
                const next = updateSubsectionChildren(prev, subsectionId, rows);
                sectionsRef.current = next;
                return next;
            });
        });
    };

    const handleAddEmptyRow = async (targetId: string, isSubsection: boolean = false, isGroup: boolean = false) => {
        // Determine the subsection ID for the API call
        let subsectionIdForApi: string;
        let sectionHadNoChildren = false;

        if (isSubsection) {
            // targetId is already a subsection ID
            subsectionIdForApi = targetId;
        } else {
            // targetId is a section ID, need to find or use the empty subsection
            const section = sectionsRef.current.find((s) => s._id === targetId);
            if (section && section.children && section.children.length > 0) {
                subsectionIdForApi = section.children[0]._id;
            } else {
                // If no subsection exists, pass the section ID and backend will create one
                subsectionIdForApi = targetId;
                sectionHadNoChildren = true;
            }
        }

        try {
            const response = await Api.requestSession<{insertedId: string}>({
                command: 'estimate/add_custom_labor_item',
                args: isSubsection
                    ? { estimateSubsectionId: subsectionIdForApi, ...(isGroup ? { isGroupRow: 'true' } : {}) }
                    : { estimateSectionId: targetId, ...(isGroup ? { isGroupRow: 'true' } : {}) },
            });

            if (response && response.insertedId) {
                // If the section had no children yet, the backend created a new subsection.
                // Local state has no subsection to patch into, so re-fetch from backend.
                if (sectionHadNoChildren) {
                    await fetchChildren(targetId, 2);
                    return;
                }

                // Create the new empty row with the real ID from backend
                const newEmptyRow: AccordionItem = {
                    _id: response.insertedId,
                    label: '',
                    totalCost: 0,
                    itemFullCode: 'N/A',
                    itemName: '',
                    itemChangableName: '',
                    itemMeasurementUnit: '',
                    quantity: 0,
                    itemChangableAveragePrice: 0,
                    itemAveragePrice: 0,
                    itemWithoutMaterial: 0,
                    materialTotalCost: 0,
                    priceWithMaterial: 0,
                    unitPrice: 0,
                    itemLaborHours: 0,
                    isGroupRow: isGroup,
                };

                setSections((prev) => {
                    return prev.map((section) => {
                        if (isSubsection) {
                            // Adding to a specific subsection
                            if (section.children) {
                                return {
                                    ...section,
                                    children: section.children.map((subsection) => {
                                        if (subsection._id === targetId) {
                                            return {
                                                ...subsection,
                                                children: [...(subsection.children || []), newEmptyRow],
                                            };
                                        }
                                        return subsection;
                                    }),
                                };
                            }
                        } else {
                            // Adding to a section's empty subsection
                            if (section._id === targetId && section.children && section.children.length > 0) {
                                const emptySubsection = section.children[0];
                                return {
                                    ...section,
                                    children: [
                                        {
                                            ...emptySubsection,
                                            children: [...(emptySubsection.children || []), newEmptyRow],
                                        },
                                        ...section.children.slice(1),
                                    ],
                                };
                            }
                        }
                        return section;
                    });
                });
            }
        } catch (error) {
            console.error('Failed to create custom labor item:', error);
        }
    };

    // Recursively gather descendant IDs for an accordion item.
    const getDescendantIds = (item: AccordionItem): string[] => {
        let ids: string[] = [];
        if (item.children) {
            item.children.forEach((child) => {
                ids.push(child._id);
                ids = ids.concat(getDescendantIds(child));
            });
        }
        return ids;
    };

    const syncExpanded = () => setExpandedAccordions([...expandedAccordionsRef.current]);

    const handleAccordionChange = (id: string, level: number) => async (_event: React.SyntheticEvent, isExpanded: boolean) => {
        if (isExpanded) {
            await fetchChildren(id, level);
            expandedAccordionsRef.current = [...expandedAccordionsRef.current, id];
            setAccordionIdShowingStar(id);
        } else {
            if (level === 2) {
                const sectionItem = sectionsRef.current.find((item) => item._id === id);
                if (sectionItem) {
                    const descendantIds = getDescendantIds(sectionItem);
                    expandedAccordionsRef.current = expandedAccordionsRef.current.filter((accId) => accId !== id && !descendantIds.includes(accId));
                } else {
                    expandedAccordionsRef.current = expandedAccordionsRef.current.filter((accId) => accId !== id);
                }
            } else {
                expandedAccordionsRef.current = expandedAccordionsRef.current.filter((accId) => accId !== id);
            }
        }

        syncExpanded();

        console.log(expandedAccordionsRef.current);
    };

    // Helper to map fetched data to your AccardionItem structure (exactly your old code)
    const mapLevelItem = (item: any): AccordionItem => {
        let itemArr = {} as AccordionItem;
        itemArr._id = item._id;
        itemArr.label = item.name;
        itemArr.totalCost = roundNumber(item.totalCost); // from backend
        itemArr.children = [];
        itemArr.isLoading = false;
        itemArr.fullCode = item.fullCode;
        itemArr.itemName = item.itemName;
        itemArr.itemChangableName = item.itemChangableName;
        itemArr.itemFullCode = item.itemFullCode;
        itemArr.companyNameMadeOffer = item.accountName;
        itemArr.quantity = roundToThree(item.quantity);
        itemArr.itemChangableAveragePrice = roundToThree(item.itemChangableAveragePrice);
        itemArr.itemAveragePrice = roundToThree(Number(item.estimateLaborItemData?.[0]?.averagePrice ?? item.itemAveragePrice ?? 0));
        itemArr.itemMeasurementUnit = item.itemMeasurementUnit;
        itemArr.itemLaborHours = item.itemLaborHours; //🔴 TODO: this will need us in version 2 🔴
        itemArr.presentItemOfferAveragePrice = roundToThree(item.presentItemOfferAveragePrice);
        itemArr.priceSource = item.priceSource;
        itemArr.isFixed = item.isFixed === true;
        itemArr.fixedPrice = item.fixedPrice;
        itemArr.isHidden = item.isHidden === true;
        itemArr.isGroupRow = item.isGroupRow === true;
        if (item.groupTotalCost != null) itemArr.groupTotalCost = item.groupTotalCost;
        if (item.groupMaterialCost != null) itemArr.groupMaterialCost = item.groupMaterialCost;
        if (item.groupLaborTotalCost != null) itemArr.groupLaborTotalCost = item.groupLaborTotalCost;
        if (item.groupTotalQuantity != null) itemArr.groupTotalQuantity = item.groupTotalQuantity;
        if (item.groupSumPrice != null) itemArr.groupSumPrice = item.groupSumPrice;
        if (item.groupSumUnitPrice != null) itemArr.groupSumUnitPrice = item.groupSumUnitPrice;
        if (item.itemUnitPrice) {
            console.log('item.itemUnitPrice: ', item.itemUnitPrice, 'item.quantity: ', item.quantity);
            itemArr.itemUnitPrice = roundToThree(item.itemUnitPrice);
            itemArr.itemTotalCost = roundNumber(item.quantity * item.itemUnitPrice);
        }
        const qty1 = item.quantity ?? 0;
        if (itemArr.isGroupRow) {
            itemArr.itemWithoutMaterial = roundNumber((item.groupLaborTotalCost ?? 0) * qty1);
        } else if (qty1 && item.itemChangableAveragePrice) {
            itemArr.itemWithoutMaterial = roundNumber(qty1 * item.itemChangableAveragePrice);
        }

        // if (item.materialTotalCost) {
        const rawMatCost1 = itemArr.isGroupRow ? (item.groupMaterialCost ?? 0) * qty1 : (item.materialTotalCost ?? 0);
        itemArr.materialTotalCost = roundNumber(rawMatCost1);
        if (itemArr.itemWithoutMaterial) {
            itemArr.priceWithMaterial = roundNumber((itemArr.itemWithoutMaterial ?? 0) + rawMatCost1);
            if (itemArr.isGroupRow) {
                if (qty1) itemArr.unitPrice = roundNumber(itemArr.priceWithMaterial / qty1);
            } else if (itemArr.itemLaborHours) {
                itemArr.unitPrice = roundNumber(itemArr.priceWithMaterial / qty1);
            }
        }
        // }

        return itemArr;
    };

    const fetchChildren = async (parentId: string, level: number): Promise<void> => {
        // console.log('Fetching children for parentId:', parentId, 'at level:', level);

        // Set loading state for the current parent item
        // setSections((prevItems) => prevItems.map((item) => (item._id === parentId ? {...item, isLoading: true} : item)));
        sectionsRef.current = sectionsRef.current.map((item) => (item._id === parentId ? { ...item, isLoading: true } : item));
        setSections(sectionsRef.current);

        const fetchedData = await fetchData(parentId, level);
        // console.log('Fetched Data:', fetchedData);

        if (level === 2 && fetchedData.length > 0) {
            const hasNamedSubsection = fetchedData.some((sub) => sub.name.trim() !== '');

            if (!hasNamedSubsection) {
                console.log('No named subsections found, fetching items directly...');

                const emptySubsectionId = fetchedData[0]._id; // Get the empty subsection ID
                const fetchedItems = await fetchData(emptySubsectionId, 3);

                console.log('Fetched Items:', fetchedItems);

                // Create an "empty subsection" to store the items inside
                const emptySubsection: AccordionItem = {
                    _id: emptySubsectionId,
                    label: '',
                    totalCost: 0,
                    children: fetchedItems.map((item) => {
                        // Build the base object
                        const newItem: any = {
                            _id: item._id,
                            label: item.itemChangableName ?? 'Unnamed Item',
                            totalCost: item.totalCost ? roundNumber(item.totalCost) : 0,
                            isLoading: false,
                            fullCode: item.fullCode,
                            itemName: item.itemName,
                            itemChangableName: item.itemChangableName,
                            itemMeasurementUnit: item.itemMeasurementUnit,
                            itemFullCode: item.itemFullCode,
                            companyNameMadeOffer: item.accountName,
                            presentItemOfferAveragePrice: roundToThree(item.presentItemOfferAveragePrice),
                            itemLaborHours: item.itemLaborHours, //🔴 TODO: this will need us in version 2 🔴
                            quantity: roundToThree(item.quantity),
                            itemChangableAveragePrice: roundToThree(item.itemChangableAveragePrice),
                            itemAveragePrice: roundToThree(Number(item.estimateLaborItemData?.[0]?.averagePrice ?? item.itemAveragePrice ?? 0)),
                            priceSource: item.priceSource,
                            isFixed: item.isFixed === true,
                            fixedPrice: item.fixedPrice,
                            isHidden: item.isHidden === true,
                            isGroupRow: item.isGroupRow === true,
                            materialUnitPrice: roundToThree(item.materialUnitPrice),
                            materialQuantity: item.materialQuantity,
                        };

                        // Conditionally add fields if applicable
                        if (item.itemUnitPrice) {
                            console.log('item.itemUnitPrice:', item.itemUnitPrice, 'item.quantity:', item.quantity);
                            newItem.itemUnitPrice = roundToThree(item.itemUnitPrice);
                            newItem.itemTotalCost = roundNumber(item.quantity * item.itemUnitCost);
                        }

                        const qty2 = item.quantity ?? 0;
                        if (item.isGroupRow) {
                            newItem.itemWithoutMaterial = roundNumber((item.groupLaborTotalCost ?? 0) * qty2);
                        } else if (qty2 && item.itemChangableAveragePrice) {
                            newItem.itemWithoutMaterial = roundNumber(qty2 * item.itemChangableAveragePrice);
                        }

                        // if (item.materialTotalCost) {
                        const rawMatCost2 = item.isGroupRow ? (item.groupMaterialCost ?? 0) * qty2 : (item.materialTotalCost ?? 0);
                        newItem.materialTotalCost = roundNumber(rawMatCost2);
                        if (newItem.itemWithoutMaterial) {
                            newItem.priceWithMaterial = roundNumber((newItem.itemWithoutMaterial ?? 0) + rawMatCost2);
                            if (item.isGroupRow) {
                                if (qty2) newItem.unitPrice = roundNumber(newItem.priceWithMaterial / qty2);
                            } else if (newItem.itemLaborHours) {
                                newItem.unitPrice = roundNumber(newItem.priceWithMaterial / qty2);
                            }
                        }
                        if (item.groupTotalCost != null) newItem.groupTotalCost = item.groupTotalCost;
                        if (item.groupMaterialCost != null) newItem.groupMaterialCost = item.groupMaterialCost;
                        if (item.groupLaborTotalCost != null) newItem.groupLaborTotalCost = item.groupLaborTotalCost;
                        if (item.groupTotalQuantity != null) newItem.groupTotalQuantity = item.groupTotalQuantity;
                        if (item.groupSumPrice != null) newItem.groupSumPrice = item.groupSumPrice;
                        if (item.groupSumUnitPrice != null) newItem.groupSumUnitPrice = item.groupSumUnitPrice;
                        // }

                        return newItem;
                    }),
                    isLoading: false,
                };

                // console.log('Empty Subsection with Items:', emptySubsection);

                // Update state by replacing section's children with this new subsection
                // setSections((prevItems) => updateNestedChildren(prevItems, parentId, [emptySubsection], false));

                sectionsRef.current = updateNestedChildren(sectionsRef.current, parentId, [emptySubsection], false);
                setSections(sectionsRef.current);

                return;
            }
        }

        const newData: AccordionItem[] = [] as AccordionItem[];

        fetchedData.forEach((item) => {
            console.log('item', item);
            let itemArr: AccordionItem = {} as AccordionItem;
            itemArr._id = item._id;
            itemArr.label = item.name;
            itemArr.totalCost = roundNumber(item.totalCost);
            itemArr.children = [];
            itemArr.isLoading = false;
            itemArr.fullCode = item.fullCode;
            itemArr.itemName = item.itemName;
            itemArr.itemChangableName = item.itemChangableName;
            itemArr.itemFullCode = item.itemFullCode;
            itemArr.companyNameMadeOffer = item.accountName;
            itemArr.quantity = roundToThree(item.quantity);
            itemArr.itemChangableAveragePrice = roundToThree(item.itemChangableAveragePrice);
            itemArr.itemAveragePrice = roundToThree(Number(item.estimateLaborItemData?.[0]?.averagePrice ?? item.itemAveragePrice ?? 0));
            itemArr.itemMeasurementUnit = item.itemMeasurementUnit;
            itemArr.itemLaborHours = item.itemLaborHours; //🔴 TODO: this will need us in version 2 🔴

            itemArr.presentItemOfferAveragePrice = roundToThree(item.presentItemOfferAveragePrice);
            itemArr.priceSource = item.priceSource;
            itemArr.isFixed = item.isFixed === true;
            itemArr.fixedPrice = item.fixedPrice;
            itemArr.isHidden = item.isHidden === true;
            itemArr.isGroupRow = item.isGroupRow === true;

            if (item.itemUnitPrice) {
                console.log('item.itemUnitPrice: ', item.itemUnitPrice, 'item.quantity: ', item.quantity);
                itemArr.itemUnitPrice = roundToThree(item.itemUnitPrice);
                itemArr.itemTotalCost = roundNumber(item.quantity * item.itemUnitPrice);
            }
            // if (item.materialUnits) {
            //     itemArr.materialUnitPrice = item.materialUnitPrice;
            //     itemArr.materialTotalCost = item.materialQuantity * item.materialUnitPrice;
            // }
            const qty3 = item.quantity ?? 0;
            if (itemArr.isGroupRow) {
                itemArr.itemWithoutMaterial = roundNumber((item.groupLaborTotalCost ?? 0) * qty3);
            } else if (qty3 && item.itemChangableAveragePrice) {
                itemArr.itemWithoutMaterial = roundNumber(qty3 * item.itemChangableAveragePrice);
            }
            // if (item.materialTotalCost) {
            const rawMatCost3 = itemArr.isGroupRow ? (item.groupMaterialCost ?? 0) * qty3 : (item.materialTotalCost ?? 0);
            itemArr.materialTotalCost = roundNumber(rawMatCost3);

            if (itemArr.itemWithoutMaterial) {
                itemArr.priceWithMaterial = roundNumber((itemArr.itemWithoutMaterial ?? 0) + rawMatCost3);
                if (itemArr.isGroupRow) {
                    if (qty3) itemArr.unitPrice = roundNumber(itemArr.priceWithMaterial / qty3);
                } else if (itemArr.itemLaborHours) {
                    itemArr.unitPrice = roundNumber(itemArr.priceWithMaterial / qty3);
                }
            }
            if (item.groupTotalCost != null) itemArr.groupTotalCost = item.groupTotalCost;
            if (item.groupMaterialCost != null) itemArr.groupMaterialCost = item.groupMaterialCost;
            if (item.groupLaborTotalCost != null) itemArr.groupLaborTotalCost = item.groupLaborTotalCost;
            if (item.groupTotalQuantity != null) itemArr.groupTotalQuantity = item.groupTotalQuantity;
            if (item.groupSumPrice != null) itemArr.groupSumPrice = item.groupSumPrice;
            if (item.groupSumUnitPrice != null) itemArr.groupSumUnitPrice = item.groupSumUnitPrice;
            // }

            newData.push(itemArr);
        });

        // setSections((prevItems) => updateNestedChildren(prevItems, parentId, newData, false));
        sectionsRef.current = updateNestedChildren(sectionsRef.current, parentId, newData, false);
        setSections(sectionsRef.current);
    };

    const refreshAllAccordions = async () => {
        // console.log(expandedAccordionsRef.current);
        // console.log(sections);

        // Step 1: Refresh level‑3 (items) for expanded subsections
        const itemsWithUpdatedLevel3 = await Promise.all(
            sectionsRef.current.map(async (item) => {
                if (expandedAccordionsRef.current.includes(item._id) && item.children) {
                    const updatedLevel2Children = await Promise.all(
                        item.children.map(async (subItem) => {
                            if (expandedAccordionsRef.current.includes(subItem._id)) {
                                const fetchedLevel3Data = await fetchData(subItem._id, 3);
                                const level3Items: AccordionItem[] = [];
                                fetchedLevel3Data.forEach((level3Item) => {
                                    level3Items.push(mapLevelItem(level3Item));
                                });
                                return { ...subItem, children: level3Items, isLoading: false };
                            }
                            return subItem;
                        })
                    );
                    return { ...item, children: updatedLevel2Children, isLoading: false };
                }
                return item;
            })
        );

        // Step 2: For each expanded section, re‑fetch its level‑2 data and merge in updated level‑3 children.
        const itemsWithUpdatedLevel2 = await Promise.all(
            itemsWithUpdatedLevel3.map(async (item) => {
                if (expandedAccordionsRef.current.includes(item._id)) {
                    const fetchedLevel2Data = await fetchData(item._id, 2);
                    const newLevel2Items: AccordionItem[] = [];
                    fetchedLevel2Data.forEach((level2Item) => {
                        newLevel2Items.push(mapLevelItem(level2Item));
                    });
                    // For the "empty subsection" case:
                    if (newLevel2Items.length > 0 && newLevel2Items[0].label.trim() === '') {
                        const emptySubsectionId = newLevel2Items[0]._id;
                        const fetchedLevel3Data = await fetchData(emptySubsectionId, 3);
                        const level3Items: AccordionItem[] = [];
                        fetchedLevel3Data.forEach((level3Item) => {
                            level3Items.push(mapLevelItem(level3Item));
                        });
                        newLevel2Items[0].children = level3Items;
                    } else {
                        // For each level‑2 item, if it was previously updated with level‑3 data, merge that back.
                        const mergedLevel2Items = newLevel2Items.map((backendSub) => {
                            const existingSub = item.children?.find((sub) => sub._id === backendSub._id);
                            if (existingSub && existingSub.children && existingSub.children.length > 0) {
                                return { ...backendSub, children: existingSub.children };
                            }
                            return backendSub;
                        });
                        newLevel2Items.splice(0, newLevel2Items.length, ...mergedLevel2Items);
                    }
                    return { ...item, children: newLevel2Items, isLoading: false };
                }
                return item;
            })
        );
        sectionsRef.current = itemsWithUpdatedLevel2;
        setSections(sectionsRef.current);
    };

    // Step 3: Refresh top-level sections (simulate your useEffect)
    const refreshSections = async () => {
        // Fetch new sections data from the backend.
        const fetchedSections = await Api.requestSession<EstimateSectionsApi.ApiEstimateSecttion[]>({
            command: 'estimate/fetch_sections',
            args: { estimateId: props.estimateId },
        });

        // Merge new sections with existing ones to preserve children.
        // setSections((prevItems) =>
        //     fetchedSections.map((section) => {
        //         // Look for the section in the previous state.
        //         const existingSection = prevItems.find((s) => s._id === section._id);
        //         return {
        //             _id: section._id,
        //             label: section.name,
        //             totalCost: section.totalCost ? roundNumber(section.totalCost) : 0,
        //             // If an existing section is found, keep its children; otherwise default to empty.
        //             children: existingSection ? existingSection.children : [],
        //         };
        //     })
        // );

        const prevById = new Map(sectionsRef.current.map((s) => [s._id, s]));

        sectionsRef.current = fetchedSections.map((section) => {
            const existing = prevById.get(section._id);
            return {
                _id: section._id,
                label: section.name,
                totalCost: section.totalCost ? roundNumber(section.totalCost) : 0,
                children: existing?.children ?? [],
            };
        });

        setSections(sectionsRef.current);
    };

    // Combined refresh: first refresh children, then sections.
    const refreshEverything = async (showProgIndic: boolean = true) => {
        if (showProgIndic) {
            setProgIndic(true);
        }

        console.log('refreshing everything');
        console.log(expandedAccordionsRef.current);

        await refreshAllAccordions();
        await refreshSections();

        props.onDataUpdated?.(true);

        GD.pubsub_.dispatch(GD.estimateCostChangedId);

        if (showProgIndic) {
            setProgIndic(false);
        }
    };

    const handleUndo = useCallback(async () => {
        if (undoStack.length === 0) return;
        const entry = undoStack[undoStack.length - 1];
        await Api.requestSession({ command: 'estimate/update_labor_item', args: { estimatedLaborId: entry.id }, json: entry.oldRow });
        setUndoStack(prev => prev.slice(0, -1));
        setRedoStack(prev => [...prev, entry]);
        await refreshEverything(false);
    }, [undoStack, refreshEverything]);

    const handleRedo = useCallback(async () => {
        if (redoStack.length === 0) return;
        const entry = redoStack[redoStack.length - 1];
        await Api.requestSession({ command: 'estimate/update_labor_item', args: { estimatedLaborId: entry.id }, json: entry.newRow });
        setRedoStack(prev => prev.slice(0, -1));
        setUndoStack(prev => [...prev, entry]);
        await refreshEverything(false);
    }, [redoStack, refreshEverything]);

    const refreshEverythingAfterRemovingSecOrSubsec = async (showProgIndic: boolean = true) => {
        if (showProgIndic) {
            setProgIndic(true);
        }

        // 1. Re-fetch the top-level sections.
        const fetchedSections = await Api.requestSession<EstimateSectionsApi.ApiEstimateSecttion[]>({
            command: 'estimate/fetch_sections',
            args: { estimateId: props.estimateId },
        });

        // 2. Build a fresh array of sections with empty children.
        const newItems: AccordionItem[] = fetchedSections.map((section) => ({
            _id: section._id,
            label: section.name,
            totalCost: section.totalCost ? roundNumber(section.totalCost) : 0,
            children: [], // Clear previous children to rebuild fresh
        }));

        // 3. For every section that is currently open, fetch its subsections (level 2)
        // and then, for each fetched subsection, unconditionally fetch its labor items (level 3).
        await Promise.all(
            newItems.map(async (section) => {
                if (expandedAccordionsRef.current.includes(section._id)) {
                    // Fetch level‑2 data (subsections) for this section.
                    const subsData = await fetchData(section._id, 2);
                    const mappedSubs: AccordionItem[] = subsData.map((sub) => mapLevelItem(sub));

                    // For every fetched subsection, always fetch its level‑3 data.
                    await Promise.all(
                        mappedSubs.map(async (sub) => {
                            const laborData = await fetchData(sub._id, 3);
                            const mappedLabor = laborData.map((laborItem) => mapLevelItem(laborItem));
                            sub.children = mappedLabor;
                        })
                    );
                    // Save the freshly built subsections (with their level‑3 children) into this section.
                    section.children = mappedSubs;
                }
            })
        );

        // 4. Update the state with the new items.
        sectionsRef.current = newItems;
        setSections(sectionsRef.current);

        props.onDataUpdated?.(true);
        GD.pubsub_.dispatch(GD.estimateCostChangedId);

        setProgIndic(false);
    };

    const handleCalcMarketPrices = (estimatedLaborIds?: string[]) => {
        setAnchorEl(null);

        confirmDialog(t('Are you sure?')).then((result) => {
            if (result.isConfirmed) {
                setProgIndic(true);
                const body = estimatedLaborIds?.length ? { estimatedLaborIds } : undefined;
                Api.requestSession<any>({
                    command: 'estimate/calc_market_prices',
                    args: { estimateId: props.estimateId },
                    json: body,
                }).then(() => {
                    refreshEverything(true);
                });
            }
        });
    };

    const handleImportMyPrices = (estimatedLaborIds?: string[]) => {
        setAnchorEl(null);

        confirmDialog(t('Import your own prices for selected works?')).then((result) => {
            if (result.isConfirmed) {
                setProgIndic(true);
                const body = estimatedLaborIds?.length ? { estimatedLaborIds } : undefined;
                Api.requestSession<any>({
                    command: 'estimate/import_my_prices',
                    args: { estimateId: props.estimateId },
                    json: body,
                }).then(() => {
                    refreshEverything(true);
                });
                // .finally(() => {
                //     setRemoveLaborEstimateLaborItemId(null);
                //     setEstimatedLaborItemName(null);
                // });

                // }).finally(() => {
                //     // refreshEverythingAfterRemovingSecOrSubsec(true);
                //     refreshEverything(true);
                //     forceUpdate({});
                // });
            }
        });
    };

    const getSelectedLaborIds = useCallback(() => Object.values(selectionByGridKey).flat(), [selectionByGridKey]);

    const findLaborRowById = useCallback((sectionsList: AccordionItem[], id: string): AccordionItem | null => {
        for (const sec of sectionsList) {
            for (const sub of sec.children ?? []) {
                const row = (sub.children ?? []).find((r) => r._id === id);
                if (row) return row;
            }
        }
        return null;
    }, []);

    const getSelectedLaborDetails = useCallback((): { id: string; isHidden: boolean }[] => {
        const ids = Object.values(selectionByGridKey).flat();
        const current = sectionsRef.current;
        return ids.map((id) => {
            const row = findLaborRowById(current, id);
            return { id, isHidden: row?.isHidden === true };
        });
    }, [selectionByGridKey, findLaborRowById]);

    const clearSelection = useCallback(() => {
        setSelectionByGridKey({});
    }, []);

    // Expose methods to parent via ref
    useImperativeHandle(ref, () => ({
        openAddSectionDialog: () => setOpenAddSectionDialog(true),
        openAddGroupDialog: () => setOpenAddGroupDialog(true),
        calcMarketPrices: handleCalcMarketPrices,
        importMyPrices: handleImportMyPrices,
        refreshEverything,
        getSelectedLaborIds,
        getSelectedLaborDetails,
        clearSelection,
        undo: handleUndo,
        redo: handleRedo,
        canUndo: () => undoStack.length > 0,
        canRedo: () => redoStack.length > 0,
    }), [handleCalcMarketPrices, handleImportMyPrices, refreshEverything, getSelectedLaborIds, getSelectedLaborDetails, clearSelection, handleUndo, handleRedo, undoStack, redoStack]);

    if (!sections) {
        return null;
    }

    return (
        <>
            <Stack direction='column' spacing={0} sx={{ mt: 1 }}>
                {sections.map((item) => (
                    <EstimateRootAccordion key={item._id} expanded={expandedAccordions.includes(item._id)} onChange={handleAccordionChange(item._id, 2)}>
                        <EstimateRootAccordionSummary expandIcon={<ExpandMoreIcon />}>
                            <Stack direction='row' width='100%' alignItems='center' flexWrap={{ xs: 'wrap', sm: 'nowrap' }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', flex: { xs: '1 0 calc(100% - 36px)', sm: '1 1 auto' }, minWidth: 0 }}>
                                <SvgIcon viewBox="0 0 24 24" sx={{ fontSize: 18, mr: 1 }}>
                                    <rect x="3" y="2" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                                    <line x1="7" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
                                    <line x1="7" y1="12" x2="13" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
                                    <path fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M10 20v3l2-2 2 2v-3"/>
                                </SvgIcon>
                                <Typography noWrap>{item.label}</Typography>
                                </Box>

                                <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                                <Tooltip title={t('Total Cost')} arrow placement='top'>
                                    <Typography sx={{ whiteSpace: 'nowrap', fontWeight: 'bold' }}>{formatCurrencyRoundedSymbol(item.totalCost)}</Typography>
                                </Tooltip>

                                {session?.user && permissionsSet?.has?.('EST_EDT_INFO') && !props.isOnlyEstInfo && (
                                    <>
                                        {item.children != null &&
                                            (item.children.length === 0 || item.children[0]?.label === '') &&
                                            (permAddFields || !props.isOnlyEstInfo) &&
                                            expandedAccordions.includes(item._id) && (
                                                <Tooltip title={t('Import from Favorites')} arrow placement='top'>
                                                    <IconButton
                                                        component='div'
                                                        onClick={async (e) => {
                                                            e.stopPropagation();
                                                            const res = await Api.requestSession<{ _id: string }>({
                                                                command: 'estimate/ensure_blank_subsection',
                                                                args: { estimateSectionId: item._id },
                                                            });
                                                            const subsectionId = String(res._id);
                                                            await fetchChildren(item._id, 2);
                                                            setShowSubsectionImportDialog(subsectionId);
                                                            setRowIdThatOpenedImportDialog(null);
                                                        }}
                                                    >
                                                        <ImgElement src='/images/icons/toolbar/favourites.svg' sx={{ height: 20 }} />
                                                    </IconButton>
                                                </Tooltip>
                                            )}
                                        {item.children && item.children.length > 0 && item.children[0]?.label !== '' && (permAddFields || !props.isOnlyEstInfo) && (
                                            <Tooltip title={t('Add Subsection')} arrow placement='top'>
                                                <IconButton
                                                    component='div'
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setOpenAddSubsectionDialog(true);
                                                        setOpenAddSubsectionDialogCurrentSectionId(item._id);
                                                    }}
                                                >
                                                    <AddCircleOutlineIcon sx={{ color: '#515151' }} />
                                                </IconButton>
                                            </Tooltip>
                                        )}
                                        <IconButton
                                            component='div'
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setEstimateRenameId(item._id);
                                                setEstimateRenameDialogLabel(item.label);
                                                setEstimateRenameDialogType('section');
                                            }}
                                        >
                                            <EditOutlinedIcon sx={{ color: '#515151' }} />
                                        </IconButton>
                                        <IconButton
                                            component='div'
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onRemove('section', item._id);
                                            }}
                                            sx={{ '&:hover .MuiSvgIcon-root': { color: '#DD0505' } }}
                                        >
                                            <DeleteForeverIcon sx={{ color: '#515151' }} />
                                        </IconButton>
                                    </>
                                )}
                                </Box>
                            </Stack>
                        </EstimateRootAccordionSummary>

                        <EstimateRootAccordionDetails>
                            {item.isLoading ? (
                                <CircularProgress size={24} />
                            ) : item.children && item.children.length > 0 ? (
                                item.children[0]?.label === '' ? ( // ✅ If the first child is an empty subsection, show table inside it
                                    <>
                                        <DataTableComponent
                                            isCellEditable={(params) => {
                                                if (props.isOnlyEstInfo) return false;
                                                const row = params.row as AccordionItem;
                                                if (params.field === 'itemMeasurementUnit') {
                                                    return row.itemFullCode === 'N/A';
                                                }
                                                if (params.field === 'itemChangableAveragePrice' && row.isGroupRow) {
                                                    return false;
                                                }
                                                return true;
                                            }}
                                            sx={{
                                                width: '100%',
                                                mt: 2,
                                                backgroundColor: '#FFFFFF',
                                                '& .MuiDataGrid-root': { backgroundColor: '#FFFFFF' },
                                                '& .MuiDataGrid-row': { backgroundColor: '#FFFFFF' },
                                                '& .MuiDataGrid-row:hover': { backgroundColor: '#E8EFEF !important' },
                                                '& .editableCell': {
                                                    border: '1px solid #00BFFF	', // ✅ Blue border
                                                    borderRadius: '5px',
                                                    // backgroundColor: '#f8f9fa', // Light background
                                                    // transition: 'border 0.3s ease',
                                                },
                                                '& .editableCell:focus-within': {
                                                    // border: '2px solid darkOrange',
                                                },

                                                '& .multilineCell': {
                                                    whiteSpace: 'normal',
                                                    wordWrap: 'break-word',
                                                    lineHeight: '1.4',
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    // justifyContent: 'start',
                                                    paddingTop: '8px',
                                                    paddingBottom: '8px',
                                                },
                                                '& .marketPriceCell': {
                                                    backgroundColor: '#e3f2fd !important', /* visible on both white and grey alternating rows */
                                                },
                                                '& .myPriceCell': {
                                                    backgroundColor: '#fff9c4 !important', /* yellow - builder's own price */
                                                },
                                                '& .MuiDataGrid-row.hiddenRow': {
                                                    opacity: 0.6,
                                                    fontStyle: 'italic',
                                                    backgroundColor: '#ffebee !important', /* light red background */
                                                },
                                                '& .MuiDataGrid-row.hiddenRow .MuiDataGrid-cell': {
                                                    color: 'text.secondary',
                                                    textDecoration: 'line-through',
                                                },
                                            }}
                                            getRowClassName={(params) => (params.row && isHiddenRow(params.row as AccordionItem)) ? 'hiddenRow' : ''}
                                            columns={[
                                                // { field: 'itemFullCode', headerName: 'ID', headerAlign: 'left', width: 80, },
                                                {
                                                    field: 'itemFullCode',
                                                    type: 'actions',
                                                    headerName: 'ID',
                                                    align: 'center',
                                                    width: 90,
                                                    renderCell: (params) => {
                                                        return (
                                                            <Button
                                                                onClick={() => {
                                                                    setEstimatedLaborOfferViewId(params.row._id as string);
                                                                    setEstimatedLaborOfferViewChangableItemName(params.row.itemName as string);
                                                                }}
                                                            >
                                                                {params.value || 'N/A'}
                                                            </Button>
                                                        );
                                                    },
                                                },
                                                {
                                                    field: 'itemChangableName',
                                                    headerName: t('Labor'),
                                                    headerAlign: 'center',
                                                    flex: 1,
                                                    minWidth: 200,
                                                    editable: true,
                                                    cellClassName: 'multilineCell',
                                                },
                                                // { field: 'companyNameMadeOffer', headerName: 'Company Name', headerAlign: 'left', flex: 1 },
                                                {
                                                    field: 'itemLaborHours',
                                                    headerName: t('Work per hour'),
                                                    align: 'center',
                                                    width: 120,
                                                    editable: true,
                                                }, //🔴 TODO: this will need us in version 2 🔴
                                                {
                                                    field: 'itemMeasurementUnit',
                                                    headerName: t('Unit'),
                                                    align: 'center',
                                                    width: 80,
                                                    type: 'singleSelect',
                                                    editable: true,
                                                    valueOptions: measurementUnits,
                                                    cellClassName: (params) => (params.row as AccordionItem).itemFullCode === 'N/A' ? 'editableCell' : '',
                                                },
                                                {
                                                    field: 'quantity',
                                                    headerName: t('Quantity'),
                                                    align: 'center',
                                                    width: 120,
                                                    editable: true,
                                                    cellClassName: 'editableCell',
                                                    renderCell: (params) => {
                                                        const row = params.row as AccordionItem;
                                                        if (row.isGroupRow && (!params.value || params.value === 0)) return <></>;
                                                        return <>{formatCurrencyThree(params.value)}</>;
                                                    },
                                                    renderEditCell: (params) => {
                                                        const row = params.row as AccordionItem;
                                                        if (row.isGroupRow && (!params.value || params.value === 0)) {
                                                            return <GridEditInputCell {...params} value="" />;
                                                        }
                                                        return <GridEditInputCell {...params} />;
                                                    },
                                                },
                                                {
                                                    field: 'itemChangableAveragePrice',
                                                    headerName: t('Price'),
                                                    align: 'center',
                                                    width: 120,
                                                    editable: true,
                                                    cellClassName: (params) => {
                                                        const row = params.row as AccordionItem;
                                                        if (row?.isGroupRow) return '';
                                                        if (row && isMyPriceRow(row)) return 'editableCell myPriceCell';
                                                        if (row && isMarketPriceRow(row)) return 'editableCell marketPriceCell';
                                                        return 'editableCell';
                                                    },
                                                    renderCell: (params) => {
                                                        const row = params.row as AccordionItem;
                                                        if (row.isGroupRow) {
                                                            const total = (row.groupLaborTotalCost || 0) + (row.groupMaterialCost || 0);
                                                            return <>{total ? formatCurrency(total) : null}</>;
                                                        }
                                                        if (!row.isFixed) return <>{formatCurrency(params.value)}</>;
                                                        const isDirty = row.fixedPrice !== undefined && Math.abs((params.value ?? 0) - row.fixedPrice) > 0.001;
                                                        return <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                            <Tooltip title={isDirty ? t('Fix again') : t('Fixed — edits won\'t affect the catalog')} placement="top" arrow>
                                                                <LockOutlinedIcon
                                                                    onClick={(e) => {
                                                                        if (!isDirty) return;
                                                                        e.stopPropagation();
                                                                        Api.requestSession({ command: 'estimate/fix_labor_values', args: { estimateId: props.estimateId }, json: { estimatedLaborIds: [row._id] } })
                                                                            .then(() => refreshEverything(false));
                                                                    }}
                                                                    sx={{ fontSize: 13, color: isDirty ? 'text.disabled' : 'warning.main', flexShrink: 0, cursor: isDirty ? 'pointer' : 'default' }}
                                                                />
                                                            </Tooltip>
                                                            {formatCurrency(params.value)}
                                                        </Box>;
                                                    },
                                                },
                                                {
                                                    field: 'itemWithoutMaterial',
                                                    headerName: t('Without material'),
                                                    align: 'center',
                                                    width: 160,
                                                    renderCell: (params) => {
                                                        return <>{formatCurrency(params.value)}</>;
                                                    },
                                                },
                                                {
                                                    field: 'materialTotalCost',
                                                    headerName: t('Material Cost'),
                                                    align: 'center',
                                                    width: 160,
                                                    renderCell: (params) => {
                                                        return <>{formatCurrency(params.value)}</>;
                                                    },
                                                },
                                                {
                                                    field: 'priceWithMaterial',
                                                    headerName: t('Price with material'),
                                                    align: 'center',
                                                    width: 160,
                                                    renderCell: (params) => {
                                                        return <>{formatCurrency(params.value)}</>;
                                                    },
                                                },
                                                {
                                                    field: 'unitPrice',
                                                    headerName: t('Unit Price'),
                                                    align: 'center',
                                                    width: 160,
                                                    renderCell: (params) => {
                                                        return <>{formatCurrency(params.value)}</>;
                                                    },
                                                },

                                                //🔴 TODO: this will need us in version 2 🔴

                                                // {
                                                //     field: 'presentItemOfferAveragePrice',
                                                //     headerName: 'Average Price',
                                                //     width: 120,
                                                //     renderCell: (cell) => {
                                                //         if (cell.value) {
                                                //             if (cell.row.itemAveragePrice) {
                                                //                 if (cell.row.itemAveragePrice - cell.value < 0) {
                                                //                     return (
                                                //                         <Box sx={{ display: 'flex' }}>
                                                //                             <IconButton>
                                                //                                 <NorthEastIcon sx={{ color: 'red' }} />
                                                //                             </IconButton>
                                                //                             {cell.value}
                                                //                         </Box>
                                                //                     );
                                                //                 } else if (cell.row.itemAveragePrice - cell.value > 0) {
                                                //                     return (
                                                //                         <Box sx={{ display: 'flex' }}>
                                                //                             <IconButton>
                                                //                                 <SouthWestIcon sx={{ color: 'green' }} />
                                                //                             </IconButton>
                                                //                             {cell.value}
                                                //                         </Box>
                                                //                     );
                                                //                 } else {
                                                //                     return (
                                                //                         <Box sx={{ display: 'flex' }}>
                                                //                             <IconButton>
                                                //                                 <VerticalAlignCenterIcon sx={{ color: 'yellow' }} />
                                                //                             </IconButton>
                                                //                             {cell.value}
                                                //                         </Box>
                                                //                     );
                                                //                 }
                                                //             }
                                                //             return <>{cell.value}</>;
                                                //         } else {
                                                //             return <></>;
                                                //         }
                                                //     },
                                                // }, // width: 600 },
                                                {
                                                    field: 'addMaterial',
                                                    type: 'actions',
                                                    headerName: t('Materials'),
                                                    width: 140,
                                                    renderCell: (cell) => {
                                                        const isGroup = (cell.row as AccordionItem).isGroupRow;
                                                        if (props.isOnlyEstInfo && isGroup) return null;
                                                        return (
                                                            <>
                                                                {isGroup ? (
                                                                    <Tooltip title="Ավելացնել խմբի մեջ" arrow placement='top'>
                                                                        <IconButton
                                                                            onClick={() => {
                                                                                setEstimatedLaborItemId(cell.row._id as string);
                                                                                setEstimatedLaborItemName(cell.row.itemChangableName as string);
                                                                                setOpenAsGroupRow(true);
                                                                                setCurrentSectionId(item._id);
                                                                                setCurrentSubsectionId(item.children?.[0]?._id ?? null);
                                                                                setOpenAddOfferDialogTypeWithouSubsection('labor');
                                                                            }}
                                                                        >
                                                                            <WorkspacesOutlinedIcon sx={{ color: '#FF9D00', fontSize: materialIconHeight }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                ) : (
                                                                    <Tooltip title={props.isOnlyEstInfo ? t('Materials') : "Ավելացնել նյութ"} arrow placement='top'>
                                                                        <IconButton
                                                                            onClick={(event: React.MouseEvent<HTMLElement>) => {
                                                                                setEstimatedLaborItemId(cell.row._id);
                                                                                setOpenAddOfferDialogTypeWithouSubsection('material');
                                                                                setEstimatedLaborItemName(cell.row.itemChangableName);
                                                                                setCurrentSectionId(item._id);
                                                                                setCurrentSubsectionId(item.children?.[0]?._id ?? null);
                                                                            }}
                                                                        >
                                                                            <ImgElement src='/images/icons/material.svg' sx={{ height: materialIconHeight }} />
                                                                        </IconButton>
                                                                    </Tooltip>
                                                                )}
                                                            </>
                                                        );
                                                    },
                                                }, // width: 600 },
                                                {
                                                    field: 'info',
                                                    type: 'actions',
                                                    // headerName: t('Details'),
                                                    width: 40,
                                                    renderCell: (cell) => {
                                                        if (props.isOnlyEstInfo) return null;
                                                        return (
                                                            <>
                                                                {/* <IconButton onClick={() => setCompanyDetailsId(cell.id as string)}> */}
                                                                <IconButton
                                                                    onClick={(event: React.MouseEvent<HTMLElement>) => {
                                                                        // setAccountDetailsId(cell.id as string)

                                                                        console.log('esitmate cell', cell);
                                                                        setEstimatedLaborItemName(cell.row.itemChangableName as string);
                                                                        setEstimatedLaborItemDetailsId(cell.row._id as string);
                                                                        handleClick(event);
                                                                    }}
                                                                >
                                                                    <MoreVertIcon />
                                                                </IconButton>
                                                            </>
                                                        );
                                                    },
                                                }, // width: 600 },
                                            ]}
                                            rows={item.children?.[0]?.children ?? []} // ✅ Show items from the empty subsection
                                            getRowId={(row) => row?._id ?? crypto.randomUUID()}
                                            rowReordering
                                            onRowOrderChange={handleRowOrderChange(item.children?.[0]?._id ?? '', item.children?.[0]?.children ?? []) as any}
                                            checkboxSelection={props.selectMode === true}
                                            rowSelectionModel={{
                                                type: 'include',
                                                ids: new Set(selectionByGridKey[`${item._id}_empty`] ?? []),
                                            }}
                                            onRowSelectionModelChange={(newModel) => {
                                                const m = newModel as { type?: string; ids?: Set<string> };
                                                const allRowIds = (item.children?.[0]?.children ?? []).map((r: any) => r._id).filter(Boolean) as string[];
                                                const selected = m.type === 'exclude'
                                                    ? allRowIds.filter(id => !(m.ids ?? new Set()).has(id))
                                                    : Array.from(m.ids ?? []);
                                                setSelectionByGridKey((prev) => ({ ...prev, [`${item._id}_empty`]: selected }));
                                            }}
                                            processRowUpdate={handleUpdateRow} // Handle updates
                                            onProcessRowUpdateError={(error) => console.error('Error updating row:', error)} // ✅ Handle errors
                                            getRowHeight={({ model }) => makeMultilineTableCell(model.itemChangableName as string)}
                                        />

                                        {(permAddFields || !props.isOnlyEstInfo) && (
                                            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2, pb: 2, pr: 2 }}>
                                                <Button
                                                    variant='outlined'
                                                    onClick={() => handleAddEmptyRow(item._id)}
                                                >
                                                    {t('Add Empty Row')}
                                                </Button>
                                                <Button
                                                    variant='outlined'
                                                    sx={{ color: '#FF9D00', borderColor: '#FF9D00', '&:hover': { borderColor: '#FF9D00', background: 'rgba(255,157,0,0.06)' } }}
                                                    onClick={() => handleAddEmptyRow(item.children?.[0]?._id ?? item._id, true, true)}
                                                >
                                                    {t('Create Group')}
                                                </Button>
                                                <Button
                                                    variant='contained'
                                                    onClick={() => {
                                                        setOpenAsGroupRow(false);
                                                        setOpenAddOfferDialogTypeWithouSubsection('labor');
                                                        setCurrentSectionId(item._id);
                                                    }}
                                                >
                                                    {t('add labor')}
                                                </Button>
                                            </Box>
                                        )}

                                        {estimatedLaborItemDetailsId && (
                                            <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
                                                <MenuItem
                                                    onClick={() => {
                                                        handleEditLabor(estimatedLaborItemDetailsId);
                                                    }}
                                                >
                                                    {t('Edit Labor')}
                                                </MenuItem>
                                                <MenuItem
                                                    onClick={() => {
                                                        handleRemoveLabor(estimatedLaborItemDetailsId);
                                                    }}
                                                >
                                                    {t('Remove')}
                                                </MenuItem>
                                            </Menu>
                                        )}
                                    </>
                                ) : (
                                    item.children.map((child) =>
                                        child.children ? (
                                            <Accordion
                                                key={child._id}
                                                expanded={expandedAccordionsRef.current.includes(child._id)}
                                                onChange={handleAccordionChange(child._id, 3)}
                                                sx={{ backgroundColor: 'transparent', boxShadow: 'none', '&::before': { display: 'none' } }}
                                            >
                                                <AccordionSummary
                                                    sx={{
                                                        display: 'flex',
                                                        flexDirection: 'row-reverse',
                                                        alignItems: 'center',
                                                        gap: '8px',
                                                        paddingLeft: '30px',
                                                        '&:hover': { backgroundColor: '#E8EFEF' },
                                                        '& .MuiAccordionSummary-content': { margin: 0 },
                                                        '& .MuiAccordionSummary-content.Mui-expanded': { margin: 0 },
                                                    }}
                                                    expandIcon={<ExpandMoreIcon />}
                                                >
                                                    <Stack direction='row' width='100%' alignItems='center' flexWrap={{ xs: 'wrap', sm: 'nowrap' }}>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', flex: { xs: '1 0 calc(100% - 36px)', sm: '1 1 auto' }, minWidth: 0 }}>
                                                        <SvgIcon viewBox="0 0 24 24" sx={{ fontSize: 18, mr: 1 }}>
                                                            {/* Book outline with rounded corners */}
                                                            <rect x="3" y="2" width="18" height="18" rx="3" fill="none" stroke="currentColor" strokeWidth="1.5"/>
                                                            {/* Horizontal lines inside */}
                                                            <line x1="7" y1="8" x2="17" y2="8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
                                                            <line x1="7" y1="12" x2="13" y2="12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.6"/>
                                                            {/* Bookmark ribbon at bottom center */}
                                                            <path fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" d="M10 20v3l2-2 2 2v-3"/>
                                                        </SvgIcon>
                                                        <Typography noWrap>{child.label}</Typography>
                                                        </Box>
                                                        <Box sx={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                                                        <Tooltip title={t('Total Cost')} arrow placement='top'>
                                                            <Typography sx={{ whiteSpace: 'nowrap', fontWeight: 'bold' }}>{formatCurrencyRoundedSymbol(child.totalCost)}</Typography>
                                                        </Tooltip>
                                                        {session?.user && permissionsSet?.has?.('EST_EDT_INFO') && !props.isOnlyEstInfo && (
                                                            <>
                                                                {(permAddFields || !props.isOnlyEstInfo) &&
                                                                    expandedAccordions.includes(child._id) && (
                                                                        <Tooltip title={t('Import from Favorites')} arrow placement='top'>
                                                                            <IconButton
                                                                                component='div'
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    setShowSubsectionImportDialog(child._id);
                                                                                    setRowIdThatOpenedImportDialog(null);
                                                                                }}
                                                                            >
                                                                                <ImgElement src='/images/icons/toolbar/favourites.svg' sx={{ height: 20 }} />
                                                                            </IconButton>
                                                                        </Tooltip>
                                                                    )}
                                                                <IconButton
                                                                    component='div'
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setEstimateRenameId(child._id);
                                                                        setEstimateRenameDialogLabel(child.label);
                                                                        setEstimateRenameDialogType('subsection');
                                                                    }}
                                                                >
                                                                    <EditOutlinedIcon sx={{ color: '#515151' }} />
                                                                </IconButton>
                                                                <IconButton
                                                                    component='div'
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        onRemove('subsection', child._id);
                                                                    }}
                                                                    sx={{ '&:hover .MuiSvgIcon-root': { color: '#DD0505' } }}
                                                                >
                                                                    <DeleteForeverIcon sx={{ color: '#515151' }} />
                                                                </IconButton>
                                                            </>
                                                        )}
                                                        </Box>
                                                    </Stack>
                                                </AccordionSummary>

                                                <AccordionDetails>
                                                    {child.isLoading ? (
                                                        <CircularProgress size={24} />
                                                    ) : (
                                                        <>
                                                            <DataTableComponent
                                                                isCellEditable={(params) => {
                                                                    if (props.isOnlyEstInfo) return false;
                                                                    const row = params.row as AccordionItem;
                                                                    if (params.field === 'itemMeasurementUnit') {
                                                                        return row.itemFullCode === 'N/A';
                                                                    }
                                                                    if (params.field === 'itemChangableAveragePrice' && row.isGroupRow) {
                                                                        return false;
                                                                    }
                                                                    return true;
                                                                }}
                                                                sx={{
                                                                    width: '100%',
                                                                    backgroundColor: '#FFFFFF',
                                                                    '& .MuiDataGrid-root': { backgroundColor: '#FFFFFF' },
                                                                    '& .MuiDataGrid-row': { backgroundColor: '#FFFFFF' },
                                                                    '& .MuiDataGrid-row:hover': { backgroundColor: '#E8EFEF !important' },
                                                                    '& .editableCell': {
                                                                        border: '1px solid #00BFFF	', // ✅ Blue border
                                                                        borderRadius: '5px',
                                                                        // backgroundColor: '#f8f9fa', // Light background
                                                                        // transition: 'border 0.3s ease',
                                                                    },
                                                                    '& .editableCell:focus-within': {
                                                                        // border: '2px solid darkOrange',
                                                                    },

                                                                    // '& .MuiDataGrid-cell': {
                                                                    //     whiteSpace: 'nowrap',
                                                                    //     overflow: 'hidden',
                                                                    //     textOverflow: 'ellipsis',
                                                                    // },

                                                                    '& .multilineCell': {
                                                                        whiteSpace: 'normal',
                                                                        wordWrap: 'break-word',
                                                                        lineHeight: '1.4',
                                                                        display: 'flex',
                                                                        alignItems: 'center',
                                                                        // justifyContent: 'start',
                                                                        paddingTop: '8px',
                                                                        paddingBottom: '8px',
                                                                    },
                                                                    '& .marketPriceCell': {
                                                                        backgroundColor: '#e3f2fd !important', /* visible on both white and grey alternating rows */
                                                                    },
                                                                    '& .myPriceCell': {
                                                                        backgroundColor: '#fff9c4 !important', /* yellow - builder's own price */
                                                                    },
                                                                    '& .MuiDataGrid-row.hiddenRow': {
                                                                        opacity: 0.6,
                                                                        fontStyle: 'italic',
                                                                        backgroundColor: '#ffebee !important', /* light red background */
                                                                    },
                                                                    '& .MuiDataGrid-row.hiddenRow .MuiDataGrid-cell': {
                                                                        color: 'text.secondary',
                                                                        textDecoration: 'line-through',
                                                                    },
                                                                }}
                                                                getRowClassName={(params) => (params.row && isHiddenRow(params.row as AccordionItem)) ? 'hiddenRow' : ''}
                                                                columns={[
                                                                    // { field: 'itemFullCode', headerName: 'ID', headerAlign: 'left', width: 80 },
                                                                    {
                                                                        field: 'itemFullCode',
                                                                        type: 'actions',
                                                                        headerName: 'ID',
                                                                        headerAlign: 'left',
                                                                        width: 80,
                                                                        renderCell: (params) => {
                                                                            return (
                                                                                <Button
                                                                                    onClick={() => {
                                                                                        console.log('Cell Value:', params.value);
                                                                                        setEstimatedLaborOfferViewId(params.row._id as string);
                                                                                        setEstimatedLaborOfferViewChangableItemName(
                                                                                            params.row.itemChangableName as string
                                                                                        );
                                                                                    }}
                                                                                >
                                                                                    {params.value || 'N/A'}
                                                                                </Button>
                                                                            );
                                                                        },
                                                                        disableColumnMenu: true,
                                                                    },
                                                                    {
                                                                        field: 'itemChangableName',
                                                                        headerName: t('Labor'),
                                                                        headerAlign: 'left',
                                                                        flex: 1,
                                                                        minWidth: 200,
                                                                        editable: true,
                                                                        disableColumnMenu: true,
                                                                        cellClassName: 'multilineCell',
                                                                    },
                                                                    // { field: 'companyNameMadeOffer', headerName: 'Company Name', headerAlign: 'left', flex: 1 },
                                                                    {
                                                                        field: 'itemLaborHours',
                                                                        headerName: t('Work per hour'),
                                                                        headerAlign: 'left',
                                                                        width: 120,
                                                                        editable: true,
                                                                        disableColumnMenu: true,
                                                                    }, //🔴 TODO: this will need us in version 2 🔴
                                                                    {
                                                                        field: 'itemMeasurementUnit',
                                                                        headerName: t('Unit'),
                                                                        headerAlign: 'left',
                                                                        width: 80,
                                                                        type: 'singleSelect',
                                                                        editable: true,
                                                                        valueOptions: measurementUnits,
                                                                        disableColumnMenu: true,
                                                                        cellClassName: (params) => (params.row as AccordionItem).itemFullCode === 'N/A' ? 'editableCell' : '',
                                                                    },
                                                                    {
                                                                        field: 'quantity',
                                                                        headerName: t('Quantity'),
                                                                        headerAlign: 'left',
                                                                        width: 120,
                                                                        editable: true,
                                                                        cellClassName: 'editableCell',
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            const row = params.row as AccordionItem;
                                                                            if (row.isGroupRow && (!params.value || params.value === 0)) return <></>;
                                                                            return <>{formatCurrencyThree(params.value)}</>;
                                                                        },
                                                                        renderEditCell: (params) => {
                                                                            const row = params.row as AccordionItem;
                                                                            if (row.isGroupRow && (!params.value || params.value === 0)) {
                                                                                return <GridEditInputCell {...params} value="" />;
                                                                            }
                                                                            return <GridEditInputCell {...params} />;
                                                                        },
                                                                    },
                                                                    {
                                                                        field: 'itemChangableAveragePrice',
                                                                        headerName: t('Price'),
                                                                        headerAlign: 'left',
                                                                        width: 120,
                                                                        editable: true,
                                                                        cellClassName: (params) => {
                                                                            const row = params.row as AccordionItem;
                                                                            if (row?.isGroupRow) return '';
                                                                            if (row && isMyPriceRow(row)) return 'editableCell myPriceCell';
                                                                            if (row && isMarketPriceRow(row)) return 'editableCell marketPriceCell';
                                                                            return 'editableCell';
                                                                        },
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            const row = params.row as AccordionItem;
                                                                            if (row.isGroupRow) {
                                                                                const total = (row.groupLaborTotalCost || 0) + (row.groupMaterialCost || 0);
                                                                                return <>{total ? formatCurrency(total) : null}</>;
                                                                            }
                                                                            if (!row.isFixed) return <>{formatCurrency(params.value)}</>;
                                                                            const isDirty = row.fixedPrice !== undefined && Math.abs((params.value ?? 0) - row.fixedPrice) > 0.001;
                                                                            return <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                                                                                <Tooltip title={isDirty ? t('Fix again') : t('Fixed — edits won\'t affect the catalog')} placement="top" arrow>
                                                                                    <LockOutlinedIcon
                                                                                        onClick={(e) => {
                                                                                            if (!isDirty) return;
                                                                                            e.stopPropagation();
                                                                                            Api.requestSession({ command: 'estimate/fix_labor_values', args: { estimateId: props.estimateId }, json: { estimatedLaborIds: [row._id] } })
                                                                                                .then(() => refreshEverything(false));
                                                                                        }}
                                                                                        sx={{ fontSize: 13, color: isDirty ? 'text.disabled' : 'warning.main', flexShrink: 0, cursor: isDirty ? 'pointer' : 'default' }}
                                                                                    />
                                                                                </Tooltip>
                                                                                {formatCurrency(params.value)}
                                                                            </Box>;
                                                                        },
                                                                    },
                                                                    {
                                                                        field: 'itemWithoutMaterial',
                                                                        headerName: t('Without material'),
                                                                        headerAlign: 'center',
                                                                        align: 'center',
                                                                        width: 160,
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            return <>{formatCurrency(params.value)}</>;
                                                                        },
                                                                    },
                                                                    {
                                                                        field: 'materialTotalCost',
                                                                        headerName: t('Material Cost'),
                                                                        headerAlign: 'center',
                                                                        align: 'center',
                                                                        width: 160,
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            return <>{formatCurrency(params.value)}</>;
                                                                        },
                                                                    },
                                                                    {
                                                                        field: 'priceWithMaterial',
                                                                        headerName: t('Price with material'),
                                                                        headerAlign: 'center',
                                                                        align: 'center',
                                                                        width: 160,
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            return <>{formatCurrency(params.value)}</>;
                                                                        },
                                                                    },
                                                                    {
                                                                        field: 'unitPrice',
                                                                        headerName: t('Unit Price'),
                                                                        headerAlign: 'center',
                                                                        align: 'center',
                                                                        width: 160,
                                                                        disableColumnMenu: true,
                                                                        renderCell: (params) => {
                                                                            return <>{formatCurrency(params.value)}</>;
                                                                        },
                                                                    },

                                                                    //🔴 TODO: this will need us in version 2 🔴

                                                                    // {
                                                                    //     field: 'presentItemOfferAveragePrice',
                                                                    //     headerName: 'Average Price',
                                                                    //     width: 120,
                                                                    //     renderCell: (cell) => {
                                                                    //         if (cell.value) {
                                                                    //             if (cell.row.itemAveragePrice) {
                                                                    //                 if (cell.row.itemAveragePrice - cell.value < 0) {
                                                                    //                     return (
                                                                    //                         <Box sx={{ display: 'flex' }}>
                                                                    //                             <IconButton>
                                                                    //                                 <NorthEastIcon sx={{ color: 'red' }} />
                                                                    //                             </IconButton>
                                                                    //                             {cell.value}
                                                                    //                         </Box>
                                                                    //                     );
                                                                    //                 } else if (cell.row.itemAveragePrice - cell.value > 0) {
                                                                    //                     return (
                                                                    //                         <Box sx={{ display: 'flex' }}>
                                                                    //                             <IconButton>
                                                                    //                                 <SouthWestIcon sx={{ color: 'green' }} />
                                                                    //                             </IconButton>
                                                                    //                             {cell.value}
                                                                    //                         </Box>
                                                                    //                     );
                                                                    //                 } else {
                                                                    //                     return (
                                                                    //                         <Box sx={{ display: 'flex' }}>
                                                                    //                             <IconButton>
                                                                    //                                 <VerticalAlignCenterIcon sx={{ color: 'yellow' }} />
                                                                    //                             </IconButton>
                                                                    //                             {cell.value}
                                                                    //                         </Box>
                                                                    //                     );
                                                                    //                 }
                                                                    //             }
                                                                    //             return <>{cell.value}</>;
                                                                    //         } else {
                                                                    //             return <></>;
                                                                    //         }
                                                                    //     },
                                                                    // }, // width: 600 },
                                                                    {
                                                                        field: 'addMaterial',
                                                                        type: 'actions',
                                                                        headerName: t('Materials'),
                                                                        width: 140,
                                                                        renderCell: (cell) => {
                                                                            const isGroup = (cell.row as AccordionItem).isGroupRow;
                                                                            if (props.isOnlyEstInfo && isGroup) return null;
                                                                            return (
                                                                                <>
                                                                                    {isGroup ? (
                                                                                        <Tooltip title="Ավելացնել խմբի մեջ" arrow placement='top'>
                                                                                            <IconButton
                                                                                                onClick={() => {
                                                                                                    setSelectedChildId(child._id);
                                                                                                    setEstimatedLaborItemId(cell.row._id as string);
                                                                                                    setCurrentSubsectionId(child._id);
                                                                                                    setEstimatedLaborItemName(cell.row.itemChangableName as string);
                                                                                                    setOpenAsGroupRow(true);
                                                                                                    setOpenAddOfferDialogType('labor');
                                                                                                }}
                                                                                            >
                                                                                                <WorkspacesOutlinedIcon sx={{ color: '#FF9D00', fontSize: materialIconHeight }} />
                                                                                            </IconButton>
                                                                                        </Tooltip>
                                                                                    ) : (
                                                                                        <Tooltip title={props.isOnlyEstInfo ? t('Materials') : "Ավելացնել նյութ"} arrow placement='top'>
                                                                                            <IconButton
                                                                                                onClick={() => {
                                                                                                    setSelectedChildId(child._id);
                                                                                                    setEstimatedLaborItemId(cell.row._id as string);
                                                                                                    setOpenAddOfferDialogType('material');
                                                                                                    setEstimatedLaborItemName(cell.row.itemChangableName as string);
                                                                                                }}
                                                                                            >
                                                                                                <ImgElement src='/images/icons/material.svg' sx={{ height: materialIconHeight }} />
                                                                                            </IconButton>
                                                                                        </Tooltip>
                                                                                    )}
                                                                                </>
                                                                            );
                                                                        },
                                                                    }, // width: 600 },
                                                                    {
                                                                        field: 'info',
                                                                        type: 'actions',
                                                                        // headerName: t('Details'),
                                                                        width: 40,
                                                                        renderCell: (cell) => {
                                                                            if (props.isOnlyEstInfo) return null;
                                                                            return (
                                                                                <>
                                                                                    <IconButton
                                                                                        onClick={(event: React.MouseEvent<HTMLElement>) => {
                                                                                            setEstimatedLaborItemName(cell.row.itemChangableName as string);
                                                                                            setEstimatedLaborItemDetailsId(cell.row._id as string);
                                                                                            handleClick(event);
                                                                                        }}
                                                                                    >
                                                                                        <MoreVertIcon />
                                                                                    </IconButton>
                                                                                </>
                                                                            );
                                                                        },
                                                                    }, // width: 600 },
                                                                ]}
                                                                rows={child.children}
                                                                getRowId={(row) => row?._id ?? crypto.randomUUID()}
                                                                rowReordering
                                                                onRowOrderChange={handleRowOrderChange(child._id, child.children ?? []) as any}
                                                                checkboxSelection={props.selectMode === true}
                                                                rowSelectionModel={{
                                                                    type: 'include',
                                                                    ids: new Set(selectionByGridKey[child._id] ?? []),
                                                                }}
                                                                onRowSelectionModelChange={(newModel) => {
                                                                    const m = newModel as { type?: string; ids?: Set<string> };
                                                                    const allRowIds = (child.children ?? []).map((r: any) => r._id).filter(Boolean) as string[];
                                                                    const selected = m.type === 'exclude'
                                                                        ? allRowIds.filter(id => !(m.ids ?? new Set()).has(id))
                                                                        : Array.from(m.ids ?? []);
                                                                    setSelectionByGridKey((prev) => ({ ...prev, [child._id]: selected }));
                                                                }}
                                                                processRowUpdate={handleUpdateRow} // Handle updates
                                                                onProcessRowUpdateError={(error) => console.error('Error updating row:', error)} // ✅ Handle errors
                                                                getRowHeight={({ model }) => makeMultilineTableCell(model.itemChangableName as string)}
                                                            />
                                                            {(permAddFields || !props.isOnlyEstInfo) && (
                                                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 1, mt: 2, pb: 2, pr: 2 }}>
                                                                    <Button
                                                                        variant='outlined'
                                                                        onClick={() => handleAddEmptyRow(child._id, true)}
                                                                    >
                                                                        {t('Add Empty Row')}
                                                                    </Button>
                                                                    <Button
                                                                        variant='outlined'
                                                                        sx={{ color: '#FF9D00', borderColor: '#FF9D00', '&:hover': { borderColor: '#FF9D00', background: 'rgba(255,157,0,0.06)' } }}
                                                                        onClick={() => handleAddEmptyRow(child._id, true, true)}
                                                                    >
                                                                        {t('Create Group')}
                                                                    </Button>
                                                                    <Button
                                                                        variant='contained'
                                                                        onClick={() => {
                                                                            setOpenAsGroupRow(false);
                                                                            setOpenAddOfferDialogType('labor');
                                                                            setSelectedChildId(child._id);
                                                                            setCurrentSubsectionId(child._id);
                                                                        }}
                                                                    >
                                                                        {t('add labor')}
                                                                    </Button>
                                                                </Box>
                                                            )}

                                                            {estimatedLaborItemDetailsId && (
                                                                <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleClose}>
                                                                    <MenuItem
                                                                        onClick={() => {
                                                                            handleEditLabor(estimatedLaborItemDetailsId);
                                                                        }}
                                                                    >
                                                                        {t('Edit Labor')}
                                                                    </MenuItem>
                                                                    <MenuItem
                                                                        onClick={() => {
                                                                            handleRemoveLabor(estimatedLaborItemDetailsId);
                                                                        }}
                                                                    >
                                                                        {t('Remove')}
                                                                    </MenuItem>
                                                                </Menu>
                                                            )}
                                                        </>
                                                    )}
                                                </AccordionDetails>
                                            </Accordion>
                                        ) : null
                                    )
                                )
                            ) : (
                                <>
                                    {(permAddFields || !props.isOnlyEstInfo) && (
                                        <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1, mt: 2, pb: 2, pr: 2 }}>
                                            <Button
                                                variant='outlined'
                                                sx={{ height: 40 }}
                                                onClick={() => handleAddEmptyRow(item._id)}
                                            >
                                                {t('Add Empty Row')}
                                            </Button>
                                            <Button
                                                variant='outlined'
                                                sx={{ height: 40, color: '#FF9D00', borderColor: '#FF9D00', '&:hover': { borderColor: '#FF9D00', background: 'rgba(255,157,0,0.06)' } }}
                                                onClick={() => handleAddEmptyRow(item._id, false, true)}
                                            >
                                                {t('Create Group')}
                                            </Button>
                                            <Button
                                                fullWidth
                                                onClick={() => {
                                                    setOpenAddSubsectionDialog(true);
                                                    setOpenAddSubsectionDialogCurrentSectionId(item._id);
                                                }}
                                                sx={{
                                                    width: 250,
                                                    height: 40,
                                                    border: `1px dashed ${mainIconColor}`,
                                                    color: mainIconColor,
                                                    // border: '1px dashed rgba(151, 71, 255)',
                                                    // color: 'rgba(151, 71, 255)',
                                                    // background: 'rgba(151, 71, 255, 0.04)',
                                                }}
                                            >
                                                {t('Add Subsection')}
                                            </Button>
                                            <Button
                                                variant='contained'
                                                sx={{ height: 40 }}
                                                onClick={() => {
                                                    setOpenAddOfferDialogTypeWithouSubsection('labor');
                                                    setCurrentSectionId(item._id);
                                                }}
                                            >
                                                {t('add labor')}
                                            </Button>
                                        </Box>
                                    )}
                                </>
                            )}

                        </EstimateRootAccordionDetails>
                    </EstimateRootAccordion>
                ))}

                <ProgressIndicator show={progIndic} background='backdrop' />
            </Stack>

            {openAddOfferDialogType && (
                <>
                    {openAddOfferDialogType === 'material' ? (
                        <MaterialsTwoPartDialog
                            offerType={openAddOfferDialogType}
                            isEstimation={true}
                            estimatedLaborName={estimatedLaborItemName}
                            estimateSubsectionId={currentSubsectionId}
                            estimatedLaborId={estimatedLaborItemId}
                            readOnly={props.isOnlyEstInfo}
                            onConfirm={() => {
                                refreshEverything(false);
                            }}
                            onClose={() => {
                                setOpenAddOfferDialogType(null);
                                setSelectedChildId(null);
                                setCurrentSubsectionId(null);
                                setCurrentSectionId(null);
                            }}
                        />
                    ) : (
                        <UserPageAddEstimateItemDialog
                            offerType={openAddOfferDialogType}
                            isEstimation={true}
                            estimateSubsectionId={currentSubsectionId}
                            estimatedLaborId={estimatedLaborItemId}
                            isGroupRow={openAsGroupRow}
                            onConfirm={() => {
                                refreshEverything(false);
                            }}
                            onClose={() => {
                                setOpenAddOfferDialogType(null);
                                setOpenAsGroupRow(false);
                                setSelectedChildId(null);
                                setCurrentSubsectionId(null);
                                setCurrentSectionId(null);
                            }}
                        />
                    )}
                </>
            )}

            {openAddOfferDialogTypeWithouSubsection && (
                <>
                    {openAddOfferDialogTypeWithouSubsection === 'material' ? (
                        <MaterialsTwoPartDialog
                            offerType={openAddOfferDialogTypeWithouSubsection}
                            isEstimation={true}
                            estimateSectionId={currentSectionId}
                            estimateSubsectionId={currentSubsectionId}
                            estimatedLaborId={estimatedLaborItemId}
                            estimatedLaborName={estimatedLaborItemName}
                            readOnly={props.isOnlyEstInfo}
                            onConfirm={() => {
                                refreshEverything(false);
                            }}
                            onClose={() => {
                                setOpenAddOfferDialogTypeWithouSubsection(null);
                                setCurrentSectionId(null);
                                setCurrentSubsectionId(null);
                            }}
                        />
                    ) : (
                        <UserPageAddEstimateItemDialog
                            offerType={openAddOfferDialogTypeWithouSubsection}
                            isEstimation={true}
                            // estimateSectionId={item._id}
                            estimateSectionId={currentSectionId}
                            estimateSubsectionId={currentSubsectionId}
                            estimatedLaborId={estimatedLaborItemId}
                            isGroupRow={openAsGroupRow}
                            onConfirm={() => {
                                refreshEverything(false);
                            }}
                            onClose={() => {
                                setOpenAddOfferDialogTypeWithouSubsection(null);
                                setCurrentSectionId(null);
                                setCurrentSubsectionId(null);
                                setOpenAsGroupRow(false);
                            }}
                        />
                    )}
                </>
            )}

            {openAddSubsectionDialog && openAddSubsectionDialogCurrentSectionId && (
                <EstimateSubsectionButtonDialog
                    onConfirm={() => {
                        refreshEverything();
                        setOpenAddSubsectionDialog(false);
                    }}
                    estimateSectionId={openAddSubsectionDialogCurrentSectionId}
                    onClose={() => {
                        setOpenAddSubsectionDialog(false);
                    }}
                />
            )}

            {editLaborEstimateLaborItemIdEditId && estimatedLaborItemName && (
                <EstimateLaborEditDialog
                    onConfirm={() => {
                        refreshEverything();
                        setEditLaborEstimateLaborItemId(null);
                    }}
                    estimatedLaborName={estimatedLaborItemName}
                    estimatedLaborId={editLaborEstimateLaborItemIdEditId}
                    onClose={() => {
                        setEditLaborEstimateLaborItemId(null);
                    }}
                />
            )}

            {editMaterialsEstimateLaborItemId && estimatedLaborItemName && (
                <EstimateMaterialsListDialog
                    onSave={() => {
                        refreshEverything(false);
                        // setEditMaterialsEstimateLaborItemId(null);
                        // setEstimatedLaborItemName(null);
                    }}
                    estimateId={props.estimateId}
                    onClose={() => {
                        setEditMaterialsEstimateLaborItemId(null);
                    }}
                />
            )}

            {openAddSectionDialog && (
                <EstimateSectionButtonDialog
                    estimateId={props.estimateId}
                    onConfirm={() => {
                        // setDataRequested(false);
                        refreshEverything(true);
                        setOpenAddSectionDialog(false);
                    }}
                    onClose={() => {
                        setOpenAddSectionDialog(false);
                    }}
                />
            )}

            {openAddGroupDialog && (
                <EstimateAddGroupDialog
                    estimateId={props.estimateId}
                    onConfirm={() => {
                        refreshEverything(true);
                        setOpenAddGroupDialog(false);
                    }}
                    onClose={() => setOpenAddGroupDialog(false)}
                />
            )}

            {estimateRenameId && estimateRenameDialogLabel && estimateRenameDialogType && (
                <EstimateRenameDialog
                    title='Rename'
                    label={estimateRenameDialogLabel}
                    dialogRenameType={estimateRenameDialogType}
                    labelId={estimateRenameId}
                    onConfirm={() => {
                        refreshEverything(false);
                        setEstimateRenameId(null);
                        setEstimateRenameDialogLabel(null);
                    }}
                    onClose={() => {
                        setEstimateRenameId(null);
                        setEstimateRenameDialogLabel(null);
                    }}
                />
            )}

            {showSubsectionImportDialog && (
                <EstimateImportFromFavoritesDialog
                    estimateId={props.estimateId}
                    estimateSubsectionId={showSubsectionImportDialog}
                    onClose={() => {
                        setShowSubsectionImportDialog(null);
                        setRowIdThatOpenedImportDialog(null);
                    }}
                    onConfirm={() => {
                        refreshEverything(false);
                        setShowSubsectionImportDialog(null);
                        setRowIdThatOpenedImportDialog(null);
                    }}
                />
            )}

            {estimatedLaborOfferViewId && estimatedLaborOfferViewChangableItemName && (
                <EstimatedItemPresentViewDialog
                    itemType='labor'
                    changableItemCurrentName={estimatedLaborOfferViewChangableItemName}
                    itemId={estimatedLaborOfferViewId}
                    onClose={() => {
                        setEstimatedLaborOfferViewId(null);
                        setEstimatedLaborOfferViewChangableItemName(null);
                    }}
                />
            )}
        </>
    );
});

export default EstimateThreeLevelNestedAccordion;
