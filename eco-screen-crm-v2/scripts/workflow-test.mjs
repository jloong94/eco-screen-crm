import { readFile } from "node:fs/promises";

class MemoryStorage {
  constructor() {
    this.values = new Map();
  }

  getItem(key) {
    return this.values.has(key) ? this.values.get(key) : null;
  }

  setItem(key, value) {
    this.values.set(key, String(value));
  }

  removeItem(key) {
    this.values.delete(key);
  }
}

globalThis.localStorage = new MemoryStorage();
globalThis.document = { querySelector: () => null };
globalThis.window = globalThis;
const { runtimeEnv } = await import('../src/env.js');
runtimeEnv.VITE_SUPABASE_URL = 'https://offline.example.invalid';
runtimeEnv.VITE_SUPABASE_ANON_KEY = 'test-key';
const { identity, supabase } = await import('../src/session.js');
identity.companyId = '11111111-1111-4111-8111-111111111111';
identity.user = { authUserId: 'test-user', userId: 'boss1', role: 'Boss' };
supabase.auth.getSession = async () => ({ data: { session: { access_token: 'test-user-jwt' } }, error: null });
const { storageKeys, loadJson, loadOrderConversionCache, saveOrderConversionCache } = await import('../src/storage.js');

const {
  applyCloudSnapshot,
  hydrateOrderConversionCache,
  hydrateQuotationCache,
  makeQuote,
  makeQuoteItem,
  nextQuoteNumber,
  persistOrderConversionLocally,
  syncOrderConversionCollections,
  state
} = await import("../src/state.js");
state.language = "en";

const { mergeRows, safeSyncWithCloud } = await import("../src/cloudSync.js");
const { actualSqft, hollowAmount, itemWithCalculatedTotals, lineTotal } = await import("../src/calculations.js");
const {
  archiveDuplicateGroup,
  archiveProductionDuplicateGroup,
  activeProductionJobForOrder,
  buildSafeOrderOwnershipComparison,
  compareOrdersBySoSequence,
  convertQuoteToOrder,
  createOrderFromQuote,
  createProductionJobFromOrder,
  createInstallationJobFromOrder,
  duplicateArchiveActionHtml,
  findExistingOrderForQuote,
  findOrderByNumber,
  malaysiaSalesOrderPeriod,
  monthlyOrderSequence,
  nextSalesOrderNumber,
  quotationOrderAction,
  linkedOrderForProduction,
  markInstallationStatus,
  markProductionStatus,
  getOrderDispatchState,
  productionJobMatchesSearch,
  productionSchedulingGroup,
  productionWorkStageCounts,
  productionSheetContactDetails,
  productionSheetPrintHtml,
  productionJobsForCurrentView,
  productionJobsForDisplay,
  productionDuplicateArchiveActionHtml,
  productionOrderNumber,
  restoreArchivedDuplicate,
  restoreArchivedProductionJob,
  recoverCoveredOrder,
  recoverMissingConfirmedOrder,
  recordOrderPayment,
  reassignSoNumber,
  repairProductionDispatchIntegrity,
  repairWorkflowIntegrityIssue,
  repairOrderOwnership,
  returnOrderToFollowUp,
  reverseOrderPayment,
  resetWorkflowNavigationState,
  setOrderNavigationFilter,
  setProductionNavigationState,
  setInstallationSearch,
  workflowNavigationState,
  ordersForDisplay,
  normalizeProductionStatus,
  getOrderPaymentSummary,
  assignOrderSalesperson,
  amendOrder,
  buildOrderAmendmentPlan,
  archiveLegacyOrder,
  buildArchiveLegacyOrderPlan,
  buildLegacyOrderPlan,
  eligibleSalespersonUsers,
  historicalOrderNumberMatches,
  installedSalesForMonth,
  legacyOrderMatchesSearch,
  monthlyCommissionSales,
  normalizeHistoricalOrderNumber,
  saveLegacyOrder,
  waitingInstallerJobMatchesSearch,
  waitingProductionOrderMatchesSearch,
  waitingToInstallerJobs,
  waitingToProductionOrders,
  generateWarrantyCard,
  installationDateGroup,
  installationDateGroupCounts,
  installationJobMatchesDateRange,
  setInstallationDateRange,
  installationIssuesForAll,
  reportInstallationIssue,
  assignInstallationIssue,
  installationDispatchDiagnostics,
  installationJobMatchesSearch,
  installationJobsForCurrentView,
  installationSchedulingGroup,
  installationJobsForUser,
  nextWarrantyCardNumber,
  uniqueWarrantyCards,
  warrantyCardsForDisplay,
  warrantyRecordDetails,
  warrantyStatusForCard,
  warrantySummaryCounts,
  recallInstallationFromInstaller,
  saveInstallationArrangement,
  saveInstallerSelfArrangement,
  canCompleteInstallationJob,
  scanProductionDispatchIntegrity,
  scanWorkflowIntegrity,
  scanCoveredOrderReferences,
  scanMissingConfirmedOrderRecovery,
  scanSoNumberReassignment,
  searchCoveredOrderQuotations,
  scanDuplicateOrders,
  scanDuplicateProductionJobs,
  sendInstallationToInstaller,
  sendOrderToProduction,
  buildSoNumberReassignmentPlan,
  updateOrderNumber,
  updateOrderStatus,
  updateQuotationStatus,
  validateCompletion,
  warrantyCardPreviewHtml
} = await import("../src/workflow.js");
const {
  buildDuplicateQuotation,
  archiveQuotation,
  duplicateQuotation,
  quoteDocumentHtml,
  renderItemCards,
  quotationArchiveEligibility,
  quotationProjectName,
  quotationListRowHtml,
  quotationMatchesSearch,
  quotationsForTab,
  restoreQuotation,
  saveQuote
} = await import("../src/quotations.js");
const {
  COLOR_VALUES,
  OPENING_DIRECTION_VALUES,
  colorLabel,
  hollowDirectionLabel,
  missingChineseTranslations,
  normalizeColor,
  normalizeOpeningDirection,
  openingDirectionLabel,
  statusLabel,
  t
} = await import("../src/i18n.js");
const {
  isActiveOrderRecord,
  isActiveWorkflowRecord,
  normalizedFinalOrderTotal,
  normalizeWorkflowStatus,
  uniqueActiveBusinessOrders,
  uniqueActiveOrders,
  uniqueActiveProductionJobs
} = await import("../src/workflowIntegrity.js");
const { canAccessPage, canCompleteInstallation, canDuplicateQuotation, isBossOrAdmin } = await import("../src/permissions.js");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function memoryIndexedDB() {
  const snapshots = new Map();
  const database = {
    createObjectStore: () => {}, close: () => {},
    transaction: () => {
      const transaction = { error: null };
      transaction.objectStore = () => ({
        put: (value, key) => { snapshots.set(key, structuredClone(value)); queueMicrotask(() => transaction.oncomplete?.()); },
        get: (key) => {
          const request = { result: undefined };
          queueMicrotask(() => { request.result = snapshots.get(key); request.onsuccess?.(); });
          return request;
        }
      });
      return transaction;
    }
  };
  return { open: () => {
    const request = { result: database };
    queueMicrotask(() => { request.onupgradeneeded?.(); request.onsuccess?.(); });
    return request;
  } };
}

assert(isBossOrAdmin("Boss") && isBossOrAdmin(" boss ") && isBossOrAdmin("ADMIN") && isBossOrAdmin(" Admin "), "Boss/Admin recognition must ignore case and surrounding whitespace");
assert(!isBossOrAdmin("Sales") && !isBossOrAdmin(""), "Non-Boss/Admin roles must remain restricted");
assert(canDuplicateQuotation("Boss") && canDuplicateQuotation(" admin ") && canDuplicateQuotation("SECRETARY") && !canDuplicateQuotation("Sales"), "Duplicate Quotation must be restricted to normalized Boss/Admin/Secretary roles");

const quotationPhoneSearchRecord = {
  id: "quote-phone-search",
  quoteNumber: "ESQ-2026-0094",
  quotationNo: "ESQ-2026-0094",
  customer: { name: "Search Customer", phone: "012-345 6789", address: "Search Address" },
  projectName: "Search Project"
};
assert(quotationMatchesSearch(quotationPhoneSearchRecord, "esq20260094")
  && quotationMatchesSearch(quotationPhoneSearchRecord, "Search Customer")
  && quotationMatchesSearch(quotationPhoneSearchRecord, "0123456789")
  && quotationMatchesSearch(quotationPhoneSearchRecord, "012-345 6789")
  && !quotationMatchesSearch(quotationPhoneSearchRecord, "0199999999"),
"Quotation search must match ESQ, customer and normalized phone without exposing unrelated records");

function resetWorkflowState() {
  state.quotations = [];
  state.orders = [];
  state.productionJobs = [];
  state.installationJobs = [];
  state.warrantyCards = [];
}

function validQuote(number, name = number) {
  const quote = makeQuote();
  const item = makeQuoteItem();
  Object.assign(item, {
    width: "1000",
    height: "1200",
    quantity: "1",
    unitPrice: "100",
    minimumSqft: 0,
    color: "White",
    installationLocation: "Living",
    handlePosition: "Right",
    remark: "Item remark"
  });
  Object.assign(quote, {
    quoteNumber: number,
    quotationNo: number,
    quoteNo: number,
    customer: {
      name,
      phone: "0123456789",
      area: "BM",
      address: "Test address",
      remark: "Customer remark"
    },
    appointmentDate: "2026-07-20",
    remark: "Quotation remark",
    discount: 25,
    deposit: 100,
    items: [item]
  });
  return quote;
}

resetWorkflowState();
runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";

const defaultPriceItem = makeQuoteItem();
const originalDocument = globalThis.document;
const originalCurrentQuote = state.currentQuote;
const itemContainer = { innerHTML: "", hidden: true };
const itemCounter = { textContent: "" };
globalThis.document = { querySelector: (selector) => selector === "#quoteItems" ? itemContainer : selector === "#itemsCount" ? itemCounter : null };
state.currentQuote = { items: [{ ...defaultPriceItem, installationLocation: "Kitchen" }] };
renderItemCards();
assert(itemContainer.innerHTML.includes('value="Kitchen" selected') && itemContainer.innerHTML.includes('value="Other"'),
  "Quotation: Installation Location offers preset choices");
assert(itemContainer.innerHTML.includes('data-field="installationLocation" value="Kitchen"'),
  "Quotation: preset locations remain directly editable");
assert(["Master", "Bedroom 1", "Bedroom 4", "Bathroom 1", "Bathroom 4", "Yard", "Main Door", "Back Door", "1ft Room", "1ft Left Room", "1ft Right Room", "2ft Room", "2ft Left Room", "2ft Right Room", "3ft Left Room", "3ft Right Room"].every((location) => itemContainer.innerHTML.includes(`value="${location}"`)),
  "Quotation: requested room and numbered bathroom choices are available");
state.currentQuote.items[0].installationLocation = "Customer's staircase";
renderItemCards();
assert(itemContainer.innerHTML.includes('value="Other" selected') && itemContainer.innerHTML.includes("Customer&#039;s staircase"),
  "Quotation: existing custom installation locations remain editable");
state.currentQuote.items[0].hollowProductId = "hollow-1x2";
state.currentQuote.items[0].hollowPieces = 4;
renderItemCards();
assert(itemContainer.innerHTML.includes('data-field="hollowPieces"') && itemContainer.innerHTML.includes('value="4" selected'),
  "Quotation: selected Hollow offers one through four pieces");
assert(itemContainer.innerHTML.includes('data-field="hollowWidthPieces"')
  && itemContainer.innerHTML.includes('data-field="hollowHeightPieces"'),
  "Quotation: Hollow pieces can be allocated to width and height");
state.currentQuote.items[0].hollowPricingUnit = undefined;
renderItemCards();
assert(itemContainer.innerHTML.includes('data-apply-hollow-price='),
  "Quotation: a saved Hollow item can explicitly switch to the corrected per-piece price");
state.currentQuote = originalCurrentQuote;
globalThis.document = originalDocument;
assert(Number(defaultPriceItem.unitPrice) > 0, "Pricing: selecting/defaulting a product should provide its selling price");
defaultPriceItem.width = "1000";
defaultPriceItem.height = "1000";
defaultPriceItem.quantity = "1";
defaultPriceItem.minimumSqft = 0;
defaultPriceItem.unitPrice = "125.50";
const customUnitPriceTotal = lineTotal(defaultPriceItem);
assert(customUnitPriceTotal > 0, "Pricing: manually edited unit price should calculate a line total");
defaultPriceItem.minimumSqft = 11;
defaultPriceItem.hollowProductId = "hollow-1x2";
defaultPriceItem.hollowName = "Hollow 1x2";
defaultPriceItem.hollowRate = 10;
assert(hollowAmount(defaultPriceItem) === 10,
  "Pricing: one Hollow piece costs exactly its saved unit price");
assert(hollowAmount({ ...defaultPriceItem, hollowPieces: 2 }) === 20
  && hollowAmount({ ...defaultPriceItem, hollowPieces: 4 }) === 40,
  "Pricing: two and four Hollow pieces cost exactly two and four unit prices");
defaultPriceItem.hollowPieces = 3;
assert(hollowAmount(defaultPriceItem) === 30
  && hollowAmount({ ...defaultPriceItem, width: 3000, quantity: 4 }) === 30,
  "Pricing: three Hollow pieces cost three unit prices regardless of size or product quantity");
defaultPriceItem.hollowWidthPieces = 2;
defaultPriceItem.hollowHeightPieces = 1;
assert(hollowDirectionLabel(defaultPriceItem).includes("Width × 2 (1000 mm)")
  && hollowDirectionLabel(defaultPriceItem).includes("Height × 1 (1000 mm)")
  && hollowAmount(defaultPriceItem) === 30,
  "Hollow direction: two width pieces and one height piece keep the same three-piece price");
assert(hollowDirectionLabel({ ...defaultPriceItem, hollowWidthPieces: undefined, hollowHeightPieces: undefined }) === "Not stated",
  "Hollow direction: existing quotes without direction do not invent one");
assert(Math.abs(lineTotal(defaultPriceItem) - (11 * 125.5 + hollowAmount(defaultPriceItem))) < 0.000001,
  "Pricing: selected Hollow adds to the quotation line total");
assert(itemWithCalculatedTotals(defaultPriceItem).hollowProductId === "hollow-1x2"
  && itemWithCalculatedTotals(defaultPriceItem).hollowPieces === 3,
  "Pricing: selected Hollow specification and piece count persist in calculated items");
assert(hollowAmount({ ...defaultPriceItem, hollowPieces: undefined }) === 10,
  "Pricing: new Hollow items without a piece count remain one piece");
assert(Math.abs(hollowAmount({ ...defaultPriceItem, hollowPricingUnit: undefined }) - actualSqft(defaultPriceItem) * 10 * 3) < 0.000001,
  "Pricing: saved Hollow quotes without a pricing unit retain their original amount");
defaultPriceItem.powdercoat = true;
defaultPriceItem.powdercoatColor = "black";
const blackPowdercoatTotal = lineTotal(defaultPriceItem);
defaultPriceItem.powdercoatColor = "champagne";
assert(lineTotal(defaultPriceItem) === blackPowdercoatTotal
  && itemWithCalculatedTotals(defaultPriceItem).powdercoatColor === "champagne",
  "Pricing: powdercoat color persists without changing the original 8% price");
defaultPriceItem.manualFinalPrice = "800";
assert(lineTotal(defaultPriceItem) === 800, "Pricing: manual final price should override the calculated line total");

state.orders = [
  { id: "old-1", orderNo: "SO-2607-001" },
  { id: "old-9", orderNumber: "SO-2607-009" }
];
assert(nextSalesOrderNumber(new Date("2026-07-14T00:00:00Z")) === "SO2607010", "Numbering: old dashed numbers should contribute to the monthly sequence");
state.orders.push({ id: "new-999", orderNo: "SO2607999" });
assert(nextSalesOrderNumber(new Date("2026-07-14T00:00:00Z")) === "SO26071000", "Numbering: sequence should continue beyond 999");
assert(monthlyOrderSequence("SO-2607-009", "26", "07") === 9, "Numbering: old dashed format should parse");
assert(monthlyOrderSequence("SO2607010", "26", "07") === 10, "Numbering: new compact format should parse");
assert(malaysiaSalesOrderPeriod(new Date("2026-07-31T15:59:59.999Z")).month === "07"
  && malaysiaSalesOrderPeriod(new Date("2026-07-31T16:00:00.000Z")).month === "08",
"Numbering: Malaysia calendar month must control the boundary at UTC+8");
state.orders = [{ id: "july-issued-20", orderNo: "SO2607020", status: "Confirmed" }];
assert(nextSalesOrderNumber(new Date("2026-07-15T12:00:00.000Z")) === "SO2607021",
"Numbering: July must continue from the highest issued SO2607 sequence");
state.orders = [];
state.productionJobs = [];
state.installationJobs = [];
state.warrantyCards = [];
assert(nextSalesOrderNumber(new Date("2026-07-31T16:00:00.000Z")) === "SO2608001",
"Numbering: the first unused Malaysia-August SO must be SO2608001");
state.orders = [{ id: "august-active-1", orderNo: "SO2608001", status: "Confirmed" }];
assert(nextSalesOrderNumber(new Date("2026-07-31T16:00:00.000Z")) === "SO2608002",
"Numbering: an existing compact SO2608001 must force SO2608002");
state.orders = [{ id: "august-issued-1", orderNo: "SO-2608-001", status: "cancelled_archived", isArchived: true }];
assert(nextSalesOrderNumber(new Date("2026-07-31T16:00:00.000Z")) === "SO2608002",
"Numbering: archived dashed-format SO2608001 must remain issued and force SO2608002");
state.orders = [];
state.productionJobs = [{ id: "august-production-audit", orderNo: "SO2608001", status: "duplicate_archived", isArchived: true }];
assert(nextSalesOrderNumber(new Date("2026-07-31T16:00:00.000Z")) === "SO2608002",
"Numbering: archived workflow audit references must prevent reuse of an issued SO");
const sortedSoOrders = [
  { id: "so-july-1", orderNo: "SO2607001", updatedAt: "2026-08-26T00:00:00.000Z" },
  { id: "so-july-2", orderNo: "SO-2607-002" },
  { id: "so-august-1", orderNo: "SO2608001" },
  { id: "no-so", updatedAt: "2026-08-27T00:00:00.000Z" }
].sort(compareOrdersBySoSequence);
assert(sortedSoOrders.map((order) => order.id).join(",") === "so-august-1,so-july-2,so-july-1,no-so",
"Order sorting: normalized monthly SO numbers must display newest month and highest sequence first, ahead of records without a valid SO");
resetWorkflowNavigationState("orders");
assert(workflowNavigationState().orders.sort === "orderNumber",
"Order sorting: opening Orders must default to SO Number newest first");
resetWorkflowState();

const phoneListQuote = validQuote("ESQ-PHONE", "Phone Customer");
phoneListQuote.customer.phone = "017 123 4567";
for (const tab of ["quoted", "follow_up", "won", "lost"]) {
  phoneListQuote.status = tab;
  const rowHtml = quotationListRowHtml(phoneListQuote, false, tab);
  assert(rowHtml.includes("Phone:") && rowHtml.includes('href="tel:017 123 4567"') && rowHtml.includes(">017 123 4567</a>"),
    `Quotation phone: ${tab} list must show the exact full phone as a tel link`);
}
phoneListQuote.status = "deleted_archived";
phoneListQuote.isArchived = true;
const deletedPhoneRow = quotationListRowHtml(phoneListQuote, false, "deleted_archived");
assert(deletedPhoneRow.includes("Phone:") && deletedPhoneRow.includes('href="tel:017 123 4567"'),
  "Quotation phone: Deleted Quotations must show the exact full phone as a tel link");
state.language = "zh";
assert(t("Phone") === "手机号码" && quotationListRowHtml(phoneListQuote, false, "deleted_archived").includes("手机号码:"),
  "Quotation phone: Chinese list label must be 手机号码");
state.language = "en";

const quoteA = validQuote("TEST-A", "Customer A");
quoteA.items[0].unitPrice = "125.50";
state.quotations = [quoteA];
const quoteOnlyNextSo = nextSalesOrderNumber(new Date("2026-08-15T12:00:00.000Z"));
nextQuoteNumber(state.quotations, new Date("2026-08-15T12:00:00.000Z"));
assert(nextSalesOrderNumber(new Date("2026-08-15T12:00:00.000Z")) === quoteOnlyNextSo,
  "Numbering: saving or numbering a Quotation must not consume an SO number");
assert(!quotationOrderAction(quoteA).canConvert, "A0: Quoted quotation must hide conversion");
const quotedConversion = await convertQuoteToOrder(quoteA.id);
assert(!quotedConversion.ok && state.orders.length === 0, "A0: non-Won quotation must not convert");
const originalIndexedDB = globalThis.indexedDB;
const originalQuotaSetItem = localStorage.setItem;
const originalFetch = globalThis.fetch;
globalThis.indexedDB = memoryIndexedDB();
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
const quotaQuote = validQuote("ESQ-2026-0093", "Quota Customer");
state.quotations = [quotaQuote];
localStorage.setItem(storageKeys.quotations, JSON.stringify(state.quotations));
localStorage.setItem = (key, value) => {
  if (key === storageKeys.quotations) throw new Error("The quota has been exceeded.");
  originalQuotaSetItem.call(localStorage, key, value);
};
const quotaWon = await updateQuotationStatus(quotaQuote.id, "won");
assert(quotaWon.ok && quotaWon.localCacheFull && !quotaWon.cloudOk && state.quotations[0].status === "won",
  "A0: full localStorage must not lose a durably saved Won status during cloud failure");
state.quotations = loadJson(storageKeys.quotations, []);
assert(state.quotations[0].status === "quoted", "A0: test must simulate the stale localStorage row after refresh");
await hydrateQuotationCache();
assert(state.quotations[0].status === "won", "A0: IndexedDB recovery cache must restore Won after refresh");
applyCloudSnapshot({ quotations: [{ ...quotaQuote, updatedAt: "2020-01-01T00:00:00.000Z" }] });
assert(state.quotations[0].status === "won", "A0: older cloud data must not reverse recovered Won status");
const originalQuerySelector = document.querySelector;
const saveStatusElement = { textContent: "", dataset: {} };
document.querySelector = (selector) => ({
  "#quoteNumber": { value: quotaQuote.quotationNo },
  "#projectName": { value: "" },
  "#customerAddress": { value: "" },
  "#saveStatus": saveStatusElement
})[selector] || null;
state.currentQuote = { ...structuredClone(state.quotations[0]), remark: "Edited while cache is full" };
const quotaFullQuoteSave = await saveQuote();
assert(quotaFullQuoteSave.ok && quotaFullQuoteSave.localCacheFull && !quotaFullQuoteSave.cloudOk
  && state.quotations[0].remark === "Edited while cache is full",
"A0: Save Quote must durably preserve the whole edited quotation when localStorage is full and cloud is offline");
state.quotations = loadJson(storageKeys.quotations, []);
await hydrateQuotationCache();
assert(state.quotations[0].remark === "Edited while cache is full" && state.quotations[0].status === "won",
  "A0: Save Quote fallback must retain edits and Won status after refresh");
state.currentQuote = null;
state.orders = [];
state.productionJobs = [];
state.installationJobs = [];
state.warrantyCards = [];
for (const collection of ["orders", "productionJobs", "installationJobs", "warrantyCards"]) {
  originalQuotaSetItem.call(localStorage, storageKeys[collection], JSON.stringify(state[collection]));
}
localStorage.setItem = (key, value) => {
  if ([storageKeys.orders, storageKeys.productionJobs, storageKeys.installationJobs, storageKeys.warrantyCards, storageKeys.quotations].includes(key)) {
    throw new Error("The quota has been exceeded.");
  }
  originalQuotaSetItem.call(localStorage, key, value);
};
const quotaConversion = await convertQuoteToOrder(quotaQuote.id);
assert(quotaConversion.ok && quotaConversion.localCacheFull && !quotaConversion.cloudOk
  && state.orders.length === 1 && state.productionJobs.length === 1 && state.installationJobs.length === 1
  && state.quotations[0].orderId === state.orders[0].id,
"A0: Convert to Order must durably preserve the exact Order workflow transaction when localStorage is full and cloud is offline");
state.orders = loadJson(storageKeys.orders, []);
state.productionJobs = loadJson(storageKeys.productionJobs, []);
state.installationJobs = loadJson(storageKeys.installationJobs, []);
state.warrantyCards = loadJson(storageKeys.warrantyCards, []);
state.quotations = loadJson(storageKeys.quotations, []);
assert(state.orders.length === 0 && !state.quotations[0].orderId,
  "A0: conversion recovery test must begin from stale localStorage workflow rows");
await hydrateOrderConversionCache();
assert(state.orders.length === 1 && state.productionJobs.length === 1 && state.installationJobs.length === 1
  && state.quotations[0].orderId === state.orders[0].id,
"A0: IndexedDB recovery cache must restore the whole exact Order conversion after refresh");
const recoveredOrderId = state.orders[0].id;
applyCloudSnapshot({
  orders: [],
  productionJobs: [],
  installationJobs: [],
  warrantyCards: [],
  quotations: [{ ...quotaQuote, updatedAt: "2020-01-01T00:00:00.000Z" }]
});
assert(state.orders.some((order) => order.id === recoveredOrderId) && state.quotations[0].orderId === recoveredOrderId,
  "A0: empty or older cloud data must not reverse a recovered Order conversion");
globalThis.indexedDB = undefined;
const noRecoveryQuote = validQuote("ESQ-QUOTA-NO-RECOVERY", "No Recovery Customer");
noRecoveryQuote.status = "won";
noRecoveryQuote.updatedAt = "2026-09-25T10:00:00.000Z";
state.quotations = [noRecoveryQuote, ...state.quotations];
const beforeFailedConversion = JSON.stringify({
  quotations: state.quotations,
  orders: state.orders,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs,
  warrantyCards: state.warrantyCards
});
const failedQuotaConversion = await convertQuoteToOrder(noRecoveryQuote.id);
assert(!failedQuotaConversion.ok && JSON.stringify({
  quotations: state.quotations,
  orders: state.orders,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs,
  warrantyCards: state.warrantyCards
}) === beforeFailedConversion,
"A0: Convert to Order must roll back every workflow collection when both durable browser stores fail");
state.quotations = state.quotations.filter((quote) => quote.id !== noRecoveryQuote.id);
const beforeFailedSave = JSON.stringify(state.quotations);
state.currentQuote = { ...structuredClone(state.quotations[0]), remark: "Unsaved edit" };
const bothStoresQuoteSave = await saveQuote();
assert(!bothStoresQuoteSave.ok && JSON.stringify(state.quotations) === beforeFailedSave
  && saveStatusElement.textContent.includes("not saved"),
  "A0: Save Quote must roll back and report failure when both durable browser stores are unavailable");
const cloudOnlyQuoteSave = await saveQuote({
  saveLocal: async () => ({ ok: false, reason: "Browser storage full" }),
  syncCloud: async () => ({ ok: true, data: structuredClone(state.quotations) })
});
assert(cloudOnlyQuoteSave.ok && cloudOnlyQuoteSave.cloudOk && cloudOnlyQuoteSave.localSaved === false
  && state.quotations[0].remark === "Unsaved edit",
"A0: Save Quote must accept a cloud-confirmed edit when both browser stores are full");
const beforeUnconfirmedCloudEdit = JSON.stringify(state.quotations);
state.currentQuote.remark = "Unconfirmed edit";
const unconfirmedCloudQuoteSave = await saveQuote({
  saveLocal: async () => ({ ok: false, reason: "Browser storage full" }),
  syncCloud: async () => ({ ok: true, data: [] })
});
assert(!unconfirmedCloudQuoteSave.ok && JSON.stringify(state.quotations) === beforeUnconfirmedCloudEdit,
"A0: Save Quote must roll back an edit absent from the cloud response");
const bothStoresFailed = await updateQuotationStatus(quotaQuote.id, "follow_up");
assert(!bothStoresFailed.ok && JSON.stringify(state.quotations) === beforeUnconfirmedCloudEdit,
  "A0: when browser cache and recovery storage both fail, quotation status must roll back");
document.querySelector = originalQuerySelector;
state.currentQuote = null;
localStorage.setItem = originalQuotaSetItem;
globalThis.indexedDB = originalIndexedDB;
globalThis.fetch = originalFetch;
state.quotations = [quoteA];
state.orders = [];
state.productionJobs = [];
state.installationJobs = [];
state.warrantyCards = [];
const wonStatus = await updateQuotationStatus(quoteA.id, "won");
assert(wonStatus.ok && quotationOrderAction(state.quotations[0]).canConvert, "A0: saving Won should enable conversion");
assert(nextSalesOrderNumber(new Date("2026-08-15T12:00:00.000Z")) === quoteOnlyNextSo,
  "Numbering: changing Quotation status must not consume an SO number");
const first = await convertQuoteToOrder(quoteA.id);
assert(first.ok, "A: valid quotation should convert");
assert(state.orders.length === 1, "A: exactly one order should be created");
assert(/^SO\d{7}$/.test(state.orders[0].orderNo), "A: unique SO order number should be generated");
assert(state.orders[0].quoteNumber === "TEST-A", "A: original quotation number should be retained");
assert(state.orders[0].customer.phone === "0123456789", "A: customer details should be copied");
assert(state.orders[0].appointmentDate === "2026-07-20", "A: appointment should be copied");
assert(state.orders[0].remark === "Quotation remark", "A: quotation remark should be copied");
assert(state.orders[0].items[0].installationLocation === "Living", "A: item details should be copied");
assert(Number(state.orders[0].items[0].unitPrice) === 125.5, "A: manually edited unit price should be preserved in the order");
assert(state.productionJobs.length === 1, "A: one production job should be created");
assert(state.installationJobs.length === 1, "A: one installation job should be created");
assert(state.quotations[0].status === "won", "A: quotation should be marked won");
assert(state.quotations[0].orderId === state.orders[0].id, "A: quotation should store linked order id");
assert(quotationOrderAction(state.quotations[0]).order?.id === state.orders[0].id, "A: converted quotation should expose Open Order instead of Convert");
const blockedStatusRollback = await updateQuotationStatus(quoteA.id, "follow_up");
assert(!blockedStatusRollback.ok && state.quotations[0].status === "won", "A: linked order should block Won rollback through quotation status");

state.quotations[0] = { ...state.quotations[0], orderId: null, linkedOrderId: null, orderNo: null, orderNumber: null };
const repeated = await convertQuoteToOrder(quoteA.id);
assert(repeated.ok && repeated.existing, "B: repeated conversion should reuse existing order");
assert(state.orders.length === 1, "B: repeated conversion must not create duplicate order");
assert(state.productionJobs.length === 1, "B: repeated conversion must not duplicate production job");
assert(state.installationJobs.length === 1, "B: repeated conversion must not duplicate installation job");
assert(state.quotations[0].orderId === state.orders[0].id, "B: missing quotation link should be repaired to the existing order");
assert(findExistingOrderForQuote(state.quotations[0])?.id === state.orders[0].id, "B: exact quotation ID lookup should find existing order");

const quoteB = validQuote("TEST-B", "Customer B");
quoteB.status = "won";
state.quotations = [...state.quotations, quoteB];
const concurrent = await Promise.all([
  convertQuoteToOrder(quoteB.id),
  convertQuoteToOrder(quoteB.id)
]);
assert(concurrent.some((result) => result.ok), "C: one concurrent conversion should succeed");
assert(state.orders.filter((order) => order.quoteId === quoteB.id).length === 1, "C: concurrent clicks must create one order only");
assert(new Set(state.orders.map((order) => order.orderNo)).size === state.orders.length, "C: order numbers must be unique");
const currentMalaysiaPeriod = malaysiaSalesOrderPeriod(new Date());
const firstSequence = monthlyOrderSequence(state.orders.find((order) => order.quoteId === quoteA.id).orderNo, currentMalaysiaPeriod.year, currentMalaysiaPeriod.month);
const secondSequence = monthlyOrderSequence(state.orders.find((order) => order.quoteId === quoteB.id).orderNo, currentMalaysiaPeriod.year, currentMalaysiaPeriod.month);
assert(secondSequence === firstSequence + 1, "C: the next quotation should receive the next monthly order sequence");

const emptyQuote = validQuote("TEST-EMPTY", "Empty Quote");
emptyQuote.items = [];
emptyQuote.status = "won";
state.quotations = [...state.quotations, emptyQuote];
const beforeEmpty = state.orders.length;
const emptyResult = await convertQuoteToOrder(emptyQuote.id);
assert(!emptyResult.ok, "D: quotation without items should be blocked");
assert(state.orders.length === beforeEmpty, "D: blocked quotation must not create an order");

runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
const quoteC = validQuote("TEST-C", "Customer C");
quoteC.status = "won";
state.quotations = [...state.quotations, quoteC];
const cloudFailure = await convertQuoteToOrder(quoteC.id);
assert(cloudFailure.ok, "E: cloud failure must not fail local conversion");
assert(cloudFailure.cloudOk === false, "E: cloud failure should be reported separately");
assert(state.orders.some((order) => order.quoteId === quoteC.id), "E: cloud failure order must remain in memory");

const localOrder = state.orders.find((order) => order.quoteId === quoteC.id);
const staleCloudOrder = {
  ...localOrder,
  customer: { ...localOrder.customer, name: "Stale Cloud Customer" },
  updatedAt: "2020-01-01T00:00:00.000Z"
};
applyCloudSnapshot({
  orders: [staleCloudOrder, {
    id: "cloud-existing-order",
    orderNo: "SO2001001",
    orderNumber: "SO2001001",
    updatedAt: "2020-01-01T00:00:00.000Z"
  }]
});
assert(state.orders.some((order) => order.id === localOrder.id && order.customer.name === "Customer C"), "F: stale cloud snapshot must not overwrite newer local order");
assert(state.orders.some((order) => order.id === "cloud-existing-order"), "F: unrelated cloud order should still merge");

const persistedOrders = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]");
assert(persistedOrders.some((order) => order.quoteId === quoteA.id), "G: first order should survive browser refresh storage reload");
assert(persistedOrders.some((order) => order.quoteId === quoteB.id), "G: second order should survive browser refresh storage reload");
assert(persistedOrders.some((order) => order.quoteId === quoteC.id), "G: cloud-failed order should survive browser refresh storage reload");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";
resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", role: "Boss", active: true };
state.role = "Boss";

const editQuote = validQuote("EDIT-QUOTE", "Order Number Customer");
editQuote.status = "won";
state.quotations = [editQuote];
const editConversion = await convertQuoteToOrder(editQuote.id);
assert(editConversion.ok, "H: test order should be created for order-number editing");
const editOrder = state.orders[0];
const stableOrderId = editOrder.id;
const oldOrderNumber = "SO-2607-001";
const originalCustomer = JSON.stringify(editOrder.customer);
const originalItems = JSON.stringify(editOrder.items);
const originalTotal = editOrder.total;
const originalDeposit = editOrder.deposit;
const originalBalance = editOrder.balance;

Object.assign(editOrder, { orderNo: oldOrderNumber, orderNumber: oldOrderNumber });
Object.assign(state.quotations[0], { orderId: stableOrderId, orderNo: oldOrderNumber, orderNumber: oldOrderNumber });
Object.assign(state.productionJobs[0], { orderId: stableOrderId, orderNo: oldOrderNumber, orderNumber: oldOrderNumber });
Object.assign(state.installationJobs[0], {
  orderId: stableOrderId,
  orderNo: oldOrderNumber,
  orderNumber: oldOrderNumber,
  collectionRecords: [{ id: "collection-1", orderId: stableOrderId, orderNo: oldOrderNumber }]
});
state.warrantyCards = [{
  id: "warranty-edit-test",
  orderId: stableOrderId,
  orderNo: oldOrderNumber,
  orderNumber: oldOrderNumber,
  payments: [{ id: "payment-1", orderId: stableOrderId, orderNumber: oldOrderNumber }]
}];

