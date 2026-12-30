import React from "react";
import PropTypes from "prop-types";
import { MdRestoreFromTrash } from "react-icons/md";
import { createUseStyles } from "react-jss";

const useStyles = createUseStyles({
  list: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyItems: "start",
    listStyleType: "none",
    margin: 0,
    padding: 0
  },
  listItem: {
    padding: "5px",
    fontSize: "16px",
    overflow: "hidden",
    width: "173px"
  },
  listItemIcon: { width: "24px" }
});

const AccountsUnarchiveContextMenu = ({ user, handleUnarchiveUser }) => {
  const classes = useStyles();

  return (
    <ul className={classes.list}>
      <MdRestoreFromTrash
        className={classes.listItemIcon}
        alt={`Restore Account #${user.id} Icon`}
        style={{ color: "black" }}
      />
      <li
        onClick={() => handleUnarchiveUser(user)}
        className={classes.listItem}
      >
        Restore {user.firstName} {user.lastName}
      </li>
    </ul>
  );
};

AccountsUnarchiveContextMenu.propTypes = {
  user: PropTypes.object,
  handleUnarchiveUser: PropTypes.func
};

export default AccountsUnarchiveContextMenu;
