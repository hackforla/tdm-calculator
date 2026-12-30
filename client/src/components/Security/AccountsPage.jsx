import React, { useEffect, useContext } from "react";
import { useTheme } from "react-jss";
import useSecurityPageStyles from "./SecurityPageStyles";
import * as accountService from "../../services/account.service";
import { useToast } from "../../contexts/Toast";
import { useNavigate } from "react-router-dom";
import { MdOutlineSearchOff } from "react-icons/md";
import UserContext from "../../contexts/UserContext";
import AccountsTableRow from "./AccountsTableRow";
import TableSearchField from "../UI/TableSearchField";
import { COLUMNS } from "./accountColumns";
import Button from "../Button/Button";
import useGridData from "../UI/Grid/useGridData";
import useGrid from "../UI/Grid/useGrid";
import GridColumnHeaders from "../UI/Grid/GridColumnHeaders";
import GridPagination from "../UI/Grid/GridPagination";
import {
  ACCOUNTS_SORT_CRITERIA_STORAGE_TAG,
  ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG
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
  startLastLoginDate: null,
  endLastLoginDate: null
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
  COLUMNS.lastLoginDate,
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

// Rendered as the "Accounts" tab of the Security page
const AccountsPage = () => {
  const theme = useTheme();
  const classes = useSecurityPageStyles(theme);
  const toast = useToast();
  const userContext = useContext(UserContext);
  const loggedInUserId = userContext.account?.id;
  const navigate = useNavigate();

  const fetchAccounts = async () => {
    try {
      const response = await accountService.search();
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
    filterStorageKey: ACCOUNTS_FILTER_CRITERIA_STORAGE_TAG,
    sortStorageKey: ACCOUNTS_SORT_CRITERIA_STORAGE_TAG
  });
  const { sortedRows, currentRows } = grid;

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  const onInputChange = async (e, account, role) => {
    const newAccount = { ...account };
    newAccount[role] = e.target.checked;
    const newAccounts = [...accounts];
    const index = newAccounts.findIndex(a => a.id === newAccount.id);
    newAccounts[index] = newAccount;
    // setAccounts(newAccounts);
    // filt(newAccounts, searchString);

    const msg = `The ${
      role === "isAdmin"
        ? "Admin"
        : role === "isDro"
          ? "Development Review Office"
          : "Security Admin"
    } role has been ${e.target.checked ? "granted to" : "revoked from"} ${
      newAccount.firstName
    } ${newAccount.lastName}.`;
    const reqBody = {
      id: newAccount.id,
      isAdmin: newAccount.isAdmin,
      isSecurityAdmin: newAccount.isSecurityAdmin,
      isDro: newAccount.isDro
    };

    try {
      const response = await accountService.putRoles(reqBody);
      if (response.data && response.data.notificationFailed) {
        toast.add(
          `${msg} However, the email notifying LADOT of this permission upgrade failed to send. Please let LADOT know directly.`
        );
      } else {
        toast.add(msg);
        reload();
      }
    } catch (err) {
      toast.add(err);
    }
  };

  const handleArchiveUser = async user => {
    try {
      const response = await accountService.archiveAccount(user.id);
      if (response.status === 200) {
        toast.add(`Successfully archived ${user.email}`);
        reload();
      } else {
        toast.add("Failed to archive user.");
      }
    } catch (err) {
      toast.add("An error occurred while trying to archive the user.");
    }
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
        {currentRows.map((account, index) => (
          <AccountsTableRow
            key={JSON.stringify(account)}
            account={account}
            index={index}
            loggedInUserId={loggedInUserId}
            onInputChange={onInputChange}
            handleArchiveUser={handleArchiveUser}
          />
        ))}
      </tbody>
    </table>
  );

  return (
    <div className={classes.main}>
      <div className={classes.toolbarContainer}>
        <div className={classes.toolbarLeft}></div>
        <div className={classes.searchFieldContainer}>
          <TableSearchField
            id="filterText"
            label="Search accounts"
            placeholder="Search by Email or Name"
            value={grid.filterCriteria.filterText}
            onChange={e => grid.setFilterText(e.target.value)}
            width="24rem"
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
                No accounts with that search/filter/sort criteria
              </div>
            </div>
          )}
          {hasNoRows && (
            <div className={classes.emptyStateRegion}>
              <div className={classes.emptyStatePrimary}>
                There are no accounts.
              </div>
            </div>
          )}
        </div>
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

export default AccountsPage;
