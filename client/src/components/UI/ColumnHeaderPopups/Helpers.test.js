import { ascCompareByUniversal, COLUMN_TYPE } from "./Helpers";
import { COLUMNS } from "../../Projects/projectColumns";
import { SHARING_STATUS } from "./projectHelpers";

const calculations = {
  1: { version: "1.2" },
  2: { version: "1.10" },
  3: { version: null }
};

const projects = [
  {
    id: 1,
    idFormatted: "TDM-1",
    name: "beta Plan",
    projectName: "Oak",
    address: "1 Main St",
    alternative: "2",
    author: "Smith, Pat",
    assignee: "Lee, Kim",
    droName: "Central",
    invoiceStatusName: "Paid",
    approvalStatusName: "Approved",
    adminNotes: "note",
    dateCreated: "2024-03-01",
    dateModified: "2024-03-02",
    dateTrashed: null,
    dateSubmitted: "2024-03-05",
    dateStatus: "2024-03-06",
    dateAssigned: null,
    dateInvoicePaid: "2024-03-07",
    dateCoO: null,
    dateModifiedAdmin: "2024-03-08",
    dateHidden: "2024-03-09",
    dateSnapshotted: null,
    shared: SHARING_STATUS.NOT_SHARED,
    calculationId: 2,
    projectLevel: 2,
    onHold: true
  },
  {
    id: 2,
    idFormatted: "TDM-2",
    name: "Alpha plan",
    projectName: null,
    address: "",
    alternative: "1",
    author: "Doe, Jo",
    assignee: null,
    droName: "West",
    invoiceStatusName: null,
    approvalStatusName: "Submitted",
    adminNotes: null,
    dateCreated: "2024-01-01",
    dateModified: null,
    dateTrashed: "2024-02-01",
    dateSubmitted: null,
    dateStatus: "2024-01-03",
    dateAssigned: "2024-01-04",
    dateInvoicePaid: null,
    dateCoO: "2024-01-05",
    dateModifiedAdmin: null,
    dateHidden: null,
    dateSnapshotted: "2024-01-06",
    shared: "shared",
    calculationId: 1,
    projectLevel: 0,
    onHold: false
  },
  {
    id: 3,
    idFormatted: "TDM-3",
    name: "gamma",
    projectName: "Elm",
    address: "3 Elm St",
    alternative: null,
    author: "Smith, Pat",
    assignee: "Lee, Kim",
    droName: "Central",
    invoiceStatusName: "Unpaid",
    approvalStatusName: null,
    adminNotes: "another",
    dateCreated: "2024-02-01",
    dateModified: "2024-02-02",
    dateTrashed: null,
    dateSubmitted: "2024-02-03",
    dateStatus: null,
    dateAssigned: null,
    dateInvoicePaid: null,
    dateCoO: null,
    dateModifiedAdmin: "2024-02-04",
    dateHidden: null,
    dateSnapshotted: "2024-02-05",
    shared: null,
    calculationId: 3,
    projectLevel: null,
    onHold: false
  }
];

const sortedIds = (compare, orderBy, columnsMetaData) =>
  [...projects]
    .sort((a, b) => compare(a, b, orderBy, calculations, columnsMetaData))
    .map(p => p.id);

describe("ascCompareByUniversal", () => {
  test("accepts columnsMetaData as an array", () => {
    const columns = Object.values(COLUMNS);
    expect(sortedIds(ascCompareByUniversal, "calculationId", columns)).toEqual(
      sortedIds(ascCompareByUniversal, "calculationId", COLUMNS)
    );
  });

  test("sorts versions newest first, numerically by part, with Beta first", () => {
    // Beta (id 3), then 1.10 (id 1) before 1.2 (id 2)
    expect(sortedIds(ascCompareByUniversal, "calculationId", COLUMNS)).toEqual([
      3, 1, 2
    ]);
  });

  test("uses the column type rather than the property name", () => {
    const columns = [
      { id: "approvalStatusName", popupType: COLUMN_TYPE.STRING_LIST },
      { id: "reviewedOn", popupType: COLUMN_TYPE.DATETIME }
    ];
    const rows = [
      { id: 1, reviewedOn: "2024-05-01" },
      { id: 2, reviewedOn: null },
      { id: 3, reviewedOn: "2024-04-01" }
    ];
    const ids = [...rows]
      .sort((a, b) =>
        ascCompareByUniversal(a, b, "reviewedOn", calculations, columns)
      )
      .map(r => r.id);
    expect(ids).toEqual([2, 3, 1]);
  });
});