const numberUpdate = await updateOrderNumber(stableOrderId, " so2607001 ", { confirmChange: false });
assert(numberUpdate.ok, "H: Boss should be able to update an order number");
assert(state.orders.length === 1, "H: changing an order number must not create a second order");
assert(state.orders[0].id === stableOrderId, "H: stable order id must not change");
assert(state.orders[0].orderNo === "SO2607001" && state.orders[0].orderNumber === "SO2607001", "H: order number should be trimmed and uppercased");
assert(state.quotations[0].orderNo === "SO2607001", "H: linked quotation order reference should update");
assert(state.quotations[0].quotationNo === "EDIT-QUOTE", "H: quotation number itself must not be renamed");
assert(state.productionJobs[0].orderNo === "SO2607001", "H: linked production reference should update");
assert(state.installationJobs[0].orderNo === "SO2607001", "H: linked installation reference should update");
assert(state.installationJobs[0].collectionRecords[0].orderNo === "SO2607001", "H: embedded collection reference should update");
assert(state.warrantyCards[0].orderNo === "SO2607001", "H: linked warranty reference should update");
assert(state.warrantyCards[0].payments[0].orderNumber === "SO2607001", "H: embedded payment reference should update");
assert(JSON.stringify(state.orders[0].customer) === originalCustomer, "H: customer data must not be overwritten");
assert(JSON.stringify(state.orders[0].items) === originalItems, "H: item data must not be overwritten");
assert(state.orders[0].total === originalTotal && state.orders[0].deposit === originalDeposit && state.orders[0].balance === originalBalance, "H: financial values must not change");
assert(findOrderByNumber("so2607001")?.id === stableOrderId, "H: search should find the new number case-insensitively");
assert(findOrderByNumber(oldOrderNumber) === null, "H: old order number should no longer be active");
const persistedRenamedOrder = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((order) => order.id === stableOrderId);
assert(persistedRenamedOrder?.orderNo === "SO2607001", "H: changed number should survive a storage reload");

globalThis.indexedDB = memoryIndexedDB();
const numberStorageSetItem = localStorage.setItem.bind(localStorage);
localStorage.setItem = (key, value) => {
  if (key === storageKeys.orders) throw new Error("The quota has been exceeded.");
  numberStorageSetItem(key, value);
};
const quotaNumberUpdate = await updateOrderNumber(stableOrderId, "SO2607004", { confirmChange: false });
assert(quotaNumberUpdate.ok && quotaNumberUpdate.localCacheFull && state.orders[0].orderNo === "SO2607004",
  "H: order number edit must survive a full localStorage cache");
state.orders = loadJson(storageKeys.orders, []);
await hydrateOrderConversionCache();
assert(state.orders[0].orderNo === "SO2607004" && state.quotations[0].orderNo === "SO2607004",
  "H: durable recovery must restore the edited order number and linked quotation after refresh");
localStorage.setItem = numberStorageSetItem;
globalThis.indexedDB = originalIndexedDB;
const restoredNumber = await updateOrderNumber(stableOrderId, "SO2607001", { confirmChange: false });
assert(restoredNumber.ok && state.orders[0].orderNo === "SO2607001", "H: order number should remain editable after cache recovery");

state.orders = [...state.orders, {
  id: "duplicate-order",
  orderNo: "SO2607002",
  orderNumber: "SO2607002",
  status: "Confirmed",
  items: []
}];
const duplicateNumber = await updateOrderNumber(stableOrderId, "so2607002", { confirmChange: false });
assert(!duplicateNumber.ok && duplicateNumber.message === "This order number is already in use.", "I: duplicate order number should be blocked");
assert(state.orders.find((order) => order.id === stableOrderId).orderNo === "SO2607001", "I: blocked duplicate must leave original number unchanged");

state.currentUser = { userId: "sales-test", username: "sales-test", role: "Sales", active: true };
state.role = "Sales";
const unauthorizedNumberEdit = await updateOrderNumber(stableOrderId, "SO2607003", { confirmChange: false });
assert(!unauthorizedNumberEdit.ok, "J: non-Boss/Admin must not edit order numbers");
assert(state.orders.find((order) => order.id === stableOrderId).orderNo === "SO2607001", "J: unauthorized edit must not change data");

state.currentUser = { userId: "boss-test", username: "boss-test", role: "Boss", active: true };
state.role = "Boss";
const workflowCountsBeforeStatus = {
  orders: state.orders.length,
  productionJobs: state.productionJobs.length,
  installationJobs: state.installationJobs.length
};
const statusUpdate = await updateOrderStatus(stableOrderId, "Sent to Production");
assert(statusUpdate.ok, "K: authorized status update should succeed in local mode");
assert(state.orders.find((order) => order.id === stableOrderId).status === "Sent to Production", "K: selected status should be stored on the correct order");
assert(state.orders.length === workflowCountsBeforeStatus.orders, "K: status update must not create an order");
assert(state.productionJobs.length === workflowCountsBeforeStatus.productionJobs, "K: status update must not create a production job");
assert(state.installationJobs.length === workflowCountsBeforeStatus.installationJobs, "K: status update must not create an installation job");
const persistedStatusOrder = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((order) => order.id === stableOrderId);
assert(persistedStatusOrder?.status === "Sent to Production", "K: status should survive a storage reload");

runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
const offlineStatusUpdate = await updateOrderStatus(stableOrderId, "Production Completed");
assert(offlineStatusUpdate.ok && offlineStatusUpdate.cloudOk === false, "L: cloud failure should be reported without rolling back local status");
assert(state.orders.find((order) => order.id === stableOrderId).status === "Production Completed", "L: local status must remain after cloud failure");
const persistedOfflineStatus = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((order) => order.id === stableOrderId);
assert(persistedOfflineStatus?.status === "Production Completed", "L: cloud-failed status must survive refresh storage reload");
assert(state.orders.length === workflowCountsBeforeStatus.orders, "L: cloud failure must not duplicate orders");
assert(state.productionJobs.length === workflowCountsBeforeStatus.productionJobs, "L: cloud failure must not duplicate production jobs");
assert(state.installationJobs.length === workflowCountsBeforeStatus.installationJobs, "L: cloud failure must not duplicate installation jobs");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";

resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", name: "Boss Test", role: "Boss", active: true };
state.role = "Boss";
const duplicateQuote = validQuote("DUPLICATE-QUOTE", "Duplicate Customer");
duplicateQuote.status = "won";
state.quotations = [duplicateQuote];
const duplicateBaseConversion = await convertQuoteToOrder(duplicateQuote.id);
assert(duplicateBaseConversion.ok, "M: base order should be created for duplicate cleanup test");
const duplicateMainOrder = state.orders[0];
const duplicateOrder = {
  ...JSON.parse(JSON.stringify(duplicateMainOrder)),
  id: "duplicate-order-record",
  orderNo: "SO2607998",
  orderNumber: "SO2607998",
  createdAt: new Date(Date.parse(duplicateMainOrder.createdAt) + 5 * 60 * 1000).toISOString(),
  updatedAt: new Date(Date.parse(duplicateMainOrder.updatedAt) + 5 * 60 * 1000).toISOString(),
  collectionRecords: [{ id: "duplicate-collection", orderId: "duplicate-order-record", orderNo: "SO2607998", amount: 10 }]
};
state.orders = [duplicateMainOrder, duplicateOrder];
state.productionJobs.push({
  ...JSON.parse(JSON.stringify(state.productionJobs[0])),
  id: "duplicate-production-job",
  orderId: duplicateOrder.id,
  orderNo: duplicateOrder.orderNo,
  orderNumber: duplicateOrder.orderNo
});
state.installationJobs.push({
  ...JSON.parse(JSON.stringify(state.installationJobs[0])),
  id: "duplicate-installation-job",
  orderId: duplicateOrder.id,
  orderNo: duplicateOrder.orderNo,
  orderNumber: duplicateOrder.orderNo,
  paymentRecords: [{ id: "duplicate-payment", orderId: duplicateOrder.id, orderNumber: duplicateOrder.orderNo, amount: 20 }]
});
state.warrantyCards = [{
  id: "duplicate-warranty",
  orderId: duplicateOrder.id,
  orderNo: duplicateOrder.orderNo,
  orderNumber: duplicateOrder.orderNo,
  payments: [{ id: "warranty-payment", orderId: duplicateOrder.id, orderNo: duplicateOrder.orderNo }]
}];
state.quotations[0] = { ...state.quotations[0], orderId: duplicateOrder.id, linkedOrderId: duplicateOrder.id, orderNo: duplicateOrder.orderNo };
const duplicateFinancialSnapshot = JSON.stringify({
  items: duplicateMainOrder.items,
  total: duplicateMainOrder.total,
  deposit: duplicateMainOrder.deposit,
  balance: duplicateMainOrder.balance,
  status: duplicateMainOrder.status
});
const duplicateCountsSnapshot = {
  orders: state.orders.length,
  productionJobs: state.productionJobs.length,
  installationJobs: state.installationJobs.length,
  warrantyCards: state.warrantyCards.length
};
const duplicateScan = scanDuplicateOrders();
const confirmedDuplicateGroup = duplicateScan.confirmedGroups.find((group) => group.members.some((member) => member.order.id === duplicateMainOrder.id)
  && group.members.some((member) => member.order.id === duplicateOrder.id));
