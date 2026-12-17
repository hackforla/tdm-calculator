import { createUseStyles } from "react-jss";

// Styles shared by ProjectsPage, its two tabs and ProjectsTable.
const useProjectsPageStyles = createUseStyles(theme => ({
  pageTitle: {
    marginTop: "20px",
    marginBottom: "-45px"
  },
  pageTabsDiv: {
    fontSize: "14pt",
    fontWeight: "bold",
    display: "flex",
    justifyContent: "right",
    width: "100%",
    gap: "7px",
    borderBottom: "2px solid #e6ebf0"
  },
  pageTab: {
    height: "50px",
    width: "185px",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    boxSizing: "border-box"
  },
  activePageTab: {
    borderTop: "2px solid #e6ebf0",
    borderLeft: "2px solid #e6ebf0",
    borderRight: "2px solid #e6ebf0",
    borderRadius: "2px 2px 0 0",
    position: "relative",
    zIndex: 1,
    boxShadow: "0 2px 0 white"
  },
  inactivePageTab: {
    borderTop: "2px solid transparent",
    borderLeft: "2px solid transparent",
    borderRight: "2px solid transparent",
    borderRadius: "2px 2px 0 0",
    color: "#808589",
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "#e6ebf0"
    }
  },
  tabBody: {
    display: "flex",
    flexDirection: "row",
    minHeight: "calc(100% - 50px)"
  },
  tabContent: {
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start"
  },
  toolbarRow: {
    display: "flex",
    width: "100vw",
    justifyContent: "flex-start",
    alignItems: "center"
  },
  toolbarMenu: {
    flexBasis: "33%"
  },
  searchBarWrapper: {
    alignSelf: "center",
    flexShrink: 1,
    marginRight: "0.5rem"
  },
  tableAdmin: {
    minWidth: "195rem",
    width: "100%",
    tableLayout: "fixed"
  },
  tableDeleted: {
    minWidth: "170rem",
    width: "100%",
    tableLayout: "fixed"
  },
  tableAdminDeleted: {
    minWidth: "175rem",
    width: "100%",
    tableLayout: "fixed"
  },
  table: {
    minWidth: "170rem",
    width: "100%",
    tableLayout: "fixed"
  },
  tr: {
    margin: "0.5em"
  },
  thead: {
    position: "sticky",
    top: 0,
    zIndex: 1,
    fontWeight: "bold",
    backgroundColor: theme.colorDarkNavy,
    color: theme.colorWhite,
    "& th": {
      padding: "4px 12px"
    }
  },
  tbody: {
    background: theme.colorWhite,
    "& tr": {
      borderBottom: `1px solid ${theme.colorMediumGray}`
    },
    "& tr td": {
      padding: "12px",
      verticalAlign: "top"
    },
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  tdNoSavedProjects: {
    textAlign: "center"
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(100vw - 20px)",
    margin: "10px 0px",
    height: "calc(100vh - 200px - 11.34em)"
  },
  pageContainer: {
    display: "flex",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center"
  },
  dropContent: {
    borderRadius: "4px",
    width: "60px",
    textAlign: "center"
  },
  itemsPerPage: {
    marginLeft: "5px"
  }
}));

export default useProjectsPageStyles;
