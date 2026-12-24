import PropTypes from "prop-types";

// Props that ProjectsPage passes to ActiveProjectsTab and DeletedProjectsTab.
export const projectsTabPropTypes = {
  // All plans from the API, unmodified (used for CSV export and checked-plan lookup)
  projects: PropTypes.arrayOf(PropTypes.object).isRequired,
  // This tab's plans, with derived display fields added
  tabProjects: PropTypes.arrayOf(PropTypes.object).isRequired,
  // Re-fetches all plans after a change
  updateProjects: PropTypes.func.isRequired,
  handleError: PropTypes.func.isRequired,
  droOptions: PropTypes.arrayOf(PropTypes.object).isRequired,
  calculations: PropTypes.object,
  isAdmin: PropTypes.bool.isRequired,
  loginId: PropTypes.number,
  // This tab's { filters, sort }, and a function that merges changes into it
  preferences: PropTypes.shape({
    filters: PropTypes.object.isRequired,
    sort: PropTypes.arrayOf(PropTypes.object).isRequired
  }).isRequired,
  setPreferences: PropTypes.func.isRequired,
  // Rows per page, shared by both tabs
  perPage: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
  setPerPage: PropTypes.func.isRequired
};
