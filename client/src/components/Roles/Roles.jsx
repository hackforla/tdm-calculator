import React, { useState, useEffect, useContext } from "react";
import PropTypes from "prop-types";
import { Navigate, Link as NavLink } from "react-router-dom";
import { createUseStyles, useTheme } from "react-jss";
import * as accountService from "../../services/account.service";
import { useToast } from "../../contexts/Toast";
import UserContext from "../../contexts/UserContext";
import ContentContainerWithTables from "../Layout/ContentContainerWithTables";
import RolesTableRow from "./RolesTableRow";
import Link from "../Link/Link";

const useStyles = createUseStyles(theme => ({
  main: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "center"
  },
  pageTitle: {
    marginTop: 0
  },
  pageSubtitle: {
    marginTop: "0.5em",
    textAlign: "center",
    fontSize: "20px",
    fontWeight: "normal",
    fontStyle: "normal"
  },
  input: {
    width: "20rem"
  },
  archiveTitle: {
    marginTop: "0.5em",
    textAlign: "center",
    fontSize: "16px"
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(90vw - 20px)",
    margin: "20px 0px",
    height: "calc(90vh - 300px)"
  },
  table: {
    minWidth: "100%",
    tableLayout: "fixed"
  },
  tr: {
    margin: "0.5em"
  },
  td: {
    padding: "0.2em",
    textAlign: "left"
  },
  tdCenter: {
    padding: "0.2em",
    textAlign: "center"
  },
  thead: {
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    position: "sticky",
    top: "0",
    "& th": {
      padding: "0.4em"
    }
  },
  theadLabel: {
    cursor: "pointer"
  },
  tbody: {
    "& tr td": {
      padding: ".4em"
    },
    "& tr:hover": {
      background: theme.colorRowHighlight
    }
  },
  link: {
    textDecoration: "underline"
  },
  optionsButton: {
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    padding: "0.2em 0.5em",
    borderRadius: "4px",
    "&:hover": {
      backgroundColor: "#f2f2f2"
    }
  },
  popupContent: {
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "#E9E9E9",
      borderRadius: "4px"
    }
  },
  hoveredRow: {
    backgroundColor: "#f0e300"
  },
  disabledOptionsButton: {
    cursor: "not-allowed",
    opacity: 0.5
  }
}));