assert(confirmedDuplicateGroup, "M: same quotation ID should be a confirmed duplicate group");
const mainMemberKey = confirmedDuplicateGroup.members.find((member) => member.order.id === duplicateMainOrder.id).key;
assert(!duplicateArchiveActionHtml(confirmedDuplicateGroup, "").includes("Archive Other Duplicates"), "M: archive action must stay hidden until a Main Order is selected");
const selectedArchiveAction = duplicateArchiveActionHtml(confirmedDuplicateGroup, mainMemberKey);
assert(selectedArchiveAction.includes("Archive Other Duplicates"), "M: selecting a Main Order must reveal Archive Other Duplicates");
assert(selectedArchiveAction.includes("Linked records") && selectedArchiveAction.includes("Warranty"), "M: duplicate archive preview must summarize linked record counts");
const archiveResult = await archiveDuplicateGroup(confirmedDuplicateGroup.id, mainMemberKey, { confirm: false, downloadBackup: false });
assert(archiveResult.ok, "M: confirmed duplicate should archive with a selected Main Order");
const archivedDuplicate = state.orders.find((order) => order.id === duplicateOrder.id);
assert(archivedDuplicate.status === "duplicate_archived" && archivedDuplicate.isArchived, "M: duplicate order should remain stored as archived");
assert(archivedDuplicate.duplicateOfOrderId === duplicateMainOrder.id, "M: archived duplicate should reference Main Order");
assert(JSON.stringify({
  items: state.orders.find((order) => order.id === duplicateMainOrder.id).items,
  total: state.orders.find((order) => order.id === duplicateMainOrder.id).total,
  deposit: state.orders.find((order) => order.id === duplicateMainOrder.id).deposit,
  balance: state.orders.find((order) => order.id === duplicateMainOrder.id).balance,
  status: state.orders.find((order) => order.id === duplicateMainOrder.id).status
}) === duplicateFinancialSnapshot, "M: Main Order money, items and status must remain unchanged");
assert(state.orders.length === duplicateCountsSnapshot.orders, "M: archive must not hard-delete an order");
assert(state.productionJobs.length === duplicateCountsSnapshot.productionJobs, "M: archive must not delete production jobs");
assert(state.installationJobs.length === duplicateCountsSnapshot.installationJobs, "M: archive must not delete installation jobs");
assert(state.warrantyCards.length === duplicateCountsSnapshot.warrantyCards, "M: archive must not delete warranty cards");
assert(state.quotations[0].orderId === duplicateMainOrder.id, "M: quotation should link to Main Order");
assert(state.productionJobs.find((job) => job.id === "duplicate-production-job").orderId === duplicateMainOrder.id, "M: production reference should relink to Main Order");
assert(state.installationJobs.find((job) => job.id === "duplicate-installation-job").orderId === duplicateMainOrder.id, "M: installation reference should relink to Main Order");
assert(state.warrantyCards[0].orderId === duplicateMainOrder.id, "M: warranty reference should relink to Main Order");
assert(state.installationJobs.find((job) => job.id === "duplicate-installation-job").paymentRecords[0].orderId === duplicateMainOrder.id, "M: payment reference should relink to Main Order");
assert(JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").some((order) => order.id === duplicateOrder.id && order.status === "duplicate_archived"), "M: archived duplicate should survive refresh storage reload");

const archivedMemberIndex = state.orders.findIndex((order) => order.id === duplicateOrder.id);
const restoreResult = await restoreArchivedDuplicate(`${duplicateOrder.id}::${archivedMemberIndex}`, { confirm: false });
assert(restoreResult.ok && state.orders.find((order) => order.id === duplicateOrder.id).status !== "duplicate_archived", "N: archived duplicate should be recoverable");

runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
const offlineDuplicateScan = scanDuplicateOrders();
const offlineDuplicateGroup = offlineDuplicateScan.confirmedGroups.find((group) => group.members.some((member) => member.order.id === duplicateOrder.id));
const offlineMainKey = offlineDuplicateGroup.members.find((member) => member.order.id === duplicateMainOrder.id).key;
const offlineArchive = await archiveDuplicateGroup(offlineDuplicateGroup.id, offlineMainKey, { confirm: false, downloadBackup: false });
assert(offlineArchive.ok && offlineArchive.cloudOk === false, "N: cloud failure should not roll back local duplicate cleanup");
assert(JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").some((order) => order.id === duplicateOrder.id && order.status === "duplicate_archived"), "N: cloud-failed cleanup should remain in local storage");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";
resetWorkflowState();
const conflictItems = validQuote("CONFLICT-Q1").items;
state.orders = [
  { id: "conflict-a", quoteId: "quote-conflict-a", orderNo: "SO2607555", orderNumber: "SO2607555", customer: { phone: "0111111111" }, total: 500, items: conflictItems, createdAt: "2026-07-14T10:00:00.000Z" },
  { id: "conflict-b", quoteId: "quote-conflict-b", orderNo: "SO2607555", orderNumber: "SO2607555", customer: { phone: "0222222222" }, total: 700, items: conflictItems, createdAt: "2026-07-14T10:10:00.000Z" }
];
const numberConflictScan = scanDuplicateOrders();
assert(numberConflictScan.numberConflicts.length === 1, "O: same Order No on genuine different quotations should be a Number Conflict");
assert(numberConflictScan.confirmedGroups.length === 0, "O: number conflict must not become an auto-archivable confirmed duplicate");

state.orders = [
  { id: "possible-a", quoteId: "possible-quote-a", orderNo: "SO2607556", customer: { phone: "0122222222" }, total: 800, items: conflictItems, createdAt: "2026-07-14T10:00:00.000Z" },
  { id: "possible-b", quoteId: "possible-quote-b", orderNo: "SO2607557", customer: { phone: "0122222222" }, total: 800, items: JSON.parse(JSON.stringify(conflictItems)), createdAt: "2026-07-14T10:20:00.000Z" }
];
const possibleScan = scanDuplicateOrders();
assert(possibleScan.possibleGroups.length === 1, "O: matching customer/total/items within 30 minutes should be previewed as possible duplicate");
assert(possibleScan.confirmedGroups.length === 0, "O: possible duplicate must not be auto-archivable");

const localNewest = { id: "merge-order", customer: { name: "Newest Local" }, updatedAt: "2026-07-15T08:00:00.000Z" };
const cloudOlder = { id: "merge-order", customer: { name: "Older Cloud" }, updatedAt: "2026-07-14T08:00:00.000Z" };
const cloudOnly = { id: "cloud-only-order", updatedAt: "2026-07-14T09:00:00.000Z" };
const mergedRows = mergeRows([localNewest], [cloudOlder, cloudOnly]);
assert(mergedRows.length === 2, "P: stable-ID merge must not create duplicates");
assert(mergedRows.find((row) => row.id === "merge-order").customer.name === "Newest Local", "P: newer local record must beat older cloud record");
assert(mergedRows.some((row) => row.id === "cloud-only-order"), "P: cloud-only records must download during merge");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";
const missingConfigSync = await safeSyncWithCloud({ orders: [localNewest] });
assert(!missingConfigSync.ok, "P: missing cloud configuration must report failure without changing local data");
assert(missingConfigSync.reason.includes("VITE_SUPABASE_URL") && missingConfigSync.reason.includes("VITE_SUPABASE_ANON_KEY"), "P: missing configuration must name both Vercel variables");
assert(missingConfigSync.snapshot.orders[0].customer.name === "Newest Local", "P: failed cloud read must preserve the local snapshot");

runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
const failedReadMethods = [];
globalThis.fetch = async (_url, options = {}) => {
  failedReadMethods.push(options.method || "GET");
  throw new Error("Simulated DNS failure");
};
const failedReadSync = await safeSyncWithCloud({ orders: [localNewest] });
assert(!failedReadSync.ok, "P: an unreadable cloud must fail safely");
assert(!failedReadMethods.includes("POST"), "P: failed cloud reads must never be treated as empty cloud data or trigger writes");
assert(failedReadSync.snapshot.orders[0].customer.name === "Newest Local", "P: unreadable cloud must not overwrite local rows");

localStorage.removeItem("ecoScreenV2.preCloudWriteBackup.v2." + identity.companyId);
const simulatedCloud = Object.fromEntries(["users", "customers", "products", "quotations", "orders", "adsEntries", "productionJobs", "installationJobs", "warrantyCards", "companySettings"].map((collection) => [collection, []]));
simulatedCloud.orders = [cloudOlder, cloudOnly];
let backupWrites = 0;
let cloudPostWrites = 0;
globalThis.fetch = async (url, options = {}) => {
  if ((options.method || "GET") === "POST") {
    const body = JSON.parse(options.body);
    simulatedCloud[body.collection] = body.data;
    cloudPostWrites += 1;
    return { ok: true, status: 201, json: async () => ({}), text: async () => "" };
  }
  const match = String(url).match(/collection=eq\.([^&]+)/);
  const collection = decodeURIComponent(match?.[1] || "");
  const rows = simulatedCloud[collection]?.length ? [{ collection, data: simulatedCloud[collection], updated_at: "2026-07-14T09:00:00.000Z" }] : [];
  return { ok: true, status: 200, json: async () => rows, text: async () => JSON.stringify(rows) };
};
const readOnlySafeSync = await safeSyncWithCloud({ orders: [localNewest] }, { allowWrites: false, backupWriter: async () => { backupWrites += 1; return true; } });
assert(readOnlySafeSync.ok && readOnlySafeSync.readOnly, "P: first-login cloud hydration must be read-only");
assert(cloudPostWrites === 0, "P: first-login cloud hydration must not write before Boss/Admin reviews counts and presses Sync Now");
assert(backupWrites === 0, "P: a read-only cloud check must not create a pre-write backup");
assert(readOnlySafeSync.summary.pendingWrites.orders === 1, "P: read-only cloud check must report pending order writes");
const successfulSafeSync = await safeSyncWithCloud({ orders: [localNewest] }, { backupWriter: async () => { backupWrites += 1; return true; } });
assert(successfulSafeSync.ok, "P: readable cloud should merge and sync successfully");
assert(backupWrites === 1, "P: the first repaired cloud write must create one full JSON backup");
assert(cloudPostWrites === 1, "P: only the changed collection should be written after a full read check");
assert(simulatedCloud.orders.length === 2 && simulatedCloud.orders.find((row) => row.id === "merge-order").customer.name === "Newest Local", "P: uploaded cloud snapshot must retain cloud-only rows and the newest stable-ID record");
const targetedSync = await safeSyncWithCloud({
  orders: [localNewest],
  productionJobs: [{ id: "production-targeted-sync", orderId: localNewest.id, status: "completed" }],
  installationJobs: [{ id: "installation-unsynced-photo", afterPhotos: ["large-offline-photo"] }],
  quotations: [{ id: "quotation-unsynced" }]
}, { writeCollections: ["orders", "productionJobs"], backupWriter: async () => true });
assert(targetedSync.ok && cloudPostWrites === 2
  && simulatedCloud.productionJobs.length === 1
  && simulatedCloud.installationJobs.length === 0
  && simulatedCloud.quotations.length === 0
  && targetedSync.snapshot.installationJobs[0].id === "installation-unsynced-photo",
"P: Production sync must upload only exact Order/Production collections and retain unrelated unsynced local records");
const productionBeforeCloudCacheTest = state.productionJobs;
state.productionJobs = [];
const storageSetBeforeCloudCacheTest = localStorage.setItem.bind(localStorage);
localStorage.setItem = (key, value) => {
  if (key === storageKeys.productionJobs) throw new Error("The quota has been exceeded.");
  storageSetBeforeCloudCacheTest(key, value);
};
const cloudSucceededCacheFailed = await syncOrderConversionCollections(["orders", "productionJobs"]);
localStorage.setItem = storageSetBeforeCloudCacheTest;
state.productionJobs = productionBeforeCloudCacheTest;
assert(cloudSucceededCacheFailed.ok && cloudSucceededCacheFailed.localCacheOk === false
  && state.cloud.connected && state.cloud.lastError.includes("local cache"),
"P: a local cache quota error after successful cloud sync must not be mislabeled as cloud failure");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";
resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", role: "Boss", active: true };
state.role = "Boss";
const productionQuote = validQuote("PRODUCTION-QUOTE", "Production Search Customer");
productionQuote.status = "won";
state.quotations = [productionQuote];
const productionConversion = await convertQuoteToOrder(productionQuote.id);
assert(productionConversion.ok, "Q: production lookup test order should convert");
const productionOrder = state.orders[0];
const productionJob = state.productionJobs[0];
assert(linkedOrderForProduction(productionJob)?.id === productionOrder.id, "Q: Production job should resolve its actual linked Order record");
assert(productionOrderNumber(productionJob) === productionOrder.orderNo, "Q: Production heading must use the linked SO Order No");
assert(productionJobMatchesSearch(productionJob, productionOrder.orderNo), "Q: Production search should find SO Order No");
assert(productionJobMatchesSearch(productionJob, "Production Search Customer"), "Q: Production search should find customer");
assert(productionJobMatchesSearch(productionJob, "0123456789"), "Q: Production search should find phone");
assert(productionJobMatchesSearch(productionJob, "PRODUCTION-QUOTE"), "Q: Production search should find quotation number");
assert(productionOrderNumber({ id: "orphan-production", productionNumber: "ESP-2026-9999" }) === "Order Number Missing", "Q: orphan Production job must not display or guess from ESP");
const originalStorageSet = localStorage.setItem.bind(localStorage);
const statusStorageWrites = [];
localStorage.setItem = (key, value) => {
  statusStorageWrites.push(key);
  if ([storageKeys.installationJobs, storageKeys.quotations, storageKeys.warrantyCards].includes(key)) throw new Error("Unrelated collection must not be rewritten");
  originalStorageSet(key, value);
};
await markProductionStatus(productionJob.id, "in_production");
localStorage.setItem = originalStorageSet;
assert(state.productionJobs.find((job) => job.id === productionJob.id).status === "in_production", "Q: Production status updates must still work");
assert(statusStorageWrites.every((key) => [storageKeys.orders, storageKeys.productionJobs].includes(key)),
  "Q: Production status must not rewrite Installation media, Quotations or Warranty cache");
const beforeQuotaStorage = [storageKeys.orders, storageKeys.productionJobs].map((key) => localStorage.getItem(key));
const productionQuotaIndexedDB = globalThis.indexedDB;
const productionQuotaFetch = globalThis.fetch;
globalThis.indexedDB = memoryIndexedDB();
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
localStorage.setItem = (key, value) => {
  if (key === storageKeys.productionJobs) throw new Error("The quota has been exceeded.");
  originalStorageSet(key, value);
};
const quotaStatus = await markProductionStatus(productionJob.id, "completed");
localStorage.setItem = originalStorageSet;
assert(quotaStatus.ok && quotaStatus.localSaved && quotaStatus.localCacheFull && quotaStatus.cloudOk === false,
  "Q: Production status must retain an IndexedDB recovery copy when localStorage is full and cloud sync fails");
state.orders = loadJson(storageKeys.orders, []);
state.productionJobs = loadJson(storageKeys.productionJobs, []);
assert([storageKeys.orders, storageKeys.productionJobs].every((key, index) => localStorage.getItem(key) === beforeQuotaStorage[index]),
  "Q: localStorage quota failure must leave the previous browser cache untouched");
await hydrateOrderConversionCache();
assert(state.productionJobs.find((job) => job.id === productionJob.id)?.status === "completed"
  && state.orders.find((order) => order.id === productionOrder.id)?.productionStatus === "completed",
  "Q: IndexedDB recovery must restore the exact Production and Order status after refresh");
globalThis.indexedDB = productionQuotaIndexedDB;
globalThis.fetch = productionQuotaFetch;
assert(persistOrderConversionLocally(["orders", "productionJobs"]).ok,
  "Q: recovered Production state must remain writable when localStorage space is available again");
const productionCacheBeforeHydration = localStorage.getItem(storageKeys.productionJobs);
let identicalCacheWrites = 0;
localStorage.setItem = (key, value) => {
  if (key === storageKeys.productionJobs) identicalCacheWrites += 1;
  originalStorageSet(key, value);
};
const identicalHydration = applyCloudSnapshot({ productionJobs: state.productionJobs });
localStorage.setItem = originalStorageSet;
assert(identicalHydration.ok && identicalCacheWrites === 0,
  "Q: cloud hydration must not rewrite an identical Production collection");
const productionStateBeforeCacheFailure = state.productionJobs;
localStorage.setItem = (key, value) => {
  if (key === storageKeys.productionJobs) throw new Error("The quota has been exceeded.");
  originalStorageSet(key, value);
};
const cacheFailure = applyCloudSnapshot({ productionJobs: [{ ...productionJob, status: "completed", updatedAt: "2099-01-01T00:00:00.000Z" }] });
localStorage.setItem = originalStorageSet;
assert(!cacheFailure.ok && cacheFailure.reason.includes("local cache")
  && localStorage.getItem(storageKeys.productionJobs) === productionCacheBeforeHydration,
  "Q: a cloud-read cache quota failure must be reported separately without replacing the durable local Production value");
state.productionJobs = productionStateBeforeCacheFailure;
const productionInstallationJob = state.installationJobs[0];
markInstallationStatus(productionInstallationJob.id, "scheduled");
assert(state.installationJobs.find((job) => job.id === productionInstallationJob.id).status === "scheduled", "Q: Installation status updates must still work");

const productionMainSnapshot = JSON.stringify(state.productionJobs.find((job) => job.id === productionJob.id));
const duplicateProductionJob = {
  ...JSON.parse(JSON.stringify(productionJob)),
  id: "duplicate-production-v2",
  productionNumber: "ESP-DUPLICATE-V2",
  status: "completed",
  assignedStaff: "Latest progress staff",
  remark: "Preserved duplicate progress",
  createdAt: "2026-07-15T08:05:00.000Z",
  updatedAt: "2026-07-15T09:05:00.000Z"
};
state.productionJobs.push(duplicateProductionJob);
state.installationJobs[0] = { ...state.installationJobs[0], productionJobId: duplicateProductionJob.id };
const productionDuplicateCounts = {
  orders: state.orders.length,
  productionJobs: state.productionJobs.length,
  installationJobs: state.installationJobs.length
};
const productionDuplicateScan = scanDuplicateProductionJobs();
const confirmedProductionGroup = productionDuplicateScan.confirmedGroups.find((group) => group.members.some((member) => member.job.id === productionJob.id)
  && group.members.some((member) => member.job.id === duplicateProductionJob.id));
assert(confirmedProductionGroup, "R: same linked Order and exact items should be a confirmed Production duplicate group");
const productionMainKey = confirmedProductionGroup.members.find((member) => member.job.id === productionJob.id).key;
assert(!productionDuplicateArchiveActionHtml(confirmedProductionGroup, "").includes("Archive Other Production Duplicates"), "R: Production archive action must stay hidden before Main selection");
assert(productionDuplicateArchiveActionHtml(confirmedProductionGroup, productionMainKey).includes("Archive Other Production Duplicates"), "R: Main Production Job selection should reveal the archive action");
const productionArchiveResult = await archiveProductionDuplicateGroup(confirmedProductionGroup.id, productionMainKey, { confirm: false, downloadBackup: false });
assert(productionArchiveResult.ok, "R: confirmed Production duplicate should archive");
const archivedProductionJob = state.productionJobs.find((job) => job.id === duplicateProductionJob.id);
assert(archivedProductionJob.status === "duplicate_archived" && archivedProductionJob.isArchived, "R: duplicate Production Job should remain stored as archived");
assert(archivedProductionJob.duplicateOfProductionJobId === productionJob.id, "R: archived Production Job should reference the selected Main Job");
assert(JSON.stringify(state.productionJobs.find((job) => job.id === productionJob.id)) === productionMainSnapshot, "R: Main Production Job must not be overwritten");
assert(productionJobsForDisplay(state.productionJobs, false).length === 1, "R: normal Production view should show one active Job");
assert(productionJobsForDisplay(state.productionJobs, true).some((job) => job.id === duplicateProductionJob.id), "R: archived Production filter should find the preserved Job");
assert(state.installationJobs[0].productionJobId === productionJob.id, "R: Installation reference should point to Main Production Job");
assert(state.orders.length === productionDuplicateCounts.orders, "R: Production archive must not create an Order");
assert(state.installationJobs.length === productionDuplicateCounts.installationJobs, "R: Production archive must not create an Installation Job");
assert(state.productionJobs.length === productionDuplicateCounts.productionJobs, "R: Production archive must not hard-delete a Production Job");
assert(JSON.parse(localStorage.getItem(storageKeys.productionJobs) || "[]").some((job) => job.id === duplicateProductionJob.id && job.status === "duplicate_archived"), "R: archived Production Job should survive refresh storage reload");

const productionRestoreResult = await restoreArchivedProductionJob(duplicateProductionJob.id, { confirm: false });
assert(productionRestoreResult.ok && !state.productionJobs.find((job) => job.id === duplicateProductionJob.id).isArchived, "S: archived Production Job should restore");
runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
const restoredProductionGroup = scanDuplicateProductionJobs().confirmedGroups.find((group) => group.members.some((member) => member.job.id === duplicateProductionJob.id));
const restoredMainKey = restoredProductionGroup.members.find((member) => member.job.id === productionJob.id).key;
const offlineProductionArchive = await archiveProductionDuplicateGroup(restoredProductionGroup.id, restoredMainKey, { confirm: false, downloadBackup: false });
assert(offlineProductionArchive.ok && offlineProductionArchive.cloudOk === false, "S: cloud failure should preserve the local Production archive");
assert(JSON.parse(localStorage.getItem(storageKeys.productionJobs) || "[]").some((job) => job.id === duplicateProductionJob.id && job.isArchived), "S: cloud-failed Production archive should remain in local storage");

runtimeEnv.VITE_SUPABASE_URL = "";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "";
const activeProductionBeforeRepeat = state.productionJobs.filter((job) => !job.isArchived && job.status !== "duplicate_archived").length;
const repeatProductionConversion = await convertQuoteToOrder(productionQuote.id);
assert(repeatProductionConversion.ok, "S: converting the same quotation again should safely reuse its workflow");
assert(state.productionJobs.filter((job) => !job.isArchived && job.status !== "duplicate_archived").length === activeProductionBeforeRepeat, "S: repeat conversion must not create a second active Production Job");
assert(activeProductionJobForOrder(productionOrder)?.id === productionJob.id, "S: prevention should reuse the existing active Production Job and ignore archived duplicates");
assert(state.orders.length === productionDuplicateCounts.orders && state.installationJobs.length === productionDuplicateCounts.installationJobs, "S: repeat conversion must not increase Order or Installation counts");

state.orders = [];
state.productionJobs = [
  { id: "possible-production-a", orderId: "missing-order-a", orderNo: "SO2607888", customerName: "Possible Customer", items: [{ productId: "screen", width: 1000, height: 1200, quantity: 1 }] },
  { id: "possible-production-b", orderId: "missing-order-b", orderNo: "SO2607888", customerName: "Possible Customer", items: [{ productId: "screen", width: 1000, height: 1200, quantity: 1 }] }
];
const possibleProductionScan = scanDuplicateProductionJobs();
assert(possibleProductionScan.confirmedGroups.length === 0 && possibleProductionScan.possibleGroups.length === 1, "S: matching SO/customer/items without an exact linked Order should remain Possible only");

resetWorkflowState();
const followUpOnly = validQuote("FOLLOW-UP-ONLY", "Follow Up Only");
followUpOnly.status = "follow_up";
const linkedFollowUp = validQuote("FOLLOW-UP-LINKED", "Linked Follow Up");
linkedFollowUp.status = "follow_up";
linkedFollowUp.linkedOrderId = "existing-order";
state.quotations = [followUpOnly, linkedFollowUp];
state.orders = [{ id: "legacy-follow-up-order", orderNo: "SO2607900", orderNumber: "SO2607900", status: "follow_up" }];
assert(quotationsForTab("follow_up").length === 1 && quotationsForTab("follow_up")[0].id === followUpOnly.id, "T: Follow Up tab must contain only unlinked follow_up quotations");
assert(!quotationsForTab("quoted").includes(followUpOnly), "T: Follow Up quotation must not appear in Quoted");
assert(scanWorkflowIntegrity().categories.D.some((issue) => issue.stableId === "legacy-follow-up-order"), "T: legacy Order status follow_up must be flagged as a Workflow Conflict");

const strictQuote = validQuote("SAME-REFERENCE", "Strict Quote");
strictQuote.status = "won";
state.quotations = [strictQuote];
state.orders = [{ id: "unrelated-order", orderNo: "SAME-REFERENCE", orderNumber: "SAME-REFERENCE", status: "Confirmed" }];
assert(findExistingOrderForQuote(strictQuote) === null, "U: quotation number or Order No alone must never identify an existing Order");
assert(linkedOrderForProduction({ id: "legacy-production", orderNo: "SAME-REFERENCE" }) === null, "U: Production must not resolve an Order from Order No without exact orderId");

const sameNumberSeparateIds = mergeRows(
  [{ id: "order-number-a", orderNo: "SO2607991", updatedAt: "2026-07-15T10:00:00.000Z" }],
  [{ id: "order-number-b", orderNo: "SO2607991", updatedAt: "2026-07-15T11:00:00.000Z" }],
  "orders"
);
assert(sameNumberSeparateIds.length === 2, "U: same Order No with different stable IDs must remain separate in cloud merge");

const integritySnapshot = {
  quotations: [
    { id: "quote-a", status: "won", quotationNo: "Q-A" },
    { id: "quote-b", status: "won", quotationNo: "Q-B", linkedOrderId: "missing-order" },
    { id: "quote-e", status: "won", quotationNo: "Q-E" },
    { id: "quote-k1", status: "won", quotationNo: "Q-K1" },
    { id: "quote-k2", status: "won", quotationNo: "Q-K2" },
    { id: "cross-id", status: "quoted", quotationNo: "Q-CROSS" }
  ],
  orders: [
    { id: "order-c", orderNo: "SO-C", status: "Confirmed" },
    { id: "order-d", orderNo: "SO-D", status: "follow_up" },
    { id: "order-e1", orderNo: "SO-E1", quoteId: "quote-e", status: "Confirmed" },
    { id: "order-e2", orderNo: "SO-E2", quoteId: "quote-e", status: "Confirmed" },
    { id: "order-k1", orderNo: "SO-SAME", quoteId: "quote-k1", status: "Confirmed" },
    { id: "order-k2", orderNo: "SO-SAME", quoteId: "quote-k2", status: "Confirmed" },
    { id: "order-l", orderNo: "SO-L1", orderNumber: "SO-L2", quoteId: "quote-k1", status: "Confirmed" },
    { id: "cross-id", orderNo: "SO-CROSS", status: "Confirmed" }
  ],
  productionJobs: [
    { id: "production-f1", orderId: "order-e1", orderNo: "SO-E1", status: "not_produced" },
    { id: "production-f2", orderId: "order-e1", orderNo: "SO-E1", status: "in_production" },
    { id: "production-g", orderId: "missing-production-order", orderNo: "SO-G", status: "not_produced" },
    { id: "production-h", orderId: "order-e2", orderNo: "WRONG-SO", status: "not_produced" }
  ],
  installationJobs: [
    { id: "installation-i", orderId: "missing-installation-order", orderNo: "SO-I", status: "not_scheduled" }
  ],
  products: [{ id: "duplicate-product" }, { id: "duplicate-product" }]
};
const integrityBefore = JSON.stringify(integritySnapshot);
const completeIntegrityScan = scanWorkflowIntegrity(integritySnapshot);
"ABCDEFGHIJKLM".split("").forEach((category) => assert(completeIntegrityScan.categories[category].length > 0, `V: Integrity Check must detect category ${category}`));
assert(JSON.stringify(integritySnapshot) === integrityBefore, "V: Integrity Check preview must not modify scanned data");

resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", role: "Boss", active: true };
state.role = "Boss";
const repairQuote = validQuote("REPAIR-QUOTE", "Repair Customer");
repairQuote.status = "won";
repairQuote.linkedOrderId = "missing-order";
repairQuote.orderId = "missing-order";
const repairOrder = {
  id: "repair-order",
  orderNo: "SO2607992",
  orderNumber: "SO2607992",
  quoteId: repairQuote.id,
  quotationId: repairQuote.id,
  customer: { name: "Repair Customer", phone: "0123456789" },
  items: [{ id: "repair-item", quantity: 2, width: 1000, height: 1200 }],
  total: 1234,
  deposit: 234,
  balance: 1000,
  status: "Confirmed"
};
state.quotations = [repairQuote];
state.orders = [repairOrder];
const repairFinancialSnapshot = JSON.stringify({ customer: repairOrder.customer, items: repairOrder.items, total: repairOrder.total, deposit: repairOrder.deposit, balance: repairOrder.balance });
const quoteLinkIssue = scanWorkflowIntegrity().categories.B[0];
const linkRepair = await repairWorkflowIntegrityIssue(quoteLinkIssue.id, { targetId: repairOrder.id }, { confirm: false, downloadBackup: false });
assert(linkRepair.ok && state.quotations[0].linkedOrderId === repairOrder.id, "W: selected Quotation → Order link must repair by exact stable ID");
assert(JSON.stringify({ customer: state.orders[0].customer, items: state.orders[0].items, total: state.orders[0].total, deposit: state.orders[0].deposit, balance: state.orders[0].balance }) === repairFinancialSnapshot, "W: relationship repair must not alter customer, items or financial data");
assert(state.orders.length === 1 && state.quotations.length === 1, "W: relationship repair must not create or delete records");

state.orders.push({ id: "repair-follow-up", orderNo: "SO2607993", status: "follow_up", total: 500, deposit: 100, balance: 400 });
const statusConflict = scanWorkflowIntegrity().categories.D.find((issue) => issue.stableId === "repair-follow-up");
const statusRepair = await repairWorkflowIntegrityIssue(statusConflict.id, { nextStatus: "Confirmed" }, { confirm: false, downloadBackup: false });
assert(statusRepair.ok && state.orders.find((order) => order.id === "repair-follow-up").status === "Confirmed", "W: invalid Order follow_up status must change only after an explicit valid selection");
assert(state.orders.find((order) => order.id === "repair-follow-up").total === 500, "W: status repair must preserve financial data");

resetWorkflowState();
const ownershipQuote = validQuote("ESQ-2026-0003", "Tze Yee");
Object.assign(ownershipQuote, {
  id: "quote-1783130657886-e7f8c485de65a8",
  quotationNo: "ESQ-2026-0003",
  quoteNumber: "ESQ-2026-0003",
  customer: { name: "Tze Yee", phone: "0174590532" },
  phone: "0174590532",
  total: 5245.0113,
  deposit: 1000,
  balance: 4245.0113,
  status: "won",
  orderId: "order-ESQ-2026-0003",
  linkedOrderId: "order-ESQ-2026-0003",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  updatedAt: "2026-07-01T01:00:00.000Z"
});
const wrongOwnerQuote = validQuote("ESQ-2026-0011", "MS Chew");
Object.assign(wrongOwnerQuote, {
  id: "quote-ms-chew",
  quotationNo: "ESQ-2026-0011",
  quoteNumber: "ESQ-2026-0011",
  customer: { name: "MS Chew", phone: "0164950766" },
  total: 2436,
  deposit: 436,
  balance: 2000,
  status: "won",
  orderId: "order-1784103199329-c9c68eddeaad2e",
  linkedOrderId: "order-1784103199329-c9c68eddeaad2e",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  converted: true,
  convertedToOrder: true,
  updatedAt: "2026-07-01T01:00:00.000Z"
});
const tzeOrder = {
  id: "order-ESQ-2026-0003",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  quoteId: wrongOwnerQuote.id,
  quotationId: wrongOwnerQuote.id,
  quoteNumber: "ESQ-2026-0011",
  quotationNo: "ESQ-2026-0011",
  customer: { name: "Tze Yee", phone: "0174590532" },
  items: [{ id: "tze-item", productId: "p-1", width: 1500, height: 1800, quantity: 2 }],
  total: 5245.0113,
  deposit: 1000,
  balance: 4245.0113,
  status: "Confirmed",
  updatedAt: "2026-07-01T01:00:00.000Z"
};
const msOrder = {
  id: "order-1784103199329-c9c68eddeaad2e",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  quoteId: wrongOwnerQuote.id,
  quotationId: wrongOwnerQuote.id,
  quoteNumber: "ESQ-2026-0011",
  quotationNo: "ESQ-2026-0011",
  customer: { name: "MS Chew", phone: "0164950766" },
  items: [{ id: "ms-item", productId: "p-2", width: 900, height: 1200, quantity: 1 }],
  total: 2436,
  deposit: 436,
  balance: 2000,
  status: "Confirmed",
  updatedAt: "2026-07-01T01:00:00.000Z"
};
state.quotations = [ownershipQuote, wrongOwnerQuote];
state.orders = [tzeOrder, msOrder];
state.productionJobs = [
  { id: "production-tze", orderId: tzeOrder.id, orderNo: "SO2607011", orderNumber: "SO2607011", status: "in_production", assignedStaff: ["staff-a"], remarks: "Keep Tze progress", updatedAt: "2026-07-01T01:00:00.000Z" },
  { id: "production-ms", orderId: msOrder.id, orderNo: "SO2607011", orderNumber: "SO2607011", status: "completed", assignedStaff: ["staff-b"], remarks: "Keep MS progress", updatedAt: "2026-07-01T01:00:00.000Z" },
  { id: "production-number-only", orderNo: "SO2607011", orderNumber: "SO2607011", status: "not_produced", remarks: "Must stay untouched", updatedAt: "2026-07-01T01:00:00.000Z" }
];
state.installationJobs = [
  { id: "installation-tze", orderId: tzeOrder.id, orderNo: "SO2607011", orderNumber: "SO2607011", status: "scheduled", assignedStaff: ["installer-a"], remarks: "Keep Tze install", updatedAt: "2026-07-01T01:00:00.000Z" },
  { id: "installation-ms", orderId: msOrder.id, orderNo: "SO2607011", orderNumber: "SO2607011", status: "installed", assignedStaff: ["installer-b"], remarks: "Keep MS install", updatedAt: "2026-07-01T01:00:00.000Z" }
];
const ownershipBefore = structuredClone({
  quotations: state.quotations,
  orders: state.orders,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs
});
const ownershipIssue = scanWorkflowIntegrity().categories.M.find((issue) => issue.repair?.type === "order-ownership"
  && issue.repair.quotationId === ownershipQuote.id
  && issue.repair.orderId === tzeOrder.id);
assert(ownershipIssue && ownershipIssue.problem.includes("Order Number Ownership Conflict"), "W2: Category M must clearly flag the exact Order Number Ownership Conflict");
const ownershipComparison = buildSafeOrderOwnershipComparison(ownershipQuote.id, tzeOrder.id);
assert(ownershipComparison.quotation.id === ownershipQuote.id && ownershipComparison.order.id === tzeOrder.id, "W2: comparison must use the exact selected stable IDs");
assert(ownershipComparison.productionJobIds.includes("production-tze") && ownershipComparison.installationJobIds.includes("installation-tze"), "W2: comparison must list Production and Installation IDs by exact orderId");
assert(ownershipComparison.conflicts.some((record) => record.id === msOrder.id), "W2: comparison must show the exact conflicting MS Chew Order");

const rejectedOwnershipRepair = await repairOrderOwnership({
  quotationId: ownershipQuote.id,
  orderId: tzeOrder.id,
  conflicts: [{ orderId: msOrder.id, replacementOrderNo: "SO2607011" }]
}, { confirm: false, downloadBackup: false });
assert(!rejectedOwnershipRepair.ok && JSON.stringify(state.orders) === JSON.stringify(ownershipBefore.orders), "W2: a used replacement SO number must be rejected without mutation");

const ownershipRepair = await repairWorkflowIntegrityIssue(ownershipIssue.id, {
  quotationId: ownershipQuote.id,
  orderId: tzeOrder.id,
  conflicts: [{ orderId: msOrder.id, replacementOrderNo: "SO2607012" }]
}, { confirm: false, downloadBackup: false });
assert(ownershipRepair.ok, "W2: Safe Order Ownership Repair must complete with exact IDs and an unused conflict number");
const repairedQuote = state.quotations.find((row) => row.id === ownershipQuote.id);
const repairedTzeOrder = state.orders.find((row) => row.id === tzeOrder.id);
const repairedMsOrder = state.orders.find((row) => row.id === msOrder.id);
assert(repairedQuote.orderId === tzeOrder.id && repairedQuote.linkedOrderId === tzeOrder.id, "W2: ESQ-2026-0003 must open the exact Tze Yee Order");
assert(repairedTzeOrder.quoteId === ownershipQuote.id && repairedTzeOrder.quotationId === ownershipQuote.id, "W2: Tze Yee Order must reverse-link to the exact ESQ-2026-0003 quotation");
assert(findOrderByNumber("SO2607011")?.id === tzeOrder.id && repairedMsOrder.orderNo === "SO2607012", "W2: SO2607011 must belong only to Tze Yee and not MS Chew");
const protectedView = (record) => ({ customer: record.customer, items: record.items, total: record.total, deposit: record.deposit, balance: record.balance });
assert(JSON.stringify(protectedView(repairedTzeOrder)) === JSON.stringify(protectedView(tzeOrder)), "W2: Tze Yee customer, items and financial data must remain unchanged");
assert(JSON.stringify(protectedView(repairedMsOrder)) === JSON.stringify(protectedView(msOrder)), "W2: MS Chew customer, items and financial data must remain unchanged");
assert(state.productionJobs.find((row) => row.id === "production-tze").orderId === tzeOrder.id
  && state.productionJobs.find((row) => row.id === "production-ms").orderId === msOrder.id
  && state.installationJobs.find((row) => row.id === "installation-tze").orderId === tzeOrder.id
  && state.installationJobs.find((row) => row.id === "installation-ms").orderId === msOrder.id, "W2: Production and Installation orderId values must never be relinked by SO number");
assert(state.productionJobs.find((row) => row.id === "production-ms").orderNo === "SO2607012"
  && state.installationJobs.find((row) => row.id === "installation-ms").orderNo === "SO2607012", "W2: only exact MS Chew stable-ID-linked references must receive the replacement SO number");
assert(state.productionJobs.find((row) => row.id === "production-number-only").orderNo === "SO2607011", "W2: a number-only Production record must remain untouched");
assert(state.productionJobs.find((row) => row.id === "production-ms").status === "completed"
  && state.productionJobs.find((row) => row.id === "production-ms").assignedStaff[0] === "staff-b"
  && state.productionJobs.find((row) => row.id === "production-ms").remarks === "Keep MS progress", "W2: Production progress, staff and remarks must remain unchanged");
assert(state.orders.length === ownershipBefore.orders.length
  && state.quotations.length === ownershipBefore.quotations.length
  && state.productionJobs.length === ownershipBefore.productionJobs.length
  && state.installationJobs.length === ownershipBefore.installationJobs.length, "W2: repair must not create, delete, merge or archive records");
const persistedOwnershipOrders = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]");
assert(persistedOwnershipOrders.find((row) => row.id === tzeOrder.id)?.quoteId === ownershipQuote.id
  && persistedOwnershipOrders.find((row) => row.id === msOrder.id)?.orderNo === "SO2607012", "W2: refresh storage must preserve repaired ownership and the conflict number change");
applyCloudSnapshot({
  quotations: ownershipBefore.quotations.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  orders: ownershipBefore.orders.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  productionJobs: ownershipBefore.productionJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  installationJobs: ownershipBefore.installationJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" }))
});
assert(state.orders.find((row) => row.id === tzeOrder.id)?.quoteId === ownershipQuote.id
  && state.orders.find((row) => row.id === msOrder.id)?.orderNo === "SO2607012", "W2: stale cloud roundtrip must not reverse the repaired ownership");

resetWorkflowState();
state.quotations = structuredClone(ownershipBefore.quotations);
state.orders = structuredClone(ownershipBefore.orders);
state.productionJobs = structuredClone(ownershipBefore.productionJobs);
state.installationJobs = structuredClone(ownershipBefore.installationJobs);
const confirmedBefore = structuredClone({
  quotations: state.quotations,
  orders: state.orders,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs
});
const coveredTzeScan = scanCoveredOrderReferences("SO2607011");
assert(coveredTzeScan.ok
  && coveredTzeScan.confirmedOrderCandidates.includes(tzeOrder.id)
  && coveredTzeScan.quotationCandidates.includes(wrongOwnerQuote.id)
  && coveredTzeScan.records.some((entry) => entry.collection === "productionJobs" && entry.record.id === "production-number-only"), "W3: SO2607011 lookup must display every exact reference and derive selectable stable IDs");
const missingCoveredSelection = await recoverCoveredOrder({ orderNo: "SO2607011", confirmedOrderId: [tzeOrder.id], unconfirmedQuotationId: wrongOwnerQuote.id }, { confirm: false, downloadBackup: false });
assert(!missingCoveredSelection.ok && JSON.stringify(state.orders) === JSON.stringify(confirmedBefore.orders), "W3: multiple or missing stable-ID selections must stop without changing data");
const confirmedRepair = await recoverCoveredOrder({
  orderNo: "SO2607011",
  confirmedOrderId: tzeOrder.id,
  unconfirmedQuotationId: wrongOwnerQuote.id
}, { confirm: false, downloadBackup: false });
assert(confirmedRepair.ok, "W3: reusable Covered Order recovery must complete with the selected exact stable IDs");
const confirmedTzeQuote = state.quotations.find((row) => row.id === ownershipQuote.id);
const confirmedMsQuote = state.quotations.find((row) => row.id === wrongOwnerQuote.id);
const confirmedTzeOrder = state.orders.find((row) => row.id === tzeOrder.id);
const confirmedMsOrder = state.orders.find((row) => row.id === msOrder.id);
assert(findOrderByNumber("SO2607011")?.id === tzeOrder.id, "W3: SO2607011 must open the exact Tze Yee Order");
assert(findExistingOrderForQuote(confirmedTzeQuote)?.id === tzeOrder.id
  && confirmedTzeQuote.status === "won"
  && confirmedTzeQuote.orderId === tzeOrder.id
  && confirmedTzeOrder.quoteId === ownershipQuote.id
  && confirmedTzeOrder.quoteNumber === "ESQ-2026-0003", "W3: ESQ-2026-0003 and the Tze Yee Order must have exact symmetric links");
assert(quotationsForTab("follow_up").some((quote) => quote.id === wrongOwnerQuote.id), "W3: MS Chew must appear only as an unlinked Follow Up quotation");
assert(confirmedMsQuote.orderId === "" && confirmedMsQuote.linkedOrderId === ""
  && confirmedMsQuote.orderNo === "" && confirmedMsQuote.orderNumber === ""
  && confirmedMsQuote.converted === false && confirmedMsQuote.convertedToOrder === false, "W3: MS Chew must have no Order link or SO number");
assert(confirmedMsOrder.status === "cancelled_archived" && confirmedMsOrder.isArchived === true
  && confirmedMsOrder.archiveReason === "Unconfirmed quotation incorrectly created or linked as Order"
  && !isActiveOrderRecord(confirmedMsOrder), "W3: erroneous MS Chew Order must remain stored but be hidden from normal Orders");
const confirmedMsProduction = state.productionJobs.find((row) => row.id === "production-ms");
const confirmedMsInstallation = state.installationJobs.find((row) => row.id === "installation-ms");
assert(confirmedMsProduction.status === "cancelled_archived" && confirmedMsProduction.isArchived === true
  && confirmedMsProduction.orderId === msOrder.id && !isActiveWorkflowRecord(confirmedMsProduction)
  && !productionJobsForDisplay(state.productionJobs, false).some((row) => row.id === confirmedMsProduction.id), "W3: exact MS Chew Production must be archived without relinking and hidden from active Production");
assert(confirmedMsInstallation.status === "cancelled_archived" && confirmedMsInstallation.isArchived === true
  && confirmedMsInstallation.orderId === msOrder.id && !isActiveWorkflowRecord(confirmedMsInstallation), "W3: exact MS Chew Installation must be archived without relinking");
assert(confirmedMsProduction.statusBeforeArchive === "completed"
  && confirmedMsProduction.assignedStaff[0] === "staff-b"
  && confirmedMsProduction.remarks === "Keep MS progress"
  && confirmedMsInstallation.statusBeforeArchive === "installed"
  && confirmedMsInstallation.assignedStaff[0] === "installer-b"
  && confirmedMsInstallation.remarks === "Keep MS install", "W3: archived workflow records must preserve prior status, staff and remarks");
assert(state.productionJobs.find((row) => row.id === "production-tze").status === "in_production"
  && state.installationJobs.find((row) => row.id === "installation-tze").status === "scheduled"
  && state.productionJobs.find((row) => row.id === "production-number-only").status === "not_produced", "W3: Tze Yee and number-only workflow records must remain untouched");
assert(JSON.stringify(protectedView(confirmedTzeOrder)) === JSON.stringify(protectedView(tzeOrder))
  && JSON.stringify(protectedView(confirmedMsOrder)) === JSON.stringify(protectedView(msOrder))
  && JSON.stringify(protectedView(confirmedTzeQuote)) === JSON.stringify(protectedView(ownershipQuote))
  && JSON.stringify(protectedView(confirmedMsQuote)) === JSON.stringify(protectedView(wrongOwnerQuote)), "W3: all original customer, item and financial information must remain unchanged");
assert(state.orders.length === confirmedBefore.orders.length
  && state.quotations.length === confirmedBefore.quotations.length
  && state.productionJobs.length === confirmedBefore.productionJobs.length
  && state.installationJobs.length === confirmedBefore.installationJobs.length, "W3: confirmed repair must not hard-delete, merge or create records");
const persistedConfirmed = {
  quotations: JSON.parse(localStorage.getItem(storageKeys.quotations) || "[]"),
  orders: JSON.parse(localStorage.getItem(storageKeys.orders) || "[]"),
  productionJobs: JSON.parse(localStorage.getItem(storageKeys.productionJobs) || "[]"),
  installationJobs: JSON.parse(localStorage.getItem(storageKeys.installationJobs) || "[]")
};
assert(persistedConfirmed.quotations.find((row) => row.id === wrongOwnerQuote.id)?.status === "follow_up"
  && persistedConfirmed.orders.find((row) => row.id === msOrder.id)?.status === "cancelled_archived"
  && persistedConfirmed.productionJobs.find((row) => row.id === "production-ms")?.status === "cancelled_archived"
  && persistedConfirmed.installationJobs.find((row) => row.id === "installation-ms")?.status === "cancelled_archived", "W3: refresh storage must preserve the confirmed repair");
applyCloudSnapshot({
  quotations: confirmedBefore.quotations.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  orders: confirmedBefore.orders.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  productionJobs: confirmedBefore.productionJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  installationJobs: confirmedBefore.installationJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" }))
});
assert(state.quotations.find((row) => row.id === wrongOwnerQuote.id)?.status === "follow_up"
  && state.orders.find((row) => row.id === msOrder.id)?.status === "cancelled_archived"
  && state.productionJobs.find((row) => row.id === "production-ms")?.status === "cancelled_archived", "W3: stale cloud roundtrip must not reverse the confirmed repair");

resetWorkflowState();
const datinQuote = validQuote("ESQ-DATIN", "Datin Conni");
Object.assign(datinQuote, {
  id: "quote-datin-conni",
  customer: { name: "Datin Conni", phone: "0123000001" },
  items: [{ id: "datin-item", quantity: 2, width: 1200, height: 1800 }],
  total: 6800,
  deposit: 1800,
  balance: 5000,
  status: "won",
  orderId: "order-datin-conni",
  linkedOrderId: "order-datin-conni",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  remarks: "Confirmed Datin quotation"
});
const datinConflictQuote = validQuote("ESQ-DATIN-CONFLICT", "Unconfirmed Customer");
Object.assign(datinConflictQuote, {
  id: "quote-datin-conflict",
  customer: { name: "Unconfirmed Customer", phone: "0123000002" },
  items: [{ id: "conflict-item", quantity: 1, width: 800, height: 1000 }],
  total: 1900,
  deposit: 0,
  balance: 1900,
  status: "won",
  orderId: "order-datin-conflict",
  linkedOrderId: "order-datin-conflict",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  converted: true,
  convertedToOrder: true,
  remarks: "Unconfirmed quotation remains auditable"
});
const datinOrder = {
  id: "order-datin-conni",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  quoteId: datinConflictQuote.id,
  quotationId: datinConflictQuote.id,
  quoteNumber: datinConflictQuote.quotationNo,
  quotationNo: datinConflictQuote.quotationNo,
  customer: structuredClone(datinQuote.customer),
  items: structuredClone(datinQuote.items),
  total: datinQuote.total,
  deposit: datinQuote.deposit,
  balance: datinQuote.balance,
  status: "Confirmed",
  remarks: "Datin confirmed Order"
};
const datinConflictOrder = {
  id: "order-datin-conflict",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  quoteId: datinConflictQuote.id,
  quotationId: datinConflictQuote.id,
  quoteNumber: datinConflictQuote.quotationNo,
  quotationNo: datinConflictQuote.quotationNo,
  customer: structuredClone(datinConflictQuote.customer),
  items: structuredClone(datinConflictQuote.items),
  total: datinConflictQuote.total,
  deposit: datinConflictQuote.deposit,
  balance: datinConflictQuote.balance,
  status: "Confirmed",
  remarks: "Erroneous Order retained for audit"
};
state.quotations = [datinQuote, datinConflictQuote];
state.orders = [datinOrder, datinConflictOrder];
state.productionJobs = [
  { id: "production-datin-conflict", orderId: datinConflictOrder.id, orderNo: "SO2607013", status: "in_production", assignedStaff: ["staff-d"], items: structuredClone(datinConflictOrder.items), remarks: "Preserve production payload", statusHistory: ["not_produced", "in_production"] },
  { id: "production-datin-number-only", orderNo: "SO2607013", status: "not_produced", remarks: "Number-only reference stays active" }
];
state.installationJobs = [
  { id: "installation-datin-conflict", orderId: datinConflictOrder.id, orderNo: "SO2607013", status: "scheduled", assignedStaff: ["installer-d"], items: structuredClone(datinConflictOrder.items), remarks: "Preserve installation payload", statusHistory: ["not_scheduled", "scheduled"] }
];
const datinBefore = structuredClone({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs });
const datinScan = scanCoveredOrderReferences("SO2607013");
assert(datinScan.ok
  && datinScan.confirmedOrderCandidates.includes(datinOrder.id)
  && datinScan.quotationCandidates.includes(datinConflictQuote.id)
  && ["quotations", "orders", "productionJobs", "installationJobs"].every((collection) => datinScan.records.some((entry) => entry.collection === collection)), "W4: SO2607013 lookup must display Datin Conni and every conflicting collection");
const realConfirmedSelection = await recoverCoveredOrder({ orderNo: "SO2607013", confirmedOrderId: datinOrder.id, unconfirmedQuotationId: datinQuote.id }, { confirm: false, downloadBackup: false });
assert(!realConfirmedSelection.ok && JSON.stringify(state.orders) === JSON.stringify(datinBefore.orders), "W4: a quotation already pointing to the confirmed Order must not be returned to Follow Up");
const datinRepair = await recoverCoveredOrder({
  orderNo: "SO2607013",
  confirmedOrderId: datinOrder.id,
  unconfirmedQuotationId: datinConflictQuote.id
}, { confirm: false, downloadBackup: false });
assert(datinRepair.ok, "W4: Datin Conni must be selectable as the confirmed SO2607013 customer");
const recoveredDatinQuote = state.quotations.find((row) => row.id === datinQuote.id);
const recoveredDatinOrder = state.orders.find((row) => row.id === datinOrder.id);
const recoveredConflictQuote = state.quotations.find((row) => row.id === datinConflictQuote.id);
const archivedConflictOrder = state.orders.find((row) => row.id === datinConflictOrder.id);
assert(recoveredDatinQuote.status === "won" && recoveredDatinQuote.orderId === datinOrder.id
  && recoveredDatinOrder.quoteId === datinQuote.id && recoveredDatinOrder.orderNo === "SO2607013", "W4: SO2607013 must open Datin Conni through exact bidirectional links");
assert(recoveredConflictQuote.status === "follow_up" && !recoveredConflictQuote.orderNo && !recoveredConflictQuote.orderId
  && archivedConflictOrder.status === "cancelled_archived" && archivedConflictOrder.orderNo === "SO2607013", "W4: the unconfirmed customer receives no new SO number and its erroneous Order remains archived for audit");
assert(JSON.stringify(protectedView(recoveredDatinQuote)) === JSON.stringify(protectedView(datinQuote))
  && JSON.stringify(protectedView(recoveredDatinOrder)) === JSON.stringify(protectedView(datinOrder))
  && JSON.stringify(protectedView(recoveredConflictQuote)) === JSON.stringify(protectedView(datinConflictQuote))
  && JSON.stringify(protectedView(archivedConflictOrder)) === JSON.stringify(protectedView(datinConflictOrder)), "W4: customer, items and financial values must never move between Datin records");
const archivedDatinProduction = state.productionJobs.find((row) => row.id === "production-datin-conflict");
const archivedDatinInstallation = state.installationJobs.find((row) => row.id === "installation-datin-conflict");
assert(archivedDatinProduction.status === "cancelled_archived" && archivedDatinProduction.orderId === datinConflictOrder.id
  && archivedDatinInstallation.status === "cancelled_archived" && archivedDatinInstallation.orderId === datinConflictOrder.id
  && state.productionJobs.find((row) => row.id === "production-datin-number-only").status === "not_produced", "W4: jobs are archived only through the exact erroneous orderId; number-only references remain untouched");
assert(JSON.stringify(archivedDatinProduction.items) === JSON.stringify(datinBefore.productionJobs[0].items)
  && JSON.stringify(archivedDatinProduction.statusHistory) === JSON.stringify(datinBefore.productionJobs[0].statusHistory)
  && archivedDatinProduction.assignedStaff[0] === "staff-d"
  && archivedDatinInstallation.remarks === "Preserve installation payload", "W4: Production and Installation payload, history, staff and remarks must be preserved");
assert(JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((row) => row.id === datinConflictOrder.id)?.status === "cancelled_archived", "W4: refresh storage must preserve the Datin recovery");

resetWorkflowState();
const missingTzeQuote = validQuote("SO-2607-011", "Tze Yee");
Object.assign(missingTzeQuote, {
  id: "quote-1783130657886-e7f8c485de65a8",
  customer: { name: "Tze Yee", phone: "0174590532" },
  quotationNo: "SO-2607-011",
  quoteNo: "SO-2607-011",
  quoteNumber: "SO-2607-011",
  orderId: "order-ESQ-2026-0003",
  linkedOrderId: "order-ESQ-2026-0003",
  orderNo: "ESQ-2026-0003",
  orderNumber: "ESQ-2026-0003",
  status: "won",
  converted: true,
  convertedToOrder: true,
  total: 5245.0113,
  deposit: 1000,
  balance: 4245.0113,
  remarks: "Keep Tze quotation payload"
});
const janeQuote = validQuote("ESQ-2026-0003", "Jane");
Object.assign(janeQuote, { id: "quote-jane-covered", customer: { name: "Jane", phone: "0164931118" }, status: "won", orderId: "order-ESQ-2026-0003", linkedOrderId: "order-ESQ-2026-0003", total: 1815 });
const janeOrder = {
  id: "order-ESQ-2026-0003",
  orderNo: "ESQ-2026-00033",
  orderNumber: "ESQ-2026-00033",
  quoteId: janeQuote.id,
  quotationId: janeQuote.id,
  quoteNumber: "ESQ-2026-0003",
  quotationNo: "ESQ-2026-0003",
  customer: structuredClone(janeQuote.customer),
  items: structuredClone(janeQuote.items),
  total: 1815,
  deposit: 100,
  balance: 1715,
  status: "Confirmed",
  remarks: "Jane payload must not be used or changed"
};
const missingMsQuote = validQuote("ESQ-2026-0011", "MS Chew");
Object.assign(missingMsQuote, {
  id: "quote-1783586082779-020ce4ca5f2a3",
  customer: { name: "MS Chew", phone: "0164950766" },
  status: "won",
  orderId: "order-1784103199329-c9c68eddead2e",
  linkedOrderId: "order-1784103199329-c9c68eddead2e",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  total: 2436,
  deposit: 0,
  balance: 2436,
  remarks: "Keep MS quotation payload"
});
const missingMsOrder = {
  id: "order-1784103199329-c9c68eddead2e",
  orderNo: "SO2607011",
  orderNumber: "SO2607011",
  quoteId: missingMsQuote.id,
  quotationId: missingMsQuote.id,
  quoteNumber: "ESQ-2026-0011",
  quotationNo: "ESQ-2026-0011",
  customer: structuredClone(missingMsQuote.customer),
  items: structuredClone(missingMsQuote.items),
  total: 2436,
  deposit: 0,
  balance: 2436,
  status: "Confirmed",
  remarks: "Keep MS Order audit payload"
};
state.quotations = [missingTzeQuote, janeQuote, missingMsQuote];
state.orders = [janeOrder, missingMsOrder];
state.productionJobs = [
  { id: "production-missing-ms", orderId: missingMsOrder.id, orderNo: "SO2607011", status: "in_production", assignedStaff: ["staff-ms"], items: structuredClone(missingMsOrder.items), remarks: "Keep MS production", statusHistory: ["not_produced", "in_production"] },
  { id: "production-missing-number-only", orderNo: "SO2607011", status: "not_produced", remarks: "Number-only must remain active" }
];
state.installationJobs = [
  { id: "installation-missing-ms", orderId: missingMsOrder.id, orderNo: "SO2607011", status: "scheduled", assignedStaff: ["installer-ms"], items: structuredClone(missingMsOrder.items), remarks: "Keep MS installation", statusHistory: ["not_scheduled", "scheduled"] }
];
const missingTzeBefore = structuredClone({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs });
const tzeCustomerSearch = searchCoveredOrderQuotations("TzeYee");
const tzeEsqSearch = searchCoveredOrderQuotations("ESQ-2026-0003");
assert(tzeCustomerSearch.quotationCandidates.includes(missingTzeQuote.id)
  && tzeEsqSearch.quotationCandidates.includes(missingTzeQuote.id), "W5: missing confirmed quotation must be searchable by normalized customer or ESQ alias");
const missingTzeScan = scanMissingConfirmedOrderRecovery(missingTzeQuote.id, "SO2607011");
assert(missingTzeScan.ok
  && missingTzeScan.correctOrderCandidates.length === 0
  && missingTzeScan.records.some((entry) => entry.collection === "orders" && entry.record.id === janeOrder.id)
  && missingTzeScan.records.some((entry) => entry.collection === "orders" && entry.record.id === missingMsOrder.id)
  && missingTzeScan.records.some((entry) => entry.collection === "productionJobs" && entry.record.id === "production-missing-ms")
  && missingTzeScan.records.some((entry) => entry.collection === "installationJobs" && entry.record.id === "installation-missing-ms"), "W5: missing mode must show alias and exact stable-ID related records across all workflow collections");
const unselectedOwnerRecovery = await recoverMissingConfirmedOrder({ confirmedQuotationId: missingTzeQuote.id, intendedOrderNo: "SO2607011", incorrectQuotationIds: [], incorrectOrderIds: [] }, { confirm: false, downloadBackup: false });
assert(!unselectedOwnerRecovery.ok && JSON.stringify(state.orders) === JSON.stringify(missingTzeBefore.orders), "W5: an active SO owner not explicitly selected as incorrect must block without mutation");
const missingIncorrectOrderSelection = await recoverMissingConfirmedOrder({
  confirmedQuotationId: missingTzeQuote.id,
  intendedOrderNo: "SO2607011",
  incorrectQuotationIds: [missingMsQuote.id],
  incorrectOrderIds: []
}, { confirm: false, downloadBackup: false });
assert(!missingIncorrectOrderSelection.ok
  && missingIncorrectOrderSelection.message.includes(missingMsOrder.id)
  && JSON.stringify(state.orders) === JSON.stringify(missingTzeBefore.orders), "W5: selecting MS Chew quotation without its exact active Order must block without mutation");
const unrelatedSoOwner = {
  ...structuredClone(missingMsOrder),
  id: "order-unrelated-so2607011",
  quoteId: "quote-unrelated-so2607011",
  quotationId: "quote-unrelated-so2607011",
  customer: { name: "Unrelated Active Owner", phone: "0190000000" },
  total: 999,
  remarks: "Unrelated active SO owner must block"
};
state.orders = [...state.orders, unrelatedSoOwner];
const unrelatedOwnerBefore = JSON.stringify(state.orders);
const unrelatedOwnerRecovery = await recoverMissingConfirmedOrder({
  confirmedQuotationId: missingTzeQuote.id,
  intendedOrderNo: "SO2607011",
  incorrectQuotationIds: [missingMsQuote.id],
  incorrectOrderIds: [missingMsOrder.id]
}, { confirm: false, downloadBackup: false });
assert(!unrelatedOwnerRecovery.ok
  && unrelatedOwnerRecovery.message.includes(unrelatedSoOwner.id)
  && JSON.stringify(state.orders) === unrelatedOwnerBefore, "W5: an unrelated active SO owner must still block when it is not selected for archival");
state.orders = state.orders.filter((order) => order.id !== unrelatedSoOwner.id);
const missingTzeRecovery = await recoverMissingConfirmedOrder({
  confirmedQuotationId: missingTzeQuote.id,
  intendedOrderNo: "SO2607011",
  incorrectQuotationIds: [missingMsQuote.id],
  incorrectOrderIds: [missingMsOrder.id]
}, { confirm: false, downloadBackup: false });
assert(missingTzeRecovery.ok && missingTzeRecovery.confirmedOrderId !== janeOrder.id && state.orders.length === missingTzeBefore.orders.length + 1, "W5: Tze recovery must create one brand-new unique Order instead of reusing Jane or MS payload");
const recoveredMissingTzeQuote = state.quotations.find((row) => row.id === missingTzeQuote.id);
const recoveredMissingTzeOrder = state.orders.find((row) => row.id === missingTzeRecovery.confirmedOrderId);
const followedUpMsQuote = state.quotations.find((row) => row.id === missingMsQuote.id);
const archivedMissingMsOrder = state.orders.find((row) => row.id === missingMsOrder.id);
assert(findOrderByNumber("SO2607011")?.id === recoveredMissingTzeOrder.id
  && recoveredMissingTzeQuote.status === "won"
  && recoveredMissingTzeQuote.orderId === recoveredMissingTzeOrder.id
  && recoveredMissingTzeOrder.quoteId === missingTzeQuote.id
  && recoveredMissingTzeOrder.quoteNumber === "ESQ-2026-0003", "W5: SO2607011 must open the new Tze Order with exact bidirectional ESQ links");
assert(recoveredMissingTzeOrder.customer.name === "Tze Yee" && recoveredMissingTzeOrder.total === missingTzeQuote.total
  && recoveredMissingTzeOrder.deposit === missingTzeQuote.deposit && recoveredMissingTzeOrder.balance === missingTzeQuote.balance, "W5: new Tze Order payload and financial values must come only from the selected quotation snapshot");
assert(followedUpMsQuote.status === "follow_up" && !followedUpMsQuote.orderId && !followedUpMsQuote.orderNo
  && followedUpMsQuote.converted === false && followedUpMsQuote.convertedToOrder === false, "W5: selected MS quotation must return to Follow Up without an SO number");
assert(archivedMissingMsOrder.status === "cancelled_archived" && archivedMissingMsOrder.isArchived === true
  && archivedMissingMsOrder.archiveReason === "Incorrect Order payload covering confirmed quotation"
  && state.productionJobs.find((row) => row.id === "production-missing-ms").status === "cancelled_archived"
  && state.installationJobs.find((row) => row.id === "installation-missing-ms").status === "cancelled_archived"
  && state.productionJobs.find((row) => row.id === "production-missing-number-only").status === "not_produced", "W5: only explicitly selected wrong Order and exact-orderId jobs may be archived");
assert(JSON.stringify(state.orders.find((row) => row.id === janeOrder.id)) === JSON.stringify(janeOrder), "W5: unselected Jane conflict must remain byte-for-byte unchanged");
assert(JSON.stringify(protectedView(followedUpMsQuote)) === JSON.stringify(protectedView(missingMsQuote))
  && JSON.stringify(protectedView(archivedMissingMsOrder)) === JSON.stringify(protectedView(missingMsOrder)), "W5: selected incorrect records must preserve customer, items and finances");
const persistedMissingTzeOrders = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]");
assert(persistedMissingTzeOrders.some((row) => row.id === recoveredMissingTzeOrder.id && row.orderNo === "SO2607011"), "W5: local refresh storage must preserve the newly recovered Order");
applyCloudSnapshot({
  quotations: missingTzeBefore.quotations.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  orders: missingTzeBefore.orders.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  productionJobs: missingTzeBefore.productionJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  installationJobs: missingTzeBefore.installationJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" }))
});
assert(state.quotations.find((row) => row.id === missingTzeQuote.id)?.orderId === recoveredMissingTzeOrder.id
  && state.orders.some((row) => row.id === recoveredMissingTzeOrder.id)
  && state.orders.find((row) => row.id === missingMsOrder.id)?.status === "cancelled_archived", "W5: older cloud data must not reverse the successful missing Order recovery");

