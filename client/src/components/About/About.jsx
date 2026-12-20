import React, { useCallback, useContext, useEffect, useState } from "react";
import { createUseStyles, useTheme } from "react-jss";
import UserContext from "contexts/UserContext";
import ContentContainer from "../Layout/ContentContainer";
import * as aboutService from "../../services/about.service";
import { DragDropContext } from "@hello-pangea/dnd";
import Button from "components/Button/Button";
import { useBlocker } from "react-router-dom";
import isEqual from "lodash/isEqual";
import AdminView from "./AdminView";
import DefaultView from "./DefaultView";
import SaveAboutEditsConfirmationModal from "components/Modals/WarningAboutSaveEdits";
import NavConfirmDialog from "components/Modals/WarningWizardLeave";
import packageInfo from "../../../package.json";

const useStyles = createUseStyles(theme => ({
  editButton: {
    marginLeft: 0
  },
  heading1: { ...theme.typography.heading1, textAlign: "left" }
}));

const About = () => {
  const theme = useTheme();
  const classes = useStyles(theme);
  const userContext = useContext(UserContext);
  const [aboutList, setAboutList] = useState([]);
  const [originalAboutList, setOriginalAboutList] = useState([]);
  const [editMode, setEditMode] = useState(false);
  const [isSaveConfirmationModalOpen, setIsSaveConfirmationModalOpen] =
    useState(false);

  const isAdmin =
    userContext && userContext.account && userContext.account.isAdmin;

  const hasUnsavedChanges =
    isAdmin && editMode && !isEqual(aboutList, originalAboutList);

  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      Boolean(hasUnsavedChanges) &&
      currentLocation.pathname !== nextLocation.pathname,
    [hasUnsavedChanges]
  );
  const blocker = useBlocker(shouldBlock);

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = e => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const fetchAboutData = async () => {
    try {
      const response = await aboutService.get();
      const abouts = response.data;
      setAboutList(abouts);
      setOriginalAboutList([...abouts]);
    } catch (error) {
      console.error("Error fetching about data:", error);
    }
  };

  const saveAboutData = async () => {
    try {
      await aboutService.post(aboutList);
      await fetchAboutData();
      setEditMode(false);
    } catch (error) {
      console.error("Error saving about data:", error);
    }
  };

  const cancelEdits = () => {
    setAboutList([...originalAboutList]);
    setEditMode(false);
  };

  const toggleEditMode = () => {
    if (editMode) {
      setIsSaveConfirmationModalOpen(true);
    } else {
      setEditMode(true);
    }
  };

  const handleDragEnd = result => {
    const { destination, source } = result;

    if (!destination || destination.index === source.index) {
      return;
    }

    const newAboutList = Array.from(aboutList);
    const [reorderedItem] = newAboutList.splice(source.index, 1);
    newAboutList.splice(destination.index, 0, reorderedItem);

    setAboutList(newAboutList);
  };

  useEffect(() => {
    fetchAboutData();
  }, []);

  return (
    <ContentContainer>
      <div className="page" style={{ maxWidth: "1000px", alignSelf: "center" }}>
        <div style={{ display: "flex", gap: "1rem" }}>
          {isAdmin && (
            <Button
              variant={editMode ? "primary" : "tertiary"}
              onClick={toggleEditMode}
              id="edit-about-toggle"
              data-testid="edit-about-toggle"
              className={classes.editButton}
            >
              {editMode ? ` SAVE EDITS` : ` EDIT ABOUT PAGE`}
            </Button>
          )}
          {isAdmin && editMode && (
            <Button
              variant="secondary"
              onClick={cancelEdits}
              id="cancel-about-edits"
              data-testid="cancel-about-edits"
            >
              Cancel Changes
            </Button>
          )}
        </div>
        <h1 className={classes.heading1}>About the TDM Calculator</h1>
        {isAdmin && editMode ? (
          <DragDropContext onDragEnd={handleDragEnd}>
            <AdminView
              aboutList={aboutList}
              setAboutList={setAboutList}
              editMode={editMode}
              setEditMode={setEditMode}
            />
          </DragDropContext>
        ) : (
          <DefaultView aboutList={aboutList} />
        )}
      </div>
      <NavConfirmDialog blocker={blocker} pageName="About page" />
      <SaveAboutEditsConfirmationModal
        isOpen={isSaveConfirmationModalOpen}
        cancel={() => setIsSaveConfirmationModalOpen(false)}
        save={() => {
          saveAboutData();
          setIsSaveConfirmationModalOpen(false);
        }}
      />
      <p>Release #: {packageInfo.version}</p>
    </ContentContainer>
  );
};

export default About;
