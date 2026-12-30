import { createUseStyles } from "react-jss";

// Styles shared by the AccountsPage, AccountsArchivePage and ProjectsArchive tabs of the Security page.
const useSecurityPageStyles = createUseStyles(theme => ({
  main: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    alignItems: "center",
    margin: "auto",
    width: "100%"
  },
  toolbarContainer: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    margin: "auto",
    width: "100%"
  },
  toolbarLeft: {
    display: "flex",
    flexDirection: "row",
    alignSelf: "center",
    justifyContent: "center",
    flexBasis: "33%"
  },
  searchFieldContainer: {
    display: "flex",
    flexDirection: "row",
    alignSelf: "center",
    justifyContent: "center",
    flexBasis: "33%"
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(95vw - 20px)",
    margin: "10px 0",
    height: "calc(90vh - 300px)"
  },
  tableContainerTrueEmpty: {
    display: "flex",
    flexDirection: "column",
    "& > table": {
      flexShrink: 0
    }
  },
  tableContainerNoMatch: {
    display: "flex",
    flexDirection: "column",
    overflow: "hidden"
  },
  // Wraps the table when no rows match, so its header can still scroll sideways
  tableHeaderScroller: {
    overflow: "auto",
    flex: "0 0 auto",
    width: "100%"
  },
  table: {
    minWidth: "100%",
    width: "100%",
    tableLayout: "fixed"
  },
  thead: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    "& tr th": {
      padding: ".4em"
    }
  },
  tbody: {
    background: theme.colorWhite,
    "& tr": {
      height: "2rem",
      borderBottom: `1px solid ${theme.colorMediumGray}`
    },
    "& tr th": {
      padding: "12px",
      verticalAlign: "top"
    },
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  emptyStateRegion: {
    boxSizing: "border-box",
    width: "100%",
    flex: "1 1 auto",
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "16px",
    padding: "16px 4px"
  },
  emptyStateIcon: {
    width: "28px",
    height: "28px",
    color: theme.colorPrintBlack,
    flexShrink: 0
  },
  emptyStatePrimary: {
    ...theme.typography.heading3,
    lineHeight: "23px",
    color: theme.colorPrintBlack,
    margin: 0
  },
  emptyStateNoMatch: {
    textAlign: "center",
    maxWidth: "100%"
  }
}));

export default useSecurityPageStyles;