const Roles = ({ contentContainerRef }) => {
  const theme = useTheme();
  const [accounts, setAccounts] = useState([]);
  const [searchString, setSearchString] = useState("");
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [redirectPath, setRedirectPath] = useState("");
  const [hoveredRow, setHoveredRow] = useState(null);
  const classes = useStyles(theme);
  const toast = useToast();
  const userContext = useContext(UserContext);
  const loggedInUserId = userContext.account?.id;

  const handleCleanupInactive = async () => {
    try {
      const response = await accountService.cleanupInactiveAccounts();
      if (response.status === 200 && response.data.isSuccess) {
        const deletedCount = response.data.deletedCount;
        toast.add(
          `Cleanup completed! Removed ${deletedCount} inactive accounts.`
        );

        // Refresh accounts list
        const searchResponse = await accountService.search();
        if (searchResponse.status === 200) {
          setAccounts(
            searchResponse.data.map(account => {
              return {
                ...account,
                name: `${account.lastName}, ${account.firstName}`
              };
            })
          );
          setFilteredAccounts(searchResponse.data);
        }
      } else {
        toast.add("Cleanup failed to complete successfully.");
      }
    } catch (cleanupErr) {
      console.error("Cleanup of inactive accounts failed", cleanupErr);
      toast.add("An error occurred during inactive account cleanup.");
    }
  };

  useEffect(() => {
    const getAccounts = async () => {
      try {
        const response = await accountService.search();
        if (response.status === 200) {
          setAccounts(
            response.data.map(account => {
              return {
                ...account,
                name: `${account.lastName}, ${account.firstName}`
              };
            })
          );
          setFilteredAccounts(response.data);
        } else if (response.status === 401) {
          setRedirectPath("/login");
        } else if (response.status === 403) {
          setRedirectPath("/unauthorized");
        } else {
          setAccounts([]);
        }
      } catch (err) {
        setAccounts([]);
      }
    };
    getAccounts();
  }, []);

  const filt = (allAccounts, searchString) => {
    const str = searchString.toLowerCase();
    const filteredAccounts = allAccounts.filter(
      account =>
        str === "" ||
        account.email.toLowerCase().includes(str) ||
        account.firstName.toLowerCase().includes(str) ||
        account.lastName.toLowerCase().includes(str) ||
        account.name.toLowerCase().includes(str)
    );
    if (filteredAccounts) {
      setFilteredAccounts(filteredAccounts);
    }
  };

  const onInputChange = async (e, account, role) => {
    const newAccount = { ...account };
    newAccount[role] = e.target.checked;
    const newAccounts = [...accounts];
    const index = newAccounts.findIndex(a => a.id === newAccount.id);
    newAccounts[index] = newAccount;
    setAccounts(newAccounts);
    filt(newAccounts, searchString);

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
        // Filters out the archived user from the list
        const newAccounts = accounts.filter(account => account.id !== user.id);
        setAccounts(newAccounts);
        filt(newAccounts, searchString);
      } else {
        toast.add("Failed to archive user.");
      }
    } catch (err) {
      toast.add("An error occurred while trying to archive the user.");
    }
  };

  return (
    <ContentContainerWithTables contentContainerRef={contentContainerRef}>
      {redirectPath ? <Navigate to="{redirectPath}" /> : null}
      <h1 className={classes.pageTitle}>Security Roles</h1>
      <div className={classes.pageSubtitle}>
        Grant or Revoke Admin Permissions
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center"
        }}
      >
        <label htmlFor="searchString" className={classes.textInputLabel}>
          Find:
        </label>
        <input
          id="searchString"
          className={classes.input}
          name="searchString"
          type="text"
          placeholder="Search by Email or Name"
          value={searchString || ""}
          onChange={e => {
            setSearchString(e.target.value);
            filt(accounts, e.target.value);
          }}
          data-testid="searchString"
        />
      </div>
      <div
        className={classes.archiveTitle}
        style={{
          display: "flex",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: "1.5rem"
        }}
      >
        <NavLink to="/archivedaccounts" className={classes.link}>
          View Archived Accounts
        </NavLink>
        <span style={{ color: "#808589" }}>|</span>
        <Link
          onClick={handleCleanupInactive}
          ariaLabel="Cleanup inactive accounts"
        >
          Cleanup Inactive Accounts
        </Link>
      </div>

      <div className={classes.tableContainer}>
        <table className={classes.table}>
          <thead className={classes.thead}>
            <tr className={classes.tr}>
              <th
                className={`${classes.td} ${classes.theadLabel}`}
                style={{ width: "auto" }}
              >
                Email
              </th>
              <th
                className={`${classes.td} ${classes.theadLabel}`}
                style={{ width: "auto" }}
              >
                Name
              </th>
              <th
                className={`${classes.td} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                # of TDM Plans
              </th>
              <th
                className={`${classes.tdCenter} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                Admin
              </th>
              <th
                className={`${classes.tdCenter} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                Security Admin
              </th>
              <th
                className={`${classes.tdCenter} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                Dev. Review Office
              </th>
              <th
                className={`${classes.tdCenter} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                Email Confirmed
              </th>
              <th
                className={`${classes.td} ${classes.theadLabel}`}
                style={{ width: "7em" }}
              >
                Registered
              </th>
              <th
                className={`${classes.td} ${classes.theadLabel}`}
                style={{ width: "7em" }}
              >
                Last Active
              </th>
              <th
                className={`${classes.tdCenter} ${classes.theadLabel}`}
                style={{ width: "4em" }}
              >
                Options
              </th>
            </tr>
          </thead>
          <tbody className={classes.tbody}>
            {filteredAccounts &&
              filteredAccounts.map((account, index) => (
                <RolesTableRow
                  key={JSON.stringify(account)}
                  account={account}
                  index={index}
                  classes={classes}
                  loggedInUserId={loggedInUserId}
                  onInputChange={onInputChange}
                  handleArchiveUser={handleArchiveUser}
                  isHovered={hoveredRow === account.id}
                  setHoveredRow={setHoveredRow}
                />
              ))}
          </tbody>
        </table>
      </div>
    </ContentContainerWithTables>
  );
};

Roles.propTypes = {
  contentContainerRef: PropTypes.object
};

export default Roles;
