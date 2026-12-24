import React, { useState, useContext, useEffect } from "react";
import PropTypes from "prop-types";
import { useLocation, useNavigate } from "react-router-dom";
import { useTheme } from "react-jss";
import { formatId } from "../../helpers/util";
import { fetchDroOptions } from "../../helpers/FetchDroOptions";
import UserContext from "../../contexts/UserContext";
import CalculationsContext from "../../contexts/CalculationsContext";
import ContentContainerNoSidebar from "../Layout/ContentContainerNoSidebar";
import useErrorHandler from "../../hooks/useErrorHandler";
import useProject from "../../hooks/useProject";
import ActiveProjectsTab from "./ActiveProjectsTab";
import DeletedProjectsTab from "./DeletedProjectsTab";
import useProjectsPageStyles from "./projectsPageStyles";
import { getProjectShareStatus } from "../UI/ColumnHeaderPopups/projectHelpers";
import {
  loadViewPreferences,
  saveViewPreferences
} from "./projectViewPreferences";

// The "My TDM Plans" page. It loads the plan list and the DRO list, keeps
// each tab's filter/sort preferences, and renders the selected tab. The plan
// list lives here, not in the tabs, so a change made on one tab (such as
// copying a deleted plan) shows up on the other.
const ProjectsPage = ({ contentContainerRef }) => {
  const theme = useTheme();
  const classes = useProjectsPageStyles(theme);
  const userContext = useContext(UserContext);
  const calculations = useContext(CalculationsContext);
  const navigate = useNavigate();
  const location = useLocation();
  const { getProjects } = useProject();

  const email = userContext.account ? userContext.account.email : "";
  const isAdmin = userContext.account?.isAdmin || false;
  const loginId = userContext.account?.id || null;
  const handleError = useErrorHandler(email, navigate);
  const resetProjectTab = location.state?.resetProjectTab;

  const [activeTab, setActiveTab] = useState("active");
  const [projects, setProjects] = useState([]);
  const [droOptions, setDroOptions] = useState([]);
  const [perPage, setPerPage] = useState(10);
  const [viewPreferences, setViewPreferences] = useState(loadViewPreferences);

  useEffect(() => {
    saveViewPreferences(viewPreferences);
  }, [viewPreferences]);

  useEffect(() => {
    fetchDroOptions(setDroOptions);
  }, []);

  useEffect(() => {
    const fetchProjects = async () => {
      const projects = await getProjects();
      setProjects(projects);
    };
    fetchProjects();
  }, [getProjects]);

  useEffect(() => {
    if (resetProjectTab) {
      setActiveTab("active");
    }
  }, [location.key, resetProjectTab]);

  useEffect(() => {
    // prevent page level scrolling, because the table is scrollable
    document.body.style.overflowX = "hidden";
  }, []);

  const updateProjects = async () => {
    const projects = await getProjects();
    setProjects(projects);
  };

  const setTabPreferences = changes => {
    setViewPreferences(previous => ({
      ...previous,
      [activeTab]: { ...previous[activeTab], ...changes }
    }));
  };

  // Add the derived fields that the table displays, filters and sorts by.
  const enhancedProjects = projects
    ? projects.map(project => {
        const droName =
          droOptions.find(dro => dro.id === project?.droId)?.name || "-";

        return {
          ...project,
          shared: getProjectShareStatus(project, loginId),
          author: project.lastName
            ? `${project.lastName}, ${project.firstName}`
            : "",
          droName: droName,
          adminNotes: project.adminNotes || "",
          idFormatted: formatId(project.id),
          alternative: JSON.parse(project.formInputs).VERSION_NO
            ? JSON.parse(project.formInputs).VERSION_NO
            : ""
        };
      })
    : [];

  const isActiveProjectsTab = activeTab === "active";

  const tabProps = {
    projects,
    tabProjects: isActiveProjectsTab
      ? enhancedProjects.filter(p => !p.dateTrashed)
      : enhancedProjects.filter(p => p.dateTrashed),
    updateProjects,
    handleError,
    droOptions,
    calculations,
    isAdmin,
    loginId,
    preferences: viewPreferences[activeTab],
    setPreferences: setTabPreferences,
    perPage,
    setPerPage
  };

  const tabClassName = isActive =>
    `${classes.pageTab} ${
      isActive ? classes.activePageTab : classes.inactivePageTab
    }`;

  return (
    <ContentContainerNoSidebar contentContainerRef={contentContainerRef}>
      <h1 className={classes.pageTitle}>My TDM Plans</h1>
      <div className={classes.pageTabsDiv}>
        <span
          className={tabClassName(isActiveProjectsTab)}
          onClick={() => setActiveTab("active")}
        >
          TDM Plans
        </span>
        <span
          className={tabClassName(!isActiveProjectsTab)}
          onClick={() => setActiveTab("deleted")}
        >
          Deleted TDM Plans
        </span>
      </div>
      <div className={classes.tabBody}>
        {/* Each tab has its own key, so switching tabs remounts it and resets
            its page, checked rows and open dialogs. */}
        {isActiveProjectsTab ? (
          <ActiveProjectsTab key="active" {...tabProps} />
        ) : (
          <DeletedProjectsTab key="deleted" {...tabProps} />
        )}
      </div>
    </ContentContainerNoSidebar>
  );
};

ProjectsPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default ProjectsPage;