resetWorkflowState();
const missingDatinQuote = validQuote("ESQ-2026-0005", "Datin Connie");
Object.assign(missingDatinQuote, {
  id: "quote-1783169774121-d1c12989c04ae",
  customer: { name: "Datin Connie", phone: "0124818736" },
  status: "quoted",
  orderId: "order-ESQ-2026-0005",
  linkedOrderId: "",
  orderNo: "",
  orderNumber: "",
  converted: true,
  convertedToOrder: true,
  total: 14199.996,
  deposit: 3000,
  balance: 11199.996,
  remarks: "Keep Datin payload"
});
const shiauQuote = validQuote("ESQ-2026-0005", "Shiau fenn");
Object.assign(shiauQuote, {
  id: "quote-1783136724738-479f6aaaea7f4",
  customer: { name: "Shiau fenn", phone: "0125240355" },
  status: "won",
  orderId: "order-ESQ-2026-0005",
  linkedOrderId: "order-ESQ-2026-0005",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  converted: true,
  convertedToOrder: true,
  total: 5993.22
});
const shiauOrder = {
  id: "order-ESQ-2026-0005",
  orderNo: "SO2607013",
  orderNumber: "SO2607013",
  quoteId: missingDatinQuote.id,
  quotationId: missingDatinQuote.id,
  quoteNumber: "ESQ-2026-0005",
  quotationNo: "ESQ-2026-0005",
  customer: structuredClone(shiauQuote.customer),
  items: structuredClone(shiauQuote.items),
  total: shiauQuote.total,
  deposit: shiauQuote.deposit,
  balance: shiauQuote.balance,
  status: "Confirmed",
  remarks: "Shiau payload remains untouched"
};
state.quotations = [missingDatinQuote, shiauQuote];
state.orders = [shiauOrder];
const missingDatinBefore = structuredClone({ quotations: state.quotations, orders: state.orders });
const datinCustomerCandidates = searchCoveredOrderQuotations("Datin Conni");
const datinEsqCandidates = searchCoveredOrderQuotations("ESQ-2026-0005");
assert(datinCustomerCandidates.quotationCandidates.includes(missingDatinQuote.id)
  && datinEsqCandidates.quotationCandidates.includes(missingDatinQuote.id)
  && datinEsqCandidates.quotationCandidates.includes(shiauQuote.id), "W6: Datin must be selectable by normalized customer search while duplicate ESQ candidates remain visible by exact stable ID");
const missingDatinScan = scanMissingConfirmedOrderRecovery(missingDatinQuote.id, "SO2607013");
assert(missingDatinScan.ok && missingDatinScan.correctOrderCandidates.length === 0
  && missingDatinScan.records.some((entry) => entry.collection === "orders" && entry.record.id === shiauOrder.id)
  && missingDatinScan.records.some((entry) => entry.collection === "quotations" && entry.record.id === shiauQuote.id), "W6: Datin comparison must include the covered Shiau payload through exact links and ESQ aliases");
const missingDatinRecovery = await recoverMissingConfirmedOrder({
  confirmedQuotationId: missingDatinQuote.id,
  intendedOrderNo: "SO2607013",
  incorrectQuotationIds: [shiauQuote.id],
  incorrectOrderIds: [shiauOrder.id]
}, { confirm: false, downloadBackup: false });
assert(missingDatinRecovery.ok && state.orders.length === missingDatinBefore.orders.length + 1, "W6: Datin recovery must allow an explicitly selected Shiau quotation and active Order conflict");
const recoveredMissingDatinQuote = state.quotations.find((row) => row.id === missingDatinQuote.id);
const recoveredMissingDatinOrder = state.orders.find((row) => row.id === missingDatinRecovery.confirmedOrderId);
const followedUpShiauQuote = state.quotations.find((row) => row.id === shiauQuote.id);
const archivedShiauOrder = state.orders.find((row) => row.id === shiauOrder.id);
assert(findOrderByNumber("SO2607013")?.id === recoveredMissingDatinOrder.id
  && recoveredMissingDatinQuote.status === "won"
  && recoveredMissingDatinQuote.orderId === recoveredMissingDatinOrder.id
  && recoveredMissingDatinOrder.quoteId === missingDatinQuote.id
  && recoveredMissingDatinOrder.customer.name === "Datin Connie"
  && recoveredMissingDatinOrder.total === missingDatinQuote.total, "W6: SO2607013 must open the new Datin Order built only from the selected quotation snapshot");
assert(followedUpShiauQuote.status === "follow_up" && !followedUpShiauQuote.orderId && !followedUpShiauQuote.orderNo
  && archivedShiauOrder.status === "cancelled_archived" && archivedShiauOrder.isArchived === true, "W6: explicitly selected Shiau quotation and Order must return to Follow Up and archive in the same transaction");
assert(JSON.stringify(protectedView(followedUpShiauQuote)) === JSON.stringify(protectedView(shiauQuote))
  && JSON.stringify(protectedView(archivedShiauOrder)) === JSON.stringify(protectedView(shiauOrder)), "W6: selected Shiau customer, item and financial payload must remain unchanged");
assert(nextSalesOrderNumber(new Date("2026-07-20T00:00:00Z")) === "SO2607014", "W6: recovered SO2607013 must advance future SO issuance without going backward or duplicating the number");
const datinOrderCountBeforeRepeat = state.orders.length;
const repeatedMissingDatinConversion = await convertQuoteToOrder(missingDatinQuote.id);
assert(repeatedMissingDatinConversion.ok && repeatedMissingDatinConversion.existing === true
  && state.orders.length === datinOrderCountBeforeRepeat, "W6: converting the recovered quotation again must reuse the exact new Order and never create a duplicate SO");

resetWorkflowState();
const genuineConfirmedQuote = validQuote("ESQ-GENUINE-CONFIRMED", "Genuine Confirmed Customer");
genuineConfirmedQuote.status = "won";
state.quotations = [genuineConfirmedQuote];
const genuineConversion = await convertQuoteToOrder(genuineConfirmedQuote.id);
const genuineBeforeMissingRecovery = structuredClone({ quotations: state.quotations, orders: state.orders });
const duplicateGenuineRecovery = await recoverMissingConfirmedOrder({
  confirmedQuotationId: genuineConfirmedQuote.id,
  intendedOrderNo: "SO2607999",
  incorrectQuotationIds: [],
  incorrectOrderIds: []
}, { confirm: false, downloadBackup: false });
assert(!duplicateGenuineRecovery.ok
  && duplicateGenuineRecovery.message.includes(genuineConversion.order.id)
  && JSON.stringify(state.quotations) === JSON.stringify(genuineBeforeMissingRecovery.quotations)
  && JSON.stringify(state.orders) === JSON.stringify(genuineBeforeMissingRecovery.orders), "W6: a confirmed quotation with its own genuine correct active Order must still block duplicate Order creation");

resetWorkflowState();
const syncQuote = validQuote("SYNC-QUOTE", "Production Sync Customer");
syncQuote.status = "won";
state.quotations = [syncQuote];
const syncConversion = await convertQuoteToOrder(syncQuote.id);
const syncOrder = syncConversion.order;
const productionCountBeforeSend = state.productionJobs.length;
const sendResult = await sendOrderToProduction(syncOrder.id);
assert(sendResult.ok && state.orders.find((order) => order.id === syncOrder.id).productionJobId === state.productionJobs[0].id, "X: Send to Production must save the exact Production Job ID on the Order");
assert(state.orders.find((order) => order.id === syncOrder.id).productionStatus === "not_produced", "X: Send to Production must preserve the normalized initial Production status");
assert(Number.isFinite(Date.parse(state.orders.find((order) => order.id === syncOrder.id).sentToProductionAt)), "X: future Send to Production must record sentToProductionAt");
await sendOrderToProduction(syncOrder.id);
assert(state.productionJobs.length === productionCountBeforeSend, "X: repeated Send to Production must not create another Production Job");
const duplicateSendJob = { ...state.productionJobs[0], id: "production-send-duplicate-block" };
state.productionJobs.push(duplicateSendJob);
const beforeBlockedSend = JSON.stringify(state.orders.find((order) => order.id === syncOrder.id));
const blockedDuplicateSend = await sendOrderToProduction(syncOrder.id);
assert(!blockedDuplicateSend.ok && blockedDuplicateSend.blocked
  && state.productionJobs.length === productionCountBeforeSend + 1
  && JSON.stringify(state.orders.find((order) => order.id === syncOrder.id)) === beforeBlockedSend,
"X: Send to Production must block multiple exact active Jobs without changing the Order or creating another Job");
state.productionJobs = state.productionJobs.filter((job) => job.id !== duplicateSendJob.id);
await markProductionStatus(state.productionJobs[0].id, "in_production");
assert(state.orders.find((order) => order.id === syncOrder.id).productionStatus === "in_production", "X: In Production must synchronize to the exact linked Order");
await markProductionStatus(state.productionJobs[0].id, "completed");
assert(state.orders.find((order) => order.id === syncOrder.id).productionStatus === "completed", "X: Production Completed must synchronize to the exact linked Order");
const persistedWorkflow = {
  orders: JSON.parse(localStorage.getItem(storageKeys.orders) || "[]"),
  productionJobs: JSON.parse(localStorage.getItem(storageKeys.productionJobs) || "[]")
};
assert(persistedWorkflow.orders.find((order) => order.id === syncOrder.id).productionStatus === "completed", "X: synchronized Order Production status must survive refresh storage");
assert(persistedWorkflow.productionJobs.find((job) => job.orderId === syncOrder.id).status === "completed", "X: synchronized Production Job status must survive refresh storage");

resetWorkflowState();
const quotaSendQuote = validQuote("SYNC-QUOTA-SEND", "Quota Send Customer");
quotaSendQuote.status = "won";
state.quotations = [quotaSendQuote];
const quotaSendConversion = await convertQuoteToOrder(quotaSendQuote.id);
const sendQuotaIndexedDB = globalThis.indexedDB;
const sendQuotaFetch = globalThis.fetch;
const sendQuotaSetItem = localStorage.setItem;
globalThis.indexedDB = memoryIndexedDB();
globalThis.fetch = async () => { throw new Error("Simulated offline cloud"); };
localStorage.setItem = (key, value) => {
  if ([storageKeys.orders, storageKeys.productionJobs].includes(key)) throw new Error("The quota has been exceeded.");
  sendQuotaSetItem.call(localStorage, key, value);
};
const quotaSend = await sendOrderToProduction(quotaSendConversion.order.id);
localStorage.setItem = sendQuotaSetItem;
assert(quotaSend.ok && quotaSend.localCacheFull && !quotaSend.cloudOk
  && state.orders.find((order) => order.id === quotaSendConversion.order.id)?.status === "Sent to Production",
"X: Send to Production must retain an IndexedDB recovery copy when localStorage is full and cloud sync fails");
state.orders = loadJson(storageKeys.orders, []);
state.productionJobs = loadJson(storageKeys.productionJobs, []);
await hydrateOrderConversionCache();
assert(state.orders.find((order) => order.id === quotaSendConversion.order.id)?.status === "Sent to Production"
  && state.productionJobs.some((job) => job.orderId === quotaSendConversion.order.id),
"X: Send to Production recovery copy must restore the exact Order and Production link after refresh");
globalThis.indexedDB = sendQuotaIndexedDB;
globalThis.fetch = sendQuotaFetch;

resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", name: "Boss Test", role: "Boss", active: true };
state.role = "Boss";
const followUpQuote = validQuote("FOLLOW-UP-QUOTE", "Unconfirmed Customer");
followUpQuote.status = "won";
state.quotations = [followUpQuote];
const followUpConversion = await convertQuoteToOrder(followUpQuote.id);
const followUpOrderId = followUpConversion.order.id;
const followUpOrderNo = followUpConversion.order.orderNo;
state.orders = state.orders.map((order) => order.id === followUpOrderId ? {
  ...order,
  paidAmount: 225,
  amountPaid: 225,
  totalPaid: 225,
  balance: order.total - 225,
  remarks: "Preserve Order history"
} : order);
state.productionJobs.push({ id: "production-unrelated-number-only", orderId: "another-order", orderNo: followUpOrderNo, status: "in_production", remarks: "Must remain active" });
state.installationJobs.push({ id: "installation-unrelated-number-only", orderId: "another-order", orderNo: followUpOrderNo, status: "scheduled", remarks: "Must remain active" });
const returnBefore = structuredClone({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs });
const returnQuotaSetItem = localStorage.setItem;
const returnOriginalIndexedDB = globalThis.indexedDB;
globalThis.indexedDB = memoryIndexedDB();
localStorage.setItem = (key, value) => {
  if ([storageKeys.orders, storageKeys.productionJobs, storageKeys.installationJobs, storageKeys.warrantyCards, storageKeys.quotations].includes(key)) {
    throw new Error("The quota has been exceeded.");
  }
  returnQuotaSetItem.call(localStorage, key, value);
};
const returnResult = await returnOrderToFollowUp(followUpOrderId, "Customer did not confirm", { confirmPaid: false, downloadBackup: false });
assert(returnResult.ok && returnResult.localCacheFull, "Y1: Boss must be able to return an exact active Order to Follow Up when localStorage is full");
const returnedQuote = state.quotations.find((quote) => quote.id === followUpQuote.id);
const archivedFollowUpOrder = state.orders.find((order) => order.id === followUpOrderId);
assert(returnedQuote.status === "follow_up" && returnedQuote.workflowStatus === "follow_up"
  && returnedQuote.orderId === "" && returnedQuote.linkedOrderId === ""
  && returnedQuote.orderNo === "" && returnedQuote.orderNumber === ""
  && returnedQuote.converted === false && returnedQuote.convertedToOrder === false, "Y1: exact linked quotation must return to Follow Up with no SO relationship fields");
assert(archivedFollowUpOrder.status === "cancelled_archived" && archivedFollowUpOrder.isArchived === true
  && archivedFollowUpOrder.archiveReason === "Customer did not confirm"
  && archivedFollowUpOrder.statusBeforeArchive === returnBefore.orders[0].status
  && !isActiveOrderRecord(archivedFollowUpOrder), "Y1: selected Order must be archived, auditable and hidden from active Orders");
assert(archivedFollowUpOrder.orderNo === followUpOrderNo
  && archivedFollowUpOrder.paidAmount === 225 && archivedFollowUpOrder.amountPaid === 225 && archivedFollowUpOrder.totalPaid === 225
  && archivedFollowUpOrder.balance === returnBefore.orders[0].balance
  && JSON.stringify(archivedFollowUpOrder.customer) === JSON.stringify(returnBefore.orders[0].customer)
  && JSON.stringify(archivedFollowUpOrder.items) === JSON.stringify(returnBefore.orders[0].items), "Y1: original SO, customer, items and every existing payment value must remain unchanged");
assert(state.productionJobs.find((job) => job.orderId === followUpOrderId)?.status === "cancelled_archived"
  && state.productionJobs.find((job) => job.orderId === followUpOrderId)?.statusBeforeArchive
  && state.installationJobs.find((job) => job.orderId === followUpOrderId)?.status === "cancelled_archived"
  && state.installationJobs.find((job) => job.orderId === followUpOrderId)?.statusBeforeArchive, "Y1: only exact orderId-linked Production and Installation jobs must be safely archived");
assert(state.productionJobs.find((job) => job.id === "production-unrelated-number-only").status === "in_production"
  && state.installationJobs.find((job) => job.id === "installation-unrelated-number-only").status === "scheduled", "Y1: unrelated same-number jobs must remain unchanged");
assert(JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((order) => order.id === followUpOrderId)?.status !== "cancelled_archived",
  "Y1: quota fallback test must leave the stale localStorage Order unchanged");
state.quotations = loadJson(storageKeys.quotations, []);
state.orders = loadJson(storageKeys.orders, []);
state.productionJobs = loadJson(storageKeys.productionJobs, []);
state.installationJobs = loadJson(storageKeys.installationJobs, []);
state.warrantyCards = loadJson(storageKeys.warrantyCards, []);
await hydrateOrderConversionCache();
assert(state.orders.find((order) => order.id === followUpOrderId)?.status === "cancelled_archived"
  && state.quotations.find((quote) => quote.id === followUpQuote.id)?.status === "follow_up",
  "Y1: durable recovery storage must restore the complete Return to Follow Up transaction after refresh");
localStorage.setItem = returnQuotaSetItem;
globalThis.indexedDB = returnOriginalIndexedDB;
applyCloudSnapshot({
  quotations: returnBefore.quotations.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  orders: returnBefore.orders.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  productionJobs: returnBefore.productionJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" })),
  installationJobs: returnBefore.installationJobs.map((row) => ({ ...row, updatedAt: "2020-01-01T00:00:00.000Z" }))
});
assert(state.orders.find((order) => order.id === followUpOrderId)?.status === "cancelled_archived"
  && state.quotations.find((quote) => quote.id === followUpQuote.id)?.status === "follow_up", "Y1: older cloud data must not reverse Return to Follow Up");
await updateQuotationStatus(followUpQuote.id, "won");
const reconfirmed = await convertQuoteToOrder(followUpQuote.id);
assert(reconfirmed.ok && reconfirmed.order.id !== followUpOrderId && reconfirmed.order.orderNo !== followUpOrderNo
  && state.orders.find((order) => order.id === followUpOrderId)?.status === "cancelled_archived", "Y1: later confirmation must create a new active Order with the next unused SO and never restore the archived Order");

resetWorkflowState();
const legacyPaymentOrder = {
  id: "order-payment-ledger",
  orderNo: "SO2607099",
  orderNumber: "SO2607099",
  quoteId: "quote-payment-ledger",
  quotationId: "quote-payment-ledger",
  quoteNumber: "PAYMENT-QUOTE",
  quotationNo: "PAYMENT-QUOTE",
  customer: { name: "Payment Customer", phone: "0129999999" },
  items: [{ id: "payment-item", productName: "Security Screen", quantity: 1, width: 1000, height: 1000 }],
  total: 1000,
  deposit: 100,
  paidAmount: 100,
  amountPaid: 100,
  totalPaid: 100,
  balance: 900,
  status: "Confirmed",
  payments: [{ id: "payment-original-deposit", amount: 100, paymentDate: "2026-06-01", type: "Deposit", method: "Bank Transfer", status: "active", createdAt: "2026-06-01T00:00:00.000Z", createdBy: "Boss Test" }],
  productionJobId: "production-payment-ledger",
  installationJobId: "installation-payment-ledger",
  updatedAt: "2026-07-01T00:00:00.000Z"
};
state.orders = [legacyPaymentOrder];
state.quotations = [{ id: "quote-payment-ledger", orderId: legacyPaymentOrder.id, linkedOrderId: legacyPaymentOrder.id, status: "won", total: 1000 }];
state.productionJobs = [{ id: "production-payment-ledger", orderId: legacyPaymentOrder.id, status: "not_produced" }];
state.installationJobs = [{ id: "installation-payment-ledger", orderId: legacyPaymentOrder.id, status: "not_scheduled" }];
const normalizedLegacy = getOrderPaymentSummary(legacyPaymentOrder);
assert(normalizedLegacy.legacyPaid === 0 && normalizedLegacy.activePaymentTotal === 100 && normalizedLegacy.totalPaid === 100 && normalizedLegacy.balance === 900, "Y2: a legacy deposit mirrored by an active payment record must not be counted twice");
const paymentIdentityBefore = structuredClone({
  orderNo: legacyPaymentOrder.orderNo,
  customer: legacyPaymentOrder.customer,
  items: legacyPaymentOrder.items,
  total: legacyPaymentOrder.total,
  quoteId: legacyPaymentOrder.quoteId,
  productionJobId: legacyPaymentOrder.productionJobId,
  installationJobId: legacyPaymentOrder.installationJobId,
  paidAmount: legacyPaymentOrder.paidAmount,
  amountPaid: legacyPaymentOrder.amountPaid,
  deposit: legacyPaymentOrder.deposit
});
const missedDeposit = await recordOrderPayment({
  orderId: legacyPaymentOrder.id,
  paymentId: "payment-missed-progress",
  amount: 200,
  paymentDate: "2026-05-15",
  type: "Progress Payment",
  method: "Cash",
  referenceNumber: "OLD-CASH-15",
  note: "Forgotten historical payment"
}, { downloadBackup: false });
assert(missedDeposit.ok, "Y2: a missed payment must accept its older actual payment date");
let paymentOrder = state.orders.find((order) => order.id === legacyPaymentOrder.id);
let paymentSummary = getOrderPaymentSummary(paymentOrder);
assert(paymentSummary.totalPaid === 300 && paymentSummary.balance === 700
  && paymentOrder.payments.find((payment) => payment.id === "payment-missed-progress")?.paymentDate === "2026-05-15", "Y2: legacy deposit plus appended payment must calculate totalPaid and balance correctly");
const secondPayment = await recordOrderPayment({
  orderId: legacyPaymentOrder.id,
  paymentId: "payment-second-progress",
  amount: 150,
  paymentDate: "2026-07-10",
  type: "Progress Payment",
  method: "Card",
  referenceNumber: "CARD-150",
  note: "Second payment"
}, { downloadBackup: false });
paymentOrder = state.orders.find((order) => order.id === legacyPaymentOrder.id);
paymentSummary = getOrderPaymentSummary(paymentOrder);
assert(secondPayment.ok && paymentSummary.totalPaid === 450 && paymentSummary.balance === 550, "Y2: multiple active payments must use one normalized totalPaid and balance calculation");
const blockedOverpayment = await recordOrderPayment({
  orderId: legacyPaymentOrder.id,
  paymentId: "payment-blocked-overpay",
  amount: 600,
  paymentDate: "2026-07-11",
  type: "Final Payment",
  method: "Cash"
}, { downloadBackup: false });
assert(!blockedOverpayment.ok && !state.orders.find((order) => order.id === legacyPaymentOrder.id).payments.some((payment) => payment.id === "payment-blocked-overpay"), "Y2: overpayment must be blocked without explicit Boss/Admin confirmation");
const reversedPayment = await reverseOrderPayment({ orderId: legacyPaymentOrder.id, paymentId: "payment-second-progress", reversalReason: "Entered against the wrong receipt" }, { downloadBackup: false });
paymentOrder = state.orders.find((order) => order.id === legacyPaymentOrder.id);
paymentSummary = getOrderPaymentSummary(paymentOrder);
const reversedAudit = paymentOrder.payments.find((payment) => payment.id === "payment-second-progress");
assert(reversedPayment.ok && reversedAudit.status === "reversed" && reversedAudit.reversedAt && reversedAudit.reversedBy && reversedAudit.reversalReason === "Entered against the wrong receipt"
  && paymentSummary.totalPaid === 300 && paymentSummary.balance === 700, "Y2: payment reversal must preserve the original audit record and recalculate balance");
assert(JSON.stringify({
  orderNo: paymentOrder.orderNo,
  customer: paymentOrder.customer,
  items: paymentOrder.items,
  total: paymentOrder.total,
  quoteId: paymentOrder.quoteId,
  productionJobId: paymentOrder.productionJobId,
  installationJobId: paymentOrder.installationJobId,
  paidAmount: paymentOrder.paidAmount,
  amountPaid: paymentOrder.amountPaid,
  deposit: paymentOrder.deposit
}) === JSON.stringify(paymentIdentityBefore), "Y2: payment recording and reversal must not alter SO, customer, items, total, legacy paid fields or relationships");
assert(JSON.parse(localStorage.getItem(storageKeys.orders) || "[]").find((order) => order.id === legacyPaymentOrder.id)?.payments.find((payment) => payment.id === "payment-second-progress")?.status === "reversed", "Y2: Payment History and reversal must survive refresh storage");
applyCloudSnapshot({ orders: [{ ...legacyPaymentOrder, updatedAt: "2020-01-01T00:00:00.000Z" }] });
assert(state.orders.find((order) => order.id === legacyPaymentOrder.id)?.payments.find((payment) => payment.id === "payment-second-progress")?.status === "reversed"
  && getOrderPaymentSummary(state.orders.find((order) => order.id === legacyPaymentOrder.id)).balance === 700, "Y2: older cloud data must not overwrite the payment ledger or reversal");

resetWorkflowState();
state.currentUser = { userId: "boss-test", username: "boss-test", name: "Boss Test", role: "Boss", active: true };
state.role = "Boss";
state.users = [
  state.currentUser,
  { userId: "installer-exact-a", username: "installer-a", name: "Installer A", role: "Installer", active: true },
  { userId: "installer-exact-b", username: "installer-b", name: "Installer B", role: "Installer", active: true },
  { userId: "secretary-test", username: "secretary-test", name: "Secretary Test", role: "Secretary", active: true }
];
const dispatchOrder = {
  id: "order-installation-dispatch",
  orderNo: "SO2607201",
  orderNumber: "SO2607201",
  quoteNumber: "ESQ-DISPATCH-1",
  quotationNo: "ESQ-DISPATCH-1",
  customer: { name: "Dispatch Customer", phone: "0123000000", address: "Dispatch Address" },
  items: [{ id: "dispatch-item", productId: "roller", productName: "Roller", quantity: 1, width: 1000, height: 1200, unitPrice: 100, minimumSqft: 0, warrantyPeriod: "3 years" }],
  total: 500,
  balance: 300,
  status: "Confirmed",
  isArchived: false,
  updatedAt: "2026-07-15T00:00:00.000Z"
};
state.orders = [dispatchOrder];
const pendingInstallation = createInstallationJobFromOrder(dispatchOrder);
state.installationJobs = [pendingInstallation];
assert(pendingInstallation.status === "pending_arrangement" && pendingInstallation.dispatchStatus === "pending", "Z1: a new Installation must default to pending_arrangement and must not auto-dispatch");
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).map((job) => job.id).includes(pendingInstallation.id), "Z1: an Installer with an exact stable ID must see every active Installation job");
assert(installationJobsForUser({ role: "Installer" }).length === 0, "Z1: Installer visibility must fail closed when the logged-in stable ID is missing");

const arranged = await saveInstallationArrangement(pendingInstallation.id, {
  installationDate: "2026-07-25",
  installationTime: "10:30",
  assignedInstallerId: "installer-exact-a",
  address: "Exact Dispatch Address",
  contactPerson: "Dispatch Contact",
  phone: "0123000000",
  installationRemarks: "Call before arrival",
  requiredItems: "Ladder and fitting kit"
});
assert(arranged.ok && arranged.status === "ready_to_send", "Z2: date plus an exact Installer ID must set ready_to_send");
assert(state.installationJobs[0].assignedInstallerId === "installer-exact-a" && state.installationJobs[0].assignedInstallerName === "Installer A", "Z2: arrangement must store the selected exact staff/user ID and display name");
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).length === 1
  && installationJobsForUser({ userId: "installer-exact-b", role: "Installer" }).length === 1, "Z2: ready jobs remain visible to all authenticated Installers");

const sent = await sendInstallationToInstaller(pendingInstallation.id);
assert(sent.ok && state.installationJobs[0].status === "sent_to_installer" && state.installationJobs[0].dispatchStatus === "sent"
  && state.installationJobs[0].sentAt && state.installationJobs[0].sentBy, "Z3: explicit Send to Installer must store dispatch state and audit fields");
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).map((job) => job.id).includes(pendingInstallation.id), "Z3: the exact assigned Installer must see the sent job");
assert(installationJobsForUser({ userId: "installer-exact-b", role: "Installer" }).map((job) => job.id).includes(pendingInstallation.id), "Z3: another Installer may view the sent job but mutation permissions remain exact-ID protected");
const firstSentAt = state.installationJobs[0].sentAt;
const recall = await recallInstallationFromInstaller(pendingInstallation.id, "Wrong appointment time");
assert(recall.ok && state.installationJobs[0].status === "pending_arrangement" && state.installationJobs[0].dispatchStatus === "recalled"
  && state.installationJobs[0].recalledAt && state.installationJobs[0].recalledBy && state.installationJobs[0].recallReason === "Wrong appointment time", "Z4: Boss/Admin recall must hide the job and preserve a recall audit");
assert(state.installationJobs[0].assignedInstallerId === "installer-exact-a" && state.installationJobs[0].sentAt === firstSentAt
  && state.installationJobs[0].dispatchHistory.some((event) => event.action === "sent")
  && state.installationJobs[0].dispatchHistory.some((event) => event.action === "recalled"), "Z4: recall must preserve the prior exact assignment and complete dispatch history");
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).map((job) => job.id).includes(pendingInstallation.id), "Z4: a recalled active job remains visible in the shared Installer work pool");
state.installationJobs.push({ id: "installation-archived-hidden", orderId: dispatchOrder.id, assignedInstallerId: "installer-exact-a", status: "sent_to_installer", isArchived: true });
state.installationJobs.push({ id: "installation-cancelled-hidden", orderId: dispatchOrder.id, assignedInstallerId: "installer-exact-a", status: "cancelled_archived" });
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).map((job) => job.id).join(",") === pendingInstallation.id, "Z4: archived and cancelled jobs must remain hidden while the active recalled job remains visible");

const resent = await sendInstallationToInstaller(pendingInstallation.id);
assert(resent.ok, "Z5: editing or recall must not auto-send, but a later explicit send must be allowed");

const installationQuotaState = {
  orders: structuredClone(state.orders),
  installationJobs: structuredClone(state.installationJobs),
  currentUser: state.currentUser,
  role: state.role
};
const installationQuotaSetItem = localStorage.setItem;
const installationQuotaIndexedDB = globalThis.indexedDB;
const quotaWriteKeys = [];
globalThis.indexedDB = memoryIndexedDB();
await saveOrderConversionCache({
  quotations: [{ id: "quotation-recovery-must-survive" }],
  productionJobs: [{ id: "production-recovery-must-survive" }]
});
const quotaSecretary = state.users.find((user) => user.userId === "secretary-test");
const quotaOrder = { ...dispatchOrder, id: "order-secretary-installation-quota", orderNo: "SO2607299", orderNumber: "SO2607299" };
const quotaInstallation = { ...createInstallationJobFromOrder(quotaOrder), id: "installation-secretary-quota" };
state.currentUser = quotaSecretary;
state.role = "Secretary";
state.orders = [quotaOrder];
state.installationJobs = [quotaInstallation];
localStorage.setItem = (key, value) => {
  quotaWriteKeys.push(key);
  if ([storageKeys.orders, storageKeys.installationJobs].includes(key)) throw new Error("The quota has been exceeded.");
  installationQuotaSetItem.call(localStorage, key, value);
};
const quotaArrangement = await saveInstallationArrangement(quotaInstallation.id, {
  installationDate: "2026-07-30",
  installationTime: "09:00",
  assignedInstallerId: "installer-exact-a",
  address: "Quota-safe address"
});
assert(quotaArrangement.ok && quotaArrangement.localCacheFull && state.installationJobs[0].status === "ready_to_send",
  "Z5A: Secretary arrangement must retain a durable recovery copy when localStorage is full");
const quotaDispatch = await sendInstallationToInstaller(quotaInstallation.id);
assert(quotaDispatch.ok && quotaDispatch.localCacheFull && state.installationJobs[0].status === "sent_to_installer",
  "Z5A: Secretary Send to Installer must succeed through durable recovery when localStorage is full");
const quotaRecovery = await loadOrderConversionCache();
assert(quotaRecovery.orders?.[0]?.id === quotaOrder.id && quotaRecovery.installationJobs?.[0]?.status === "sent_to_installer"
  && quotaRecovery.quotations?.[0]?.id === "quotation-recovery-must-survive"
  && quotaRecovery.productionJobs?.[0]?.id === "production-recovery-must-survive",
"Z5A: targeted Installation recovery must merge with, not overwrite, other pending workflow recovery data");
assert(!quotaWriteKeys.includes(storageKeys.quotations) && !quotaWriteKeys.includes(storageKeys.productionJobs) && !quotaWriteKeys.includes(storageKeys.warrantyCards),
  "Z5A: Installation arrangement and dispatch must not rewrite unrelated workflow collections");
