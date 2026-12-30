import React from "react";
import PropTypes from "prop-types";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { createUseStyles, useTheme } from "react-jss";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import AccountsPage from "./AccountsPage";
import AccountsArchivePage from "./AccountsArchivePage";
import ProjectsArchive from "./ProjectsArchive";

// Each tab's id is also its URL segment: /security/<id>
const SECURITY_TABS = [
  { id: "accounts", label: "Active Accounts", Component: AccountsPage },
  {
    id: "archived-accounts",
    label: "Archived Accounts",
    Component: AccountsArchivePage
  },
  {
    id: "archived-tdm-plans",
    label: "Archived TDM Plans",
    Component: ProjectsArchive
  }
];

// Tab styles match the tabs on the My TDM Plans page (ProjectsPage.jsx)
const useStyles = createUseStyles({
  pageTitle: {
    marginTop: "10px",
    marginBottom: "-45px"
  },
  pageTabsDiv: {
    fontSize: "14pt",
    fontWeight: "bold",
    display: "flex",
    justifyContent: "right",
    width: "95vw",
    gap: "7px",
    borderBottom: "2px solid #e6ebf0"
  },
  pageTab: {
    height: "50px",
    width: "11rem",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    boxSizing: "border-box",
    // reset default <button> styling
    background: "none",
    font: "inherit",
    padding: 0,
    margin: 0
  },
  activePageTab: {
    border: "2px solid #e6ebf0",
    borderBottom: "none",
    borderRadius: "2px 2px 0 0",
    position: "relative",
    zIndex: 1,
    boxShadow: "0 2px 0 white",
    color: "inherit",
    cursor: "default"
  },
  inactivePageTab: {
    border: "2px solid transparent",
    borderBottom: "none",
    borderRadius: "2px 2px 0 0",
    color: "#808589",
    cursor: "pointer",
    "&:hover": {
      backgroundColor: "#e6ebf0"
    }
  },
  tabBody: {
    paddingTop: "1.5rem",
    width: "95vw"
  }
});

const Security = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const navigate = useNavigate();
  const { tab } = useParams();

  const activeTab = SECURITY_TABS.find(t => t.id === tab);
  // /security, or an unknown tab, goes to the first tab
  if (!activeTab) {
    return <Navigate to={`/security/${SECURITY_TABS[0].id}`} replace />;
  }
  const ActiveTabComponent = activeTab.Component;

  // replace, so switching tabs doesn't fill the browser history
  const selectTab = tabId => navigate(`/security/${tabId}`, { replace: true });

  // Move between tabs with the arrow keys, per the WAI-ARIA tabs pattern
  const handleTabKeyDown = (event, index) => {
    let newIndex;
    if (event.key === "ArrowRight") {
      newIndex = (index + 1) % SECURITY_TABS.length;
    } else if (event.key === "ArrowLeft") {
      newIndex = (index - 1 + SECURITY_TABS.length) % SECURITY_TABS.length;
    } else {
      return;
    }
    event.preventDefault();
    selectTab(SECURITY_TABS[newIndex].id);
    document
      .getElementById(`security-tab-${SECURITY_TABS[newIndex].id}`)
      ?.focus();
  };

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <h1 className={classes.pageTitle}>Security</h1>
      <div
        className={classes.pageTabsDiv}
        role="tablist"
        aria-label="Security sections"
      >
        {SECURITY_TABS.map((t, index) => {
          const isActive = t.id === activeTab.id;
          return (
            <button
              key={t.id}
              id={`security-tab-${t.id}`}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={`security-panel-${t.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`${classes.pageTab} ${
                isActive ? classes.activePageTab : classes.inactivePageTab
              }`}
              onClick={() => selectTab(t.id)}
              onKeyDown={event => handleTabKeyDown(event, index)}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <div
        id={`security-panel-${activeTab.id}`}
        role="tabpanel"
        aria-labelledby={`security-tab-${activeTab.id}`}
        className={classes.tabBody}
      >
        <ActiveTabComponent />
      </div>
    </ContentContainerNoSidebar>
  );
};

Security.propTypes = {
  contentContainerRef: PropTypes.object
};

export default Security;
