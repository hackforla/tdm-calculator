import React, { useState, useEffect, useContext } from "react";
import { useTheme } from "react-jss";
import useSecurityPageStyles from "./SecurityPageStyles";
import * as accountService from "../../services/account.service";
import { useToast } from "../../contexts/Toast";
import { useNavigate } from "react-router-dom";
import AccountsArchiveTableRow from "./AccountsArchiveTableRow";
import UserContext from "../../contexts/UserContext";
import DeleteArchivedAccountModal from "components/Modals/WarningArchivedAccountDelete";
import TableSearchField from "../UI/TableSearchField";
import { COLUMNS } from "./accountColumns";
import { MdOutlineSearchOff } from "react-icons/md";
import Button from "../Button/Button";
import useGridData from "../UI/Grid/useGridData";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import {
  ARCHIVED_ACCOUNTS_SORT_CRITERIA_STORAGE_TAG,
  ARCHIVED_ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG
} from "../../helpers/Constants";

const DEFAULT_SORT_CRITERIA = [{ field: "name", direction: "asc" }];
const DEFAULT_FILTER_CRITERIA = {
  filterText: "",
  emailList: [],
  nameList: [],
  emailConfirmed: null,
  isAdmin: null,
  isSecurityAdmin: null,
  isDro: null,
  startNumberOfProjects: null,
  endNumberOfProjects: null,
  startDateCreated: null,
  endDateCreated: null,
  startDateArchived: null,
  endDateArchived: null
};

const ACCOUNT_COLUMNS = [
  COLUMNS.email,
  COLUMNS.name,
  COLUMNS.numberOfProjects,
  COLUMNS.numberOfSubmissions,
  COLUMNS.isAdmin,
  COLUMNS.isSecurityAdmin,
  COLUMNS.isDro,
  COLUMNS.emailConfirmed,
  COLUMNS.dateCreated,
  COLUMNS.dateArchived,
  COLUMNS.contextMenu
];

const FULL_TEXT_HEADERS = ["email", "name"];

const fullName = (lastName, firstName) =>
  lastName ? `${lastName}, ${firstName}` : "";

// Adds the display fields the table shows, filters and sorts by.
const toRow = d => ({
  ...d,
  name: fullName(d.lastName, d.firstName)
});

