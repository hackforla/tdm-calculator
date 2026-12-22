import React, { useRef, useEffect, useState, useContext } from "react";
import PropTypes from "prop-types";
// import { useNavigate } from "react-router-dom";
import UserContext from "../../contexts/UserContext";
import * as feedbackService from "../../services/feedback.service";
import { createUseStyles, useTheme } from "react-jss";
import clsx from "clsx";
import { ErrorMessage, Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { MdLaunch } from "react-icons/md";
import Button from "../Button/Button";
import useToast from "../../contexts/Toast/useToast";
import ContentContainerWithTables from "../Layout/ContentContainerWithTables";
import useProject from "../../hooks/useProject";
import ProjectList from "./ProjectList";

const useStyles = createUseStyles(theme => ({
  feedbackContainer: {
    height: "max-content",
    width: "90%"
  },
  pageTitle: {
    marginTop: 0,
    marginBottom: "16px",
    textAlign: "center"
  },
  formContainer: {
    margin: "0 auto",
    display: "flex",
    flexDirection: "column",
    marginTop: "2em",
    width: "80%",
    maxWidth: "840px"
  },
  buttonContainer: {
    margin: "0 auto",
    display: "flex",
    flexDirection: "row",
    justifyContent: "center",
    marginTop: "2em",
    width: "100vw",
    maxWidth: "840px"
  },
  row: {
    display: "flex",
    flexWrap: "wrap"
  },
  formLabel: {
    minWidth: "236px"
  },
  formInput: {
    marginBottom: "1em",
    width: "100%"
  },
  formTextArea: {
    display: "block",
    marginBottom: "1em",
    width: "100%",
    height: "100px"
  },
  externalLinkIcon: {
    fontSize: "14px",
    padding: " 0 0.4em",
    color: theme.colorLinkBlue
  },
  formErrorBorder: {
    border: "2px dotted red "
  },
  errorMessage: {
    color: theme.colorCritical,
    marginTop: "-0.5rem",
    marginBottom: "1rem"
  },
  forwardToWebTeam: {
    marginTop: "32px",
    marginBottom: "40px"
  },
  submitButton: {
    marginTop: "1em"
  },
  subtitle: {
    marginTop: "0px",
    textAlign: "center",
    padding: 0
  },
  asterisk: {
    color: theme.colorCritical
  }
}));

const FeedbackPage = ({ contentContainerRef }) => {
  const userContext = useContext(UserContext);
  const theme = useTheme();
  const classes = useStyles(theme);
  const focusRef = useRef(null);
  const toast = useToast();
  const account = userContext.account;
  const [projects, setProjects] = useState([]);
  const { getProjects } = useProject();
  const [selectedProjectIds, setSelectedProjectIds] = useState([]);

  useEffect(() => {
    const fetchProjects = async () => {
      const projects = await getProjects();
      setProjects(projects);
    };
    if (account) {
      fetchProjects();
    }
  }, [getProjects, account]);

  useEffect(() => {
    focusRef.current.focus();
  }, []);

  const initialValues = {
    subject: "",
    comment: "",
    forwardToWebTeam: false,
    selectedProjectIds: []
  };

  const validationSchema = Yup.object({
    subject: Yup.string()
      .min(2, "Must be 2 characters or more")
      .required("Required"),
    comment: Yup.string().required("Required")
  });

  const handleSubmit = async (
    { subject, comment, forwardToWebTeam },
    { setSubmitting, resetForm }
  ) => {
    try {
      const response = await feedbackService.post({
        subject,
        comment,
        forwardToWebTeam,
        selectedProjectIds
      });

      if (response.status === 201) {
        toast.add("Comment delivered successfully");
        resetForm({});
        setSelectedProjectIds([]);
      }
    } catch (err) {
      toast.add(
        "An error occurred in transmitting your comment to the server."
      );
      resetForm({});
    }
    setSubmitting(false);
  };

  return (
    <ContentContainerWithTables contentContainerRef={contentContainerRef}>
      <div className={classes.feedbackContainer}>
        <h1 className={classes.pageTitle}>TDM Calculator Feedback Form</h1>
        <div className={classes.subtitle}>
          <p>
            Use this form to ask about 1) your TDM Plan before or after you
            submit it, or 2) problems with the TDM Calculator (e.g., bugs or
            incorrect FAQs). To submit a public comment on the proposed TDM
            Program (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href=" https://cityclerk.lacity.org/lacityclerkconnect/index.cfm?fa=ccfi.viewrecord&cfnumber=15-0719-S19"
            >
              Council File 15-0719-S19
              <MdLaunch className={classes.externalLinkIcon} />
            </a>
            ), use the{" "}
            <a
              target="_blank"
              rel="noopener noreferrer"
              href="https://cityclerk.lacity.org/publiccomment/?cfnumber=15-0719-S19"
            >
              City Clerk&apos;s comment form
              <MdLaunch className={classes.externalLinkIcon} />
            </a>
            .
          </p>
        </div>
        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
        >
          {({ errors, touched, isSubmitting, isValid }) => (
            <Form>
              <div className={classes.formContainer}>
                <div className={classes.row}>
                  <label htmlFor="subject" className={classes.formLabel}>
                    Subject <span className={classes.asterisk}>*</span>
                  </label>

                  <Field
                    id="subject"
                    name="subject"
                    innerRef={focusRef}
                    type="text"
                    placeholder="required"
                    className={clsx(
                      classes.formInput,
                      errors.subject &&
                        touched.subject &&
                        classes.formErrorBorder
                    )}
                  />
                  <ErrorMessage
                    name="subject"
                    component="span"
                    className={classes.errorMessage}
                  />
                </div>

                <div className={classes.row}>
                  <label htmlFor="comment" className={classes.formLabel}>
                    Comment <span className={classes.asterisk}>*</span>
                  </label>

                  <Field
                    id="comment"
                    name="comment"
                    placeholder="required"
                    as="textarea"
                    className={clsx(
                      classes.formTextArea,
                      errors.comment &&
                        touched.comment &&
                        classes.formErrorBorder
                    )}
                  />
                  <ErrorMessage
                    name="comment"
                    component="span"
                    className={classes.errorMessage}
                  />
                </div>

                <div className={clsx(classes.row)}>
                  <label>
                    <Field
                      id="forwardToWebTeam"
                      type="checkbox"
                      name="forwardToWebTeam"
                    />
                    <span style={{ marginBottom: "5px" }}>
                      &nbsp;Also send my comment to the web team.
                    </span>
                  </label>
                </div>
              </div>

              {account && account.id && projects.length !== 0 ? (
                <ProjectList
                  projects={projects}
                  selectedProjectIds={selectedProjectIds}
                  setSelectedProjectIds={setSelectedProjectIds}
                />
              ) : null}

              <div className={classes.buttonContainer}>
                <Button
                  type="submit"
                  className={classes.submitButton}
                  color="colorPrimary"
                  disabled={!isValid || isSubmitting}
                >
                  Submit
                </Button>
              </div>
            </Form>
          )}
        </Formik>
      </div>
    </ContentContainerWithTables>
  );
};

FeedbackPage.propTypes = {
  contentContainerRef: PropTypes.object
};

export default FeedbackPage;