localStorage.setItem = installationQuotaSetItem;
globalThis.indexedDB = installationQuotaIndexedDB;
state.orders = installationQuotaState.orders;
state.installationJobs = installationQuotaState.installationJobs;
state.currentUser = installationQuotaState.currentUser;
state.role = installationQuotaState.role;
state.installationJobs = state.installationJobs.map((job) => job.id === pendingInstallation.id ? {
  ...job,
  status: "completed",
  dispatchStatus: "completed",
  completionStatus: "Completed",
  completionOutcome: "installed",
  completionDate: "2026-07-26T14:00",
  completedAt: "2026-07-26T14:00",
  afterPhotos: [{ id: "after-photo", dataUrl: "data:image/png;base64,AA==" }],
  customerSignature: "data:image/png;base64,AA==",
  installerRemark: "Installation completed",
  amountCollected: 300,
  updatedAt: "2026-07-26T14:00:00.000Z"
} : job);
const completedInstallation = state.installationJobs.find((job) => job.id === pendingInstallation.id);
assert(installationJobsForUser({ userId: "installer-exact-a", role: "Installer" }).some((job) => job.id === pendingInstallation.id)
  && completedInstallation.assignedInstallerId === "installer-exact-a"
  && completedInstallation.dispatchHistory.filter((event) => event.action === "sent").length === 2
  && completedInstallation.afterPhotos.length === 1 && completedInstallation.customerSignature && completedInstallation.amountCollected === 300,
"Z5: completed Installation history must retain exact assignment, dispatch history, photos, signature, payment and remarks");
const diagnostics = installationDispatchDiagnostics();
assert(diagnostics.completed === 1 && diagnostics.missingAssignedInstallerId === 0, "Z5: manager diagnostics must count active dispatch states without migrating records");

const installerSearchUser = { userId: "installer-search-exact", role: "Installer" };
const installerSearchOrder = {
  id: "order-installer-search",
  orderNo: "SO-2607-020",
  orderNumber: "SO-2607-020",
  customer: { name: "Search Customer", phone: "012-345 6789", area: "Taman Search Project", address: "Order Search Address" },
  projectName: "Taman Search Project",
  siteAddress: "Order Search Address"
};
const installerSearchSource = {
  role: "Installer",
  orders: [installerSearchOrder],
  installationJobs: [{
    id: "installation-search-sent",
    orderId: installerSearchOrder.id,
    orderNo: installerSearchOrder.orderNo,
    assignedInstallerId: installerSearchUser.userId,
    status: "sent_to_installer",
    customer: { name: "Search Customer", phone: "012-345 6789" },
    phone: "012-345 6789",
    projectName: "Taman Search Project",
    address: "Exact Installation Search Address",
    isArchived: false
  }, {
    id: "installation-search-completed",
    orderId: "order-search-completed",
    orderNo: "SO2607021",
    assignedInstallerId: installerSearchUser.userId,
    status: "completed",
    contactPerson: "Second Assigned Customer",
    phone: "0199990000",
    address: "Second Assigned Address",
    isArchived: false
  }, {
    id: "installation-search-other-installer",
    orderId: "order-search-other",
    orderNo: "SO2607020",
    assignedInstallerId: "installer-search-other",
    status: "sent_to_installer",
    customer: { name: "Search Customer" },
    phone: "0123456789",
    address: "Exact Installation Search Address",
    isArchived: false
  }, {
    id: "installation-search-pending",
    orderId: "order-search-pending",
    orderNo: "SO2607020",
    assignedInstallerId: installerSearchUser.userId,
    status: "pending_arrangement",
    customer: { name: "Search Customer" },
    isArchived: false
  }, {
    id: "installation-search-ready",
    orderId: "order-search-ready",
    orderNo: "SO2607020",
    assignedInstallerId: installerSearchUser.userId,
    status: "ready_to_send",
    customer: { name: "Search Customer" },
    isArchived: false
  }, {
    id: "installation-search-archived",
    orderId: "order-search-archived",
    orderNo: "SO2607020",
    assignedInstallerId: installerSearchUser.userId,
    status: "sent_to_installer",
    customer: { name: "Search Customer" },
    isArchived: true
  }]
};
assert(installationJobsForCurrentView(installerSearchUser, "SO2607020", installerSearchSource).map((job) => job.id).sort().join(",")
  === ["installation-search-sent", "installation-search-other-installer", "installation-search-pending", "installation-search-ready"].sort().join(","),
"Z5A: normalized SO search must search every active job in the shared Installer work pool");
assert(installationJobsForCurrentView(installerSearchUser, "search customer", installerSearchSource).map((job) => job.id).sort().join(",")
  === ["installation-search-sent", "installation-search-other-installer", "installation-search-pending", "installation-search-ready"].sort().join(",")
  && installationJobsForCurrentView(installerSearchUser, "0123456789", installerSearchSource).map((job) => job.id).sort().join(",")
  === ["installation-search-sent", "installation-search-other-installer"].sort().join(","),
"Z5A: Installer customer and normalized phone search must cover the active work pool");
assert(installationJobMatchesSearch(installerSearchSource.installationJobs[0], "taman search project", installerSearchSource)
  && installationJobMatchesSearch(installerSearchSource.installationJobs[0], "installation search address", installerSearchSource),
"Z5A: Installer search must include Location / Project and installation address");
assert(installationJobsForCurrentView(installerSearchUser, "", installerSearchSource).map((job) => job.id).sort().join(",")
  === ["installation-search-completed", "installation-search-sent", "installation-search-other-installer", "installation-search-pending", "installation-search-ready"].sort().join(","),
"Z5A: the unfiltered Installer list must contain every active job and exclude archived records");
setInstallationSearch("Second Assigned Customer");
assert(installationJobsForCurrentView(installerSearchUser, undefined, installerSearchSource).map((job) => job.id).join(",") === "installation-search-completed",
"Z5A: applied Installer search must filter the current assigned list");
setInstallationSearch("");
assert(installationJobsForCurrentView(installerSearchUser, undefined, installerSearchSource).length === 5,
"Z5A: Clear Search must restore every active Installation in the shared work pool");
setInstallationSearch("retained search");
resetWorkflowNavigationState("installation");
assert(workflowNavigationState().installation.search === "",
"Z5A: opening Installation from navigation must reset retained Installer search");

installerSearchSource.installationJobs[0].installationDate = "2026-08-12";
installerSearchSource.installationJobs[1].installationDate = "2026-07-20";
setInstallationDateRange("2026-08-01", "2026-08-31");
assert(installationJobMatchesDateRange(installerSearchSource.installationJobs[0])
  && !installationJobMatchesDateRange(installerSearchSource.installationJobs[1])
  && installationJobsForCurrentView(installerSearchUser, "", installerSearchSource).map((job) => job.id).join(",") === "installation-search-sent",
"Z5B: Installer date range must find the exact assigned unfinished job without exposing completed jobs outside the range");
setInstallationDateRange("", "");

const selfArrangePreviousState = { currentUser: state.currentUser, role: state.role, users: state.users, orders: state.orders, installationJobs: state.installationJobs };
const selfArrangeInstaller = { userId: "installer-self-exact", username: "installer-self", name: "Installer Self", role: "Installer", active: true };
const otherArrangeInstaller = { userId: "installer-self-other", username: "installer-other", name: "Installer Other", role: "Installer", active: true };
const selfArrangeOrder = { id: "order-installer-self-arrange", orderNo: "SO2608990", status: "Confirmed", isArchived: false };
const selfArrangeJob = { id: "installation-self-arrange", orderId: selfArrangeOrder.id, orderNo: selfArrangeOrder.orderNo, status: "pending_arrangement", isArchived: false, installationRemarks: "Preserve this note" };
const otherArrangeJob = { id: "installation-self-other", orderId: selfArrangeOrder.id, orderNo: selfArrangeOrder.orderNo, status: "pending_arrangement", assignedInstallerId: otherArrangeInstaller.userId, assignedInstallerName: otherArrangeInstaller.name, isArchived: false };
state.currentUser = selfArrangeInstaller;
state.role = selfArrangeInstaller.role;
state.users = [otherArrangeInstaller];
state.orders = [selfArrangeOrder];
state.installationJobs = [selfArrangeJob, otherArrangeJob];
const selfArranged = await saveInstallerSelfArrangement(selfArrangeJob.id, { installationDate: "2026-09-08", installationTime: "09:30", installationRemarks: "Customer confirmed" }, { downloadBackup: false });
const savedSelfJob = state.installationJobs.find((job) => job.id === selfArrangeJob.id);
assert(selfArranged.ok && savedSelfJob.assignedInstallerId === selfArrangeInstaller.userId && savedSelfJob.status === "ready_to_send"
  && savedSelfJob.dispatchStatus === "ready" && savedSelfJob.installationDate === "2026-09-08" && savedSelfJob.installationTime === "09:30"
  && state.orders[0].installationDate === "2026-09-08" && state.orders[0].installationStatus === "ready_to_send",
"Z5C: an Installer must claim an unassigned exact job for self and arrange its date without dispatching it");
assert(!state.users.some((user) => user.userId === selfArrangeInstaller.userId),
"Z5C: the verified logged-in Installer can self-arrange before the staff directory finishes hydrating");
const otherBefore = structuredClone(state.installationJobs.find((job) => job.id === otherArrangeJob.id));
const stealBlocked = await saveInstallerSelfArrangement(otherArrangeJob.id, { installationDate: "2026-09-09" }, { downloadBackup: false });
assert(!stealBlocked.ok && JSON.stringify(state.installationJobs.find((job) => job.id === otherArrangeJob.id)) === JSON.stringify(otherBefore),
"Z5C: an Installer must not take or mutate a job already assigned to another exact Installer ID");
state.installationJobs = state.installationJobs.map((job) => job.id === otherArrangeJob.id
  ? { ...job, installationDate: "2026-09-09", status: "ready_to_send", dispatchStatus: "ready" } : job);
const otherReadyBefore = structuredClone(state.installationJobs.find((job) => job.id === otherArrangeJob.id));
const otherDispatchBlocked = await sendInstallationToInstaller(otherArrangeJob.id);
assert(!otherDispatchBlocked.ok && JSON.stringify(state.installationJobs.find((job) => job.id === otherArrangeJob.id)) === JSON.stringify(otherReadyBefore),
"Z5C: an Installer must not dispatch another Installer's ready job");
const selfDispatched = await sendInstallationToInstaller(savedSelfJob.id);
const sentSelfJob = state.installationJobs.find((job) => job.id === savedSelfJob.id);
assert(selfDispatched.ok && sentSelfJob.status === "sent_to_installer" && sentSelfJob.assignedInstallerId === selfArrangeInstaller.userId
  && state.orders[0].installationStatus === "sent_to_installer" && state.orders[0].status === "Sent to Installer",
"Z5C: an Installer must dispatch their own ready job and update the linked Order before staff directory hydration");
assert(canCompleteInstallation() && canCompleteInstallationJob(sentSelfJob)
  && !canCompleteInstallationJob({ ...sentSelfJob, assignedInstallerId: otherArrangeInstaller.userId }),
"Z5C: an Installer can complete only their own dispatched installation");
const sentSelfBlocked = await saveInstallerSelfArrangement(savedSelfJob.id, { installationDate: "2026-09-10" }, { downloadBackup: false });
assert(!sentSelfBlocked.ok && state.installationJobs.find((job) => job.id === savedSelfJob.id).installationDate === sentSelfJob.installationDate,
"Z5C: self-arrangement must not alter a sent Installation");
state.currentUser = { userId: "secretary-installation", role: "Secretary", active: true };
state.role = "Secretary";
assert(canCompleteInstallation() && canCompleteInstallationJob(sentSelfJob),
"Z5C: Secretary can complete a dispatched installation");
state.currentUser = { userId: "sales-installation", role: "Sales", active: true };
state.role = "Sales";
assert(!canCompleteInstallation() && !canCompleteInstallationJob(sentSelfJob),
"Z5C: Sales retains no installation completion permission");
Object.assign(state, selfArrangePreviousState);

const mobileStoragePrevious = { currentUser: state.currentUser, role: state.role, users: state.users, orders: state.orders, installationJobs: state.installationJobs };
const mobileFetch = globalThis.fetch;
const mobileIndexedDB = globalThis.indexedDB;
const mobileSetItem = localStorage.setItem;
const mobileIdentity = { mode: identity.mode, user: identity.user };
const mobileCloudConfig = { url: runtimeEnv.VITE_SUPABASE_URL, key: runtimeEnv.VITE_SUPABASE_ANON_KEY };
state.currentUser = selfArrangeInstaller;
state.role = "Installer";
state.users = [otherArrangeInstaller];
state.orders = [{ ...selfArrangeOrder }];
state.installationJobs = [{ ...selfArrangeJob }];
identity.mode = "pin";
identity.user = selfArrangeInstaller;
runtimeEnv.VITE_SUPABASE_URL = "https://offline.example.invalid";
runtimeEnv.VITE_SUPABASE_ANON_KEY = "test-key";
localStorage.setItem("ecoScreenV2.preCloudWriteBackup.v2." + identity.companyId, "previous-backup");
const mobileCloud = Object.fromEntries(["users", "customers", "products", "quotations", "orders", "adsEntries", "socialLeads", "productionJobs", "installationJobs", "warrantyCards", "companySettings"]
  .map((collection) => [collection, []]));
mobileCloud.orders = structuredClone(state.orders);
mobileCloud.installationJobs = structuredClone(state.installationJobs);
let mobileCloudReads = 0;
globalThis.fetch = async (url, options = {}) => {
  const collection = new URL(String(url), "https://crm.test").searchParams.get("collection");
  if (options.method === "POST") {
    mobileCloud[collection] = JSON.parse(options.body).data;
    return { ok: true, status: 200, json: async () => ({ ok: true }), text: async () => "" };
  }
  if (collection === "all") {
    mobileCloudReads += 1;
    const rows = Object.entries(mobileCloud).map(([name, data]) => ({ collection: name, data, updated_at: "2026-09-01T00:00:00.000Z" }));
    return { ok: true, status: 200, json: async () => rows, text: async () => JSON.stringify(rows) };
  }
  const rows = mobileCloud[collection]?.length ? [{ collection, data: mobileCloud[collection], updated_at: "2026-09-01T00:00:00.000Z" }] : [];
  return { ok: true, status: 200, json: async () => rows, text: async () => JSON.stringify(rows) };
};
globalThis.indexedDB = undefined;
localStorage.setItem = (key, value) => {
  if ([storageKeys.orders, storageKeys.installationJobs].includes(key)) throw new Error("The quota has been exceeded.");
  mobileSetItem.call(localStorage, key, value);
};
const mobileArrangement = await saveInstallerSelfArrangement(selfArrangeJob.id, { installationDate: "2026-09-08", installationTime: "09:30" });
assert(mobileArrangement.ok && mobileArrangement.cloudOk && mobileArrangement.localCacheFull
  && mobileCloudReads === 1
  && mobileCloud.installationJobs.find((job) => job.id === selfArrangeJob.id)?.status === "ready_to_send"
  && mobileCloud.orders.find((order) => order.id === selfArrangeOrder.id)?.installationStatus === "ready_to_send",
"Z5C: Installer arrangement must save both exact cloud records when mobile browser storage and IndexedDB are unavailable");
state.orders = [{ ...selfArrangeOrder }];
state.installationJobs = [{ ...selfArrangeJob }];
globalThis.fetch = async () => { throw new Error("Simulated mobile network failure"); };
const mobileOfflineArrangement = await saveInstallerSelfArrangement(selfArrangeJob.id, { installationDate: "2026-09-08" });
assert(!mobileOfflineArrangement.ok && state.installationJobs[0].status === "pending_arrangement"
  && state.orders[0].status === "Confirmed",
"Z5C: Installer arrangement must report failure and preserve records when mobile storage and cloud are both unavailable");
localStorage.setItem = mobileSetItem;
globalThis.indexedDB = mobileIndexedDB;
globalThis.fetch = mobileFetch;
Object.assign(identity, mobileIdentity);
runtimeEnv.VITE_SUPABASE_URL = mobileCloudConfig.url;
runtimeEnv.VITE_SUPABASE_ANON_KEY = mobileCloudConfig.key;
Object.assign(state, mobileStoragePrevious);

const issueBoss = { userId: "boss-installation-issue", username: "boss-issue", name: "Boss Issue", role: "Boss", active: true };
const issueInstaller = { userId: "installer-issue-exact", username: "installer-issue", name: "Issue Installer", role: "Installer", active: true };
const issuePreviousState = { currentUser: state.currentUser, role: state.role, users: state.users, orders: state.orders, installationJobs: state.installationJobs };
state.currentUser = issueBoss;
state.role = issueBoss.role;
state.users = [issueBoss, issueInstaller];
state.orders = [{ id: "order-installation-issue", orderNo: "SO2608991", customer: { name: "Issue Customer", phone: "0123000991" }, status: "Sent to Installer" }];
state.installationJobs = [{ id: "installation-issue-exact", orderId: "order-installation-issue", orderNo: "SO2608991", status: "sent_to_installer", assignedInstallerId: issueInstaller.userId, isArchived: false }];
const issueReported = await reportInstallationIssue("installation-issue-exact", { type: "Installation Problem", description: "Track requires return visit" }, { downloadBackup: false });
const reportedIssue = state.installationJobs[0].installationIssues?.[0];
assert(issueReported.ok && reportedIssue?.installationId === "installation-issue-exact" && reportedIssue.orderId === "order-installation-issue"
  && installationIssuesForAll().length === 1,
"Z5B: a problem record must append to the exact Installation stable ID and appear once in the all-staff issue queue");
const issueAssigned = await assignInstallationIssue("installation-issue-exact", reportedIssue.issueId, issueInstaller.userId, { downloadBackup: false });
assert(issueAssigned.ok && state.installationJobs[0].installationIssues[0].assignedInstallerId === issueInstaller.userId
  && state.installationJobs[0].installationIssues[0].assignmentHistory.length === 1,
"Z5B: Boss/Admin/Secretary assignment must store the exact active Installer stable ID and retain assignment audit history");
Object.assign(state, issuePreviousState);

const malaysiaGroupingNow = new Date("2026-08-24T15:30:00.000Z");
const managerInstallationJobs = [
  { id: "group-unscheduled", orderId: "group-order-unscheduled", status: "pending_arrangement" },
  { id: "group-today", orderId: "group-order-today", orderNo: "SO2608002", status: "pending_arrangement", installationDate: "2026-08-24" },
  { id: "group-tomorrow", orderId: "group-order-tomorrow", orderNo: "SO2608003", status: "pending_arrangement", installationDate: "2026-08-25" },
  { id: "group-upcoming", orderId: "group-order-upcoming", orderNo: "SO2608004", status: "pending_arrangement", installationDate: "2026-08-30" },
  { id: "group-completed", orderId: "group-order-completed", orderNo: "SO2607001", status: "completed", installationDate: "2026-07-01", contactPerson: "Completed Search Customer", phone: "011-222 3333" }
];
const managerInstallationSource = {
  role: "Secretary",
  orders: managerInstallationJobs.map((job) => ({ id: job.orderId, orderNo: job.orderNo, customer: { name: job.contactPerson || job.id, phone: job.phone || "" } })),
  installationJobs: managerInstallationJobs
};
const groupingCounts = installationDateGroupCounts(managerInstallationJobs, malaysiaGroupingNow);
assert(groupingCounts.unscheduled === 1 && groupingCounts.today === 1 && groupingCounts.tomorrow === 1 && groupingCounts.upcoming === 1 && groupingCounts.completed === 1,
"Z5C: Boss/Admin/Secretary Installation grouping must classify every active job and use Malaysia calendar dates for Today/Tomorrow");
assert(installationDateGroup(managerInstallationJobs[2], malaysiaGroupingNow) === "tomorrow"
  && installationSchedulingGroup(managerInstallationJobs[4], malaysiaGroupingNow) === "completed",
"Z5C: Tomorrow and Completed grouping must not depend on browser UTC or an old installation date");
assert(installationJobsForCurrentView({ userId: "secretary-test", role: "Secretary" }, "SO2607001", managerInstallationSource).map((job) => job.id).join(",") === "group-completed"
  && installationJobsForCurrentView({ userId: "secretary-test", role: "Secretary" }, "Completed Search Customer", managerInstallationSource).map((job) => job.id).join(",") === "group-completed"
  && installationJobsForCurrentView({ userId: "secretary-test", role: "Secretary" }, "0112223333", managerInstallationSource).map((job) => job.id).join(",") === "group-completed",
"Z5C: completed Installation jobs must remain searchable by SO, customer and normalized phone");

const schedulingOrders = [
  { id: "schedule-waiting", status: "Confirmed" },
  { id: "schedule-not-produced", status: "Sent to Production", sentToProduction: true },
  { id: "schedule-in-production", status: "Sent to Production", sentToProductionAt: "2026-08-01T00:00:00.000Z" },
  { id: "schedule-completed", status: "Completed", completedAt: "2026-08-20T00:00:00.000Z" }
];
const schedulingSource = { productionJobs: [
  { id: "schedule-job-created-early", orderId: "schedule-waiting", status: "not_produced" },
  { id: "schedule-job-not-produced", orderId: "schedule-not-produced", status: "not_produced" },
  { id: "schedule-job-in-production", orderId: "schedule-in-production", status: "in_production" },
  { id: "schedule-job-completed", orderId: "schedule-completed", status: "completed" }
] };
assert(productionSchedulingGroup(schedulingOrders[0], schedulingSource) === "waiting"
  && productionSchedulingGroup(schedulingOrders[1], schedulingSource) === "not_produced"
  && productionSchedulingGroup(schedulingOrders[2], schedulingSource) === "in_production"
  && productionSchedulingGroup(schedulingOrders[3], schedulingSource) === "completed",
"Z5D: Scheduling must keep Production dispatch separate from exact Production work stage and never treat early Job existence as sent evidence");

const noPhotoCompletionError = validateCompletion({}, {
  fields: { completionDate: "2026-08-24T14:00", amountCollected: "0" },
  checklist: {
    "Product installed correctly": true,
    "Door/window tested": true,
    "Lock/handle tested": true,
    "Track checked": true,
    "Mesh checked": true,
    "Area cleaned": true,
    "Customer checked and accepted": true
  }
}, "data:image/png;base64,signature");
assert(noPhotoCompletionError === "", "Z5E: Installer completion must succeed validation without uploading any completion photo");
assert(canAccessPage("Boss", "scheduling") && canAccessPage("Admin", "scheduling") && canAccessPage("Secretary", "scheduling")
  && !canAccessPage("Installer", "scheduling"),
"Z5F: Scheduling must be accessible only to Boss/Admin/Secretary and remain unavailable to Installer");

const incompleteWarrantyJob = createInstallationJobFromOrder(dispatchOrder);
incompleteWarrantyJob.id = "installation-incomplete-warranty";
state.installationJobs.push(incompleteWarrantyJob);
const incompleteWarranty = await generateWarrantyCard(incompleteWarrantyJob.id);
assert(!incompleteWarranty.ok && incompleteWarranty.message.includes("Complete the Installation"), "Z6: incomplete Installation must show a clear Warranty validation error");
state.currentUser = state.users.find((user) => user.userId === "secretary-test");
state.role = "Secretary";
let popupAttempts = 0;
const previousWindowOpen = window.open;
window.open = () => { popupAttempts += 1; return null; };
const warrantyGenerated = await generateWarrantyCard(completedInstallation.id);
window.open = previousWindowOpen;
assert(warrantyGenerated.ok && warrantyGenerated.card && warrantyGenerated.card.status === "active", "Z7: Boss/Admin/Secretary must be able to generate a Warranty Card from a completed Installation");
assert(warrantyGenerated.card.orderId === dispatchOrder.id && warrantyGenerated.card.installationId === completedInstallation.id, "Z7: Warranty Card must use the exact linked Order and Installation stable IDs");
assert(/^WC-\d{4}-\d{4}$/.test(warrantyGenerated.card.warrantyCardNo)
  && warrantyGenerated.card.customerName === "Dispatch Customer"
  && warrantyGenerated.card.customerPhone === "0123000000"
  && warrantyGenerated.card.address === "Exact Dispatch Address"
  && warrantyGenerated.card.orderNo === "SO2607201"
  && warrantyGenerated.card.quotationNo === "ESQ-DISPATCH-1"
  && warrantyGenerated.card.warrantyItems[0].warrantyPeriod === "3 years"
  && warrantyGenerated.card.warrantyStartDate === "2026-07-26"
  && warrantyGenerated.card.warrantyExpiryDate === "2029-07-26"
  && warrantyGenerated.card.generatedBy === "Secretary Test", "Z7: Warranty Card must include the required customer, workflow, product, period and audit fields");
const visibleWarranty = warrantyGenerated.previewHtml;
assert(visibleWarranty.includes("Eco Screen") && visibleWarranty.includes("0195763499")
  && visibleWarranty.includes("Download / Print Warranty Card") && visibleWarranty.includes("mobile browser blocks new tabs")
  && popupAttempts === 0, "Z7: generation must visibly return an inline mobile-safe preview and must not depend on a popup");
assert(warrantyCardPreviewHtml(warrantyGenerated.card).includes(warrantyGenerated.card.warrantyCardNo), "Z7: saved Warranty Card must remain printable by its exact stable ID");
const warrantyCount = state.warrantyCards.length;
const reusedWarranty = await generateWarrantyCard(completedInstallation.id);
assert(reusedWarranty.ok && reusedWarranty.reused && state.warrantyCards.length === warrantyCount
  && reusedWarranty.card.id === warrantyGenerated.card.id, "Z8: an existing exact-Installation Warranty must be reused instead of duplicated");
const originalWarrantyNo = warrantyGenerated.card.warrantyCardNo;
const regeneratedWarranty = await generateWarrantyCard(completedInstallation.id, { regenerate: true });
assert(regeneratedWarranty.ok && regeneratedWarranty.regenerated && state.warrantyCards.length === warrantyCount
  && regeneratedWarranty.card.warrantyCardNo === originalWarrantyNo
  && regeneratedWarranty.card.auditHistory.some((event) => event.action === "regenerated"), "Z8: regeneration must preserve the Warranty Card number and append audit history");
const nextWarrantyNo = nextWarrantyCardNumber(new Date());
assert(/^WC-\d{4}-\d{4}$/.test(nextWarrantyNo) && nextWarrantyNo !== originalWarrantyNo, "Z8: new Warranty Card numbers must be readable and unique");

const warrantyPageNow = new Date("2026-08-05T04:00:00.000Z");
const warrantyPageSource = {
  orders: [
    { id: "warranty-order-exact", orderNo: "SO-2607-018", customer: { name: "Exact Warranty Customer", phone: "012-345 6789" }, projectName: "Order Project", siteAddress: "Order Address" },
    { id: "warranty-order-wrong", orderNo: "SO-2607-018", customer: { name: "Wrong Same SO Customer", phone: "0199999999" }, projectName: "Wrong Project", siteAddress: "Wrong Address" }
  ],
  installationJobs: [
    { id: "warranty-installation-exact", orderId: "warranty-order-exact", projectName: "Exact Installation Project", address: "Exact Installation Address", completionDate: "2026-07-31" },
    { id: "warranty-installation-wrong", orderId: "warranty-order-wrong", projectName: "Wrong Installation Project", address: "Wrong Installation Address", completionDate: "2026-07-30" }
  ]
};
const warrantyPageCards = [
  { id: "warranty-page-active", warrantyCardNo: "WC-2607-0018", orderId: "warranty-order-exact", installationId: "warranty-installation-exact", customerName: "Exact Warranty Customer", customerPhone: "012-345 6789", orderNo: "SO-2607-018", warrantyStartDate: "2026-07-31", warrantyExpiryDate: "2027-07-31", updatedAt: "2026-08-05T01:00:00.000Z" },
  { id: "warranty-page-active", warrantyCardNo: "WC-OLD-DUPLICATE", orderId: "warranty-order-wrong", installationId: "warranty-installation-wrong", warrantyExpiryDate: "2027-07-31", updatedAt: "2026-08-04T01:00:00.000Z" },
  { id: "warranty-page-soon", warrantyCardNo: "WC-2607-0019", orderId: "warranty-order-exact", installationId: "warranty-installation-exact", customerName: "Soon Customer", warrantyExpiryDate: "2026-09-01", updatedAt: "2026-08-05T02:00:00.000Z" },
  { id: "warranty-page-expired", warrantyCardNo: "WC-2607-0020", orderId: "warranty-order-exact", installationId: "warranty-installation-exact", customerName: "Expired Customer", warrantyExpiryDate: "2026-07-01", updatedAt: "2026-08-05T03:00:00.000Z" },
  { id: "warranty-page-unverified", warrantyCardNo: "WC-2607-0021", orderId: "warranty-order-exact", installationId: "warranty-installation-exact", customerName: "Unverified Customer", warrantyExpiryDate: "", updatedAt: "2026-08-05T04:00:00.000Z" }
];
const warrantyUnique = uniqueWarrantyCards(warrantyPageCards);
assert(warrantyUnique.length === 4 && warrantyUnique.find((card) => card.id === "warranty-page-active").warrantyCardNo === "WC-2607-0018",
  "Z9: Warranty page must deduplicate by exact Warranty stable ID and retain the latest record");
const warrantyExactDetails = warrantyRecordDetails(warrantyPageCards[0], warrantyPageSource);
assert(warrantyExactDetails.order.id === "warranty-order-exact"
  && warrantyExactDetails.installation.id === "warranty-installation-exact"
  && warrantyExactDetails.project === "Exact Installation Project"
  && warrantyExactDetails.address === "Exact Installation Address"
  && warrantyExactDetails.completedAt === "2026-07-31",
"Z9: Warranty page must resolve Order and Installation only through exact stable IDs");
assert(warrantyCardsForDisplay(warrantyPageCards, "wc 2607-0018", "", warrantyPageSource, warrantyPageNow).map((card) => card.id).join(",") === "warranty-page-active"
  && warrantyCardsForDisplay(warrantyPageCards, "so2607018", "", warrantyPageSource, warrantyPageNow).some((card) => card.id === "warranty-page-active")
  && warrantyCardsForDisplay(warrantyPageCards, "exact warranty customer", "", warrantyPageSource, warrantyPageNow).some((card) => card.id === "warranty-page-active")
  && warrantyCardsForDisplay(warrantyPageCards, "0123456789", "", warrantyPageSource, warrantyPageNow).some((card) => card.id === "warranty-page-active")
  && warrantyCardsForDisplay(warrantyPageCards, "exact installation project", "", warrantyPageSource, warrantyPageNow).some((card) => card.id === "warranty-page-active")
  && warrantyCardsForDisplay(warrantyPageCards, "exact installation address", "", warrantyPageSource, warrantyPageNow).some((card) => card.id === "warranty-page-active"),
"Z9: Warranty search must support normalized Warranty, SO, customer, phone, project and address values");
const warrantyCounts = warrantySummaryCounts(warrantyPageCards, warrantyPageNow);
assert(warrantyCounts.active === 2 && warrantyCounts.expiring_soon === 1 && warrantyCounts.expired === 1 && warrantyCounts.all === 4
  && warrantyStatusForCard(warrantyPageCards[3], warrantyPageNow) === "expired"
  && warrantyStatusForCard(warrantyPageCards[4], warrantyPageNow) === "unverified"
  && warrantyCardsForDisplay(warrantyPageCards, "", "expiring_soon", warrantyPageSource, warrantyPageNow).map((card) => card.id).join(",") === "warranty-page-soon",
"Z9: Malaysia-date Warranty summary and selected-card filters must classify active, expiring, expired and unverified records correctly");
assert(canAccessPage("Boss", "warranty") && canAccessPage("Admin", "warranty") && canAccessPage("Secretary", "warranty")
  && !canAccessPage("Installer", "warranty") && !canAccessPage("Sales", "warranty"),
"Z9: only Boss, Admin and Secretary must receive Warranty page access");

state.currentUser = { userId: "boss-count-test", username: "boss-count-test", name: "Boss Count Test", role: "Boss", active: true };
state.role = "Boss";
state.installationJobs = [];
const countActiveOrders = Array.from({ length: 15 }, (_, index) => ({
  id: `count-order-${index + 1}`,
  orderNo: `SO-COUNT-${index + 1}`,
  orderNumber: `SO-COUNT-${index + 1}`,
  status: index < 8 ? (index % 2 ? " Pending " : "Confirmed") : (["Sent to Production", " sent-to-production ", "IN PRODUCTION"][index % 3]),
  sentToProduction: index >= 8,
  customer: { name: `Count Customer ${index + 1}`, phone: `01000000${index + 1}` },
  total: 1000,
  deposit: 100,
  items: [{ productName: "Count Product", quantity: 1 }],
  createdAt: `2026-07-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`,
  updatedAt: `2026-07-${String(index + 1).padStart(2, "0")}T01:00:00.000Z`
}));
const countArchivedOrders = Array.from({ length: 11 }, (_, index) => ({
  id: `archived-count-order-${index + 1}`,
  orderNo: `SO-ARCHIVED-${index + 1}`,
  status: index % 3 === 0 ? "cancelled_archived" : index % 3 === 1 ? " Duplicate-Archived " : "CANCELED",
  isArchived: index % 3 !== 2,
  updatedAt: `2026-06-${String(index + 1).padStart(2, "0")}T00:00:00.000Z`
}));
state.orders = [...countActiveOrders, ...countArchivedOrders];
state.productionJobs = countActiveOrders.slice(8).map((order, index) => ({
  id: `count-order-production-${index + 1}`,
  orderId: order.id,
  status: ["In Production", "in-production", "sent_to_production"][index % 3],
  updatedAt: `2026-07-${String(index + 9).padStart(2, "0")}T02:00:00.000Z`
}));
assert(state.orders.length === 26 && uniqueActiveOrders(state.orders).length === 15,
  "AA1: 15 active plus 11 archived Orders must produce an active Dashboard count of 15, not the raw stored count of 26");
assert(!isActiveOrderRecord({ id: "archive-alias", status: " CANCELLED-ARCHIVED " })
  && normalizeWorkflowStatus(" Sent-to Production ") === "sent_to_production",
"AA1: workflow status normalization must ignore trim, capitalization, spaces and hyphens");
const duplicateActiveOrder = { ...countActiveOrders[0], customer: { name: "Older duplicate payload" }, updatedAt: "2026-01-01T00:00:00.000Z" };
assert(uniqueActiveOrders([...state.orders, duplicateActiveOrder]).length === 15
  && uniqueActiveOrders([...state.orders, duplicateActiveOrder]).find((order) => order.id === countActiveOrders[0].id).customer.name === "Count Customer 1",
"AA1: stable-ID duplicates must collapse to the latest active Order without double-counting");
setOrderNavigationFilter("pending");
assert(ordersForDisplay().length === 8 && workflowNavigationState().orders.filter === "pending", "AA2: the retained Pending category must narrow the Orders list before navigation reset");
resetWorkflowNavigationState("orders");
assert(ordersForDisplay().length === 15
  && workflowNavigationState().orders.filter === "all"
  && workflowNavigationState().orders.orderNumber === ""
  && workflowNavigationState().orders.customerName === ""
  && workflowNavigationState().orders.phone === ""
  && workflowNavigationState().orders.status === ""
  && workflowNavigationState().orders.installationDate === ""
  && workflowNavigationState().orders.page === 1,
"AA2: entering Orders must clear retained searches/status/date, select All and reset pagination");
setOrderNavigationFilter("production");
assert(ordersForDisplay().length === 7, "AA2: Orders category buttons must continue to filter after the navigation reset");
resetWorkflowNavigationState("orders");

const completedCountOrder = {
  ...countActiveOrders[0],
  id: "count-order-completed",
  orderNo: "SO-COUNT-COMPLETED",
  orderNumber: "SO-COUNT-COMPLETED",
  status: " completed ",
  updatedAt: "2026-07-30T00:00:00.000Z"
};
state.orders = [...countActiveOrders, completedCountOrder, ...countArchivedOrders];
setOrderNavigationFilter("completed");
assert(ordersForDisplay().some((order) => order.id === completedCountOrder.id)
  && uniqueActiveOrders(state.orders).some((order) => order.id === completedCountOrder.id),
"AA3: completed Orders must remain active and available in the separate Completed category");

