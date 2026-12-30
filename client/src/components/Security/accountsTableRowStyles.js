import { createUseStyles } from "react-jss";

// Styles shared by AccountsTableRow and AccountsArchiveTableRow.
const useAccountsTableRowStyles = createUseStyles(theme => ({
  optionsButton: {
    border: "none",
    backgroundColor: "transparent",
    cursor: "pointer",
    borderRadius: "4px",
    "&:hover": {
      backgroundColor: theme.colorMediumGray
    }
  },
  disabledOptionsButton: {
    cursor: "not-allowed",
    opacity: 0.5
  },
  popupContent: {
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "#E9E9E9",
      borderRadius: "4px"
    }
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

export default useAccountsTableRowStyles;
