const ENABLE_UPDATE_TOTALS = false;

const SORT_CRITERIA_STORAGE_TAG = "myProjectsSortCriteria";
const FILTER_CRITERIA_STORAGE_TAG = "myProjectsFilterCriteria";
const TAB_FILTER_CRITERIA_STORAGE_TAG = "myProjectsTabFilterCriteria";
const PROJECT_VIEW_PREFERENCES_STORAGE_TAG = "myProjectsViewPreferences";
const MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG =
  "manageSubmissionsSortCriteria";
const MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG =
  "manageSubmissionsFilterCriteria";
const SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG = "submissionsSortCriteria";
const SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG = "submissionsFilterCriteria";
const FEEDBACK_FILTER_CRITERIA_TAG = "feedbackFilterCriteria";
const FEEDBACK_SORT_CRITERIA_TAG = "feedbackSortCriteria";
const ARCHIVED_PROJECTS_FILTER_CRITERIA_TAG = "archivedProjectsFilterCriteria";
const ARCHIVED_PROJECTS_SORT_CRITERIA_TAG = "archivedProjectsSortCriteria";
const ACCOUNTS_SORT_CRITERIA_STORAGE_TAG = "accountsSortCriteria";
const ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG = "accountsFilterCriteria";
const ARCHIVED_ACCOUNTS_SORT_CRITERIA_STORAGE_TAG =
  "archivedAccountsSortCriteria";
const ARCHIVED_ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG =
  "archivedAccountsFilterCriteria";

const invoiceStatuses = [
  { value: 1, label: "Invoice Not Generated" },
  { value: 2, label: "Sent" },
  { value: 3, label: "Paid" }
];

const approvalStatuses = [
  { value: 1, displayOrder: 10, label: "Pending" },
  { value: 2, displayOrder: 20, label: "Terminated" },
  { value: 3, displayOrder: 30, label: "Withdrawn" },
  { value: 4, displayOrder: 40, label: "Denied" },
  { value: 5, displayOrder: 50, label: "Approved" },
  { value: 6, displayOrder: 60, label: "Approved with Conditions" }
];

const dros = [
  { value: 0, label: "(unassigned)" },
  { value: 1, label: "Central" },
  { value: 2, label: "Valley" },
  { value: 3, label: "West LA" }
];

export {
  ENABLE_UPDATE_TOTALS,
  SORT_CRITERIA_STORAGE_TAG,
  FILTER_CRITERIA_STORAGE_TAG,
  TAB_FILTER_CRITERIA_STORAGE_TAG,
  PROJECT_VIEW_PREFERENCES_STORAGE_TAG,
  MANAGE_SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  MANAGE_SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
  SUBMISSIONS_SORT_CRITERIA_STORAGE_TAG,
  SUBMISSIONS_FILTER_CRITERIA_STORAGE_TAG,
  FEEDBACK_FILTER_CRITERIA_TAG,
  FEEDBACK_SORT_CRITERIA_TAG,
  ARCHIVED_PROJECTS_FILTER_CRITERIA_TAG,
  ARCHIVED_PROJECTS_SORT_CRITERIA_TAG,
  ACCOUNTS_SORT_CRITERIA_STORAGE_TAG,
  ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG,
  ARCHIVED_ACCOUNTS_SORT_CRITERIA_STORAGE_TAG,
  ARCHIVED_ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG,
  invoiceStatuses,
  approvalStatuses,
  dros
};