state.orders = countActiveOrders;
const productionAliases = ["not_produced", "Not Produced", "pending", "Pending Production", "ready", "not-started", "in_production", "In Production", "Sent to Production", "sent-to-production", "completed", " Production Completed "];
const countActiveProduction = productionAliases.map((status, index) => ({
  id: `count-production-${index + 1}`,
  orderId: countActiveOrders[index % countActiveOrders.length].id,
  status,
  customerName: `Production Customer ${index + 1}`,
  updatedAt: `2026-07-${String(index + 1).padStart(2, "0")}T03:00:00.000Z`
}));
const countArchivedProduction = [
  { id: "count-production-archived-1", status: "duplicate_archived", isArchived: true },
  { id: "count-production-archived-2", status: " Cancelled-Archived " },
  { id: "count-production-archived-3", status: "CANCELED", isArchived: true }
];
state.productionJobs = [...countActiveProduction, ...countArchivedProduction];
assert(state.productionJobs.length === 15
  && uniqueActiveProductionJobs(state.productionJobs).length === 12
  && productionJobsForDisplay(state.productionJobs, false).length === 12,
"AA4: the normal Production list must show all 12 unique active jobs and hide all 3 archived/cancelled jobs");
assert(normalizeProductionStatus(" In-Production ") === "in_production"
  && normalizeProductionStatus(" Sent to Production ") === "in_production"
  && normalizeProductionStatus("READY") === "not_produced"
  && normalizeProductionStatus(" completed ") === "completed"
  && uniqueActiveProductionJobs(state.productionJobs).some((job) => normalizeProductionStatus(job.status) === "completed"),
"AA4: Production aliases must normalize for labels/categories without hiding active or completed jobs");
const olderProductionDuplicate = { ...countActiveProduction[0], status: "pending", updatedAt: "2026-01-01T00:00:00.000Z" };
assert(uniqueActiveProductionJobs([...state.productionJobs, olderProductionDuplicate]).length === 12,
  "AA4: duplicate Production stable IDs must not increase the active list count");
setProductionNavigationState({ search: "no-production-record-matches-this", showArchived: true });
assert(workflowNavigationState().production.search && workflowNavigationState().production.showArchived,
  "AA5: retained Production search and archived-only mode must be represented before navigation reset");
resetWorkflowNavigationState("production");
assert(workflowNavigationState().production.search === ""
  && workflowNavigationState().production.showArchived === false
  && productionJobsForCurrentView().length === 12,
"AA5: entering Production must clear text search, disable archived-only mode and restore the full unique active list");

resetWorkflowState();
state.currentUser = { userId: "boss-dispatch-test", username: "boss-dispatch-test", name: "Boss Dispatch Test", role: "Boss", active: true };
state.role = "Boss";
const dispatchOrders = Array.from({ length: 19 }, (_, index) => ({
  id: `dispatch-order-${index + 1}`,
  orderNo: `SO-DISPATCH-${index + 1}`,
  orderNumber: `SO-DISPATCH-${index + 1}`,
  customer: { name: index === 0 ? "Waiting Customer" : `Dispatched Customer ${index + 1}` },
  status: index === 0 || index >= 14 ? "Confirmed" : "Sent to Production",
  sentToProduction: index > 0 && index < 14,
  productionStatus: "not_produced",
  items: [{ productName: "Dispatch Product", quantity: 1 }],
  updatedAt: `2026-07-${String(index + 1).padStart(2, "0")}T01:00:00.000Z`
}));
const dispatchProductionJobs = dispatchOrders.slice(1).map((order, index) => ({
  id: `dispatch-production-${index + 1}`,
  orderId: order.id,
  orderNo: order.orderNo,
  status: index < 8 ? "not_produced" : "in_production",
  updatedAt: `2026-07-${String(index + 2).padStart(2, "0")}T02:00:00.000Z`
}));
dispatchOrders.slice(1, 7).forEach((order, index) => {
  order.productionJobId = dispatchProductionJobs[index].id;
  order.productionStatus = dispatchProductionJobs[index].status;
});
dispatchOrders.slice(7, 14).forEach((order, index) => {
  order.productionStatus = dispatchProductionJobs[index + 6].status;
});
dispatchOrders[18].productionJobId = dispatchProductionJobs[17].id;
state.orders = dispatchOrders;
state.productionJobs = dispatchProductionJobs;

assert(getOrderDispatchState(dispatchOrders[0]) === "waiting-to-send"
  && getOrderDispatchState(dispatchOrders[1]) === "sent-to-production"
  && getOrderDispatchState({ ...dispatchOrders[1], productionStatus: "not_produced" }) === "sent-to-production",
"AC1: Order dispatch state must remain separate from the Production Job work stage");
const dispatchStageCounts = productionWorkStageCounts();
assert(dispatchStageCounts.not_produced === 8 && dispatchStageCounts.in_production === 10 && dispatchStageCounts.completed === 0,
  "AC1: Production page stages must independently report 8 Not Produced and 10 In Production");
const initialDispatchScan = scanProductionDispatchIntegrity();
assert(initialDispatchScan.counts.Correct === 7
  && initialDispatchScan.counts["Missing forward productionJobId"] === 7
  && initialDispatchScan.counts["Production Job exists but Order dispatch fields are stale"] === 5
  && initialDispatchScan.repairableCount === 12,
"AC2: dispatch integrity scan must classify exact one-to-one relationships without matching by SO or customer");

const ambiguousOrderId = dispatchOrders[14].id;
const ambiguousDuplicateJob = { ...dispatchProductionJobs[13], id: "dispatch-production-ambiguous-duplicate" };
state.productionJobs.push(ambiguousDuplicateJob);
const ambiguousScan = scanProductionDispatchIntegrity();
assert(ambiguousScan.entries.find((entry) => entry.orderId === ambiguousOrderId)?.classification === "Multiple active Production Jobs",
  "AC2: multiple exact active Production Jobs must be classified as ambiguous");
const ordersBeforeAmbiguousRepair = JSON.stringify(state.orders);
const ambiguousRepair = await repairProductionDispatchIntegrity({ orderIds: [ambiguousOrderId] }, { confirm: false, downloadBackup: false });
assert(!ambiguousRepair.ok && JSON.stringify(state.orders) === ordersBeforeAmbiguousRepair,
  "AC2: ambiguous multiple active Jobs must block repair without changing Orders");
state.productionJobs = state.productionJobs.filter((job) => job.id !== ambiguousDuplicateJob.id);

const repairableDispatchIds = scanProductionDispatchIntegrity().entries.filter((entry) => entry.repairable).map((entry) => entry.orderId);
const productionSnapshotBeforeDispatchRepair = JSON.stringify(state.productionJobs);
const dispatchRepair = await repairProductionDispatchIntegrity({ orderIds: repairableDispatchIds }, { confirm: false, downloadBackup: false });
const repairedDispatchOrders = uniqueActiveOrders(state.orders);
assert(dispatchRepair.ok
  && repairedDispatchOrders.filter((order) => getOrderDispatchState(order) === "waiting-to-send").length === 1
  && repairedDispatchOrders.filter((order) => getOrderDispatchState(order) === "sent-to-production").length === 18,
"AC3: 19 active Orders with 18 explicitly repaired dispatch records must produce 1 Waiting and 18 Sent");
assert(repairableDispatchIds.every((orderId) => {
  const order = state.orders.find((row) => row.id === orderId);
  const exactJob = state.productionJobs.find((job) => job.orderId === orderId);
  return order.productionJobId === exactJob.id
    && order.status === "Sent to Production"
    && order.sentToProduction === true
    && order.productionStatus === normalizeProductionStatus(exactJob.status)
    && !order.sentToProductionAt;
}), "AC3: repair must use exact orderId, update only dispatch fields and never invent historical sentToProductionAt");
assert(JSON.stringify(state.productionJobs) === productionSnapshotBeforeDispatchRepair
  && state.productionJobs.length === 18
  && productionWorkStageCounts().not_produced === 8
  && productionWorkStageCounts().in_production === 10,
"AC3: one-time repair must not create, delete, archive or change any Production Job stage");
const persistedDispatchOrders = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]");
assert(persistedDispatchOrders.filter((order) => getOrderDispatchState(order) === "sent-to-production").length === 18,
  "AC3: repaired dispatch state must survive storage refresh");

state.language = "en";
assert(t("Waiting to Send") === "Waiting to Send" && t("Sent to Production") === "Sent to Production" && statusLabel("not_produced") === "Not Produced",
  "AC4: English dispatch and Production work-stage labels must remain separate");
state.language = "zh";
assert(t("Waiting to Send") === "等待发送" && t("Sent to Production") === "已发送生产" && statusLabel("not_produced") === "未开始生产",
  "AC4: Chinese dispatch and Production work-stage labels must remain language-consistent");
state.language = "en";

assert(JSON.stringify(OPENING_DIRECTION_VALUES) === JSON.stringify(["close_left", "close_right", "close_down", "double_open"]),
  "AB1: Opening Direction must expose only the four stable canonical values");
assert(JSON.stringify(COLOR_VALUES) === JSON.stringify(["white", "grey"]),
  "AB1: Color must expose only white and grey as stable canonical values");
assert(normalizeOpeningDirection("Left") === "close_left"
  && normalizeOpeningDirection("Right Close") === "close_right"
  && normalizeOpeningDirection("Bottom") === "close_down"
  && normalizeOpeningDirection("Double") === "double_open"
  && normalizeOpeningDirection("Double Open") === "double_open"
  && normalizeOpeningDirection("Double Opening") === "double_open"
  && normalizeOpeningDirection("对开") === "double_open"
  && normalizeOpeningDirection("双开") === "double_open"
  && normalizeOpeningDirection("左") === "close_left"
  && normalizeOpeningDirection("右") === "close_right"
  && normalizeOpeningDirection("下") === "close_down",
"AB1: known legacy Opening Direction aliases must normalize safely without rewriting records");
assert(normalizeColor("White") === "white"
  && normalizeColor("GRAY") === "grey"
  && normalizeColor("白色") === "white"
  && normalizeColor("灰") === "grey",
"AB1: known legacy Color aliases must normalize safely");
assert(normalizeColor("Bronze") === "Bronze" && normalizeOpeningDirection("Diagonal") === "Diagonal",
  "AB1: unknown legacy selections must remain preserved rather than being discarded");
const newCanonicalItem = makeQuoteItem();
assert(newCanonicalItem.color === "white" && newCanonicalItem.openingDirection === "close_left" && !("handlePosition" in newCanonicalItem),
  "AB1: new Quotation items must use canonical defaults and must not create Handle Position");

state.language = "en";
assert(openingDirectionLabel("close_left") === "Close Left"
  && openingDirectionLabel("close_right") === "Close Right"
  && openingDirectionLabel("close_down") === "Close Down"
  && openingDirectionLabel("double_open") === "Double Open"
  && colorLabel("white") === "White"
  && colorLabel("grey") === "Grey",
"AB1: English canonical labels must be consistent");
state.language = "zh";
assert(openingDirectionLabel("close_left") === "左关"
  && openingDirectionLabel("close_right") === "右关"
  && openingDirectionLabel("close_down") === "下关"
  && openingDirectionLabel("double_open") === "对开"
  && colorLabel("white") === "白色"
  && colorLabel("grey") === "灰色"
  && statusLabel("follow_up") === "跟进",
"AB1: Chinese canonical labels must be consistent");
assert(openingDirectionLabel("Diagonal") === "旧值: Diagonal" && colorLabel("Bronze") === "旧值: Bronze",
  "AB1: unknown legacy values must remain visible with a localized legacy marker");
state.language = "en";

const productionPrintOrder = {
  id: "order-production-print-exact",
  orderNo: "SO2607999",
  orderNumber: "SO2607999",
  quoteNumber: "ESQ-2026-PRINT",
  quotationNo: "ESQ-2026-PRINT",
  quoteId: "quote-production-print-exact",
  quotationId: "quote-production-print-exact",
  customer: { name: "Print & Customer", phone: "0123456789" },
  phone: "0123456789",
  projectName: "Order Project",
  siteAddress: "Order Site Address",
  installationDate: "2026-07-30",
  items: []
};
const productionPrintItems = Array.from({ length: 3 }, (_, index) => ({
  productName: index === 0 ? "Sliding Security Mesh Door with an intentionally long printable product description" : `Production Product ${index + 1}`,
  installationLocation: index === 0 ? "Living room opening beside the main entrance with long wrapping text" : `Room ${index + 1}`,
  width: 1234 + index,
  height: 2345 + index,
  quantity: index + 1,
  color: "Custom Grey",
  installType: "Outside install",
  openingDirection: "Sliding Right",
  trackSize: "3650",
  handleHeight: "1100",
  handlePosition: "Right",
  trackType: "Double Track",
  meshType: "1.0 Stainless Steel Net",
  lockType: index === 0 ? "Key Lock" : "-",
  remark: index === 0 ? "Long remark must wrap safely without overlap & must not become HTML <script>" : `Remark ${index + 1}`
}));
const productionPrintJob = {
  id: "production-print-exact",
  orderId: productionPrintOrder.id,
  quoteNumber: productionPrintOrder.quoteNumber,
  installationDate: productionPrintOrder.installationDate,
  status: "in_production",
  remark: "Check all dimensions before production.",
  items: productionPrintItems
};
const productionPrintSource = {
  installationJobs: [{
    id: "installation-production-print-exact",
    orderId: productionPrintOrder.id,
    phone: "0191112222",
    projectName: "Installer Project",
    address: "24 Installer Street, Bukit Mertajam, Penang",
    installationDate: "2026-07-30",
    installationRemarks: "Call customer before arrival.",
    status: "sent_to_installer",
    isArchived: false
  }, {
    id: "installation-same-so-wrong-order",
    orderId: "order-unrelated",
    orderNo: productionPrintOrder.orderNo,
    phone: "0110000000",
    address: "Wrong address selected by SO matching",
    installationDate: "2026-08-01",
    status: "sent_to_installer",
    isArchived: false
  }],
  quotations: [{
    id: "quote-production-print-exact",
    orderId: productionPrintOrder.id,
    phone: "0183334444",
    projectName: "Quotation Project",
    siteAddress: "Quotation Site Address"
  }]
};
const productionPrintHtml = productionSheetPrintHtml(productionPrintJob, productionPrintOrder, {
  companyName: "Eco Screen Sdn Bhd",
  companyPhone: "0195763499"
}, productionPrintSource);
const hollowProductionHtml = productionSheetPrintHtml({ ...productionPrintJob, items: [{ ...productionPrintItems[0], hollowProductId: "hollow-1x2", hollowName: "Hollow 1x2", hollowRate: 10, hollowPieces: 3, hollowWidthPieces: 2, hollowHeightPieces: 1 }] }, productionPrintOrder);
assert(hollowProductionHtml.includes("Hollow: Hollow 1x2 × 3")
  && hollowProductionHtml.includes("Width × 2 (1234 mm), Height × 1 (2345 mm)"),
  "Production Sheet: Hollow width and height allocation must be visible to production staff");
const powdercoatProductionHtml = productionSheetPrintHtml({ ...productionPrintJob, items: [{ ...productionPrintItems[0], powdercoat: true, powdercoatColor: "black" }] }, productionPrintOrder);
assert(powdercoatProductionHtml.includes("Powdercoat Color: Black"),
  "Production Sheet: selected powdercoat color must be visible to production staff");
assert(productionPrintHtml.includes('class="production-sheet"')
  && productionPrintHtml.includes('data-production-job-id="production-print-exact"')
  && productionPrintHtml.includes('data-order-id="order-production-print-exact"'),
"AB1: Production Sheet must be a dedicated print container tied to exact Production Job and Order stable IDs");
assert(productionPrintHtml.includes("Order No: SO2607999")
  && productionPrintHtml.includes("Print &amp; Customer")
  && productionPrintHtml.includes("ESQ-2026-PRINT")
  && productionPrintHtml.includes("2026-07-30")
  && productionPrintHtml.includes("In Production"),
"AB1: Production Sheet must print the exact SO, customer, quotation, installation date and production status");
assert(productionPrintHtml.includes("Phone")
  && productionPrintHtml.includes('href="tel:0191112222"')
  && productionPrintHtml.includes("Installer Project")
  && productionPrintHtml.includes("24 Installer Street, Bukit Mertajam, Penang")
  && productionPrintHtml.includes("Call customer before arrival.")
  && !productionPrintHtml.includes("Wrong address selected by SO matching"),
"AB1: Production Sheet must show the exact linked Installation contact, project, address and remark without SO-only matching");
const productionPrintContact = productionSheetContactDetails(productionPrintJob, productionPrintOrder, productionPrintSource);
assert(productionPrintContact.installation?.id === "installation-production-print-exact"
  && productionPrintContact.quotation?.id === "quote-production-print-exact"
  && productionPrintContact.phone === "0191112222"
  && productionPrintContact.address === "24 Installer Street, Bukit Mertajam, Penang"
  && productionPrintContact.project === "Installer Project"
  && productionPrintContact.installationDate === "2026-07-30",
"AB1: exact Installation fields must take priority over exact Order and Quotation fallbacks");
const productionOrderFallback = productionSheetContactDetails(productionPrintJob, productionPrintOrder, {
  installationJobs: [],
  quotations: productionPrintSource.quotations
});
assert(productionOrderFallback.phone === "0123456789"
  && productionOrderFallback.address === "Order Site Address"
  && productionOrderFallback.project === "Order Project"
  && productionOrderFallback.installationDate === "",
"AB1: a missing exact Installation must safely fall back to exact Order fields");
const quotationFallbackOrder = {
  ...productionPrintOrder,
  phone: "",
  customer: { name: "Print & Customer", phone: "", area: "" },
  projectName: "",
  siteAddress: ""
};
const productionQuotationFallback = productionSheetContactDetails(productionPrintJob, quotationFallbackOrder, {
  installationJobs: [],
  quotations: productionPrintSource.quotations
});
const productionQuotationFallbackHtml = productionSheetPrintHtml(productionPrintJob, quotationFallbackOrder, {
  companyName: "Eco Screen Sdn Bhd",
  companyPhone: "0195763499"
}, { installationJobs: [], quotations: productionPrintSource.quotations });
assert(productionQuotationFallback.phone === "0183334444"
  && productionQuotationFallback.address === "Quotation Site Address"
  && productionQuotationFallback.project === "Quotation Project"
  && productionQuotationFallbackHtml.includes("Not arranged"),
"AB1: missing Installation and Order contact fields must fall back to the exact Quotation and show Not arranged");
assert((productionPrintHtml.match(/data-production-item-row/g) || []).length === 3
  && productionPrintHtml.includes(">Product</th>")
  && productionPrintHtml.includes(">Installation Location</th>")
  && productionPrintHtml.includes(">Lock</th>")
  && productionPrintHtml.includes("Key Lock"),
"AB2: English Production Sheet must render every stored product row using English-only headings");
assert(productionPrintHtml.includes("Long remark must wrap safely without overlap &amp; must not become HTML &lt;script&gt;")
  && productionPrintHtml.includes("Production Remark")
  && productionPrintHtml.includes("Prepared by")
  && productionPrintHtml.includes("Checked by")
  && !productionPrintHtml.includes("Handle Position")
  && !productionPrintHtml.includes("把手位置")
  && !productionPrintHtml.includes(" / Product")
  && !productionPrintHtml.includes("moduleNavigation")
  && !productionPrintHtml.includes("Sync Now")
  && !productionPrintHtml.includes("<button"),
"AB2: printable content must safely wrap long text, retain the footer and exclude CRM controls");
const productionPrintCss = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
assert(productionPrintCss.includes("@page production-sheet")
  && productionPrintCss.includes("size: A4 portrait")
  && productionPrintCss.includes("margin: 10mm")
  && productionPrintCss.includes("body.production-sheet-print-mode #app > :not(#workflowPrintArea)"),
"AB3: Production printing must use a named A4 portrait page and isolate the dedicated sheet from the CRM application");
assert(productionPrintCss.includes("table-layout: fixed !important")
  && productionPrintCss.includes("overflow-wrap: anywhere")
  && productionPrintCss.includes("page-break-inside: avoid")
  && productionPrintCss.includes(".production-col-remark { width: 21mm; }")
  && !productionPrintCss.includes(".production-col-handle-position")
  && productionPrintCss.includes(".production-sheet-footer")
  && productionPrintCss.includes(".production-sheet-meta > .production-sheet-meta-wide")
  && productionPrintCss.includes(".production-sheet-phone-print")
  && productionPrintCss.includes("white-space: nowrap"),
"AB3: Production print CSS must fill the printable width, wrap long cells, keep rows intact and retain the signature footer");

state.language = "zh";
const chineseProductionPrintHtml = productionSheetPrintHtml(productionPrintJob, productionPrintOrder, {
  companyName: "Eco Screen Sdn Bhd",
  companyPhone: "0195763499"
}, productionPrintSource);
assert(chineseProductionPrintHtml.includes(">生产单<")
  && chineseProductionPrintHtml.includes(">产品</th>")
  && chineseProductionPrintHtml.includes(">安装位置</th>")
  && chineseProductionPrintHtml.includes(">左关</td>") === false
  && chineseProductionPrintHtml.includes(">旧值: Sliding Right</td>")
  && chineseProductionPrintHtml.includes("制单人")
  && chineseProductionPrintHtml.includes("审核人")
  && chineseProductionPrintHtml.includes("手机号码")
  && chineseProductionPrintHtml.includes("地点／项目")
  && chineseProductionPrintHtml.includes("安装地址")
  && chineseProductionPrintHtml.includes("安装备注")
  && !chineseProductionPrintHtml.includes("Production Sheet")
  && !chineseProductionPrintHtml.includes("Customer Name")
  && !chineseProductionPrintHtml.includes("Installation Address")
  && !chineseProductionPrintHtml.includes("Installation Remark")
  && !chineseProductionPrintHtml.includes("Prepared by"),
"AB4: Chinese Production Sheet must use Chinese-only interface headings while preserving unknown legacy item values");

const languageQuote = makeQuote();
const languageQuoteItem = makeQuoteItem();
Object.assign(languageQuoteItem, {
  productName: "Manual Product Name",
  width: "1000",
  height: "1200",
  quantity: "1",
  unitPrice: 100,
  color: "grey",
  openingDirection: "close_down",
  handlePosition: "Right",
  installationLocation: "Customer Entered Location"
});
languageQuote.quoteNumber = "ESQ-LANGUAGE-TEST";
languageQuote.customer = { name: "Customer Entered Name", phone: "0123456789", area: "Customer Entered Area", address: "Customer Entered Address", remark: "" };
languageQuote.items = [languageQuoteItem];
languageQuote.status = "quoted";
state.language = "en";
const englishQuotePrintHtml = quoteDocumentHtml(languageQuote);
const convertedLanguageOrder = createOrderFromQuote(languageQuote, {
  id: "order-language-preservation-test",
  orderNo: "SO-LANGUAGE-TEST"
});
assert(englishQuotePrintHtml.includes("Website: www.ecosecurityscreens.com")
  && englishQuotePrintHtml.includes("Close Down")
  && englishQuotePrintHtml.includes("Grey")
  && !englishQuotePrintHtml.includes("Handle Position")
  && languageQuoteItem.handlePosition === "Right"
  && convertedLanguageOrder.items[0].handlePosition === "Right",
"AB5: English Quotation output must include the website and canonical labels while preserving hidden legacy Handle Position data");
state.language = "zh";
const chineseQuotePrintHtml = quoteDocumentHtml(languageQuote);
assert(chineseQuotePrintHtml.includes("网站: www.ecosecurityscreens.com")
  && chineseQuotePrintHtml.includes("下关")
  && chineseQuotePrintHtml.includes("灰色")
  && chineseQuotePrintHtml.includes("条款与条件")
  && !chineseQuotePrintHtml.includes("BILL TO")
  && !chineseQuotePrintHtml.includes("JOB DETAILS")
  && !chineseQuotePrintHtml.includes("Terms &amp; Conditions")
  && !chineseQuotePrintHtml.includes("Handle Position"),
"AB5: Chinese Quotation output must use Chinese-only interface headings and omit Handle Position");

state.language = "en";
const doubleOpenQuote = validQuote("ESQ-DOUBLE-OPEN", "Double Open Customer");
doubleOpenQuote.items[0].openingDirection = "double_open";
const doubleOpenOrder = createOrderFromQuote(doubleOpenQuote, { id: "order-double-open", orderNo: "SO-DOUBLE-OPEN" });
const doubleOpenProduction = createProductionJobFromOrder(doubleOpenOrder);
assert(quoteDocumentHtml(doubleOpenQuote).includes("Double Open")
  && doubleOpenOrder.items[0].openingDirection === "double_open"
  && doubleOpenProduction.items[0].openingDirection === "double_open"
  && productionSheetPrintHtml(doubleOpenProduction, doubleOpenOrder).includes("Double Open"),
"AB7: double_open must remain canonical through Quotation print, converted Order, Production Job and Production Sheet");

resetWorkflowState();
state.language = "en";
state.currentUser = { userId: "secretary-duplicate-test", username: "secretary-duplicate-test", name: "Secretary Test", role: "Secretary", active: true };
state.role = "Secretary";
const duplicateSource = validQuote("ESQ-2026-0041", "Duplicate Source Customer");
Object.assign(duplicateSource, {
  id: "quote-duplicate-source",
  projectName: "Original Project",
  siteAddress: "Original Site Address",
  status: "won",
  workflowStatus: "won",
  orderId: "order-source-link",
  linkedOrderId: "order-source-link",
  orderNo: "SO2607041",
  orderNumber: "SO2607041",
  converted: true,
  convertedToOrder: true,
  convertedAt: "2026-07-01T00:00:00.000Z",
  payments: [{ id: "source-payment", amount: 500 }],
  deposit: 500,
  productionJobId: "production-source-link",
  installationJobId: "installation-source-link",
  warrantyCardId: "warranty-source-link",
  collectionRecords: [{ id: "collection-source" }],
  taxEnabled: true,
  taxRate: 8,
  salesperson: { id: "salesperson-source", name: "Sales Person" },
  updatedAt: "2026-07-01T00:00:00.000Z"
});
duplicateSource.customer.email = "customer@example.com";
duplicateSource.customer.company = "Customer Company";
duplicateSource.items[0].measurements = { width: 1000, height: 1200 };
duplicateSource.items[0].unitPrice = "125.50";
duplicateSource.items[0].discount = 5;
const aliasNumberQuote = { id: "quote-number-alias", quotationNo: "ESQ-2026-0042", status: "quoted", updatedAt: "2026-07-01T00:00:00.000Z" };
state.quotations = [duplicateSource, aliasNumberQuote];
assert(nextQuoteNumber(state.quotations, new Date("2026-07-17T00:00:00.000Z")) === "ESQ-2026-0043", "AC1: ESQ generation must include quoteNumber, quotationNo and quoteNo aliases and return the next unused number");
const duplicateSourceBefore = JSON.stringify(duplicateSource);
const duplicatedResult = await duplicateQuotation(duplicateSource.id, {
  customerName: "Duplicate Source Customer",
  phone: "0123456789",
  projectName: "Second Location Project",
  siteAddress: "Second Location Address",
  copyItems: true,
  copyPrices: true,
  copyRemarks: true
}, {
  now: "2026-07-17T09:30:00.000Z",
  idFactory: () => "quote-duplicate-created",
  syncCloud: async () => ({ ok: false, reason: "Local Mode Only" })
});
assert(duplicatedResult.ok && duplicatedResult.localOnly, "AC2: Secretary must be able to save a duplicate locally before cloud sync");
const duplicatedQuote = state.quotations.find((quote) => quote.id === "quote-duplicate-created");
assert(JSON.stringify(state.quotations.find((quote) => quote.id === duplicateSource.id)) === duplicateSourceBefore, "AC2: duplicating must leave the exact source Quotation unchanged");
assert(duplicatedQuote.quoteNumber === "ESQ-2026-0043" && duplicatedQuote.quotationNo === "ESQ-2026-0043" && duplicatedQuote.quoteNo === "ESQ-2026-0043", "AC2: duplicate must receive a new unique ESQ number across every quotation-number alias");
assert(duplicatedQuote.id !== duplicateSource.id && duplicatedQuote.createdAt === "2026-07-17T09:30:00.000Z" && duplicatedQuote.updatedAt === duplicatedQuote.createdAt
  && duplicatedQuote.createdBy === "Secretary Test", "AC2: duplicate must receive a new stable ID and exact creation audit fields");
assert(duplicatedQuote.status === "quoted" && duplicatedQuote.workflowStatus === "quoted" && quotationsForTab("quoted").some((quote) => quote.id === duplicatedQuote.id), "AC2: duplicate must start as a separate Quoted record");
assert(quotationProjectName(duplicatedQuote) === "Second Location Project" && duplicatedQuote.siteAddress === "Second Location Address"
  && duplicatedQuote.customer.address === "Second Location Address", "AC3: project name and site address must be independently editable per Quotation");
assert(duplicatedQuote.customer.email === "customer@example.com" && duplicatedQuote.customer.company === "Customer Company"
  && duplicatedQuote.items.length === 1 && duplicatedQuote.items[0].id !== duplicateSource.items[0].id
  && duplicatedQuote.items[0].unitPrice === "125.50" && duplicatedQuote.discount === 25
  && duplicatedQuote.taxEnabled === true && duplicatedQuote.taxRate === 8
  && duplicatedQuote.remark === "Quotation remark" && duplicatedQuote.salesperson.id === "salesperson-source", "AC3: selected customer, items, measurements, prices, tax, remarks and salesperson fields must copy into independent objects");
assert(!("orderId" in duplicatedQuote) && !("linkedOrderId" in duplicatedQuote) && !("orderNo" in duplicatedQuote) && !("orderNumber" in duplicatedQuote)
  && !("converted" in duplicatedQuote) && !("convertedToOrder" in duplicatedQuote) && !("convertedAt" in duplicatedQuote)
  && !("payments" in duplicatedQuote) && duplicatedQuote.deposit === 0 && !("productionJobId" in duplicatedQuote)
  && !("installationJobId" in duplicatedQuote) && !("warrantyCardId" in duplicatedQuote) && !("collectionRecords" in duplicatedQuote),
"AC4: Order, conversion, payment, deposit, Production, Installation, Warranty and collection fields must never copy");
assert(duplicatedQuote.duplicatedFromQuotationId === duplicateSource.id && duplicatedQuote.duplicatedFromQuotationNo === "ESQ-2026-0041", "AC4: duplicate audit fields must identify the exact source stable ID and ESQ number");
const persistedDuplicateQuotes = JSON.parse(localStorage.getItem(storageKeys.quotations) || "[]");
assert(persistedDuplicateQuotes.some((quote) => quote.id === duplicateSource.id) && persistedDuplicateQuotes.some((quote) => quote.id === duplicatedQuote.id), "AC5: refresh storage must preserve both the original and duplicate Quotations");
applyCloudSnapshot({ quotations: [{ ...duplicateSource, updatedAt: "2020-01-01T00:00:00.000Z" }] });
assert(state.quotations.some((quote) => quote.id === duplicateSource.id) && state.quotations.some((quote) => quote.id === duplicatedQuote.id), "AC5: an older cloud roundtrip must preserve both Quotations");
duplicatedQuote.items[0].width = "777";
assert(duplicateSource.items[0].width === "1000", "AC6: editing a duplicated item must never mutate the source item object");
const duplicatePrintHtml = quoteDocumentHtml(duplicatedQuote);
assert(duplicatePrintHtml.includes("Location / Project Name") && duplicatePrintHtml.includes("Second Location Project")
  && duplicatePrintHtml.includes("Site Address") && duplicatePrintHtml.includes("Second Location Address"), "AC6: Quotation preview and print must visibly include project name and site address");
const duplicateWon = await updateQuotationStatus(duplicatedQuote.id, "won");
assert(duplicateWon.ok, "AC7: duplicated Quotation must remain independently editable");
const duplicateConversion = await convertQuoteToOrder(duplicatedQuote.id);
assert(duplicateConversion.ok && state.orders.some((order) => order.quoteId === duplicatedQuote.id), "AC7: duplicated Quotation must convert through its own exact stable ID");
assert(JSON.stringify(state.quotations.find((quote) => quote.id === duplicateSource.id)) === duplicateSourceBefore, "AC7: converting the duplicate must not change the original Quotation");

const noCopyDuplicate = buildDuplicateQuotation(duplicateSource, {
  projectName: "Blank Copy Project",
  siteAddress: "Blank Copy Address",
  copyItems: false,
  copyPrices: false,
  copyRemarks: false
}, {
  now: "2026-07-17T10:00:00.000Z",
  quoteNumber: "ESQ-2026-0099",
  idFactory: () => "quote-no-copy",
  existingQuotations: state.quotations
});
assert(noCopyDuplicate.items.length === 0 && noCopyDuplicate.discount === 0 && noCopyDuplicate.deposit === 0 && noCopyDuplicate.remark === ""
  && noCopyDuplicate.customer.remark === "" && !("taxEnabled" in noCopyDuplicate), "AC8: unchecked copy options must omit items, prices, tax and remarks");
const beforeRollback = JSON.stringify(state.quotations);
const rollbackResult = await duplicateQuotation(duplicateSource.id, {}, {
  quoteNumber: "ESQ-2026-0100",
  idFactory: () => "quote-local-save-failure",
  saveLocal: () => ({ ok: false, reason: "Simulated local storage failure" }),
  syncCloud: async () => { throw new Error("Cloud must not run after local failure"); }
});
assert(!rollbackResult.ok && JSON.stringify(state.quotations) === beforeRollback, "AC8: local save failure must roll back the complete duplicate transaction before cloud sync");

let cloudFallbackNotified = false;
const cloudFallbackResult = await duplicateQuotation(duplicateSource.id, {}, {
  quoteNumber: "ESQ-2026-0101",
  idFactory: () => "quote-cloud-only-duplicate",
  saveLocal: () => ({ ok: false, reason: "Browser storage full" }),
  allowCloudFallback: true,
  onLocalSaveFailed: () => { cloudFallbackNotified = true; },
  syncCloud: async () => ({ ok: true, data: structuredClone(state.quotations) })
});
assert(cloudFallbackResult.ok && cloudFallbackResult.cloudOk && cloudFallbackResult.localSaved === false
  && cloudFallbackNotified && state.currentQuote.id === "quote-cloud-only-duplicate"
  && state.quotations.some((quote) => quote.id === duplicateSource.id),
"AC8: full browser storage must allow a cloud-confirmed duplicate without changing the source");
const beforeRejectedCloudFallback = JSON.stringify(state.quotations);
const rejectedCloudFallback = await duplicateQuotation(duplicateSource.id, {}, {
  quoteNumber: "ESQ-2026-0102",
  idFactory: () => "quote-unconfirmed-cloud-duplicate",
  saveLocal: () => ({ ok: false, reason: "Browser storage full" }),
  allowCloudFallback: true,
  syncCloud: async () => ({ ok: true, data: [] })
});
assert(!rejectedCloudFallback.ok && JSON.stringify(state.quotations) === beforeRejectedCloudFallback,
"AC8: cloud fallback must roll back when the new stable ID is absent from the cloud response");

