import PropTypes from "prop-types";
import React, { useContext, useRef } from "react";
import { createUseStyles } from "react-jss";
import Popup from "reactjs-popup";
import CalculationsContext from "../../contexts/CalculationsContext";
import UserContext from "../../contexts/UserContext";
import { formatCalculation } from "../../helpers/Calculations";
import { formatDate, formatDatetime } from "../../helpers/util";
import usePrintOnDemand from "../../hooks/usePrintOnDemand";
import { useReplaceAriaAttribute } from "../../hooks/useReplaceAriaAttribute";
import Button from "../Button/Button";
import NavButton from "../Button/NavButton";
import { PdfPrint } from "../PdfPrint/PdfPrint";
import ProjectContextMenu from "../Projects/ProjectContextMenu";
import NumberedLink from "./NumberedLink";

const useStyles = createUseStyles({
  allButtonsWrapper: {
    display: "flex",
    alignItems: "center",
    margin: "1.5em 0",
    width: "80%",
    justifyContent: "center"
  },
  pageNumberCounter: {
    fontSize: "24px",
    margin: "auto",
    fontWeight: "bold",
    padding: "0px 12px"
  },
  datesStatus: {
    width: "90%",
    display: "flex",
    alignItems: "flex-start",
    flexDirection: "column",
    gap: "7px"
  },
  popover: {
    display: "flex",
    flexDirection: "column",
    listStyleType: "none",
    margin: 0,
    padding: 0,
    boxShadow:
      "10px 4px 8px 3px rgba(0,0,0,0.15), 0px 1px 3px 0px rgba(0,0,0,0.3)"
  },
  navButtonGroup: {
    display: "flex",
    alignItems: "center"
  },
  navButton: {
    margin: "0.5em",
    padding: "0.3em 0.4em .05em"
  },
  numberedLinksGroup: {
    display: "flex",
    alignItems: "center",
    margin: "0.1em 0 0"
  },
  callToActionButton: {
    margin: "0.5em",
    padding: "0.8em 1em"
  }
});

