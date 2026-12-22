import { createUseStyles } from "react-jss";

// Styles for the Submissions page.
const useSubmissionsPageStyles = createUseStyles(theme => ({
  filter: {
    overflow: "hidden",
    flexBasis: "18rem",
    flexShrink: 0,
    flexGrow: 0,
    transition: "flex-basis 1s ease-in-out"
  },
  filterCollapsed: {
    overflow: "hidden",
    flexBasis: "1%",
    flexShrink: 0,
    flexGrow: 0,
    transition: "flex-basis 0.5s ease-in-out"
  },
  pageTitle: {
    ...theme.typography.heading1,
    marginTop: 0,
    marginBottom: "8px"
  },
  subheading: {
    ...theme.typography.subHeading,
    marginTop: 0,
    marginBottom: 0
  },
  subheadingTrueEmpty: {
    marginBottom: "21px"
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
  },
  emptyStateSupporting: {
    ...theme.typography.subHeading,
    color: theme.colorPrintBlack,
    margin: 0
  },
  searchBarWrapper: {
    alignSelf: "center"
  },
  table: {
    minWidth: "180rem",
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
  theadLabel: {
    cursor: "pointer"
  },
  labelSpan: {
    display: "inline-flex" // fix arrow
  },
  sortArrow: {
    marginLeft: "8px",
    verticalAlign: "baseline"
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
    "& tr th": {
      padding: "12px",
      verticalAlign: "top"
    },
    "& tr:hover": {
      background: theme.colorDeselect
    }
  },
  tableContainer: {
    overflow: "auto", // changed to allow Universal Select to show above the page container when expanded
    width: "calc(100vw - 20px)",
    margin: "0px 1rem",
    height: "calc(100vh - 175px - 11.34em)"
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
  tableHeaderScroller: {
    overflow: "auto",
    flex: "0 0 auto",
    width: "100%"
  },
  fixTableHead: {
    overflowY: "auto",
    height: "4em"
  },
  paginationFooter: {
    marginBottom: "6px" // 10px container pad + 6px = 16px above the footer
  }
}));

export default useSubmissionsPageStyles;