resetWorkflowState();
state.currentUser = { userId: "boss-quotation-archive", username: "boss-quotation-archive", name: "Boss Archive", role: "Boss", active: true };
state.role = "Boss";
const archiveQuote = validQuote("ESQ-ARCHIVE-001", "Archive Customer");
Object.assign(archiveQuote, {
  id: "quote-archive-exact",
  status: "quoted",
  workflowStatus: "quoted",
  projectName: "Archive Project",
  siteAddress: "Archive Site",
  total: 1234.56,
  duplicatedFromQuotationId: "quote-source-audit",
  duplicatedFromQuotationNo: "ESQ-SOURCE-AUDIT",
  updatedAt: "2026-07-17T11:00:00.000Z"
});
state.quotations = [archiveQuote];
const archivePreservedBefore = JSON.stringify({
  quoteNumber: archiveQuote.quoteNumber,
  customer: archiveQuote.customer,
  items: archiveQuote.items,
  total: archiveQuote.total,
  projectName: archiveQuote.projectName,
  siteAddress: archiveQuote.siteAddress,
  remark: archiveQuote.remark,
  duplicatedFromQuotationId: archiveQuote.duplicatedFromQuotationId,
  duplicatedFromQuotationNo: archiveQuote.duplicatedFromQuotationNo
});
assert(quotationArchiveEligibility(archiveQuote).ok, "AD1: an unlinked Quoted record must be eligible for safe archive");
const archivedQuoteResult = await archiveQuotation(archiveQuote.id, "Customer requested removal from active quotations", {
  now: "2026-07-17T12:00:00.000Z",
  downloadBackup: false,
  syncCloud: async () => ({ ok: false, reason: "Simulated cloud failure" })
});
const archivedQuote = state.quotations.find((quote) => quote.id === archiveQuote.id);
assert(archivedQuoteResult.ok && archivedQuoteResult.cloudOk === false
  && archivedQuote.status === "deleted_archived" && archivedQuote.statusBeforeArchive === "quoted"
  && archivedQuote.isArchived === true && archivedQuote.archivedBy === "Boss Archive"
  && quotationsForTab("quoted").length === 0 && quotationsForTab("deleted_archived")[0]?.id === archiveQuote.id,
"AD1: safe archive must survive cloud failure, keep the exact record, and hide it from normal Quotation tabs");
assert(JSON.stringify({
  quoteNumber: archivedQuote.quoteNumber,
  customer: archivedQuote.customer,
  items: archivedQuote.items,
  total: archivedQuote.total,
  projectName: archivedQuote.projectName,
  siteAddress: archivedQuote.siteAddress,
  remark: archivedQuote.remark,
  duplicatedFromQuotationId: archivedQuote.duplicatedFromQuotationId,
  duplicatedFromQuotationNo: archivedQuote.duplicatedFromQuotationNo
}) === archivePreservedBefore, "AD2: archive must preserve ESQ, customer, items, prices, total, location, address, remarks and duplication audit fields");

state.orders = [{ id: "order-block-restore", quoteId: archiveQuote.id, quotationId: archiveQuote.id, status: "Confirmed", isArchived: false }];
const blockedRestore = await restoreQuotation(archiveQuote.id, "Should remain blocked", { downloadBackup: false, syncCloud: async () => ({ ok: true }) });
assert(!blockedRestore.ok && archivedQuote.status === "deleted_archived", "AD3: an exact active Order relationship must block restoring a deleted Quotation");
state.orders = [];
const restoredQuoteResult = await restoreQuotation(archiveQuote.id, "Customer requested restoration", {
  now: "2026-07-17T13:00:00.000Z",
  downloadBackup: false,
  syncCloud: async () => ({ ok: true })
});
const restoredQuote = state.quotations.find((quote) => quote.id === archiveQuote.id);
assert(restoredQuoteResult.ok && restoredQuote.status === "quoted" && restoredQuote.isArchived === false
  && restoredQuote.restoredBy === "Boss Archive" && restoredQuote.restoreReason === "Customer requested restoration"
  && restoredQuote.orderId === "" && restoredQuote.linkedOrderId === "" && restoredQuote.orderNo === "" && restoredQuote.orderNumber === ""
  && restoredQuote.converted === false && restoredQuote.convertedToOrder === false,
"AD3: restore must use the prior status and never restore SO, Order or conversion links automatically");

const blockedArchiveQuote = validQuote("ESQ-ARCHIVE-BLOCK", "Linked Customer");
Object.assign(blockedArchiveQuote, { id: "quote-archive-block", status: "follow_up", updatedAt: "2026-07-17T14:00:00.000Z" });
state.quotations = [blockedArchiveQuote];
state.orders = [{ id: "order-active-exact-link", quoteId: blockedArchiveQuote.id, quotationId: blockedArchiveQuote.id, status: "Sent to Production", isArchived: false }];
const blockedArchiveBefore = JSON.stringify(blockedArchiveQuote);
const blockedArchive = await archiveQuotation(blockedArchiveQuote.id, "Must be blocked", { downloadBackup: false, syncCloud: async () => ({ ok: true }) });
assert(!blockedArchive.ok && JSON.stringify(state.quotations[0]) === blockedArchiveBefore,
  "AD4: an exact active Order must block Quotation archive without changing the selected record");

const salesOrders = [
  { id: "sales-a", status: "Confirmed", finalTotal: "RM 1,200.00", grandTotal: 9999, deposit: 999999, paidAmount: 999999, updatedAt: "2026-07-17T12:00:00.000Z" },
  { id: "sales-b", status: "Sent to Production", total: "2,000.00", payments: [{ amount: 500000 }], totalPaid: 500000, balance: 1, updatedAt: "2026-07-17T12:00:00.000Z" },
  { id: "sales-b", status: "Confirmed", total: 9999, updatedAt: "2026-07-16T12:00:00.000Z" },
  { id: "sales-archived", status: "cancelled_archived", total: 50000, isArchived: true, updatedAt: "2026-07-17T12:00:00.000Z" },
  { id: "sales-invalid", status: "Completed", total: "not available", deposit: 7000, updatedAt: "2026-07-17T12:00:00.000Z" }
];
const uniqueSalesOrders = uniqueActiveOrders(salesOrders);
const calculatedTotalSales = uniqueSalesOrders.reduce((sum, order) => sum + (normalizedFinalOrderTotal(order) ?? 0), 0);
assert(uniqueSalesOrders.length === 3 && calculatedTotalSales === 3200
  && normalizedFinalOrderTotal(salesOrders[0]) === 1200
  && uniqueSalesOrders.filter((order) => normalizedFinalOrderTotal(order) === null).map((order) => order.id).join(",") === "sales-invalid",
"AD5: Total Sales must use one prioritized final amount for each unique active Order and ignore archived records, duplicates, payments, deposits and balances");

const commissionOrders = [
  {
    id: "commission-order-a",
    orderNo: "SO2608001",
    status: "Confirmed",
    total: 10000,
    customer: { name: "Commission Customer A" },
    salespersonId: "salesperson-exact-1",
    salespersonName: "Sales One",
    payments: [
      { id: "payment-a-deposit", amount: 3000, paymentDate: "2026-08-03", status: "active" },
      { id: "payment-a-final", amount: 7000, paymentDate: "2026-09-02", status: "active" }
    ],
    updatedAt: "2026-08-03T08:00:00.000Z"
  },
  {
    id: "commission-order-b",
    orderNo: "SO2608002",
    status: "Completed",
    completedAt: "2026-08-04T08:00:00.000Z",
    finalTotal: 2500,
    total: 9999,
    customer: { name: "Commission Customer B" },
    quoteId: "commission-quote-b",
    payments: [
      { id: "payment-b-reversed", amount: 500, paymentDate: "2026-07-30", status: "reversed" },
      { id: "payment-b-valid", amount: 500, paymentDate: "2026-08-04", status: "active" }
    ],
    updatedAt: "2026-08-04T08:00:00.000Z"
  },
  {
    id: "commission-order-boundary",
    orderNo: "SO2608003",
    status: "Completed",
    completedAt: "2026-07-31T16:30:00.000Z",
    grandTotal: 1200,
    customer: { name: "Malaysia Boundary" },
    payments: [{ id: "payment-boundary", amount: 200, createdAt: "2026-07-31T16:30:00.000Z", status: "active" }],
    updatedAt: "2026-08-01T01:00:00.000Z"
  },
  {
    id: "commission-order-earlier-month",
    status: "Completed",
    completedAt: "2026-07-31",
    total: 8000,
    payments: [
      { id: "payment-earlier", amount: 1000, paymentDate: "2026-07-31", status: "active" },
      { id: "payment-later", amount: 7000, paymentDate: "2026-08-10", status: "active" }
    ],
    updatedAt: "2026-08-10T08:00:00.000Z"
  },
  {
    id: "commission-order-archived",
    status: "cancelled_archived",
    isArchived: true,
    total: 50000,
    payments: [{ id: "payment-archived", amount: 100, paymentDate: "2026-08-01", status: "active" }],
    updatedAt: "2026-08-01T08:00:00.000Z"
  },
  {
    id: "commission-order-invalid-total",
    status: "Completed",
    completedAt: "2026-08-05",
    total: "invalid",
    payments: [{ id: "payment-invalid-total", amount: 100, paymentDate: "2026-08-05", status: "active" }],
    updatedAt: "2026-08-05T08:00:00.000Z"
  },
  {
    id: "commission-order-void-only",
    status: "Confirmed",
    total: 4000,
    payments: [{ id: "payment-void", amount: 100, paymentDate: "2026-08-05", status: "void" }],
    updatedAt: "2026-08-05T08:00:00.000Z"
  },
  {
    id: "commission-order-a",
    status: "Confirmed",
    total: 99999,
    payments: [{ id: "payment-old-duplicate", amount: 99999, paymentDate: "2026-08-01", status: "active" }],
    updatedAt: "2026-08-01T08:00:00.000Z"
  }
];
const augustCommission = monthlyCommissionSales(commissionOrders, "2026-08", {
  quotations: [{
    id: "commission-quote-b",
    salespersonId: "salesperson-exact-1",
    salespersonName: "Sales One"
  }]
});
assert(augustCommission.total === 3700 && augustCommission.orderCount === 2,
  "AD6: Monthly Commission Sales must count each completed Order's full normalized total once in its Malaysia completion month");
assert(!augustCommission.rows.some((row) => row.orderId === "commission-order-a")
  && !augustCommission.rows.some((row) => row.orderId === "commission-order-earlier-month")
  && !augustCommission.rows.some((row) => row.orderId === "commission-order-archived")
  && !augustCommission.rows.some((row) => row.orderId === "commission-order-void-only"),
"AD6: deposits, later payments, archived Orders and non-completed Orders must not affect commission sales");
assert(augustCommission.rows.find((row) => row.orderId === "commission-order-b")?.completedDate === "2026-08-04"
  && augustCommission.rows.find((row) => row.orderId === "commission-order-boundary")?.completedDate === "2026-08-01",
"AD6: valid completedAt timestamps must use Asia/Kuala_Lumpur, including month boundaries");
assert(augustCommission.bySalesperson.find((group) => group.salespersonId === "salesperson-exact-1")?.total === 2500
  && augustCommission.bySalesperson.find((group) => group.salespersonId === "")?.total === 1200
  && augustCommission.invalidTotals.join(",") === "commission-order-invalid-total",
"AD6: salesperson grouping must use the exact stable ID and report missing normalized totals without counting them");
const septemberCommission = monthlyCommissionSales(commissionOrders.map((order) => order.id === "commission-order-a" && order.updatedAt === "2026-08-03T08:00:00.000Z"
  ? { ...order, status: "Completed", completedAt: "2026-09-02T08:00:00.000Z", updatedAt: "2026-09-02T08:00:00.000Z" }
  : order), "2026-09");
assert(septemberCommission.total === 10000 && septemberCommission.rows[0]?.orderId === "commission-order-a",
  "AD6: a previously deposited Order must contribute its full value only in the later month when the exact Order becomes completed");

resetWorkflowState();
const salespersonBoss = { userId: "boss-salesperson-assignment", username: "boss-salesperson", name: "Boss Assignment", role: "Boss", active: true };
const exactSalesperson = { userId: "salesperson-assignment-exact", username: "sales-exact", name: "Exact Sales", role: "sAlEs", active: true };
state.currentUser = salespersonBoss;
state.role = "Boss";
state.users = [
  salespersonBoss,
  exactSalesperson,
  { userId: "admin-assignment-exact", name: "Admin Assignment", role: "Admin", active: true },
  { userId: "inactive-salesperson", name: "Inactive Sales", role: "Sales", active: false },
  { userId: "secretary-not-eligible", name: "Secretary", role: "Secretary", active: true },
  { userId: "installer-not-eligible", name: "Installer", role: "Installer", active: true }
];
const salespersonAssignmentOrder = {
  id: "order-salesperson-assignment",
  orderNo: "SO2608099",
  orderNumber: "SO2608099",
  status: "Completed",
  completedAt: "2026-08-08T08:00:00.000Z",
  customer: { name: "Assignment Customer", phone: "0123456789" },
  items: [{ id: "assignment-item", productName: "Roller", quantity: 1 }],
  total: 10000,
  deposit: 3000,
  balance: 7000,
  payments: [{ id: "assignment-payment", amount: 3000, paymentDate: "2026-08-08", status: "active" }],
  quoteId: "quote-salesperson-assignment",
  productionJobId: "production-salesperson-assignment",
  installationJobId: "installation-salesperson-assignment",
  updatedAt: "2026-08-08T08:00:00.000Z"
};
state.orders = [salespersonAssignmentOrder];
state.quotations = [{ id: "quote-salesperson-assignment", orderId: salespersonAssignmentOrder.id, total: 10000 }];
state.productionJobs = [{ id: "production-salesperson-assignment", orderId: salespersonAssignmentOrder.id, status: "not_produced" }];
state.installationJobs = [{ id: "installation-salesperson-assignment", orderId: salespersonAssignmentOrder.id, status: "pending_arrangement" }];
const eligibleSalespeople = eligibleSalespersonUsers(state.users);
assert(eligibleSalespeople.map((user) => user.userId).sort().join(",") === "admin-assignment-exact,boss-salesperson-assignment,salesperson-assignment-exact",
  "AD7: salesperson selector must include only active Sales, Boss and Admin accounts using exact user IDs");
const assignmentProtectedBefore = JSON.stringify({
  orderNo: salespersonAssignmentOrder.orderNo,
  orderNumber: salespersonAssignmentOrder.orderNumber,
  customer: salespersonAssignmentOrder.customer,
  items: salespersonAssignmentOrder.items,
  total: salespersonAssignmentOrder.total,
  deposit: salespersonAssignmentOrder.deposit,
  balance: salespersonAssignmentOrder.balance,
  payments: salespersonAssignmentOrder.payments,
  quoteId: salespersonAssignmentOrder.quoteId,
  productionJobId: salespersonAssignmentOrder.productionJobId,
  installationJobId: salespersonAssignmentOrder.installationJobId,
  quotations: state.quotations,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs
});
const salespersonAssignmentResult = await assignOrderSalesperson({
  orderId: salespersonAssignmentOrder.id,
  salespersonId: exactSalesperson.userId
}, {
  now: "2026-08-08T09:00:00.000Z",
  assignedBy: salespersonBoss.userId,
  downloadBackup: false
});
const assignedOrder = state.orders.find((order) => order.id === salespersonAssignmentOrder.id);
assert(salespersonAssignmentResult.ok
  && assignedOrder.salespersonId === exactSalesperson.userId
  && assignedOrder.salespersonName === exactSalesperson.name
  && assignedOrder.salespersonAssignedAt === "2026-08-08T09:00:00.000Z"
  && assignedOrder.salespersonAssignedBy === salespersonBoss.userId
  && assignedOrder.previousSalespersonId === "",
"AD7: Boss/Admin must assign one exact active salesperson ID and display name with complete audit fields");
assert(JSON.stringify({
  orderNo: assignedOrder.orderNo,
  orderNumber: assignedOrder.orderNumber,
  customer: assignedOrder.customer,
  items: assignedOrder.items,
  total: assignedOrder.total,
  deposit: assignedOrder.deposit,
  balance: assignedOrder.balance,
  payments: assignedOrder.payments,
  quoteId: assignedOrder.quoteId,
  productionJobId: assignedOrder.productionJobId,
  installationJobId: assignedOrder.installationJobId,
  quotations: state.quotations,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs
}) === assignmentProtectedBefore,
"AD7: salesperson assignment must not change SO, customer, items, financials, payments or linked workflow records");
const assignedCommission = monthlyCommissionSales(state.orders, "2026-08", { quotations: state.quotations });
assert(assignedCommission.bySalesperson.length === 1
  && assignedCommission.bySalesperson[0].salespersonId === exactSalesperson.userId
  && assignedCommission.bySalesperson[0].total === 10000,
"AD7: Monthly Commission Sales breakdown must recalculate automatically from the assigned exact salesperson ID");
state.currentUser = exactSalesperson;
state.role = "Sales";
const deniedSalespersonAssignment = await assignOrderSalesperson({ orderId: assignedOrder.id, salespersonId: salespersonBoss.userId }, { downloadBackup: false });
assert(!deniedSalespersonAssignment.ok && state.orders[0].salespersonId === exactSalesperson.userId,
  "AD7: non-Boss/Admin roles must not assign or bulk-change Order salespeople");

resetWorkflowState();
const legacySecretary = { userId: "secretary-legacy", name: "Legacy Secretary", role: "Secretary", active: true };
const legacyBoss = { userId: "boss-legacy", name: "Legacy Boss", role: "Boss", active: true };
const legacySalesperson = { userId: "sales-legacy", name: "Legacy Sales", role: "Sales", active: true };
state.users = [legacySecretary, legacyBoss, legacySalesperson];
state.currentUser = legacySecretary;
state.role = "Secretary";
state.orders = [{ id: "current-order-for-legacy-test", orderNo: "SO2608001", orderNumber: "SO2608001", status: "Confirmed", total: 1200, createdAt: "2026-08-01T02:00:00.000Z" }];
const legacySoBefore = nextSalesOrderNumber(new Date("2026-08-12T02:00:00.000Z"));
const legacyValues = {
  originalOrderDate: "2025-11-20",
  originalOrderNo: "OLD-2025-118",
  customerName: "Legacy Customer",
  phone: "012-345 6789",
  projectLocation: "Legacy Project",
  installationAddress: "24 Legacy Street",
  salespersonId: legacySalesperson.userId,
  itemSummary: "Three security screens",
  orderTotal: "5000",
  amountPaid: "2000",
  balance: "3000",
  firstValidPaymentDate: "2026-08-09",
  installationStatus: "completed",
  installationCompletedDate: "2025-12-05",
  remark: "Imported from paper file",
  commissionTreatment: "include"
};
const legacyPlan = buildLegacyOrderPlan(legacyValues, {
  id: "legacy-order-test-exact",
  now: "2026-08-12T03:00:00.000Z",
  actor: legacySecretary.userId
});
const plannedLegacy = legacyPlan.nextState.orders.find((order) => order.id === "legacy-order-test-exact");
assert(legacyPlan.ok && plannedLegacy.source === "legacy_manual" && plannedLegacy.status === "legacy_record"
  && plannedLegacy.salespersonId === legacySalesperson.userId && plannedLegacy.salespersonName === legacySalesperson.name
  && !plannedLegacy.orderNo && !plannedLegacy.orderNumber && !plannedLegacy.quoteId && !plannedLegacy.productionJobId && !plannedLegacy.installationJobId,
"AF1: Secretary legacy entry must create a unique source-tagged record without SO, Quotation, Production or Installation links");
assert(legacyOrderMatchesSearch(plannedLegacy, "OLD-2025")
  && legacyOrderMatchesSearch(plannedLegacy, "legacy customer")
  && legacyOrderMatchesSearch(plannedLegacy, "012-345")
  && legacyOrderMatchesSearch(plannedLegacy, "Legacy Project")
  && legacyOrderMatchesSearch(plannedLegacy, "24 Legacy Street"),
"AF2: Legacy Orders must be searchable by original number, customer, phone, project and installation address");
const savedLegacyResult = await saveLegacyOrder(legacyValues, {
  id: "legacy-order-test-exact",
  now: "2026-08-12T03:00:00.000Z",
  actor: legacySecretary.userId,
  downloadBackup: false
});
const savedLegacy = state.orders.find((order) => order.id === "legacy-order-test-exact");
assert(savedLegacyResult.ok && savedLegacy?.originalOrderDate === "2025-11-20"
  && state.quotations.length === 0 && state.productionJobs.length === 0 && state.installationJobs.length === 0
  && uniqueActiveBusinessOrders(state.orders).length === 1
  && nextSalesOrderNumber(new Date("2026-08-12T02:00:00.000Z")) === legacySoBefore,
"AF3: saving a Legacy Order must not change current business Order counts, create workflow records or consume an SO number");
setOrderNavigationFilter("all");
const allOperationalOrders = ordersForDisplay(state.orders);
setOrderNavigationFilter("legacy");
const legacyTabOrders = ordersForDisplay(state.orders);
assert(allOperationalOrders.length === 1 && allOperationalOrders[0].id === "current-order-for-legacy-test"
  && legacyTabOrders.length === 1 && legacyTabOrders[0].id === savedLegacy.id,
"AF3B: All Orders must contain normal CRM Orders only, while the Legacy Orders tab contains active source=legacy_manual records only");
const includedLegacyCommission = monthlyCommissionSales(state.orders, "2025-12");
assert(includedLegacyCommission.total === 5000 && includedLegacyCommission.orderCount === 1
  && includedLegacyCommission.rows[0].source === "legacy_manual"
  && includedLegacyCommission.rows[0].completedDate === "2025-12-05"
  && includedLegacyCommission.bySalesperson[0].salespersonId === legacySalesperson.userId,
"AF4: an included completed Legacy Order must count its full Order total once in its completion month and group by exact salesperson ID");
const alreadyCommissionedResult = await saveLegacyOrder({ ...legacyValues, commissionTreatment: "already_commissioned", remark: "Edited only as legacy" }, {
  orderId: savedLegacy.id,
  now: "2026-08-12T04:00:00.000Z",
  actor: legacySecretary.userId,
  downloadBackup: false
});
assert(alreadyCommissionedResult.ok
  && state.orders.find((order) => order.id === savedLegacy.id)?.originalOrderNo === "OLD-2025-118"
  && monthlyCommissionSales(state.orders, "2026-08").total === 0,
"AF5: Secretary may edit the exact Legacy Order, while already-commissioned records never enter Monthly Commission Sales");
const archivePlan = buildArchiveLegacyOrderPlan(savedLegacy.id, "Paper record retired", { now: "2026-08-12T05:00:00.000Z", actor: legacyBoss.userId });
assert(archivePlan.ok && archivePlan.nextState.orders.find((order) => order.id === savedLegacy.id)?.status === "legacy_archived"
  && archivePlan.nextState.orders.find((order) => order.id === savedLegacy.id)?.isArchived === true,
"AF6: Legacy archive must target one exact stable ID and preserve it as a safe audit record");
state.currentUser = legacyBoss;
state.role = "Boss";
const archivedLegacyResult = await archiveLegacyOrder(savedLegacy.id, "Paper record retired", {
  now: "2026-08-12T05:00:00.000Z",
  actor: legacyBoss.userId,
  downloadBackup: false
});
const archivedLegacy = state.orders.find((order) => order.id === savedLegacy.id);
assert(archivedLegacyResult.ok && archivedLegacy.isArchived === true && archivedLegacy.status === "legacy_archived"
  && archivedLegacy.statusBeforeArchive === "legacy_record" && archivedLegacy.originalOrderNo === "OLD-2025-118"
  && archivedLegacy.customerName === "Legacy Customer" && archivedLegacy.orderTotal === 5000,
"AF7: Boss/Admin safe archive must preserve the full Legacy Order and never hard-delete it");

assert(normalizeHistoricalOrderNumber(" SO-2608-001 ") === normalizeHistoricalOrderNumber("so2608001")
  && historicalOrderNumberMatches("so - 2608 - 001", state.orders).some((match) => match.id === "current-order-for-legacy-test"),
"AF9: historical Order number lookup must ignore SO prefix, case, spaces and hyphens without rewriting stored data");
const duplicateLegacyPlan = buildLegacyOrderPlan({ ...legacyValues, originalOrderNo: "SO-2608-001" }, { id: "legacy-duplicate-block" });
assert(!duplicateLegacyPlan.ok && duplicateLegacyPlan.code === "order-number-exists"
  && duplicateLegacyPlan.matches.some((match) => match.id === "current-order-for-legacy-test"),
"AF10: Legacy entry must block a normalized number already used by a normal CRM Order and return the exact match");

const installedNormal = {
  id: "installed-normal-order",
  orderNo: "SO2608010",
  orderNumber: "SO2608010",
  status: "Confirmed",
  isArchived: false,
  customer: { name: "Installed Normal" },
  total: 8400,
  finalTotal: 8500,
  installationCompletedDate: "2026-07-31",
  payments: [{ id: "irrelevant-payment", amount: 3000, date: "2026-08-01" }]
};
const installedLegacy = {
  id: "installed-legacy-order",
  source: "legacy_manual",
  status: "legacy_record",
  isArchived: false,
  originalOrderNo: "HAND-018",
  customerName: "Installed Legacy",
  orderTotal: 2600,
  installationStatus: "completed",
  installationCompletedDate: "2026-08-14"
};
const installedJobs = [{
  id: "installation-installed-normal",
  orderId: installedNormal.id,
  status: "completed",
  completionDate: "2026-08-11T09:30:00+08:00",
  completedAt: "2026-08-12T09:30:00+08:00"
}, {
  id: "installation-invalid-total",
  orderId: "installed-invalid-total",
  status: "completed",
  completedAt: "2026-08-10T09:00:00+08:00"
}];
const installedSummary = installedSalesForMonth([
  installedNormal,
  structuredClone(installedNormal),
  installedLegacy,
  { ...installedLegacy, id: "installed-legacy-archived", isArchived: true, status: "legacy_archived", orderTotal: 9999 },
  { id: "installed-invalid-total", status: "Confirmed", installationCompletedDate: "2026-08-10", total: "invalid" },
  { id: "installed-missing-date", status: "Confirmed", total: 5000 },
  { id: "installed-manual-normal-date", status: "Confirmed", total: 7000, installationCompletedDate: "2026-08-18" }
], installedJobs, "2026-08");
assert(installedSummary.recordCount === 2 && installedSummary.total === 11100
  && installedSummary.rows.find((row) => row.orderId === installedNormal.id)?.installationCompletedDate === "2026-08-12"
  && installedSummary.rows.find((row) => row.orderId === installedNormal.id)?.completionSource === "installation"
  && installedSummary.rows.find((row) => row.orderId === installedLegacy.id)?.source === "legacy_manual"
  && installedSummary.invalidTotals.includes("installed-invalid-total")
  && !installedSummary.rows.some((row) => row.orderId === "installed-manual-normal-date"),
"AF11: Installed Sales must count one active normal/Legacy Order total in the Malaysia completion month, use exact Installation completedAt and latest normalized total, and ignore payments or manual normal-Order dates");

resetWorkflowState();
const quickViewBoss = { userId: "boss-quick-views", name: "Quick View Boss", role: "Boss", active: true };
const quickViewInstaller = { userId: "installer-quick-views", name: "Quick Installer", role: "Installer", active: true };
state.currentUser = quickViewBoss;
state.role = "Boss";
state.users = [quickViewBoss, quickViewInstaller];
const waitingProductionOrder = {
  id: "order-waiting-production",
  orderNo: "SO2608101",
  orderNumber: "SO2608101",
  status: "Confirmed",
  productionStatus: "in_production",
  customer: { name: "Waiting Production Customer", phone: "012-810 1001", area: "Quick Project", address: "101 Quick Street" },
  items: [{ productName: "Security Screen", quantity: 1 }],
  total: 1000,
  updatedAt: "2026-08-13T01:00:00.000Z"
};
const linkedProductionOrder = { ...waitingProductionOrder, id: "order-has-exact-production", orderNo: "SO2608102", orderNumber: "SO2608102", productionStatus: "not_produced" };
state.orders = [
  waitingProductionOrder,
  linkedProductionOrder,
  { ...waitingProductionOrder, id: "order-already-sent", orderNo: "SO2608103", status: "Sent to Production", sentToProduction: true },
  { ...waitingProductionOrder, id: "order-sent-audit-only", orderNo: "SO2608107", sentToProductionAt: "2026-08-13T01:30:00.000Z" },
  { ...waitingProductionOrder, id: "order-follow-up-quick", orderNo: "SO2608104", status: "follow_up" },
  { ...waitingProductionOrder, id: "order-archived-quick", orderNo: "SO2608105", status: "cancelled_archived", isArchived: true },
  { ...waitingProductionOrder, id: "legacy-order-quick", orderNo: "", orderNumber: "", originalOrderNo: "OLD-QUICK", source: "legacy_manual", status: "legacy_record" }
];
state.productionJobs = [{ id: "production-exact-quick", orderId: linkedProductionOrder.id, status: "not_produced", updatedAt: "2026-08-13T02:00:00.000Z" }];
const waitingProductionRows = waitingToProductionOrders();
assert(waitingProductionRows.length === 2
  && waitingProductionRows.some((order) => order.id === waitingProductionOrder.id)
  && waitingProductionRows.some((order) => order.id === linkedProductionOrder.id)
  && !waitingProductionRows.some((order) => order.id === "order-sent-audit-only"),
"AG1: Waiting to Production must use explicit dispatch evidence, never Production Job existence alone, and exclude sent, legacy, follow-up and archived records");
assert(waitingProductionOrderMatchesSearch(waitingProductionOrder, { orderNumber: "so-2608-101" })
  && waitingProductionOrderMatchesSearch(waitingProductionOrder, { orderNumber: "waiting production" })
  && waitingProductionOrderMatchesSearch(waitingProductionOrder, { phone: "0128101001" })
  && waitingProductionOrderMatchesSearch(waitingProductionOrder, { projectAddress: "quick street" }),
"AG2: Waiting to Production search must support normalized SO, customer, phone, project and address without changing stored values");
const sentFromQuickView = await sendOrderToProduction(waitingProductionOrder.id);
assert(sentFromQuickView.ok && !waitingToProductionOrders().some((order) => order.id === waitingProductionOrder.id),
"AG3: an Order must disappear from Waiting to Production immediately after the existing Send to Production action succeeds");

const waitingInstallerOrder = state.orders.find((order) => order.id === waitingProductionOrder.id);
const secondInstallerOrder = { ...waitingProductionOrder, id: "order-waiting-installer-two", orderNo: "SO2608106", orderNumber: "SO2608106", status: "Sent to Production", sentToProduction: true };
state.orders.push(secondInstallerOrder);
const quickPendingInstallation = {
  id: "installation-pending-quick",
  orderId: waitingInstallerOrder.id,
  orderNo: waitingInstallerOrder.orderNo,
  status: "pending_arrangement",
  customer: { name: "Waiting Production Customer", phone: "012-810 1001" },
  projectName: "Quick Project",
  address: "101 Quick Street",
  updatedAt: "2026-08-13T03:00:00.000Z"
};
const quickReadyInstallation = {
  id: "installation-ready-quick",
  orderId: secondInstallerOrder.id,
  orderNo: secondInstallerOrder.orderNo,
  status: "ready_to_send",
  customer: { name: "Ready Installer Customer", phone: "012-810-1006" },
  projectName: "Ready Project",
  address: "106 Ready Avenue",
  installationDate: "2026-08-20",
  assignedInstallerId: quickViewInstaller.userId,
  assignedInstallerName: quickViewInstaller.name,
  updatedAt: "2026-08-13T04:00:00.000Z"
};
state.installationJobs = [
  quickPendingInstallation,
  quickReadyInstallation,
  { ...quickPendingInstallation, id: "installation-legacy-scheduled-quick", status: "scheduled", installationDate: "2026-08-19" },
  { ...quickPendingInstallation, id: "installation-sent-quick", status: "sent_to_installer" },
  { ...quickPendingInstallation, id: "installation-completed-quick", status: "completed" },
  { ...quickPendingInstallation, id: "installation-archived-quick", isArchived: true },
  { ...quickPendingInstallation, id: "installation-wrong-order-quick", orderId: "missing-order-id" },
  { ...quickPendingInstallation, id: "installation-legacy-link-quick", orderId: "legacy-order-quick" }
];
const waitingInstallerRows = waitingToInstallerJobs();
assert(waitingInstallerRows.map((job) => job.id).sort().join(",") === "installation-legacy-scheduled-quick,installation-pending-quick,installation-ready-quick",
"AG4: Waiting to Installer must use exact active normal Order links and the centralized pending/ready dispatch stage, including legacy scheduled records that have not been sent");
assert(waitingInstallerJobMatchesSearch(quickReadyInstallation, { orderNumber: "SO-2608-106" }, state)
  && waitingInstallerJobMatchesSearch(quickReadyInstallation, { orderNumber: "ready installer" }, state)
  && waitingInstallerJobMatchesSearch(quickReadyInstallation, { phone: "0128101006" }, state)
  && waitingInstallerJobMatchesSearch(quickReadyInstallation, { projectAddress: "ready avenue" }, state),
"AG5: Waiting to Installer search must support normalized SO, customer, phone, project and address through the exact linked record");
const sentInstallerFromQuickView = await sendInstallationToInstaller(quickReadyInstallation.id);
assert(sentInstallerFromQuickView.ok && !waitingToInstallerJobs().some((job) => job.id === quickReadyInstallation.id)
  && waitingToInstallerJobs().some((job) => job.id === quickPendingInstallation.id),
"AG6: an Installation must disappear from Waiting to Installer after the existing exact-ID Send to Installer action succeeds");

