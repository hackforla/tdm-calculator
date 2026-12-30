import React, { forwardRef } from "react";
import PropTypes from "prop-types";
import { createUseStyles } from "react-jss";
import Modal from "react-modal";
import CloseBox from "../UI/CloseBox";

const useStyles = createUseStyles({
  buttonFlexBox: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "flex-end",
    margin: 0
  }
});

const modalStyleDefaultOverrides = {
  overlay: {
    zIndex: "999",
    position: "fixed",
    width: "100vw",
    height: "100vh",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.7)",
    fontSize: "1rem",
    fontWeight: "normal"
  },
  content: {
    padding: "1rem",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "stretch",
    border: "1px solid #d8dce3",
    borderRadius: "0",
    boxSizing: "border-box",
    boxShadow: "0px 5px 10px rgba(0, 46, 109, 0.5)",
    backgroundColor: "rgba(255, 255, 255, 1)",
    minWidth: "700px"
  }
};

const ModalDialog = forwardRef(
  (
    {
      mounted,
      children,
      onClose,
      omitCloseBox = false,
      underlayClickExits = false,
      escapeExits = true,
      title = "Title Text",
      closeBoxColor,
      style = {}
    },
    ref
  ) => {
    const classes = useStyles();

    const modalOverrideStyle = {
      overlay: {
        ...modalStyleDefaultOverrides.overlay,
        ...style.overlay
      },
      content: {
        ...modalStyleDefaultOverrides.content,
        ...style.content
      }
    };

    return (
      <Modal
        isOpen={mounted}
        onRequestClose={() => onClose()}
        shouldCloseOnOverlayClick={underlayClickExits}
        shouldCloseOnEscape={escapeExits}
        contentLabel={title}
        style={modalOverrideStyle}
        appElement={document.getElementById("root") || undefined}
        // initialFocus={initialFocus || null}
      >
        <div ref={ref} style={{ position: "relative" }}>
          {omitCloseBox ? null : (
            <div className={classes.buttonFlexBox}>
              <CloseBox
                onClick={onClose}
                aria-label={`Close ${title} modal`}
                style={closeBoxColor ? { color: closeBoxColor } : undefined}
              />
            </div>
          )}
          {children}
        </div>
      </Modal>
    );
  }
);

ModalDialog.displayName = "ModalDialog";

ModalDialog.propTypes = {
  mounted: PropTypes.bool,
  children: PropTypes.any,
  onClose: PropTypes.func,
  omitCloseBox: PropTypes.bool,
  underlayClickExits: PropTypes.bool,
  escapeExits: PropTypes.bool,
  title: PropTypes.string,
  closeBoxColor: PropTypes.string,
  style: PropTypes.object
};

export default ModalDialog;
