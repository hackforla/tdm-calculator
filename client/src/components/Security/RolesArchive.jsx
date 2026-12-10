import React, { useState, useEffect, useContext } from "react";
import { createUseStyles, useTheme } from "react-jss";
import Popup from "reactjs-popup";
import * as accountService from "../../services/account.service";
import { useToast } from "../../contexts/Toast";
import RolesUnarchiveContextMenu from "./RolesUnarchiveContextMenu";
import RolesDeleteContextMenu from "./RolesDeleteContextMenu";
import UserContext from "../../contexts/UserContext";
import { MdMoreVert } from "react-icons/md";
import TableSearchField from "components/UI/TableSearchField";
import DeleteArchivedAccountModal from "components/Modals/WarningArchivedAccountDelete";
import { formatDate } from "../../helpers/util";

const useStyles = createUseStyles(theme => ({
  main: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "center",
    margin: "auto",
    width: "100%"
  },
  pageSubtitle: {
    marginTop: "1em",
    textAlign: "center",
    fontSize: "20px",
    fontWeight: "normal",
    fontStyle: "normal"
  },
  table: {
    minWidth: "100%",
    margin: "20px"
  },
  tr: {
    margin: "0"
  },
  td: {
    textAlign: "left"
  },
  tdCenter: {
    textAlign: "center"
  },
  thead: {
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    "& th": {
      padding: "0.4em"
    }
  },
  tbody: {
    background: "#F9FAFB",
    "& tr": {
      borderBottom: `1px solid ${theme.colorMediumGray}`
    },
    "& tr td": {
      padding: "0.4em",
      verticalAlign: "top"
    },
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  optionsButton: {
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    padding: "0.2em 0.5em",
    borderRadius: "4px",
    "&:hover": {
      backgroundColor: theme.colorMediumGray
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
    backgroundColor: "#B2C0D3"
  },
  searchBarWrapper: {
    alignSelf: "center"
  },
  popover: {
    display: "flex",
    flexDirection: "column",
    listStyleType: "none",
    margin: 0,
    padding: 0,
    boxShadow:
      "10px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 0px rgba(0,0,0,0.3)"
  }
}));

// Rendered as the "Archived Accounts" tab of the Security page
const RolesArchive = () => {
  const [searchString, setSearchString] = useState("");
  const [archivedAccounts, setArchivedAccounts] = useState([]);
  const [filteredAccounts, setFilteredAccounts] = useState([]);
  const [hoveredRow, setHoveredRow] = useState(null);
  const [selectedUser, setSelectedUser] = useState({});
  const theme = useTheme();
  const classes = useStyles(theme);
  const { add } = useToast();
  const userContext = useContext(UserContext);
  const loggedInUserId = userContext.account?.id;

  useEffect(() => {
    const getArchivedAccounts = async () => {
      try {
        const response = await accountService.getAllArchivedAccounts();
        if (response.status === 200) {
          setArchivedAccounts(response.data);
          setFilteredAccounts(response.data);
        } else {
          add("Failed to get archived accounts.");
        }
      } catch (err) {
        add("Error - Could not display archived accounts.");
      }
    };
    getArchivedAccounts();
  }, [add]);

  const filt = (allAccounts, searchString) => {
    const str = searchString;
    const filteredAccounts = allAccounts.filter(
      account =>
        str === "" ||
        account.email.toLowerCase().includes(str) ||
        account.firstName.toLowerCase().includes(str) ||
        account.lastName.toLowerCase().includes(str)
    );
    if (filteredAccounts) {
      setFilteredAccounts(filteredAccounts);
    }
  };

  const handleUnarchiveUser = async user => {
    try {
      const response = await accountService.unarchiveAccount(user.id);
      if (response.status === 200) {
        setArchivedAccounts(
          archivedAccounts.filter(account => account.id !== user.id)
        );
        add("Successfully unarchived and restored account.");
      } else {
        add("Failed to unarchive and restore account.");
      }
    } catch (err) {
      add("An error occurred while unarchiving and restoring the account.");
    }
  };

  const handleDeleteUser = async user => {
    try {
      const response = await accountService.deleteAccount(user.id);
      if (response.status === 200) {
        setArchivedAccounts(
          archivedAccounts.filter(account => account.id !== user.id)
        );
        add("Successfully deleted the account.");
      } else {
        add("Failed to delete the account.");
      }
    } catch (err) {
      add("Error - Could not delete User.");
    }
  };

  const [deleteWarningModalOpen, setDeleteWarningModalOpen] = useState(false);

  const handleDeleteWarningModalOpen = user => {
    setSelectedUser(user);
    setDeleteWarningModalOpen(true);
  };

  const handleDeleteWarningModalClose = clickedButton => {
    setDeleteWarningModalOpen(false);
    if (clickedButton === "ok") {
      handleDeleteUser(selectedUser);
    }
  };

  return (
    <div id="archivedAccountsTab" SclassName={classes.main}>
      <div
        style={{
          display: "flex",
          flexDirection: "row",
          justifyContent: "center",
          alignItems: "center"
        }}
      >
        <TableSearchField
          id="searchString"
          label="Search archived accounts"
          placeholder="Search by Email or Name"
          value={searchString || ""}
          onChange={e => {
            setSearchString(e.target.value);
            filt(archivedAccounts, e.target.value);
          }}
          width="20rem"
          className={classes.searchBarWrapper}
          dataTestId="searchString"
        />
      </div>
      <table className={classes.table}>
        <thead className={classes.thead}>
          <tr className={classes.td}>
            <th className={classes.td}>Email</th>
            <th className={classes.td}>Name</th>
            <th className={`${classes.td} ${classes.theadLabel}`}>
              # of TDM Plans
            </th>
            <th className={`${classes.td} ${classes.theadLabel}`}>
              # of Submissions
            </th>
            <th className={classes.td}>Date Archived</th>
            <th aria-label="Options" className={classes.tdCenter}></th>
          </tr>
        </thead>
        <tbody className={classes.tbody}>
          {filteredAccounts &&
            filteredAccounts.map(account => (
              <tr
                key={account.id}
                className={hoveredRow === account.id ? classes.hoveredRow : ""}
              >
                <td className={classes.td}>{account.email}</td>
                <td
                  className={classes.td}
                >{`${account.lastName}, ${account.firstName}`}</td>
                <td className={classes.tdCenter}>
                  {account?.numberOfProjects || "0"}
                </td>
                <td className={classes.tdCenter}>
                  {account?.numberOfSubmissions || "0"}
                </td>
                <td className={classes.td}>{formatDate(account.archivedAt)}</td>
                <td className={classes.tdCenter}>
                  <Popup
                    className={classes.popover}
                    trigger={
                      <button
                        className={`${classes.optionsButton} ${
                          account?.isSecurityAdmin ||
                          account?.id === loggedInUserId
                            ? classes.disabledOptionsButton
                            : ""
                        }`}
                        disabled={
                          account?.isSecurityAdmin ||
                          account?.id === loggedInUserId
                        }
                        aria-label={`Options for ${account?.email}`}
                      >
                        <MdMoreVert alt={`Options for ${account?.email}`} />
                      </button>
                    }
                    position="left center"
                    offsetX={-5}
                    on="click"
                    closeOnDocumentClick
                    arrow={true}
                    onOpen={() => setHoveredRow(account?.id)}
                    onClose={() => setHoveredRow(null)}
                  >
                    <div className={classes.popupContent}>
                      <RolesUnarchiveContextMenu
                        user={account}
                        handleUnarchiveUser={handleUnarchiveUser}
                      />
                    </div>
                    {!account?.numberOfSubmissions && (
                      <div className={classes.popupContent}>
                        <RolesDeleteContextMenu
                          user={account}
                          handleDeleteArchivedAccountModalOpen={() =>
                            handleDeleteWarningModalOpen(account)
                          }
                        />
                      </div>
                    )}
                  </Popup>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      <DeleteArchivedAccountModal
        mounted={deleteWarningModalOpen}
        onClose={handleDeleteWarningModalClose}
        user={selectedUser}
      />
    </div>
  );
};

export default RolesArchive;