resetWorkflowState();
state.currentUser = { userId: "boss-so-reassign", username: "boss-so-reassign", name: "Boss SO Reassign", role: "Boss", active: true };
state.role = "Boss";
const reassignCorrectQuote = {
  id: "quote-correct-7021",
  quotationNo: "ESQ-2026-0021",
  status: "won",
  orderId: "order-correct-7021",
  linkedOrderId: "order-correct-7021",
  orderNo: "SO2607021",
  orderNumber: "SO2607021",
  converted: true,
  convertedToOrder: true,
  customer: { name: "Correct Customer", phone: "0121111111" },
  items: [{ product: "Security Screen", quantity: 2, unitPrice: 1000 }],
  total: 2000,
  deposit: 500,
  remarks: "Correct quotation",
  updatedAt: "2026-07-21T10:00:00.000Z"
};
const reassignStaleQuote = {
  id: "quote-stale-7020",
  quotationNo: "ESQ-2026-0020",
  status: "deleted_archived",
  isArchived: true,
  archiveReason: "Old audit quotation",
  orderId: "missing-old-order",
  linkedOrderId: "missing-old-order",
  orderNo: "SO2607020",
  orderNumber: "SO2607020",
  converted: true,
  convertedToOrder: true,
  customer: { name: "Stale Customer", phone: "0122222222" },
  items: [{ product: "Old Screen", quantity: 1, unitPrice: 888 }],
  total: 888,
  deposit: 100,
  payments: [{ id: "stale-payment", amount: 100 }],
  balance: 788,
  remarks: "Preserve stale audit payload",
  updatedAt: "2026-07-20T10:00:00.000Z"
};
const reassignSameNameNoReference = {
  id: "quote-same-name-no-reference",
  quotationNo: "ESQ-2026-0099",
  status: "quoted",
  customer: { name: "Correct Customer", phone: "0199999999" },
  items: [{ product: "Unrelated", quantity: 1, unitPrice: 50 }],
  total: 50,
  remarks: "Must never match by customer name",
  updatedAt: "2026-07-20T10:00:00.000Z"
};
const reassignCorrectOrder = {
  id: "order-correct-7021",
  orderNo: "SO2607021",
  orderNumber: "SO2607021",
  quoteId: reassignCorrectQuote.id,
  quotationId: reassignCorrectQuote.id,
  quoteNumber: reassignCorrectQuote.quotationNo,
  quotationNo: reassignCorrectQuote.quotationNo,
  status: "Sent to Production",
  customer: { name: "Correct Customer", phone: "0121111111" },
  items: structuredClone(reassignCorrectQuote.items),
  total: 2000,
  deposit: 500,
  payments: [{ id: "correct-payment", amount: 500 }],
  balance: 1500,
  remarks: "Correct order",
  updatedAt: "2026-07-21T10:00:00.000Z"
};
const reassignProduction = {
  id: "production-correct-7021",
  orderId: reassignCorrectOrder.id,
  orderNo: "SO2607021",
  orderNumber: "SO2607021",
  status: "in_production",
  assignedStaff: ["production-a"],
  items: structuredClone(reassignCorrectQuote.items),
  remarks: "Preserve production progress",
  statusHistory: [{ status: "in_production" }]
};
const numberOnlyProduction = { id: "production-number-only-7020", orderNo: "SO2607020", orderNumber: "SO2607020", status: "duplicate_archived", isArchived: true, remarks: "Reference only; do not relink" };
const reassignInstallation = {
  id: "installation-correct-7021",
  orderId: reassignCorrectOrder.id,
  orderNo: "SO2607021",
  orderNumber: "SO2607021",
  status: "scheduled",
  assignedStaff: ["installer-a"],
  items: structuredClone(reassignCorrectQuote.items),
  remarks: "Preserve installation progress",
  history: [{ status: "scheduled" }]
};
state.quotations = [reassignCorrectQuote, reassignStaleQuote, reassignSameNameNoReference];
state.orders = [reassignCorrectOrder];
state.productionJobs = [reassignProduction, numberOnlyProduction];
state.installationJobs = [reassignInstallation];
const reassignBefore = structuredClone({
  quotations: state.quotations,
  orders: state.orders,
  productionJobs: state.productionJobs,
  installationJobs: state.installationJobs
});
const reassignScan = scanSoNumberReassignment("SO2607020", "SO2607021");
assert(reassignScan.ok && reassignScan.currentOrder.id === reassignCorrectOrder.id
  && reassignScan.eligibleQuotationIds.join(",") === reassignStaleQuote.id
  && reassignScan.records.some((entry) => entry.record.id === numberOnlyProduction.id),
"AE1: Reassign SO scan must find one exact active current Order and every exact desired-number reference");
const reassignPlan = buildSoNumberReassignmentPlan({
  desiredOrderNo: "SO2607020",
  currentOrderNo: "SO2607021",
  staleQuotationId: reassignStaleQuote.id,
  now: "2026-07-22T10:00:00.000Z"
});
assert(reassignPlan.ok && reassignPlan.orderId === reassignCorrectOrder.id
  && reassignPlan.linkedQuotationIds.join(",") === reassignCorrectQuote.id
  && reassignPlan.productionJobIds.join(",") === reassignProduction.id
  && reassignPlan.installationJobIds.join(",") === reassignInstallation.id,
"AE2: preview must resolve every changing record by exact stable ID and exact orderId");
const reassignResult = await reassignSoNumber({
  desiredOrderNo: "SO2607020",
  currentOrderNo: "SO2607021",
  staleQuotationId: reassignStaleQuote.id,
  now: "2026-07-22T10:00:00.000Z"
}, { downloadBackup: false, confirm: false });
assert(reassignResult.ok, "AE3: Boss must be able to reassign the released desired SO to the exact active Order");
const releasedQuote = state.quotations.find((record) => record.id === reassignStaleQuote.id);
const reassignedQuote = state.quotations.find((record) => record.id === reassignCorrectQuote.id);
const reassignedOrder = state.orders.find((record) => record.id === reassignCorrectOrder.id);
assert(releasedQuote.orderId === "" && releasedQuote.linkedOrderId === "" && releasedQuote.orderNo === "" && releasedQuote.orderNumber === ""
  && releasedQuote.converted === false && releasedQuote.convertedToOrder === false && releasedQuote.releasedOrderNo === "SO2607020"
  && releasedQuote.releasedBy === "Boss SO Reassign" && releasedQuote.status === "deleted_archived" && releasedQuote.isArchived === true,
"AE4: the selected stale quotation must release only relationship fields while preserving its archive state and audit record");
assert(reassignedOrder.orderNo === "SO2607020" && reassignedOrder.orderNumber === "SO2607020" && reassignedOrder.previousOrderNo === "SO2607021"
  && reassignedQuote.orderNo === "SO2607020" && reassignedQuote.orderNumber === "SO2607020" && reassignedQuote.orderId === reassignCorrectOrder.id
  && state.productionJobs.find((record) => record.id === reassignProduction.id).orderNo === "SO2607020"
  && state.installationJobs.find((record) => record.id === reassignInstallation.id).orderNo === "SO2607020",
"AE5: the exact Order, linked Quotation, Production and Installation references must receive the desired SO number");
assert(JSON.stringify({ customer: releasedQuote.customer, items: releasedQuote.items, total: releasedQuote.total, deposit: releasedQuote.deposit, payments: releasedQuote.payments, balance: releasedQuote.balance, remarks: releasedQuote.remarks })
    === JSON.stringify({ customer: reassignStaleQuote.customer, items: reassignStaleQuote.items, total: reassignStaleQuote.total, deposit: reassignStaleQuote.deposit, payments: reassignStaleQuote.payments, balance: reassignStaleQuote.balance, remarks: reassignStaleQuote.remarks })
  && JSON.stringify({ customer: reassignedOrder.customer, items: reassignedOrder.items, total: reassignedOrder.total, deposit: reassignedOrder.deposit, payments: reassignedOrder.payments, balance: reassignedOrder.balance, remarks: reassignedOrder.remarks })
    === JSON.stringify({ customer: reassignCorrectOrder.customer, items: reassignCorrectOrder.items, total: reassignCorrectOrder.total, deposit: reassignCorrectOrder.deposit, payments: reassignCorrectOrder.payments, balance: reassignCorrectOrder.balance, remarks: reassignCorrectOrder.remarks })
  && JSON.stringify(state.quotations.find((record) => record.id === reassignSameNameNoReference.id)) === JSON.stringify(reassignSameNameNoReference)
  && state.productionJobs.find((record) => record.id === numberOnlyProduction.id).orderNo === "SO2607020",
"AE6: customer, item and financial data must remain unchanged and neither customer-name nor number-only records may be relinked");
assert(nextSalesOrderNumber(new Date("2026-07-22T12:00:00.000Z")) === "SO2607022",
  "AE7: previousOrderNo must keep the issued SO high-water mark so SO2607021 is not automatically issued again");
const persistedReassignedOrders = JSON.parse(localStorage.getItem(storageKeys.orders) || "[]");
assert(persistedReassignedOrders.find((record) => record.id === reassignCorrectOrder.id)?.orderNo === "SO2607020",
  "AE8: refresh storage must preserve the reassigned SO number");
applyCloudSnapshot({
  quotations: reassignBefore.quotations.map((record) => ({ ...record, updatedAt: "2020-01-01T00:00:00.000Z" })),
  orders: reassignBefore.orders.map((record) => ({ ...record, updatedAt: "2020-01-01T00:00:00.000Z" })),
  productionJobs: reassignBefore.productionJobs.map((record) => ({ ...record, updatedAt: "2020-01-01T00:00:00.000Z" })),
  installationJobs: reassignBefore.installationJobs.map((record) => ({ ...record, updatedAt: "2020-01-01T00:00:00.000Z" }))
});
assert(state.orders.find((record) => record.id === reassignCorrectOrder.id)?.orderNo === "SO2607020"
  && state.quotations.find((record) => record.id === reassignStaleQuote.id)?.releasedOrderNo === "SO2607020",
"AE9: stale cloud roundtrip must not reverse a successful SO reassignment");
state.quotations = structuredClone(reassignBefore.quotations);
state.orders = [...structuredClone(reassignBefore.orders), { id: "order-genuine-owner-7020", orderNo: "SO2607020", orderNumber: "SO2607020", status: "Confirmed", customer: { name: "Genuine Owner" }, total: 3000 }];
state.productionJobs = structuredClone(reassignBefore.productionJobs);
state.installationJobs = structuredClone(reassignBefore.installationJobs);
const blockedReassignState = JSON.stringify({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs });
const blockedReassign = buildSoNumberReassignmentPlan({ desiredOrderNo: "SO2607020", currentOrderNo: "SO2607021", staleQuotationId: reassignStaleQuote.id });
assert(!blockedReassign.ok && blockedReassign.message.includes("owned by active Order")
  && JSON.stringify({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs }) === blockedReassignState,
"AE10: another genuine active owner of the desired SO must block reassignment without changing data");
state.quotations = structuredClone(reassignBefore.quotations);
state.orders = structuredClone(reassignBefore.orders);
state.productionJobs = structuredClone(reassignBefore.productionJobs);
state.installationJobs = structuredClone(reassignBefore.installationJobs);
const rollbackReassignState = JSON.stringify({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs });
const originalStorageSetItem = localStorage.setItem.bind(localStorage);
localStorage.setItem = () => { throw new Error("Simulated local storage failure"); };
let failedReassign;
try {
  failedReassign = await reassignSoNumber({ desiredOrderNo: "SO2607020", currentOrderNo: "SO2607021", staleQuotationId: reassignStaleQuote.id }, { downloadBackup: false, confirm: false });
} finally {
  localStorage.setItem = originalStorageSetItem;
}
assert(!failedReassign.ok
  && JSON.stringify({ quotations: state.quotations, orders: state.orders, productionJobs: state.productionJobs, installationJobs: state.installationJobs }) === rollbackReassignState,
"AE11: local persistence failure must roll back the complete SO reassignment transaction before cloud sync");

const archivedOnlyOrder = {
  id: "order-archived-audit-7020",
  orderNo: "SO2607020",
  orderNumber: "SO2607020",
  quoteId: "quote-archived-audit-7020",
  status: "deleted_archived",
  isArchived: true,
  customer: { name: "Archived Audit Customer" },
  items: [{ product: "Archived Screen", quantity: 1 }],
  total: 511.5,
  remarks: "Historical Order audit"
};
const archivedOnlyProduction = {
  id: "production-archived-audit-7020",
  orderId: archivedOnlyOrder.id,
  orderNo: "SO2607020",
  orderNumber: "SO2607020",
  status: "deleted_archived",
  isArchived: true,
  assignedStaff: ["historical-production"],
  items: structuredClone(archivedOnlyOrder.items),
  remarks: "Historical Production audit"
};
const archivedOnlyInstallation = {
  id: "installation-archived-audit-7020",
  orderId: archivedOnlyOrder.id,
  orderNo: "SO2607020",
  orderNumber: "SO2607020",
  status: "cancelled_archived",
  isArchived: true,
  assignedStaff: ["historical-installer"],
  items: structuredClone(archivedOnlyOrder.items),
  remarks: "Historical Installation audit"
};
state.quotations = [structuredClone(reassignCorrectQuote)];
state.orders = [structuredClone(reassignCorrectOrder), archivedOnlyOrder];
state.productionJobs = [structuredClone(reassignProduction), archivedOnlyProduction];
state.installationJobs = [structuredClone(reassignInstallation), archivedOnlyInstallation];
const archivedAuditBefore = structuredClone({
  order: archivedOnlyOrder,
  production: archivedOnlyProduction,
  installation: archivedOnlyInstallation
});
const archivedOnlyScan = scanSoNumberReassignment("SO2607020", "SO2607021");
assert(archivedOnlyScan.ok && archivedOnlyScan.archivedOnlyReuseAllowed
  && archivedOnlyScan.eligibleQuotationIds.length === 0
  && archivedOnlyScan.archivedAuditReferences.map((entry) => entry.stableId).sort().join(",")
    === [archivedOnlyOrder.id, archivedOnlyProduction.id, archivedOnlyInstallation.id].sort().join(","),
"AE12: archived-only desired SO references must allow preview without requiring a stale Quotation");
const archivedOnlyPlan = buildSoNumberReassignmentPlan({
  desiredOrderNo: "SO2607020",
  currentOrderNo: "SO2607021",
  now: "2026-07-22T11:00:00.000Z"
});
assert(archivedOnlyPlan.ok && archivedOnlyPlan.staleQuotationId === ""
  && archivedOnlyPlan.changes.every((change) => ![archivedOnlyOrder.id, archivedOnlyProduction.id, archivedOnlyInstallation.id].includes(change.stableId)),
"AE13: archived-only plan must not include any archived audit record in its exact field changes");
const archivedOnlyQuotaSetItem = localStorage.setItem;
const archivedOnlyOriginalIndexedDB = globalThis.indexedDB;
globalThis.indexedDB = memoryIndexedDB();
localStorage.setItem = (key, value) => {
  if ([storageKeys.orders, storageKeys.productionJobs, storageKeys.installationJobs, storageKeys.warrantyCards, storageKeys.quotations].includes(key)) {
    throw new Error("The quota has been exceeded.");
  }
  archivedOnlyQuotaSetItem.call(localStorage, key, value);
};
const archivedOnlyResult = await reassignSoNumber({
  desiredOrderNo: "SO2607020",
  currentOrderNo: "SO2607021",
  now: "2026-07-22T11:00:00.000Z"
}, { downloadBackup: false, confirm: false });
assert(archivedOnlyResult.ok && archivedOnlyResult.localCacheFull
  && state.orders.find((record) => record.id === reassignCorrectOrder.id)?.orderNo === "SO2607020"
  && state.quotations.find((record) => record.id === reassignCorrectQuote.id)?.orderNo === "SO2607020"
  && state.productionJobs.find((record) => record.id === reassignProduction.id)?.orderNo === "SO2607020"
  && state.installationJobs.find((record) => record.id === reassignInstallation.id)?.orderNo === "SO2607020",
"AE14: archived-only reuse must update the exact active Order chain without a Quotation release");
assert(JSON.stringify(state.orders.find((record) => record.id === archivedOnlyOrder.id)) === JSON.stringify(archivedAuditBefore.order)
  && JSON.stringify(state.productionJobs.find((record) => record.id === archivedOnlyProduction.id)) === JSON.stringify(archivedAuditBefore.production)
  && JSON.stringify(state.installationJobs.find((record) => record.id === archivedOnlyInstallation.id)) === JSON.stringify(archivedAuditBefore.installation),
"AE15: archived Order, Production and Installation audit records must remain completely unchanged");
state.quotations = loadJson(storageKeys.quotations, []);
state.orders = loadJson(storageKeys.orders, []);
state.productionJobs = loadJson(storageKeys.productionJobs, []);
state.installationJobs = loadJson(storageKeys.installationJobs, []);
state.warrantyCards = loadJson(storageKeys.warrantyCards, []);
await hydrateOrderConversionCache();
assert(state.orders.find((record) => record.id === reassignCorrectOrder.id)?.orderNo === "SO2607020"
  && state.quotations.find((record) => record.id === reassignCorrectQuote.id)?.orderNo === "SO2607020",
"AE15A: durable recovery storage must restore the complete archived-only SO reassignment after refresh");
localStorage.setItem = archivedOnlyQuotaSetItem;
globalThis.indexedDB = archivedOnlyOriginalIndexedDB;
assert(nextSalesOrderNumber(new Date("2026-07-22T12:00:00.000Z")) === "SO2607022",
"AE16: archived-only reassignment must keep SO2607021 reserved through previousOrderNo");
state.quotations = [structuredClone(reassignCorrectQuote)];
state.orders = [structuredClone(reassignCorrectOrder), archivedOnlyOrder, { id: "order-active-owner-7020", orderNo: "SO2607020", orderNumber: "SO2607020", status: "Confirmed" }];
state.productionJobs = [structuredClone(reassignProduction), archivedOnlyProduction];
state.installationJobs = [structuredClone(reassignInstallation), archivedOnlyInstallation];
const archivedOnlyBlocked = buildSoNumberReassignmentPlan({ desiredOrderNo: "SO2607020", currentOrderNo: "SO2607021" });
assert(!archivedOnlyBlocked.ok && archivedOnlyBlocked.message.includes("owned by active Order"),
"AE17: an active owner of the desired SO must still block archived-only reuse");
state.orders = [structuredClone(reassignCorrectOrder), archivedOnlyOrder];
state.productionJobs = [structuredClone(reassignProduction), archivedOnlyProduction, {
  id: "production-active-ambiguous-7020",
  orderId: "missing-or-wrong-order",
  orderNo: "SO2607020",
  orderNumber: "SO2607020",
  status: "in_production"
}];
state.installationJobs = [structuredClone(reassignInstallation), archivedOnlyInstallation];
const ambiguousActiveReferenceBlocked = buildSoNumberReassignmentPlan({ desiredOrderNo: "SO2607020", currentOrderNo: "SO2607021" });
assert(!ambiguousActiveReferenceBlocked.ok && ambiguousActiveReferenceBlocked.message.includes("active or ambiguous linked reference"),
"AE18: an active desired-number Job without the exact correct Order relationship must block reassignment");

state.currentUser = { userId: "boss-amend-test", username: "boss-amend-test", name: "Boss Amend", role: "Boss", active: true };
const amendQuote = {
  id: "quote-amend-test", quoteNumber: "ESQ-2026-AMEND", status: "won", customer: { name: "Original Customer", phone: "0111111111" },
  items: [{ id: "quote-item-amend", productName: "Original Screen", manualFinalPrice: 8000 }], total: 8000
};
const amendOrderRecord = {
  id: "order-amend-test", orderNo: "SO2608991", orderNumber: "SO2608991", quoteId: amendQuote.id, quotationId: amendQuote.id,
  quoteNumber: amendQuote.quoteNumber, status: "Sent to Production", sentToProduction: true, sentToProductionAt: "2026-08-10T02:00:00.000Z",
  customer: { name: "Original Customer", phone: "0111111111", area: "Old Project", address: "Old Address" },
  items: [{ id: "order-item-amend", productId: "product-amend", productName: "Security Screen", calculationType: "unit", quantity: 1, unitPrice: 8000, manualFinalPrice: 8000, width: 1000, height: 2000, color: "white", openingDirection: "close_left" }],
  discount: 0, subtotal: 8000, total: 8000, balance: 5000, payments: [{ id: "payment-amend", amount: 3000, paymentDate: "2026-08-11", status: "active" }],
  productionJobId: "production-amend-test", installationJobId: "installation-amend-test", warrantyCardId: "warranty-amend-test", salespersonId: "sales-amend-test"
};
const amendProduction = { id: "production-amend-test", orderId: amendOrderRecord.id, orderNo: amendOrderRecord.orderNo, status: "in_production", items: structuredClone(amendOrderRecord.items), assignedStaff: "Factory A", remarks: "Keep progress" };
const unrelatedProduction = { id: "production-unrelated-amend", orderId: "order-unrelated", status: "in_production", items: [{ productName: "Untouched" }], remarks: "Untouched" };
const amendInstallation = { id: "installation-amend-test", orderId: amendOrderRecord.id, orderNo: amendOrderRecord.orderNo, status: "pending_arrangement", customerName: "Original Customer", phone: "0111111111", address: "Old Address" };
state.quotations = [structuredClone(amendQuote)];
state.orders = [structuredClone(amendOrderRecord)];
state.productionJobs = [structuredClone(amendProduction), structuredClone(unrelatedProduction)];
state.installationJobs = [structuredClone(amendInstallation)];
state.warrantyCards = [{ id: "warranty-amend-test", orderId: amendOrderRecord.id }];
const quoteBeforeAmend = JSON.stringify(state.quotations[0]);
const unrelatedProductionBeforeAmend = JSON.stringify(state.productionJobs[1]);
const paymentBeforeAmend = JSON.stringify(state.orders[0].payments);
const amendmentValues = {
  orderId: amendOrderRecord.id,
  customerName: "Updated Customer",
  phone: "0122222222",
  projectName: "New Project",
  siteAddress: "New Address",
  items: [{ ...structuredClone(amendOrderRecord.items[0]), width: 1200, manualFinalPrice: 9500, color: "grey", openingDirection: "double_open" }],
  discount: 0,
  taxEnabled: false,
  taxRate: 0,
  remark: "Order amended",
  productionRemark: "Use amended measurements",
  reason: "Customer approved revised size"
};
const amendmentPlan = buildOrderAmendmentPlan(amendmentValues, { amendmentId: "amendment-test-1", amendedAt: "2026-08-14T02:00:00.000Z", amendedBy: "boss-amend-test" });
assert(amendmentPlan.ok && amendmentPlan.sentToProduction && !amendmentPlan.productionCompleted
  && amendmentPlan.after.total === 9500 && amendmentPlan.after.totalPaid === 3000 && amendmentPlan.after.balance === 6500,
"AH1: sent active Order amendment must preview the existing calculation and unchanged-payment balance");
const missingDispatchConfirmation = await amendOrder(amendmentValues, { amendmentId: "amendment-test-1", amendedAt: "2026-08-14T02:00:00.000Z", downloadBackup: false });
assert(!missingDispatchConfirmation.ok && state.orders[0].total === 8000, "AH2: sent Production amendment must require explicit confirmation before mutation");
const amendmentResult = await amendOrder(amendmentValues, {
  amendmentId: "amendment-test-1", amendedAt: "2026-08-14T02:00:00.000Z", amendedBy: "boss-amend-test",
  confirmSentToProduction: true, downloadBackup: false
});
const amendedOrder = state.orders.find((order) => order.id === amendOrderRecord.id);
const amendedProduction = state.productionJobs.find((job) => job.id === amendProduction.id);
const amendedInstallation = state.installationJobs.find((job) => job.id === amendInstallation.id);
assert(amendmentResult.ok && amendedOrder.id === amendOrderRecord.id && amendedOrder.orderNo === amendOrderRecord.orderNo
  && amendedOrder.quoteId === amendQuote.id && amendedOrder.productionJobId === amendProduction.id && amendedOrder.installationJobId === amendInstallation.id
  && amendedOrder.total === 9500 && amendedOrder.totalPaid === 3000 && amendedOrder.balance === 6500
  && JSON.stringify(amendedOrder.payments) === paymentBeforeAmend,
"AH3: amendment must preserve exact stable relationships, SO and payments while recalculating total and balance");
assert(amendedProduction.items[0].width === 1200 && amendedProduction.items[0].manualFinalPrice === 9500
  && amendedProduction.assignedStaff === "Factory A" && amendedProduction.remarks === "Keep progress"
  && JSON.stringify(state.productionJobs.find((job) => job.id === unrelatedProduction.id)) === unrelatedProductionBeforeAmend,
"AH4: only the exact orderId-linked Production snapshot changes while progress and unrelated jobs remain untouched");
assert(amendedInstallation.customerName === "Updated Customer" && amendedInstallation.phone === "0122222222" && amendedInstallation.address === "New Address"
  && !Object.prototype.hasOwnProperty.call(amendedInstallation, "items"),
"AH5: exact Installation receives contact/address only and is never recreated or given product changes");
assert(JSON.stringify(state.quotations[0]) === quoteBeforeAmend
  && amendedOrder.amendmentHistory.length === 1
  && amendedOrder.amendmentHistory[0].amendmentId === "amendment-test-1"
  && amendedOrder.amendmentHistory[0].before.total === 8000
  && amendedOrder.amendmentHistory[0].after.total === 9500,
"AH6: Won Quotation remains unchanged and immutable amendment history records exact before/after snapshots");
const completedInstallationSource = {
  ...state,
  orders: [structuredClone(amendOrderRecord)],
  quotations: [structuredClone(amendQuote)],
  productionJobs: [structuredClone(amendProduction)],
  installationJobs: [{ ...structuredClone(amendInstallation), status: "completed" }],
  warrantyCards: []
};
const completedInstallationBlocked = buildOrderAmendmentPlan(amendmentValues, { source: completedInstallationSource });
assert(!completedInstallationBlocked.ok && completedInstallationBlocked.message.includes("Completed Installation blocks"),
"AH7: completed Installation must block unsafe product, measurement and price amendments");
const completedProductionSource = {
  ...completedInstallationSource,
  installationJobs: [{ ...structuredClone(amendInstallation), status: "pending_arrangement" }],
  productionJobs: [{ ...structuredClone(amendProduction), status: "completed" }]
};
const completedProductionPlan = buildOrderAmendmentPlan(amendmentValues, { source: completedProductionSource });
assert(completedProductionPlan.ok && completedProductionPlan.productionCompleted,
"AH8: completed Production must be identified for the stronger second confirmation");
const completedCommissionOrder = { ...structuredClone(amendedOrder), status: "completed", completedAt: "2026-08-20T02:00:00.000Z" };
const amendedCommission = monthlyCommissionSales([completedCommissionOrder], "2026-08");
assert(amendedCommission.total === 9500 && amendedCommission.rows.length === 1,
"AH9: a completed amended Order must contribute its latest valid total once without a second commission event");

const quotationSource = await readFile(new URL("../src/quotations.js", import.meta.url), "utf8");
const installerSearchWorkflowSource = await readFile(new URL("../src/workflow.js", import.meta.url), "utf8");
const installerSearchCss = await readFile(new URL("../src/styles.css", import.meta.url), "utf8");
const mainSource = await readFile(new URL("../src/main.js", import.meta.url), "utf8");
assert(mainSource.includes('data-monthly-commission-toggle')
  && mainSource.includes('t("Monthly Commission Sales")')
  && mainSource.includes('t("Completion Date")')
  && mainSource.includes('t("Current Paid Amount")')
  && mainSource.includes('timeZone: "Asia/Kuala_Lumpur"'),
"AD6: Dashboard must expose a separate clickable Monthly Commission Sales card and detailed Malaysia completion fields");
assert(installerSearchWorkflowSource.includes('t("Salesperson Unassigned")')
  && installerSearchWorkflowSource.includes('data-assign-salesperson=')
  && installerSearchWorkflowSource.includes('data-salesperson-assignment-select')
  && installerSearchWorkflowSource.includes('data-save-salesperson-assignment=')
  && installerSearchWorkflowSource.includes('downloadOrderActionBackup(plan)'),
"AD7: active Order cards must show the unassigned label and a Boss/Admin exact-ID assignment panel backed up before save");
assert(installerSearchWorkflowSource.includes('data-order-tool="add-legacy-order"')
  && installerSearchWorkflowSource.includes('data-legacy-field="originalOrderDate"')
  && installerSearchWorkflowSource.includes('class="legacy-order-badge"')
  && installerSearchWorkflowSource.includes('source: "legacy_manual"')
  && installerSearchWorkflowSource.includes('status: "legacy_archived"')
  && installerSearchWorkflowSource.includes('{ id: "legacy", label: "Legacy Orders" }')
  && installerSearchWorkflowSource.includes('? legacyOrderCount')
  && installerSearchWorkflowSource.includes('quickViewCount(filter.id)')
  && mainSource.includes("uniqueActiveBusinessOrders(state.orders)"),
"AF8: Orders UI must expose a counted Legacy Orders tab plus create/edit/archive controls while current-Order metrics stay isolated");
assert(installerSearchWorkflowSource.includes('data-order-tool="record-old-completed-order"')
  && installerSearchWorkflowSource.includes('data-old-completed-order-no')
  && installerSearchWorkflowSource.includes('data-order-tool="open-old-completed-existing"')
  && installerSearchWorkflowSource.includes('Normal CRM Orders enter Installed Sales automatically when the exact linked Installation is completed.')
  && !installerSearchWorkflowSource.includes('data-old-completed-date')
  && mainSource.includes('data-monthly-installed-sales-toggle')
  && mainSource.includes('installedSalesForMonth(state.orders, state.installationJobs, monthlySummaryMonth)')
  && mainSource.includes('t("This Month Installed Sales")'),
"AF14: Orders must expose number-first old completion entry and Dashboard must expose a separate clickable Installed Sales detail card");
assert(installerSearchWorkflowSource.includes('{ id: "waiting-production", label: "Waiting to Production" }')
  && installerSearchWorkflowSource.includes('{ id: "waiting-installer", label: "Waiting to Installer" }')
  && installerSearchWorkflowSource.includes('data-quick-view-installation=')
  && installerSearchWorkflowSource.includes('data-quick-arrange-installation=')
  && installerSearchWorkflowSource.includes('data-quick-send-installation=')
  && installerSearchWorkflowSource.includes('data-send-production=')
  && installerSearchWorkflowSource.includes('quickViewCount(filter.id)')
  && installerSearchWorkflowSource.includes('t("Search Project / Address")'),
"AG7: Orders must expose counted Waiting to Production/Installer tabs, broad search and only the approved existing operational actions");
assert(installerSearchWorkflowSource.includes('data-installer-installation-search')
  && installerSearchWorkflowSource.includes('data-installation-search-action="search"')
  && installerSearchWorkflowSource.includes('data-installation-search-action="clear"')
  && installerSearchWorkflowSource.includes('class="installation-phone-link" href="tel:')
  && installerSearchWorkflowSource.includes('normalizeText(role()) === "installer"'),
"Z5B: Installer-only Installation UI must render Search, Clear Search and tappable phone controls");
assert(installerSearchCss.includes(".installer-installation-search")
  && installerSearchCss.includes("grid-template-columns: minmax(0, 1fr)")
  && installerSearchCss.includes(".installer-installation-search input")
  && installerSearchCss.includes("width: 100%")
  && installerSearchCss.includes(".installation-phone-link")
  && installerSearchCss.includes("white-space: nowrap"),
"Z5B: Installer search must use a full-width mobile-safe field, wrapping buttons and non-wrapping phone links");
assert(mainSource.includes('state.currentPage === "scheduling"')
  && mainSource.includes('id="schedulingList"')
  && installerSearchWorkflowSource.includes('data-scheduling-filter="${section}:${group}"')
  && installerSearchWorkflowSource.includes('data-scheduling-send-production=')
  && installerSearchWorkflowSource.includes('data-scheduling-preview-installation-send=')
  && installerSearchWorkflowSource.includes('data-scheduling-arrange-installation='),
"Z5F: Scheduling page must expose Production and Installation filters plus the existing exact-ID operational actions");
assert(installerSearchWorkflowSource.includes('data-installation-date-group-filter=')
  && installerSearchWorkflowSource.includes('timeZone: "Asia/Kuala_Lumpur"')
  && !installerSearchWorkflowSource.includes('return "Please upload after installation photo"')
  && !installerSearchWorkflowSource.includes('mediaUploadHtml(job, "afterPhotos"'),
"Z5G: Installation must provide Malaysia date filters and no longer require or request completion photos");
assert(installerSearchCss.includes(".scheduling-center")
  && installerSearchCss.includes(".scheduling-meta")
  && installerSearchCss.includes(".installation-date-summary"),
"Z5G: Scheduling and Installation date cards must remain responsive without horizontal overflow");
assert(installerSearchWorkflowSource.includes("data-installer-installation-date-from")
  && installerSearchWorkflowSource.includes("data-installer-installation-date-to")
  && installerSearchWorkflowSource.includes("data-report-installation-issue=")
  && installerSearchWorkflowSource.includes("data-assign-installation-issue=")
  && installerSearchWorkflowSource.includes("installationIssuesForAll()")
  && installerSearchCss.includes(".installation-issues-panel")
  && installerSearchCss.includes(".installation-issue-assignment"),
"Z5H: Installer date search and the all-staff exact-ID Installation issue queue must be visible and mobile responsive");
assert(mainSource.includes('state.currentPage === "warranty"')
  && mainSource.includes('id="warrantyList"')
  && installerSearchWorkflowSource.includes('data-warranty-search')
  && installerSearchWorkflowSource.includes('data-warranty-status-filter')
  && installerSearchWorkflowSource.includes('class="warranty-phone-link" href="tel:')
  && installerSearchWorkflowSource.includes('data-view-warranty-order')
  && installerSearchWorkflowSource.includes('data-view-warranty-installation'),
"Z9: independent Warranty page must expose search, status cards, exact-link actions and a tappable phone without generating records");
assert(installerSearchCss.includes(".warranty-search")
  && installerSearchCss.includes(".warranty-record-grid")
  && installerSearchCss.includes(".warranty-phone-link")
  && installerSearchCss.includes("white-space: nowrap")
  && installerSearchCss.includes("grid-template-columns: minmax(0, 1fr)"),
"Z9: Warranty page must retain readable responsive cards and avoid mobile horizontal overflow");
assert(quotationSource.includes("canonicalSelectOptions(COLOR_VALUES")
  && quotationSource.includes("canonicalSelectOptions(OPENING_DIRECTION_VALUES")
  && !quotationSource.includes('data-field="handlePosition"')
  && !quotationSource.includes('fieldSelect(t("Handle Position")')
  && !quotationSource.includes("state.quotations = state.quotations.filter"),
"AB6: active Quotation forms must use canonical dropdowns and must not render Handle Position");
const translationSourceUrls = [
  "../src/ads.js",
  "../src/auth.js",
  "../src/main.js",
  "../src/products.js",
  "../src/quotations.js",
  "../src/workflow.js"
];
const visibleTranslationKeys = [];
for (const sourceUrl of translationSourceUrls) {
  const source = await readFile(new URL(sourceUrl, import.meta.url), "utf8");
  for (const match of source.matchAll(/(?<![A-Za-z0-9_.])t\("([^"]+)"\)/g)) visibleTranslationKeys.push(match[1]);
}
assert(missingChineseTranslations(visibleTranslationKeys).length === 0,
  `AB6: every literal visible t() key must have a Chinese translation: ${missingChineseTranslations(visibleTranslationKeys).join(", ")}`);
assert(missingChineseTranslations(["Cloud Checked (read-only)"]).length === 0,
  "AB6: dynamic read-only cloud status must have a Chinese translation");
state.language = "en";

console.log([
  "Editable unit price and manual final price: passed",
  "Monthly SO numbering including legacy formats and >999: passed",
  "Convert valid quotation: passed",
  "Duplicate and double-click prevention: passed",
  "Missing item validation: passed",
  "Local-first cloud failure fallback: passed",
  "Stale cloud overwrite protection: passed",
  "Refresh persistence: passed",
  "Boss order-number edit and linked references: passed",
  "Duplicate and role protection for order numbers: passed",
  "Order status update, refresh persistence and cloud-failure fallback: passed",
  "Won-only conversion and linked-order status protection: passed",
  "Confirmed duplicate scan, Main Order archive and linked reference repair: passed",
  "Archived duplicate restore and cloud-failure local persistence: passed",
  "Order number conflict and possible duplicate preview: passed"
  ,"Safe cloud stable-ID merge and missing configuration diagnostics: passed"
  ,"Production SO Order No resolution and search: passed"
  ,"Production duplicate scan, selectable Main, safe archive, reference repair and restore: passed"
  ,"Production cloud-failure persistence and repeat-conversion prevention: passed"
  ,"Strict quotation tabs, exact stable-ID relationships and Order conflict isolation: passed"
  ,"Workflow Integrity Check categories A-M, preview safety and selected repairs: passed"
  ,"Safe Order Ownership Repair, exact-ID conflict renumbering and cloud-roundtrip protection: passed"
  ,"Reusable Covered Order recovery for Tze Yee and Datin Conni, exact-ID archive and safety stops: passed"
  ,"Missing confirmed Order recovery, exact quotation snapshot creation and explicit conflict handling: passed"
  ,"Transactional Send to Production and Production/Order status synchronization: passed"
  ,"Boss/Admin Return to Follow Up exact-link archive, financial preservation and later reconversion: passed"
  ,"Normalized legacy payment ledger, historical payment entry, reversal and stale-cloud protection: passed"
  ,"Monthly Commission Sales completed-Order calculation and salesperson grouping: passed"
  ,"Boss/Admin exact Order salesperson assignment, audit fields and protected workflow payloads: passed"
  ,"Legacy Order entry, search, commission treatment, count isolation and safe archive: passed"
  ,"Installed Sales, normalized old-number duplicate protection and exact completed-Installation automation: passed"
  ,"Orders Waiting to Production and Waiting to Installer exact-dispatch quick views: passed"
  ,"Installation pending/ready/send/recall/completed exact-ID dispatch control: passed"
  ,"Warranty validation, exact links, unique numbering, reuse, regeneration and mobile preview: passed"
  ,"Independent Warranty page, exact relationships, search, Malaysia-date filters and access control: passed"
  ,"Unique active Dashboard counts, Orders navigation reset and category filters: passed"
  ,"Unique active Production visibility, status aliases and navigation reset: passed"
  ,"Separate Order dispatch board, Production work stages and safe exact-ID integrity repair: passed"
  ,"Dedicated A4 Production Sheet isolation, exact IDs, fixed table and print footer: passed"
  ,"Reusable Duplicate Quotation, independent project/address, safe field whitelist and rollback: passed"
  ,"Boss/Admin exact-ID SO number reassignment, stale release and sequence safety: passed"
].join("\n"));
await supabase.auth.dispose();