const WizardFooter = ({
  rules,
  page,
  onPageChange,
  pageNumber,
  isFinalPage,
  setDisabledForNextNavButton,
  setDisabledSaveButton,
  setDisplaySaveButton,
  onSave,
  showCopyAndEditSnapshot,
  handleCsvModalOpen,
  handleHideModalOpen,
  handleDeleteModalOpen,
  handleSnapshotModalOpen,
  handleRenameSnapshotModalOpen,
  handleShareSnapshotModalOpen,
  handleSubmitModalOpen,
  handleDROModalOpenWithPreCheck,
  isDroCommitted,
  isSubmittingSnapshot,
  project,
  readOnly
}) => {
  const classes = useStyles();
  const projectNameRule = rules && rules.find(r => r.code === "PROJECT_NAME");
  const projectName = projectNameRule
    ? projectNameRule.value
    : "TDM Calculation Summary";
  const projectLevelRule = rules && rules.find(r => r.code === "PROJECT_LEVEL");
  const projectLevel = projectLevelRule ? projectLevelRule.value : 0;
  const isProjectLevelZero = projectLevel === 0;
  const formattedDateSnapshotted = formatDatetime(project.dateSnapshotted);
  const formattedDateSubmitted = formatDatetime(project.dateSubmitted);
  const formattedDateModified = formatDatetime(project.dateModified);
  const projectType = project.dateSnapshotted ? "Snapshot" : "Draft";
  const deletedStatus = project.dateTrashed
    ? `${projectType} Deleted ${formatDate(project.dateTrashed)}`
    : null;
  const userContext = useContext(UserContext);
  const calculations = useContext(CalculationsContext);
  const loggedInUserId = userContext.account?.id || null;
  const isAdmin = userContext.account?.isAdmin || false;
  const { firstName, lastName, email } = project;
  const elementId = `wizard-footer-action-button-${project.id}`;
  const popupContentId = `popup-content-${elementId}`;
  useReplaceAriaAttribute({
    elementId,
    deps: [project],
    attrToRemove: "aria-describedby",
    attrToAdd: "aria-controls",
    value: popupContentId
  });

  const {
    contentRef: printRef,
    isPrinting,
    handlePrint
  } = usePrintOnDemand(
    {
      documentTitle: `Project_${projectName}_Report`,
      bodyClass: "printContainer",
      pageStyle: ".printContainer {overflow: hidden;}"
    },
    !!rules?.length
  );

  return (
    <>
      <div id="all-buttons-wrapper" className={classes.allButtonsWrapper}>
        {rules && rules.length ? ( //navigation disabled until rules have loaded
          <>
            <div id="nav-container" className="space-between">
              <div className={classes.navButtonGroup}>
                <NavButton
                  id="leftNavArrow"
                  navDirection="previous"
                  color="colorPrimary"
                  className={classes.navButton}
                  isVisible={
                    page !== 1 &&
                    !project.dateSnapshotted &&
                    (!readOnly || isAdmin)
                  }
                  isDisabled={
                    (readOnly && !isAdmin) ||
                    !!project.dateSnapshotted ||
                    Number(page) === 1
                  }
                  onClick={() => {
                    onPageChange(
                      isProjectLevelZero && Number(page) === 5
                        ? 2
                        : Number(page) - 1
                    );
                  }}
                />

                {!readOnly && (
                  <div className={classes.numberedLinksGroup}>
                    {Array.from({ length: 5 }, (_, i) => i + 1).map(p => (
                      <NumberedLink
                        key={`nav-page-${p}`}
                        id={`nav-page-${p}`}
                        onClick={() => onPageChange(p)}
                        isActive={p === Number(page)}
                        disabled={
                          (readOnly && !isAdmin) ||
                          ((p === 3 || p === 4) && projectLevel === 0) ||
                          (!project.dateSnapshotted &&
                            p > Number(page) &&
                            setDisabledForNextNavButton())
                        }
                        ariaLabel={`go to page ${p}`}
                        styleSmall={p > 1 && p < 5}
                      >
                        {p}
                      </NumberedLink>
                    ))}
                  </div>
                )}

                {/* {(!readOnly || isAdmin) && !project?.id ? (
                  <div className={classes.pageNumberCounter}>
                    Page {Number.isNaN(pageNumber) ? 1 : pageNumber}/5
                  </div>
                ) : null} */}
                {/* Page {pageNumber}/5 */}
                <NavButton
                  id="rightNavArrow"
                  navDirection="next"
                  color="colorPrimary"
                  className={classes.navButton}
                  isVisible={page !== 5}
                  isDisabled={setDisabledForNextNavButton()}
                  onClick={() => {
                    onPageChange(
                      isProjectLevelZero && Number(page) === 2
                        ? 5
                        : Number(page) + 1
                    );
                  }}
                />
              </div>
            </div>
            {isFinalPage && loggedInUserId && (
              <div>
                <Popup
                  className={classes.popover}
                  contentStyle={{ width: "238px" }}
                  trigger={
                    // needs element wrapped around Button so reactjs-popup has something to anchor on
                    <div id={elementId}>
                      <Button
                        id="action"
                        variant="tertiary"
                        className={classes.callToActionButton}
                      >
                        ACTION
                      </Button>
                    </div>
                  }
                  position="left center"
                  arrow={true}
                >
                  {close => (
                    <ProjectContextMenu
                      id={popupContentId}
                      project={project}
                      closeMenu={close}
                      handleCsvModalOpen={handleCsvModalOpen}
                      handleCopyModalOpen={showCopyAndEditSnapshot}
                      handleHide={handleHideModalOpen}
                      handleDeleteModalOpen={handleDeleteModalOpen}
                      handlePrintPdf={handlePrint}
                      handleSnapshotModalOpen={handleSnapshotModalOpen}
                      handleRenameSnapshotModalOpen={
                        handleRenameSnapshotModalOpen
                      }
                      handleShareSnapshotModalOpen={
                        handleShareSnapshotModalOpen
                      }
                      handleSubmitModalOpen={handleSubmitModalOpen}
                      handleDROModalOpenWithPreCheck={
                        handleDROModalOpenWithPreCheck
                      }
                      isDroCommitted={isDroCommitted}
                      isSubmittingSnapshot={isSubmittingSnapshot}
                    />
                  )}
                </Popup>
              </div>
            )}
            {isPrinting && (
              <div style={{ display: "none" }}>
                <PdfPrint ref={printRef} rules={rules} project={project} />
              </div>
            )}
            <Button
              id="saveButton"
              variant="primary"
              className={classes.callToActionButton}
              disabled={setDisabledSaveButton()}
              isDisplayed={setDisplaySaveButton()}
              onClick={onSave}
            >
              Save TDM Plan
            </Button>
          </>
        ) : null}
      </div>

      {page === 5 && rules && rules.length ? (
        formattedDateModified && loggedInUserId ? (
          <div className={classes.datesStatus}>
            <div>
              <strong>Snapshot Created By: </strong>
              {firstName} {lastName}, {email}
            </div>
            <div>
              <strong>Guidelines Version: </strong>
              {formatCalculation(
                calculations?.[projectNameRule?.calculationId]
              )}
            </div>
            {isAdmin && (
              <div>
                <strong>Submission Status: </strong>
                {project.approvalStatusName}
              </div>
            )}
            <div className={classes.pdfTimeText}>
              <strong>Status: </strong>
              {deletedStatus
                ? deletedStatus
                : !formattedDateSnapshotted
                  ? "Draft"
                  : project.shareCount
                    ? "Shared Snapshot"
                    : "Snapshot"}
            </div>
            {formattedDateSubmitted ? (
              <div>
                <strong>Snapshot Submitted: </strong>
                {formattedDateSubmitted} Pacific Time
              </div>
            ) : null}
            {formattedDateSnapshotted ? (
              <div>
                <strong>Snapshot Created: </strong>
                {formattedDateSnapshotted} Pacific Time
              </div>
            ) : null}
            <div>
              <strong>Date Last Saved: </strong>
              {formattedDateModified} Pacific Time
            </div>
          </div>
        ) : (
          <div className={classes.datesStatus}>
            <div>
              <strong>Guidelines Version: </strong>
              {formatCalculation(
                calculations?.[projectNameRule?.calculationId]
              )}
            </div>
            <div className={classes.pdfTimeText}>
              <strong>Status: </strong>
              {deletedStatus || "Draft"}
            </div>
            <div>
              <strong>Date Last Saved: </strong>
              Unsaved
            </div>
          </div>
        )
      ) : (
        ""
      )}
    </>
  );
};

