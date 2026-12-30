// Third-party libraries
import React from "react";
import PropTypes from "prop-types";
import { useTheme } from "react-jss";
import Popup from "reactjs-popup";
import { MdCheck, MdMoreVert } from "react-icons/md";
import { formatDate } from "helpers/util";
import { Td, TdExpandable } from "../UI/TableData";

// Local components
import useAccountsTableRowStyles from "./accountsTableRowStyles";
import AccountsUnarchiveContextMenu from "./AccountsUnarchiveContextMenu";
import AccountsDeleteContextMenu from "./AccountsDeleteContextMenu";

const AccountsArchiveTableRow = ({
  account,
  loggedInUserId,
  handleUnarchiveUser,
  handleDeleteWarningModalOpen
}) => {
  const theme = useTheme();
  const classes = useAccountsTableRowStyles(theme);

  const optionsDisabled =
    account?.isSecurityAdmin || account?.id === loggedInUserId;

  return (
    <tr>
      <TdExpandable>{account.email}</TdExpandable>
      <TdExpandable>{`${account.lastName}, ${account.firstName}`}</TdExpandable>
      <Td align="center">{account?.numberOfProjects || "0"}</Td>
      <Td align="center">{account?.numberOfSubmissions || "0"}</Td>
      <Td align="center">
        {account.isAdmin ? <MdCheck alt="Has Admin Role" /> : ""}
      </Td>
      <Td align="center">
        {account.isSecurityAdmin ? (
          <MdCheck alt="Has Security Admin Role" />
        ) : (
          ""
        )}
      </Td>
      <Td align="center">
        {account.isDro ? <MdCheck alt="Has DRO Role" /> : ""}
      </Td>
      <Td align="center">
        {account.emailConfirmed ? <MdCheck alt="Email confirmed" /> : ""}
      </Td>
      <Td>{formatDate(account.dateCreated)}</Td>
      <Td>{formatDate(account.archivedAt)}</Td>
      <Td>
        <Popup
          className={classes.popover}
          trigger={
            <button
              className={`${classes.optionsButton} ${
                optionsDisabled ? classes.disabledOptionsButton : ""
              }`}
              disabled={optionsDisabled}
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
        >
          <div className={classes.popupContent}>
            <AccountsUnarchiveContextMenu
              user={account}
              handleUnarchiveUser={handleUnarchiveUser}
            />
          </div>
          {!account?.numberOfSubmissions && (
            <div className={classes.popupContent}>
              <AccountsDeleteContextMenu
                user={account}
                handleDeleteArchivedAccountModalOpen={() =>
                  handleDeleteWarningModalOpen(account)
                }
              />
            </div>
          )}
        </Popup>
      </Td>
    </tr>
  );
};

AccountsArchiveTableRow.propTypes = {
  account: PropTypes.object.isRequired,
  loggedInUserId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  handleUnarchiveUser: PropTypes.func.isRequired,
  handleDeleteWarningModalOpen: PropTypes.func.isRequired
};

export default AccountsArchiveTableRow;