// Rendered as the "Archived Accounts" tab of the Security page
const AccountsArchivePage = () => {
  const theme = useTheme();
  const classes = useSecurityPageStyles(theme);
  const [selectedAccount, setSelectedAccount] = useState({});
  const navigate = useNavigate();
  const toast = useToast();
  const userContext = useContext(UserContext);
  const loggedInUserId = userContext.account?.id;

  const fetchAccounts = async () => {
    try {
      const response = await accountService.getAllArchivedAccounts();
      if (response.status === 200) {
        return response.data;
      } else if (response.status === 401) {
        navigate("/login");
      } else if (response.status === 403) {
        navigate("/unauthorized");
      } else {
        return [];
      }
    } catch (err) {
      console.error(err.message);
    }
  };

  const { rows: accounts, status, reload } = useGridData(fetchAccounts, toRow);

  const grid = useGrid({
    rows: accounts,
    columns: ACCOUNT_COLUMNS,
    fullTextHeaders: FULL_TEXT_HEADERS,
    defaultFilterCriteria: DEFAULT_FILTER_CRITERIA,
    defaultSortCriteria: DEFAULT_SORT_CRITERIA,
    filterStorageKey: ARCHIVED_ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG,
    sortStorageKey: ARCHIVED_ACCOUNTS_SORT_CRITERIA_STORAGE_TAG
  });

  const { sortedRows, currentRows } = grid;

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  const handleUnarchiveUser = async user => {
    try {
      const response = await accountService.unarchiveAccount(user.id);
      if (response.status === 200) {
        toast.add("Successfully unarchived and restored account.");
        reload();
      } else {
        toast.add("Failed to unarchive and restore account.");
      }
    } catch (err) {
      toast.add(
        "An error occurred while unarchiving and restoring the account."
      );
    }
    setSelectedAccount(null);
  };

  const handleDeleteUser = async user => {
    try {
      const response = await accountService.deleteAccount(user.id);
      if (response.status === 200) {
        toast.add("Successfully deleted the account.");
        reload();
      } else {
        toast.add("Failed to delete the account.");
      }
    } catch (err) {
      toast.add("Error - Could not delete User.");
    }
  };

  const [deleteWarningModalOpen, setDeleteWarningModalOpen] = useState(false);

  const handleDeleteWarningModalOpen = account => {
    setSelectedAccount(account);
    setDeleteWarningModalOpen(true);
  };

  const handleDeleteWarningModalClose = clickedButton => {
    setDeleteWarningModalOpen(false);
    if (clickedButton === "ok") {
      handleDeleteUser(selectedAccount);
    }
    setSelectedAccount(null);
  };

  // A successful fetch that returned no rows.
  const hasNoRows = status === "success" && accounts.length === 0;

  // There are rows, but the search and filters hide all of them.
  const hasNoMatchingRows =
    status === "success" && accounts.length > 0 && sortedRows.length === 0;

  const table = (
    <table className={classes.table}>
      <GridColumnHeaders
        columns={ACCOUNT_COLUMNS}
        rows={accounts}
        grid={grid}
        theadClassName={classes.thead}
      />
      <tbody className={classes.tbody}>
        {currentRows.map(account => (
          <AccountsArchiveTableRow
            key={JSON.stringify(account)}
            account={account}
            loggedInUserId={loggedInUserId}
            handleUnarchiveUser={handleUnarchiveUser}
            handleDeleteWarningModalOpen={handleDeleteWarningModalOpen}
          />
        ))}
      </tbody>
    </table>
  );

  return (
    <div id="archivedAccountsTab" className={classes.main}>
      <div className={classes.toolbarContainer}>
        <div className={classes.toolbarLeft}></div>
        <div className={classes.searchFieldContainer}>
          <TableSearchField
            id="searchString"
            label="Search archived accounts"
            placeholder="Search by Email or Name"
            value={grid.filterCriteria.filterText}
            onChange={e => grid.setFilterText(e.target.value)}
            width="24rem"
            dataTestId="searchString"
          />
        </div>
        <div>
          <Button
            onClick={grid.resetFiltersSort}
            isDisplayed={true}
            variant="tertiary"
            disabled={grid.isFilterSortUnchanged}
          >
            RESET SEARCH / FILTER / SORT
          </Button>
        </div>
      </div>
      <div>
        <div
          className={
            hasNoMatchingRows
              ? `${classes.tableContainer} ${classes.tableContainerNoMatch}`
              : hasNoRows
                ? `${classes.tableContainer} ${classes.tableContainerTrueEmpty}`
                : classes.tableContainer
          }
        >
          {hasNoMatchingRows ? (
            <div className={classes.tableHeaderScroller}>{table}</div>
          ) : (
            table
          )}
          {hasNoMatchingRows && (
            <div className={classes.emptyStateRegion}>
              <MdOutlineSearchOff
                className={classes.emptyStateIcon}
                aria-hidden="true"
              />
              <div
                className={`${classes.emptyStatePrimary} ${classes.emptyStateNoMatch}`}
              >
                No archived accounts with that search/filter/sort criteria
              </div>
            </div>
          )}
          {hasNoRows && (
            <div className={classes.emptyStateRegion}>
              <div className={classes.emptyStatePrimary}>
                There are no archived accounts.
              </div>
            </div>
          )}
        </div>

        {!hasNoRows && !hasNoMatchingRows && (
          <DeleteArchivedAccountModal
            mounted={deleteWarningModalOpen}
            onClose={handleDeleteWarningModalClose}
            user={selectedAccount}
          />
        )}

        {status === "success" && (
          <GridPagination
            pagination={grid}
            // An empty account still shows page "1", not "0"
            totalRows={hasNoRows ? 1 : sortedRows.length}
          />
        )}
      </div>
    </div>
  );
};

export default AccountsArchivePage;