WizardFooter.propTypes = {
  classes: PropTypes.any,
  handleCsvModalOpen: PropTypes.func,
  handleDROModalOpenWithPreCheck: PropTypes.func,
  handleDeleteModalOpen: PropTypes.func,
  handleHideModalOpen: PropTypes.func,
  handlePrintPdf: PropTypes.func,
  handleRenameSnapshotModalOpen: PropTypes.func,
  handleShareSnapshotModalOpen: PropTypes.func,
  handleSnapshotModalOpen: PropTypes.func,
  handleSubmitModalClose: PropTypes.any,
  handleSubmitModalOpen: PropTypes.any,
  isDroCommitted: PropTypes.func,
  isFinalPage: PropTypes.bool,
  isSubmittingSnapshot: PropTypes.object,
  onDownload: PropTypes.any,
  onPageChange: PropTypes.any,
  onSave: PropTypes.any,
  page: PropTypes.any,
  pageNumber: PropTypes.any,
  project: PropTypes.any,
  rules: PropTypes.any,
  selectProject: PropTypes.any,
  setDisabledForNextNavButton: PropTypes.any,
  setDisabledSaveButton: PropTypes.any,
  setDisplaySaveButton: PropTypes.any,
  readOnly: PropTypes.bool,
  showCopyAndEditSnapshot: PropTypes.func,
  showSubmitModal: PropTypes.func,
  submitModalOpen: PropTypes.any,
  targetNotReachedModalOpen: PropTypes.any
};

export default WizardFooter;
